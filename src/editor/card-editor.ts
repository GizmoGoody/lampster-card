// The card's editor: the tile card's own editor, plus a panel for the style
import { html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import type { Config, HomeAssistant, TileEditor } from "../ha";
import { explicit, FEATURES_STYLES, MATCH, OWN_KEYS, settings, tileConfig } from "../card/options";
import { FASTENERS, fastenerPicture, GAPS, parseSpacing } from "../lampster/fasteners";
import { ICON } from "../lampster/head";
import { collectionOf, COLLECTIONS, RANDOMIZED, type Choice } from "../lampster/styles";
import { editorStyles } from "./styles";
import { tileEditorType } from "./tile-editor";

const LABELS: Record<string, string> = {
  collection: "Collection",
  style: "Style",
  paint_color: "Paint color",
  head_color: "Head color",
  // The fastener fields; they are saved under fasteners as color and spacing
  fastener_color: "Fastener color",
  fastener_spacing: "Fastener spacing",
  features_style: "Features style",
};

interface Field {
  name: string;
  label?: string;
  type?: string;
  selector?: Record<string, unknown>;
  schema?: Field[];
}

const computeLabel = (field: Field): string => field.label ?? LABELS[field.name] ?? field.name;

const select = (options: Choice<string | number>[]) => ({
  select: { mode: "dropdown", options: options.map(([value, label]) => ({ value: String(value), label })) },
});
const grid = (...schema: Field[]): Field => ({ type: "grid", name: "", schema });
const matchOption = { extra_options: [{ value: MATCH[0], label: MATCH[1] }] };

export class LampsterCardEditor extends LitElement {
  static override styles = editorStyles;
  static override properties = {
    hass: { attribute: false },
    lovelace: { attribute: false },
    _config: { state: true },
    _collection: { state: true },
    _tileEditor: { state: true },
    _tileError: { state: true },
  };

  declare hass?: HomeAssistant;
  declare lovelace?: unknown;
  private declare _config?: Config;
  // A collection just chosen, until the configuration has one of its styles
  private declare _collection?: string;
  private declare _tileEditor?: TileEditor;
  private declare _tileError?: string;
  private _loading?: Promise<void>;
  // The forms' fields and values, made anew only when the settings change
  private _look: Field[] = [];
  private _controls: Field[] = [];
  private _fasteners: Field[] = [];
  private _data: Config = {};

  /**
   * Called with every change, including edits in the YAML editor. Settings
   * the card cannot use are not repaired: they are refused (this throws), so
   * Home Assistant shows the error with the code editor. Options that are
   * not the card's go to the tile card's editor, which refuses the ones it
   * does not know.
   */
  setConfig(config: Config): void {
    settings(config);
    this._tileEditor?.setConfig(tileConfig(config));
    this._config = explicit(config);
    this._collection = undefined;
    this._setTileEditorConfig();
    // Options left out (defaults included) are written out, so the YAML
    // always shows what the card uses
    if (JSON.stringify(this._config) !== JSON.stringify(config)) this._fire();
  }

  private async _setTileEditorConfig(): Promise<void> {
    if (!this._tileEditor) await (this._loading ??= this._loadTileEditor());
    try {
      this._tileEditor!.setConfig(tileConfig(this._config!));
      this._tileError = undefined;
    } catch (err) {
      // Only possible the first time (later, setConfig refuses it at once):
      // show the tile card's message; the code editor fixes the YAML
      this._tileError = `The tile card's options cannot be shown: ${(err as Error).message}`;
    }
  }

  private async _loadTileEditor(): Promise<void> {
    const helpers = await window.loadCardHelpers!();
    helpers.createCardElement({ type: "tile", entity: this._config!.entity });
    await customElements.whenDefined("hui-tile-card");
    const original = await (customElements.get("hui-tile-card") as any).getConfigElement();
    const type = tileEditorType();
    const editor = (type ? document.createElement(type) : original) as TileEditor;
    editor.addEventListener("config-changed", (ev) => {
      // The tile card's options changed: keep ours and pass the whole card on
      ev.stopPropagation();
      const own = Object.fromEntries(OWN_KEYS.filter((k) => k in this._config!).map((k) => [k, this._config![k]]));
      const next: Config = { ...(ev as CustomEvent).detail.config, ...own, type: this._config!.type };
      delete next.show_entity_picture; // always on: the head is shown there
      this._config = next;
      this._fire();
    });
    editor.hass = this.hass;
    if (this.lovelace) editor.lovelace = this.lovelace;
    this._tileEditor = editor;
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (this._tileEditor) {
      if (changed.has("hass")) this._tileEditor.hass = this.hass;
      if (changed.has("lovelace")) this._tileEditor.lovelace = this.lovelace;
    }
    if (this._config && (changed.has("_config") || changed.has("_collection"))) this._makeForms(this._config);
  }

  private _makeForms(config: Config): void {
    const c = settings(config);
    const collection = COLLECTIONS.find((g) => g.id === (this._collection ?? collectionOf(c.style)))!;
    const none = c.style === "none";
    const collectionField = { name: "collection", selector: select(COLLECTIONS.map((g) => [g.id, g.name])) };
    // The head: "Match style" for every style but None, which has no style color
    const headField = { name: "head_color", selector: { ui_color: none ? {} : matchOption } };
    this._look = none
      // The theme's own tile: only the head's color to choose
      ? [grid(collectionField, headField)]
      : [
        grid(collectionField, { name: "style", selector: select(collection.styles) }),
        c.style === "painted" ? grid({ name: "paint_color", selector: { ui_color: {} } }, headField) : headField,
      ];
    this._controls = [{ name: "features_style", selector: select(FEATURES_STYLES) }];
    this._fasteners = c.fasteners.type === "none" ? [] : [grid(
      { name: "fastener_spacing", selector: select(GAPS) },
      { name: "fastener_color", selector: { ui_color: matchOption } },
    )];
    this._data = {
      ...c, collection: collection.id,
      fastener_color: c.fasteners.color, fastener_spacing: String(parseSpacing(c.fasteners.spacing)!.gaps),
    };
  }

  protected override render(): TemplateResult | typeof nothing {
    if (!this._config) return nothing;
    const c = settings(this._config);
    // Every style but Brushed Aluminum has something to randomize
    const what = RANDOMIZED(c.style);
    return html`
      ${this._tileError ? html`<ha-alert alert-type="error">${this._tileError}</ha-alert>` : nothing}
      ${this._tileEditor ?? nothing}
      <ha-expansion-panel outlined expanded>
        <ha-svg-icon slot="leading-icon" .path=${ICON}></ha-svg-icon>
        <div slot="header" role="heading" aria-level="3">The Lampster Style</div>
        <div class="content">
          ${this._form("look", this._look)}
          ${c.style === "none" ? nothing : html`
            <div class="row" id="row">
              <ha-button id="randomize" .disabled=${!what} @click=${this._randomize}>${what ? `Randomize ${what}` : "Nothing to randomize"}</ha-button>
              ${this._form("controls", this._controls)}
            </div>`}
          <div class="label" id="fastenersLabel">Fasteners</div>
          <div class="choices" id="fastenerChoices" role="radiogroup" aria-labelledby="fastenersLabel" @keydown=${this._fastenerKey}>
            ${FASTENERS.map(([value, label]) => html`
              <button type="button" role="radio" title=${label} aria-label=${label} data-value=${value}
                aria-checked=${value === c.fasteners.type} tabindex=${value === c.fasteners.type ? 0 : -1}
                @click=${() => this._updateFasteners({ type: value })}
              ><img alt="" src=${fastenerPicture(value)}></button>`)}
          </div>
          ${this._form("fasteners", this._fasteners)}
        </div>
      </ha-expansion-panel>`;
  }

  private _form(id: string, schema: Field[]): TemplateResult {
    return html`<ha-form id=${id} .hass=${this.hass} .schema=${schema} .data=${this._data}
      .computeLabel=${computeLabel} @value-changed=${this._formChanged}></ha-form>`;
  }

  private _randomize(): void {
    this._update({ pattern: 1 + Math.floor(Math.random() * 99999) });
  }

  /** Arrow keys move between the fastener pictures, like radio buttons. */
  private async _fastenerKey(ev: KeyboardEvent): Promise<void> {
    const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[ev.key];
    if (!step) return;
    ev.preventDefault();
    const index = FASTENERS.findIndex(([value]) => value === settings(this._config!).fasteners.type);
    const [value] = FASTENERS[(index + step + FASTENERS.length) % FASTENERS.length];
    this._updateFasteners({ type: value });
    await this.updateComplete;
    this.renderRoot.querySelector<HTMLElement>(`#fastenerChoices [data-value="${value}"]`)?.focus();
  }

  private _formChanged(ev: CustomEvent): void {
    ev.stopPropagation();
    const value = ev.detail.value;
    const c = settings(this._config!);
    if (value.collection !== collectionOf(c.style) && value.style === c.style) {
      // A new collection: start on its first style
      this._collection = value.collection;
      this._update({ style: COLLECTIONS.find((g) => g.id === value.collection)!.styles[0][0] });
      return;
    }
    this._collection = undefined;
    const changes: Config = {};
    for (const key of ["style", "paint_color", "head_color", "features_style"]) {
      if (key in value && JSON.stringify(value[key]) !== JSON.stringify(c[key])) changes[key] = value[key];
    }
    // The fastener fields go into the fasteners group; the spacing keeps an
    // E set in the YAML (ends on single-row cards)
    const fasteners: Config = {};
    if ("fastener_color" in value && value.fastener_color !== c.fasteners.color) fasteners.color = value.fastener_color;
    const spacing = parseSpacing(c.fasteners.spacing)!;
    if ("fastener_spacing" in value && value.fastener_spacing !== String(spacing.gaps)) {
      fasteners.spacing = parseSpacing(`${value.fastener_spacing}${spacing.ends ? "E" : ""}`)?.value;
    }
    if (Object.keys(fasteners).length) changes.fasteners = { ...this._config!.fasteners, ...fasteners };
    if (Object.keys(changes).length) this._update(changes);
  }

  private _updateFasteners(changes: Config): void {
    this._update({ fasteners: { ...this._config!.fasteners, ...changes } });
  }

  private _update(changes: Config): void {
    this._config = explicit({ ...this._config, ...changes });
    this._fire();
  }

  private _fire(): void {
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
  }
}
