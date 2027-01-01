/**
 * The Lampster card: a tile card dressed in a metal or Lampster finish.
 *
 * The card wraps Home Assistant's own tile card, so the layout, actions,
 * features and more-info dialog are exactly the tile card's. It only adds:
 * - a finish drawn behind the tile card, with a raised edge; its pattern
 *   is left out right behind the title and state,
 * - fasteners drawn on top of it, around the card's edge,
 * - the features (such as the brightness slider) on the style, on a flat
 *   patch of it, or in a console: channels pressed into the panel, and
 * - a picture of The Lampster's head in place of the tile card's icon, shown
 *   through the tile card's own "show entity picture" option. The light's
 *   color fills the lens. The picture is built in memory; no files are written.
 *
 * Every tile card option works the same way here. The card's own options
 * are in groups (see options.ts). Finish "none" keeps the tile card's own
 * look from the theme and adds only the head and the fasteners.
 *
 * Views: Collapsed shows the title row, Compact also the features turned on
 * for it, and Expanded every feature. Only an interaction changes the view.
 */
import { html, LitElement, nothing, type TemplateResult } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { styleMap } from "lit/directives/style-map.js";
import {
  amongFeatures, cardActionFrom, CardMemory, iconBadge, iconBadgeStyles, InnerTile, nextView, placeIconBadges, showsConnection,
  type BadgeSurface, type Config, type HassEntity, type HomeAssistant, type IconBadge, type TileCard, type View,
} from "@gizmogoody/card-package";
import { CARD_TYPE, DOMAIN, EDITOR_TYPE } from "../const";
import { resolveColor, rgbOf } from "../lampster/colors";
import { connectionOf, type Connection } from "../lampster/connection";
import { drawStyle, GLOSS, textureFilters, type Look } from "../lampster/drawing";
import { fastenerPositions, fastenerSymbols, parseSpacing } from "../lampster/fasteners";
import { headPicture, lensColor } from "../lampster/head";
import {
  bezelOf, controlRadius, drawnRadius, findDeep, isTemperature, layoutSignature, styleControl, styleMenu, styleScrubber, styleSlider,
  type Area, type Box, type Controls,
} from "./controls";
import { convert, CONVERTED } from "./convert";
import { cardNotice, noticeStyles } from "./notice";
import {
  cardLoadOf, checkConfig, compactNote, connectionBadgeOf, fullWidth, inline, innerTileConfig, INTERACTIONS, lastWideOf, MATCH, PREVIEW_VIEW, settings, viewChanges, type Settings,
} from "./options";
import { cardStyles } from "./styles";
import { textLines } from "./title";

/** What the card draws around the tile card, for its size and its controls' places. */
interface Drawing {
  styled: boolean;
  tone: Look["tone"];
  bg: string;
  texture: string;
  gloss: string;
  channels: Area[];
  /** The menus' areas outside a console. */
  patches: Area[];
  menuColor: string;
  fasteners: string;
}

// The badge at the bottom right of the head
const CONNECTION_BADGES: Record<Connection, IconBadge> = {
  connected: { icon: "mdi:bluetooth", color: "var(--blue-color, #2196f3)", label: "Connected" },
  resting: { icon: "mdi:sleep", color: "var(--secondary-text-color)", label: "Resting" },
  disconnected: { icon: "mdi:bluetooth-off", color: "var(--secondary-text-color)", label: "Not connected" },
};

let instances = 0;

export class LampsterCard extends LitElement {
  static override styles = [cardStyles, noticeStyles, iconBadgeStyles];

  // Keeps the ids inside the drawings unique on the page
  private _prefix = `lc${instances++}`;
  private _config?: Config;
  private _settings?: Settings;
  // Options as v1.0.0 saved them, converted (see convert.ts)
  private _converted = false;
  private _hass?: HomeAssistant;
  private _preview?: boolean;
  private _layout?: string;
  private _view: View = "collapsed";
  private _memory?: CardMemory;
  private _connection?: Connection;
  // Where the last interaction started: one between the features changes no view
  private _tapAt?: { x: number; y: number };
  private _inner = new InnerTile(() => {
    this._tile!.classList.add("tile");
    this.requestUpdate();
    void this._afterTileUpdate();
  });
  private _drawing: Drawing = { styled: false, tone: null, bg: "", texture: "", gloss: "", channels: [], patches: [], menuColor: "", fasteners: "" };

