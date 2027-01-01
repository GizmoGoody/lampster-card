// The card's editor, as every GizmoGoody card's: the Lamp field, the tile
// card's options, then The Lampster section with Style, Fasteners,
// Features, Badges and Views
import { css, html, LitElement, nothing, type TemplateResult } from "lit";
import {
  cardLoadField, choiceHelp, connectionBadgeField, createTileEditor, deviceField, editorStyles, featuresStyleField, fieldHelper, fieldLabel, fire, fromForm, groupOf, inCompact, innerSection, memo,
  menuField, productSection, same, setCompact, toForm, type Config, type HomeAssistant, type TileEditor,
} from "@gizmogoody/card-package";
import { DOMAIN, TILE_EDITOR_TYPE } from "../const";
import { convert } from "../card/convert";
import { CARD_LOADS, cardLoadOf, checkConfig, connectionBadgeOf, featuresOf, GROUPS, inline, INTERACTIONS, lastWideOf, MATCH, minimal, OWN_KEYS, PREVIEW_VIEW, settings, tileConfig, titleRowOf, type Settings } from "../card/options";
import { FASTENERS, fastenerPicture, GAPS, parseSpacing } from "../lampster/fasteners";
import { collectionOf, COLLECTIONS, RANDOMIZED } from "../lampster/styles";

const COLLECTION_HELP: Record<string, string> = {
  none: "None (theme): the card follows the theme, with the head and the fasteners.",
  metal: "Metal: aluminum, rusted steel, or paint in any color.",
  army: "Lampster Army: worn paint with a stenciled star.",
  artsy: "Lampster Artsy: paint splatter.",
  color: "Lampster Color: glossy paint.",
};
const METAL_HELP: Record<string, string> = {
  polished: "Polished aluminum: bright metal with reflections.",
  brushed: "Brushed aluminum: matte metal with one soft sheen.",
  rusted: "Rusted steel: gray metal with patches of rust.",
  painted: "Painted: glossy paint in the paint color below.",
};
const COLORS = "Choose a theme color, or type a CSS color such as #1f6f78.";

/** A collection's finishes, and the help of the one chosen. */
function finishField(finish: string): Config {
  const { finishes } = COLLECTIONS.find((c) => c.id === collectionOf(finish))!;
  const label = finishes.find(([id]) => id === finish)![1];
  return menuField({
    name: "finish", label: "Finish", choices: finishes, chosen: finish, lead: "The metal or paint drawn behind the card.",
    help: { [finish]: METAL_HELP[finish] ?? `${label}: the Lampster of that name.` },
  });
}

/** A color: the finish's own (where there is one to match), a theme color or any CSS color. */
const colorField = (name: string, label: string, lead: string, chosen: string, match?: string): Config => ({
  name, label,
  helper: choiceHelp(lead, chosen === MATCH ? MATCH : "color", { match: match ?? "", color: COLORS }),
  selector: { ui_color: match ? { extra_options: [{ value: MATCH, label: "Match style" }] } : {} },
});

function styleSchema({ finish, paint_color, head_color }: Settings): Config[] {
  const collection = collectionOf(finish);
  return [
    menuField({
      name: "collection", label: "Collection", choices: COLLECTIONS.map((c) => [c.id, c.name] as const), chosen: collection,
      lead: "The finishes to choose from.", help: COLLECTION_HELP,
    }),
    ...(finish === "none" ? [] : [finishField(finish)]),
    ...(finish === "painted" ? [colorField("paint_color", "Paint color", "The paint on the card.", paint_color)] : []),
    colorField("head_color", "Head color", "The color of The Lampster's head.", head_color, finish === "none" ? undefined : "Match style: the finish's color."),
  ];
}

function fastenerSchema({ finish, fasteners: { color, spacing } }: Settings): Config[] {
  const { gaps } = parseSpacing(spacing)!;
  const chosen = String(gaps);
  return [
    menuField({
      name: "spacing", label: "Fastener spacing", choices: GAPS, chosen,
      lead: "How close together the fasteners are.",
      help: { [chosen]: gaps ? `${GAPS.find(([n]) => n === gaps)![1]}: each long edge is divided into ${gaps} equal gaps.` : "Corners: one fastener in each corner." },
    }),
    colorField("color", "Fastener color", "The color of the fasteners.", color, finish === "none" ? "Match style: the head's color." : "Match style: the finish's metal or paint."),
  ];
}

