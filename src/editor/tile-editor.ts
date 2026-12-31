// Home Assistant's tile card editor, without the options this card sets itself
import { TILE_EDITOR_TYPE } from "../const";

interface SchemaItem {
  name?: string;
  schema?: SchemaItem[];
}

// Tile card options this card sets itself, so they are left out of its editor
const HIDDEN_TILE_OPTIONS = ["icon", "show_entity_picture"];

function hideOptions(schema: SchemaItem[]): SchemaItem[] {
  return schema
    .filter((item) => !HIDDEN_TILE_OPTIONS.includes(item.name ?? ""))
    .map((item) => (Array.isArray(item.schema) ? { ...item, schema: hideOptions(item.schema) } : item));
}

/**
 * The tile card's editor, with the options above left out. It is the tile
 * card's own editor class, so it keeps every future change to it. It
 * filters the editor's form layout; if a Home Assistant update renames
 * that layout, the editor still works and simply shows those options again.
 */
export function tileEditorType(): string | null {
  if (customElements.get(TILE_EDITOR_TYPE)) return TILE_EDITOR_TYPE;
  const Base = customElements.get("hui-tile-card-editor") as (new () => HTMLElement & { _schema?: unknown }) | undefined;
  if (!Base) return null;
  customElements.define(TILE_EDITOR_TYPE, class extends Base {
    constructor() {
      super();
      const original = this._schema;
      if (typeof original !== "function") return;
      let lastIn: unknown, lastOut: unknown;
      this._schema = (...args: unknown[]) => {
        const schema = original.apply(this, args);
        if (schema !== lastIn) {
          lastIn = schema;
          lastOut = Array.isArray(schema) ? hideOptions(schema) : schema;
        }
        return lastOut;
      };
    }
  });
  return TILE_EDITOR_TYPE;
}