  // The head: its housing's color, and the state object the tile card sees
  private _housing?: string;
  private _pictureKey?: string;
  private _pictureUrl = "";
  private _sourceState?: HassEntity;
  private _innerState?: HassEntity;
  private _lastPicture?: string;

  // Following the tile card's layout
  private _resize = new ResizeObserver(() => this._draw());
  private _mutations = new MutationObserver(() => this._scheduleDraw());
  private _watched = new WeakSet<Element>();
  private _observed = new WeakSet<ShadowRoot>();
  private _texts = new WeakSet<Node>();
  private _drawPending = false;
  private _settling = false;
  private _settleUntil = 0;
  private _signature?: string;

  // The color temperature sliders followed while dragged, and the console's color keys
  private _following = new WeakSet<HTMLElement>();
  private _swatches: HTMLElement[] = [];
  // The loupes of the color controls, shown while the lamp is in a color
  private _colorLoupes: HTMLElement[] = [];

  static getConfigElement(): HTMLElement {
    return document.createElement(EDITOR_TYPE);
  }

  static getStubConfig(hass: HomeAssistant): Config {
    const entities = Object.keys(hass.states).filter((id) => id.startsWith("light."));
    const entity = entities.find((id) => hass.entities?.[id]?.platform === DOMAIN) ?? entities[0] ?? "";
    return { entity, features: [{ type: "light-brightness" }] };
  }

  setConfig(saved: Config): void {
    const config = convert(saved);
    checkConfig(config);
    this._converted = config !== saved;
    if (config.entity !== this._config?.entity) this._connection = undefined;
    this._config = config;
    this._settings = settings(config);
    this._memory = new CardMemory(CARD_TYPE, config.entity);
    this._view = this._viewToLoad();
    this._configureTile();
    if (this._hass) this.hass = this._hass;
    this._draw();
  }

  /** Home Assistant's tile card, once it has loaded. */
  private get _tile(): TileCard | undefined {
    return this._inner.element;
  }

  private _configureTile(): void {
    this._inner.configure(innerTileConfig(this._config!, this._view));
    void this._afterTileUpdate();
    this.requestUpdate();
  }

  /** Redraw once the tile card has rendered, as the drawing follows its controls. */
  private async _afterTileUpdate(): Promise<void> {
    await this.updateComplete;
    await this._tile?.updateComplete;
    this._draw();
  }

  /**
   * The view to load: while the dashboard is edited, as it was left there
   * (Expanded at first); otherwise as it was left in this browser, or as
   * When the card loads says.
   */
  private _viewToLoad(): View {
    const config = this._config!;
    if (this._preview) return PREVIEW_VIEW.get(config.entity) ?? "expanded";
    return this._memory!.load(cardLoadOf(config), viewChanges(config));
  }

  private _pointerDown = (ev: PointerEvent): void => {
    this._tapAt = { x: ev.clientX, y: ev.clientY };
  };

  // One of the card's own actions, from the tile card: a view
  private _interaction = (ev: Event): void => {
    const action = cardActionFrom(ev, INTERACTIONS);
    const view = action && nextView(this._view, action);
    if (!view) return;
    ev.stopPropagation();
    const at = this._tapAt;
    this._tapAt = undefined;
    if (at && amongFeatures(this._tile, at)) return;
    this._view = view;
    if (this._preview) PREVIEW_VIEW.set(this._config!.entity, view);
    else this._memory!.write({ view });
    this._configureTile();
  };

  set hass(hass: HomeAssistant) {
    const lamp = this._config?.entity ?? "";
    const changed = hass.states[lamp] !== this._hass?.states[lamp];
    this._hass = hass;
    this._inner.hass = this._config ? this._innerHass(hass) : hass;
    this._markPressed();
    if (changed) this._markColorLoupes();
    const connection = this._config && connectionOf(hass, this._config.entity, this._connection);
    if (connection !== this._connection) {
      this._connection = connection;
      this.requestUpdate();
    }
  }

  get hass(): HomeAssistant | undefined {
    return this._hass;
  }

  // Dashboard properties the tile card uses
  set preview(value: boolean) {
    const was = !!this._preview;
    this._preview = value;
    this._inner.preview = value;
    if (this._config && was !== !!value) {
      this._view = this._viewToLoad();
      this._configureTile();
    }
  }