function featuresSchema({ finish, features_style }: Settings, twoColumns: boolean): Config[] {
  return [
    ...(twoColumns ? [{
      name: "title_row", label: "Features in title row",
      helper: "On: the first feature sits beside the title, also in the collapsed view. The compact view uses the first feature turned on for it. Off: the title row shows only the title, and every feature sits below it in two columns.",
      selector: { boolean: {} },
    }, {
      name: "last_full_width", label: "Last feature full width",
      helper: "The features sit below the title in two columns. When the last one ends up alone in its row, it stretches across both columns instead of leaving the other empty.",
      selector: { boolean: {} },
    }] : []),
    ...(finish === "none" ? [] : [featuresStyleField(features_style, "finish")]),
  ];
}

/** A feature's name, as the tile card's editor shows it in its list of features. */
function featureName(hass: HomeAssistant, type: string): string {
  const custom = window.customCardFeatures?.find((feature) => `custom:${feature.type}` === type);
  const localize = hass.localize as ((key: string) => string) | undefined;
  return (custom?.name as string | undefined) || localize?.(`ui.panel.lovelace.editor.features.types.${type}.label`) || type;
}

const isLamp = (hass: HomeAssistant | undefined, id: string): boolean => id.startsWith("light.") && hass?.entities?.[id]?.platform === DOMAIN;

export class LampsterCardEditor extends LitElement {
  static override styles = [editorStyles, css`
    ha-form { display: block; }
    .label { color: var(--primary-text-color); margin-bottom: 8px; }
    .hint { margin: 8px 0 0; color: var(--secondary-text-color); font-size: var(--ha-font-size-s, 12px); }
    .choices { display: flex; gap: 8px; flex-wrap: wrap; }
    .choices button {
      width: 56px; height: 56px; padding: 0; display: grid; place-items: center; cursor: pointer;
      background: var(--card-background-color, transparent);
      border: 1px solid var(--outline-color, var(--divider-color)); border-radius: var(--ha-border-radius-md, 8px);
    }
    .choices button[aria-checked="true"] {
      border: 2px solid var(--primary-color);
      background: color-mix(in srgb, var(--primary-color) 12%, transparent);
    }
    .choices button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
    .choices img { width: 36px; height: 36px; pointer-events: none; }
  `];

  private _hass?: HomeAssistant;
  private _lovelace?: unknown;
  private _config?: Config;
  private _tileEditor?: TileEditor;
  private _tileError?: string;
  private _loading?: Promise<void>;

  constructor() {
    super();
    // A new editor: its preview starts expanded
    PREVIEW_VIEW.clear();
  }

  set hass(hass: HomeAssistant) {
    this._hass = hass;
    if (this._tileEditor) this._tileEditor.hass = hass;
    this.requestUpdate();
  }

  get hass(): HomeAssistant | undefined {
    return this._hass;
  }

  set lovelace(lovelace: unknown) {
    this._lovelace = lovelace;
    if (this._tileEditor) this._tileEditor.lovelace = lovelace;
  }

  get lovelace(): unknown {
    return this._lovelace;
  }

  /**
   * Called with every change, including edits in the YAML editor. Settings
   * the card cannot use are not repaired: they are refused (this throws), so
   * Home Assistant shows the error with the code editor. Options that are
   * not the card's go to the tile card's editor, which refuses the ones it
   * does not know.
   */
  setConfig(saved: Config): void {
    const config = convert(saved);
    checkConfig(config);
    const next = minimal(config);
    this._tileEditor?.setConfig(tileConfig(next));
    this._config = next;
    void this._showTileOptions();
    // Options from v1.0.0 are moved to their groups, and those at their defaults left out, for the next Save
    if (!same(next, saved)) fire(this, "config-changed", { config: next });
    this.requestUpdate();
  }