  set layout(value: string) {
    this._layout = value;
    this._inner.layout = value;
  }

  getCardSize(): number | Promise<number> {
    const tile = this._tile as (TileCard & { getCardSize?(): number | Promise<number> }) | undefined;
    if (tile?.getCardSize) return tile.getCardSize();
    const config = this._config ? innerTileConfig(this._config, this._view) : {};
    return 1 + (config.vertical ? 1 : 0) + (config.features?.length ?? 0);
  }

  /**
   * The tile card's grid options, with a height that follows the view (rows:
   * auto). A tile card with its features inline takes the section's
   * full width; this one does so in every view.
   */
  getGridOptions(): Config {
    const options: Config = { ...(this._tile?.getGridOptions?.() ?? { columns: 6, min_columns: 6 }), rows: "auto" };
    delete options.min_rows;
    if (this._config && fullWidth(this._config)) options.columns = options.min_columns = 12;
    return options;
  }

  protected override render(): TemplateResult {
    const d = this._drawing;
    const notice = cardNotice(this._preview && this._config ? [this._converted ? CONVERTED : "", compactNote(this._config)] : []);
    this.toggleAttribute("noted", notice !== nothing);
    return html`${notice}
      <div class=${classMap({ frame: true, styled: d.styled })} @ll-custom=${this._interaction}>
        <div class="clip" id="under">
          <div class="layer" id="bg" style=${styleMap({ background: d.bg })}></div>
          <svg class="layer" id="texture" .innerHTML=${d.texture}></svg>
          <div class="layer" id="gloss" style=${styleMap({ background: d.gloss })}></div>
          <div class="layer" id="channels">${d.channels.map((b) => html`<div
            class=${classMap({ channel: true, rail: !!b.slide })}
            style=${styleMap({ left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px`, borderRadius: `${b.radius}px`, ...(b.menu && d.menuColor ? { background: d.menuColor } : {}) })}
          ></div>`)}${d.patches.map((b) => html`<div
            class="patch"
            style=${styleMap({ left: `${b.x}px`, top: `${b.y}px`, width: `${b.w}px`, height: `${b.h}px`, borderRadius: `${b.radius}px`, background: d.menuColor })}
          ></div>`)}</div>
        </div>
        ${this._tile ?? nothing}
        <div class="clip" id="over">
          <div class="layer" id="bevel"></div>
          <svg class="layer" id="fasteners" .innerHTML=${d.fasteners}></svg>
        </div>
        ${this._connectionBadge(d.tone ?? "theme")}
      </div>`;
  }

  /** The Connection badge. Resting is as it should be, so it does not show as not connected. */
  private _connectionBadge(surface: BadgeSurface): TemplateResult | typeof nothing {
    const connection = this._connection;
    if (!this._config || !connection || !showsConnection(connectionBadgeOf(this._config), connection !== "disconnected")) return nothing;
    return iconBadge("connection", CONNECTION_BADGES[connection], surface);
  }

  protected override updated(): void {
    const frame = this._frame;
    if (frame) placeIconBadges(frame, this._tile?.shadowRoot?.querySelector("ha-tile-icon"));
  }

  constructor() {
    super();
    // Heard first, on the way down to the tile card
    this.addEventListener("pointerdown", this._pointerDown, true);
  }

  protected override firstUpdated(): void {
    this._resize.observe(this._frame!);
  }

  private get _frame(): HTMLElement | null {
    return this.renderRoot?.querySelector<HTMLElement>(".frame") ?? null;
  }

  /**
   * The Home Assistant object the tile card sees: the same, except that the
   * light's entity picture is the head. The changed state object is reused
   * until the real one or the picture changes, so the tile card does not
   * redraw on unrelated state changes.
   */
  private _innerHass(hass: HomeAssistant): HomeAssistant {
    const entity = this._config!.entity;
    const stateObj = hass.states[entity];
    if (!stateObj) return hass;
    const picture = this._picture(stateObj);
    if (this._sourceState !== stateObj || this._lastPicture !== picture) {
      this._sourceState = stateObj;
      this._lastPicture = picture;
      this._innerState = { ...stateObj, attributes: { ...stateObj.attributes, entity_picture: picture } };
    }
    return { ...hass, states: { ...hass.states, [entity]: this._innerState! } };
  }

  private _picture(stateObj: HassEntity): string {
    const housing = this._housing ?? "#b4b9be";
    const lens = lensColor(stateObj);
    const key = `${housing}|${lens}`;
    if (this._pictureKey !== key) {
      this._pictureKey = key;
      this._pictureUrl = headPicture(lens, housing);
    }
    return this._pictureUrl;
  }

  /**
   * The color temperature slider tells the light only when it is let go;
   * this sends each new 100 K step while it is dragged too, at most every
   * 200 ms (the last step is always sent), so The Lampster follows along.
   */
  private _followWhileDragged(slider: HTMLElement): void {
    if (!isTemperature(slider) || this._following.has(slider)) return;
    this._following.add(slider);
    let sent: number | undefined, pending: number | undefined, timer: ReturnType<typeof setTimeout> | undefined;
    let last = 0;
    const send = () => {
      timer = undefined;
      if (pending === undefined || pending === sent) return;
      sent = pending;
      last = Date.now();
      this._hass?.callService("light", "turn_on", { entity_id: this._config!.entity, color_temp_kelvin: sent });
    };
    slider.addEventListener("slider-moved", (ev) => {
      const value = (ev as CustomEvent).detail?.value;
      if (value === undefined) {
        // Let go: Home Assistant's own slider sends the final value
        clearTimeout(timer);
        timer = undefined;
        pending = sent = undefined;
        return;
      }
      pending = value;
      timer ??= setTimeout(send, Math.max(0, 200 - (Date.now() - last)));
    });
  }

  /** Console: the color favorite matching the light's current color stays pressed. */
  private _markPressed(): void {
    if (!this._swatches.length) return;
    const stateObj = this._hass?.states[this._config?.entity ?? ""];
    const current = stateObj?.state === "on" ? stateObj.attributes.rgb_color : null;
    for (const swatch of this._swatches) {
      const inner = swatch.shadowRoot?.querySelector("button");
      const color = inner ? rgbOf(getComputedStyle(inner).backgroundColor) : [];
      const match = Array.isArray(current) && color.length === 3 && color.every((v, i) => Math.abs(v - current[i]) <= 6);
      swatch.toggleAttribute("lampster-pressed", match);
    }
  }

  /**
   * The color controls' loupes are away while the lamp is in white: Home
   * Assistant then still gives a color (the white's nearest), but it is not
   * the one chosen. The color temperature's loupe is away in a color the same
   * way. A color chosen on the control shows at once, before the lamp reports.
   */
  private _markColorLoupes(): void {
    const white = this._hass?.states[this._config?.entity ?? ""]?.attributes.color_mode === "color_temp";
    for (const control of this._colorLoupes) {
      control.toggleAttribute("lampster-away", white);
      if (this._following.has(control)) continue;
      this._following.add(control);
      control.addEventListener("value-changed", () => control.removeAttribute("lampster-away"));
    }
  }

  /** Where the tile card's icon and controls are, relative to the card, read from its rendered layout. */
  private _controls(frame: HTMLElement): Controls {
    const root = this._tile?.shadowRoot;
    if (!root) return { icon: [], lines: [], features: [], sliders: [], scrubbers: [], swatches: [], switches: [], menus: [] };
    // Positions in the card's own pixels, even while the card is scaled
    // (the card editor's preview opens with a zoom animation)
    const origin = frame.getBoundingClientRect();
    const scale = origin.width / frame.offsetWidth || 1;
    const box = (el: Element): Box | null => {
      const r = el.getBoundingClientRect();
      return r.width && r.height
        ? { x: (r.left - origin.left) / scale, y: (r.top - origin.top) / scale, w: r.width / scale, h: r.height / scale }
        : null;
    };
    const present = (b: Box | null): b is Box => b !== null;
    // The tile card has up to two groups of features: one beside the name
    // (inline) and one below it
    const groups = [...root.querySelectorAll("hui-card-features")];
    for (const group of groups) {
      if (this._watched.has(group)) continue;
      this._watched.add(group);
      this._resize.observe(group);
    }
    // The areas the features take: each feature, except that each color
    // favorite counts on its own (so the style shows between them); a group
    // whose features cannot be told apart counts as one. An area's corner
    // radius is its control's, so a channel around it follows the same curve.
    const features: Area[] = [];
    const sliders: HTMLElement[] = [];
    const scrubbers: HTMLElement[] = [];
    const swatches: HTMLElement[] = [];
    const switches: HTMLElement[] = [];
    const menus: HTMLElement[] = [];
    for (const group of groups) {
      const parts = [...(group.shadowRoot?.querySelectorAll("hui-card-feature") ?? [])];
      for (const el of parts) {
        const keys = findDeep(el, "ha-favorite-color-button");
        swatches.push(...keys);
        const slide = findDeep(el, "ha-control-switch").length > 0;
        const found = findDeep(el, "ha-control-select-menu");
        menus.push(...found);
        // The feature itself, not its wrapper: a feature next to a divider
        // line is padded to make room for the line
        const inner = [...(el.shadowRoot?.children ?? [])].find((child) => child.tagName !== "STYLE") ?? el;
        for (const area of keys.length ? keys : [inner]) {
          const b = box(area);
          if (b) features.push({ ...b, radius: controlRadius(area, scale), slide, menu: found.length > 0 });
        }
        sliders.push(...findDeep(el, "ha-control-slider"));
        scrubbers.push(...findDeep(el, "ha-control-scrubber"));
        switches.push(...findDeep(el, "ha-control-switch"));
      }
      if (!parts.length) features.push(...[box(group)].filter(present).map((b) => ({ ...b, radius: 12 })));
    }
    // Watch for controls that appear later (a feature's code can load after
    // the card has drawn)
    this._watchAdded(root);
    // The title and state: their text changes in place
    const info = root.querySelector("ha-tile-info");
    const lines = info ? textLines(info, frame) : [];
    this._watchTexts(info);
    for (const group of groups) this._watchAdded(group.shadowRoot, 6);
    return { icon: [...root.querySelectorAll("ha-tile-icon, ha-tile-info")].map(box).filter(present), lines, features, sliders, scrubbers, swatches, switches, menus };
  }

  /**
   * Redraw when elements are added inside a shadow root (and the shadow
   * roots inside it, a few levels deep), such as a feature's control that
   * renders after its code loads. Only additions count, not changes.
   */
  private _watchAdded(root: ShadowRoot | null, depth = 0): void {
    if (!root) return;
    if (!this._observed.has(root)) {
      this._observed.add(root);
      this._mutations.observe(root, { childList: true, subtree: true });
    }
    if (depth > 0) for (const el of root.querySelectorAll("*")) this._watchAdded(el.shadowRoot, depth - 1);
  }

  /** Redraw when a text inside an element changes: the pattern is left out right behind it. */
  private _watchTexts(el: Element | null): void {
    for (const root of el ? [el, el.shadowRoot] : []) {
      if (!root) continue;
      if (!this._texts.has(root)) {
        this._texts.add(root);
        this._mutations.observe(root, { childList: true, characterData: true, subtree: true });
      }
      for (const child of root.querySelectorAll("*")) if (child.shadowRoot) this._watchTexts(child);
    }
  }

  // A timer, not the next screen paint: paints stop when nothing on the page
  // changes (and in background tabs), timers still run
  private _scheduleDraw(): void {
    if (this._drawPending) return;
    this._drawPending = true;
    setTimeout(() => {
      this._drawPending = false;
      this._draw();
    }, 0);
  }

  /**
   * After a draw, keep checking the layout (every 50 ms) for about a second:
   * the tile card can move its features without changing size (fonts
   * loading, the editor preview's opening animation, features that render late).
   */
  private _settle(signature: string): void {
    this._signature = signature;
    this._settleUntil = performance.now() + 1200;
    if (this._settling) return;
    this._settling = true;
    const check = () => {
      const frame = this._frame;
      if (performance.now() > this._settleUntil || !this.isConnected || !frame) {
        this._settling = false;
        return;
      }
      if (layoutSignature(this._controls(frame)) !== this._signature) this._draw();
      setTimeout(check, 50);
    };
    setTimeout(check, 50);
  }

  private _draw(): void {
    const frame = this._frame;
    const settings = this._settings;
    if (!settings || !frame) return;
    const W = frame.clientWidth, H = frame.clientHeight;
    if (!W || !H) return;
    this._clampCorners(frame);
    const p = this._prefix;
    const { finish, head_color: headColor, features_style: chosen, pattern } = settings;
    const paint = finish === "none" ? resolveColor(headColor, this, "#bdbdbd") : resolveColor(settings.paint_color, this, "#1f6f78");
    const look = drawStyle(settings, paint, p, W, H);
    const controls = this._controls(frame);
    this._settle(layoutSignature(controls));

    const featuresStyle = look.theme ? "match" : chosen;
    const inConsole = featuresStyle === "console";
    this._sizeInline(inConsole);
    this._arrangeFeatures();
    const areas = featuresStyle === "match" ? [] : this._areas(controls, inConsole);
    this._styleControls(controls, inConsole, look);
    this._tile?.classList.toggle("light", look.tone === "light");
    this._tile?.classList.toggle("dark", look.tone === "dark");

    // The title and state have the color that reads best on the finish; the
    // features keep its tone
    const info = this._tile?.shadowRoot?.querySelector<HTMLElement>("ha-tile-info");
    for (const [property, value] of [["--primary-text-color", look.title?.text], ["text-shadow", look.title?.shadow]] as const) {
      if (value) info?.style.setProperty(property, value);
      else info?.style.removeProperty(property);
    }

    // The features' areas are kept clear of the texture (rust, wear or splatter)
    let texture = look.svg + this._besideText(look.pattern, controls.lines);
    if (areas.length && texture) {
      const holes = areas.map((b) => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="${b.radius}" fill="black" filter="url(#${p}edgeSoft)"/>`).join("");
      texture = `<defs><mask id="${p}clear"><rect width="100%" height="100%" fill="white"/>${holes}</mask></defs><g mask="url(#${p}clear)">${texture}</g>`;
    }
    this._drawing = {
      styled: !look.theme,
      tone: look.tone,
      bg: look.bg,
      texture: `<defs>${textureFilters(p, pattern)}</defs>${texture}`,
      gloss: look.gloss ? GLOSS : "none",
      channels: inConsole ? areas : [],
      patches: look.menu && !inConsole ? this._areas(controls, false).filter((b) => b.menu) : [],
      menuColor: look.menu?.color ?? "",
      fasteners: this._fasteners(look, frame, inConsole),
    };
    this.requestUpdate();