  private async _showTileOptions(): Promise<void> {
    if (!this._tileEditor) await (this._loading ??= this._loadTileEditor());
    try {
      this._tileEditor!.setConfig(tileConfig(this._config!));
      this._tileError = undefined;
    } catch (err) {
      // Only possible the first time (later, setConfig refuses it at once):
      // show the tile card's message; the code editor fixes the YAML
      this._tileError = `The tile card's options cannot be shown: ${(err as Error).message}`;
    }
    this.requestUpdate();
  }

  private async _loadTileEditor(): Promise<void> {
    const editor = await createTileEditor({ type: TILE_EDITOR_TYPE, entity: this._config!.entity, interactions: INTERACTIONS });
    editor.addEventListener("config-changed", (ev) => {
      // The tile card's options changed: keep the card's own and pass the whole card on
      ev.stopPropagation();
      const config = this._config!;
      const own = Object.fromEntries(OWN_KEYS.filter((k) => k in config).map((k) => [k, config[k]]));
      const next: Config = { ...(ev as CustomEvent).detail.config, ...own, type: config.type };
      delete next.show_entity_picture; // always on: the head is shown there
      this._save(next);
    });
    if (this._hass) editor.hass = this._hass;
    if (this._lovelace) editor.lovelace = this._lovelace;
    this._tileEditor = editor;
  }

  private _save(config: Config): void {
    this._config = minimal(config);
    fire(this, "config-changed", { config: this._config });
    this.requestUpdate();
  }

  /** Save changes to one of the card's groups. */
  private _saveGroup(group: string, changes: Config): void {
    this._save({ ...this._config, [group]: { ...groupOf(this._config, group), ...changes } });
  }

  protected override render(): TemplateResult | typeof nothing {
    const config = this._config, hass = this._hass;
    if (!config || !hass) return nothing;
    const s = settings(config);
    const what = RANDOMIZED(s.finish);
    const connection = connectionBadgeOf(config);
    const features = featuresSchema(s, inline(config)), titleRow = titleRowOf(config);
    return html`
      ${deviceField({
        hass, label: "Lamp", entity: config.entity,
        filter: { integration: DOMAIN, entity: [{ integration: DOMAIN, domain: "light" }] },
        entityOf: (device) => Object.values(this._hass?.entities ?? {}).find((e) => e.device_id === device && isLamp(this._hass, e.entity_id))?.entity_id,
        picked: (entity) => this._save({ ...this._config, entity }),
      })}
      ${this._tileError ? html`<ha-alert alert-type="error">${this._tileError}</ha-alert>` : nothing}
      ${this._tileEditor ?? nothing}
      ${productSection(hass, DOMAIN, "The Lampster", html`
        ${innerSection("Style", html`
          ${this._form("style", styleSchema(s), { collection: collectionOf(s.finish), finish: s.finish, paint_color: s.paint_color, head_color: s.head_color }, this._styleChanged)}
          ${what ? html`<div><ha-button id="randomize" @click=${this._randomize}>Randomize ${what}</ha-button></div>` : nothing}`)}
        ${innerSection("Fasteners", html`
          <div>
            <div class="label" id="fastenersLabel">Fastener type</div>
            <div class="choices" id="fastenerChoices" role="radiogroup" aria-labelledby="fastenersLabel" aria-describedby="fastenersHelp" @keydown=${this._fastenerKey}>
              ${FASTENERS.map(([value, label]) => html`
                <button type="button" role="radio" title=${label} aria-label=${label} data-value=${value}
                  aria-checked=${value === s.fasteners.type} tabindex=${value === s.fasteners.type ? 0 : -1}
                  @click=${() => this._saveGroup("fasteners", { type: value })}
                ><img alt="" src=${fastenerPicture(value)}></button>`)}
            </div>
            <p class="hint" id="fastenersHelp">${choiceHelp("What is drawn around the card's edge.", s.fasteners.type, {
              rivets: "Rivets: round heads.", phillips: "Phillips: screws with a cross.", hex: "Hex: bolts with six sides.",
              socket: "Socket: screws with a six-sided hole.", none: "None: no fasteners.",
            })}</p>
          </div>
          ${s.fasteners.type === "none" ? nothing
            : this._form("fasteners", fastenerSchema(s), { spacing: String(parseSpacing(s.fasteners.spacing)!.gaps), color: s.fasteners.color }, this._fastenersChanged)}`)}
        ${features.length ? innerSection("Features", this._form("features", features, { title_row: titleRow, last_full_width: lastWideOf(config), style: s.features_style }, (changes) => this._saveGroup("features_options", changes))) : nothing}
        ${innerSection("Badges", this._form("badges", [connectionBadgeField(connection, "lamp", {
          true: "Show: Connected, Resting (the lamp is off, and Home Assistant let go of the connection) or Not connected.",
          disconnected: "Show only when not connected: only while the lamp cannot be reached.",
        })], toForm({ connection }, GROUPS.badges), (changes) => this._saveGroup("badges", fromForm(changes, GROUPS.badges))))}
        ${innerSection("Views", html`
          ${this._form("views", [cardLoadField(cardLoadOf(config), CARD_LOADS, titleRow ? { collapsed: "Collapsed: shows the title row, with the first feature beside the title." } : {})], { card_load: cardLoadOf(config) }, (changes) => this._saveGroup("views", changes))}
          ${this._compactSwitches(hass, featuresOf(config))}`)}
      `)}`;
  }