    // The head's housing follows the style, unless it has a color of its own
    const housing = headColor === MATCH ? look.housing : resolveColor(headColor, this, look.housing);
    if (this._housing !== housing) {
      this._housing = housing;
      if (this._hass) this._inner.hass = this._innerHass(this._hass);
    }
  }

  /** A finish's pattern, left out right behind each line of the title and state, with a soft edge outside the letters. */
  private _besideText(pattern: string | undefined, lines: Box[]): string {
    if (!pattern) return "";
    const p = this._prefix, room = 4;
    const holes = lines.map((b) =>
      `<rect class="text-hole" x="${b.x - room}" y="${b.y - room}" width="${b.w + 2 * room}" height="${b.h + 2 * room}" rx="4" fill="black" filter="url(#${p}textSoft)"/>`).join("");
    return `<defs><mask id="${p}text"><rect width="100%" height="100%" fill="white"/>${holes}</mask></defs><g class="beside-text" mask="url(#${p}text)">${pattern}</g>`;
  }

  /**
   * The features' areas: on a flat patch of the style's base, each as large
   * as its control; in a console, a channel around it, with corners
   * concentric with the control's.
   */
  private _areas(controls: Controls, inConsole: boolean): Area[] {
    const pad = inConsole ? 3 : 0;
    return controls.features.map((b) => {
      // A toggle rides close in its channel, like a magnet on a rail
      const gap = b.slide ? Math.min(pad, 1.5) : pad;
      const w = b.w + 2 * gap, h = b.h + 2 * gap;
      return { x: b.x - gap, y: b.y - gap, w, h, radius: drawnRadius(b.radius + gap, w, h), slide: b.slide, menu: b.menu };
    });
  }

  /**
   * In a console, the controls look physical: a slatted slider bar, a loupe
   * on the color temperature and color controls, color favorites as keys, and the toggle
   * as a slide. This styles parts inside Home Assistant's controls; if that
   * ever fails, they keep their usual look and the card still draws.
   */
  private _styleControls(controls: Controls, inConsole: boolean, look: Look): void {
    try {
      for (const slider of controls.sliders) {
        styleSlider(slider, inConsole, bezelOf(look.metal));
        this._followWhileDragged(slider);
      }
      for (const scrubber of controls.scrubbers) styleScrubber(scrubber, inConsole, bezelOf(look.metal));
      for (const swatch of controls.swatches) styleControl(swatch, "lampster-key", inConsole);
      for (const toggle of controls.switches) styleControl(toggle, "lampster-slide", inConsole);
      for (const menu of controls.menus) styleMenu(menu, look.menu);
      this._swatches = inConsole ? controls.swatches : [];
      this._markPressed();
      this._colorLoupes = [...controls.scrubbers, ...controls.sliders.filter((slider) => slider.getAttribute("mode") === "cursor" && !isTemperature(slider))];
      this._markColorLoupes();
    } catch (err) {
      console.warn("The Lampster card: could not style the controls", err);
    }
  }

  /**
   * The features below the name in two columns, as Home Assistant's own list
   * of features lays them out: it gives a last one alone in its row both
   * columns. The tile card asks for that only with a feature beside the name.
   */
  private _arrangeFeatures(): void {
    const below = this._tile?.shadowRoot?.querySelector<HTMLElement & { columns?: number }>('hui-card-features[slot="features"]');
    if (!below) return;
    const two = inline(this._config!);
    const columns = two ? 2 : 1;
    if (below.columns !== columns) below.columns = columns;
    const items = [...(below.shadowRoot?.querySelectorAll<HTMLElement>("hui-card-feature") ?? [])];
    const half = two && !lastWideOf(this._config!) && items.length % 2 ? items.at(-1) : undefined;
    for (const item of items) {
      item.style.gridColumn = item === half ? "auto" : "";
      if (item === half) item.style.setProperty("--feature-columns", "2");
      else item.style.removeProperty("--feature-columns");
    }
  }

  /**
   * The card's corners: the theme's, but never rounder than half the title
   * row (one row of the tile card), so a theme with very round corners gives
   * every view the corners the collapsed one can show.
   */
  private _clampCorners(frame: HTMLElement): void {
    const row = this._tile && findDeep(this._tile, "ha-tile-container")[0]?.shadowRoot?.querySelector(".content");
    const half = row ? parseFloat(getComputedStyle(row).minHeight) / 2 : NaN;
    frame.style.removeProperty("--ha-card-border-radius");
    if (half && parseFloat(getComputedStyle(frame).borderTopLeftRadius) > half) frame.style.setProperty("--ha-card-border-radius", `${half}px`);
  }

  /**
   * In a console, the feature beside the name has the height of the icon in
   * every view. On a dashboard, Home Assistant makes it higher once there are
   * features below it, and its channel would then reach the fasteners.
   */
  private _sizeInline(inConsole: boolean): void {
    const inline = this._tile?.shadowRoot?.querySelector<HTMLElement>('hui-card-features[slot="features-inline"]');
    if (inConsole) inline?.style.setProperty("--feature-height", "var(--ha-space-9, 36px)");
    else inline?.style.removeProperty("--feature-height");
  }

  /**
   * The fasteners; none is ever left out. They are smaller and closer to the
   * edge on a single row, and in every view of a card with its features
   * inline, where they clear the channels beside the name and below it.
   */
  private _fasteners(look: Look, frame: HTMLElement, inConsole: boolean): string {
    const { type, color: chosen, spacing } = this._settings!.fasteners;
    if (type === "none") return "";
    const p = this._prefix;
    const W = frame.clientWidth, H = frame.clientHeight;
    const { gaps, ends } = parseSpacing(spacing)!;
    const single = H < 80; // a single row
    const small = single || fullWidth(this._config!);
    // A console takes room around the features: move the fasteners outward
    const edge = (small ? 5 : 7) - (inConsole ? 1.5 : 0);
    const size = type === "rivets" ? (small ? 6.5 : 8) : (small ? 7.5 : 9.5);
    const color = chosen === "match" ? look.metal : resolveColor(chosen, this, look.metal);
    const radius = drawnRadius(parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 12, W, H);
    return `<defs>${fastenerSymbols(p)}</defs>` +
      fastenerPositions(gaps, W, H, radius, edge, single && ends)
        .map(([x, y], i) =>
          `<use href="#${p}${type}" color="${color}" x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}"` +
          ` transform="rotate(${type === "rivets" ? 0 : (i * 37) % 90} ${x} ${y})"/>`).join("");
  }
}