  /**
   * Show in the compact view: a switch for each feature. They are here
   * because the features are Home Assistant's own, and so are their settings.
   */
  private _compactSwitches(hass: HomeAssistant, features: Config[]): TemplateResult | typeof nothing {
    if (!features.length) return nothing;
    const schema = features.map((feature, i) => ({ name: String(i), label: featureName(hass, String(feature?.type)), selector: { boolean: {} } }));
    const data = Object.fromEntries(features.map((feature, i) => [String(i), inCompact(feature)]));
    return html`<div role="group" aria-labelledby="compactLabel" aria-describedby="compactHelp">
      <div class="label" id="compactLabel">Show in the compact view</div>
      <p class="hint" id="compactHelp">On: the feature also shows in the compact view. Off: only in the expanded view.</p>
      ${this._form("compact", schema, data, (changes) => this._save({
        ...this._config, features: features.map((feature, i) => (String(i) in changes ? setCompact(feature, changes[i] === true) : feature)),
      }))}
    </div>`;
  }

  /** A form, whose changed values alone go to changed: those shown can be defaults, which depend on the finish. */
  private _form(id: string, schema: Config[], data: Config, changed: (changes: Config) => void): TemplateResult {
    return html`<ha-form id=${id} .hass=${this._hass} .schema=${memo(schema)} .data=${data}
      .computeLabel=${fieldLabel} .computeHelper=${fieldHelper}
      @value-changed=${(ev: CustomEvent) => {
        ev.stopPropagation();
        const changes = Object.fromEntries(Object.entries(ev.detail.value).filter(([name, value]) => !same(value, data[name])));
        if (Object.keys(changes).length) changed(changes);
      }}></ha-form>`;
  }

  private _styleChanged = ({ collection, ...changes }: Config): void => {
    // A new collection starts on its first finish
    if (collection) changes.finish = COLLECTIONS.find((c) => c.id === collection)!.finishes[0][0];
    this._saveGroup("style", changes);
  };

  private _fastenersChanged = (changes: Config): void => {
    if (changes.spacing !== undefined) {
      // The spacing shows without the E that YAML can give it (one fastener at each end of a single row), and keeps it
      const { ends } = parseSpacing(settings(this._config!).fasteners.spacing)!;
      changes.spacing = parseSpacing(`${changes.spacing}${ends ? "E" : ""}`)!.value;
    }
    this._saveGroup("fasteners", changes);
  };

  private _randomize = (): void => this._saveGroup("style", { pattern: 1 + Math.floor(Math.random() * 99999) });

  /** Arrow keys move between the fastener pictures, like radio buttons. */
  private _fastenerKey = async (ev: KeyboardEvent): Promise<void> => {
    const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[ev.key];
    if (!step) return;
    ev.preventDefault();
    const index = FASTENERS.findIndex(([value]) => value === settings(this._config!).fasteners.type);
    const [value] = FASTENERS[(index + step + FASTENERS.length) % FASTENERS.length];
    this._saveGroup("fasteners", { type: value });
    await this.updateComplete;
    this.renderRoot.querySelector<HTMLElement>(`#fastenerChoices [data-value="${value}"]`)?.focus();
  };
}
