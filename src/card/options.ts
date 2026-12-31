// The card's options: what it accepts, their defaults, and what the editor saves
import type { Config } from "../ha";
import { DEFAULT_PATTERN } from "../lampster/drawing";
import { FASTENERS, GAPS, parseSpacing } from "../lampster/fasteners";
import { RANDOMIZED, STYLES, type Choice } from "../lampster/styles";

/** The settings as the card uses them, defaults filled in. */
export interface Settings extends Config {
  style: string;
  paint_color?: string;
  head_color: string;
  pattern?: number;
  features_style: string;
  fasteners: { type: string; color: string; spacing: number | string };
}

// "match" is written out and labeled "Match style" wherever it is offered
export const MATCH: Choice = ["match", "Match style"];
export const FEATURES_STYLES: Choice[] = [MATCH, ["flat", "Flat"], ["console", "Console"]];

const DEFAULTS = {
  style: "polished",
  features_style: "match",
};
// paint_color: Painted's paint (the panel, and the head unless head_color
// says otherwise). head_color: "match" (the head takes the style's color) or
// any color; None has no style color to match, so it needs a color.
const DEFAULT_PAINT = "teal";
const DEFAULT_HEAD: Record<string, string> = { none: "light-grey" };
const defaultHead = (style: string): string => DEFAULT_HEAD[style] ?? MATCH[0];
const FASTENER_DEFAULTS = { type: "rivets", color: "match", spacing: 4 };
// The card's own options; everything else belongs to the tile card
export const OWN_KEYS = ["style", "paint_color", "head_color", "pattern", "features_style", "fasteners"];

export function validate(config: Config): Settings {
  if (!config.entity) throw new Error("Specify an entity");
  const c = { ...DEFAULTS, ...config } as Settings;
  if (!STYLES[c.style]) throw new Error(`Unknown style: ${c.style}`);
  if (c.style === "painted") c.paint_color ??= DEFAULT_PAINT;
  c.head_color ??= defaultHead(c.style);
  if (c.style === "none" && c.head_color === MATCH[0]) {
    throw new Error("head_color cannot be match with style none (there is no style color to match); choose a color");
  }
  if (!FEATURES_STYLES.some(([id]) => id === c.features_style)) {
    throw new Error(`features_style must be one of ${FEATURES_STYLES.map(([id]) => id).join(", ")}`);
  }
  const fasteners = config.fasteners ?? {};
  if (typeof fasteners !== "object" || Array.isArray(fasteners)) {
    throw new Error("fasteners must be a group of options: type, color and spacing (such as type: rivets)");
  }
  c.fasteners = { ...FASTENER_DEFAULTS, ...fasteners };
  if (!FASTENERS.some(([id]) => id === c.fasteners.type)) {
    throw new Error(`fasteners type must be one of ${FASTENERS.map(([id]) => id).join(", ")}`);
  }
  const spacing = parseSpacing(c.fasteners.spacing);
  if (!spacing) {
    throw new Error(`fasteners spacing must be one of ${GAPS.map(([n]) => n).join(", ")}, optionally followed by E (such as 4E)`);
  }
  c.fasteners.spacing = spacing.value;
  if (c.pattern !== undefined) c.pattern = Math.abs(Math.round(Number(c.pattern))) || DEFAULT_PATTERN;
  return c;
}

// The tile card's part of the configuration
export function tileConfig(config: Config): Config {
  const tile: Config = { ...config, type: "tile", show_entity_picture: true };
  for (const key of OWN_KEYS) delete tile[key];
  return tile;
}

/**
 * The configuration as the editor saves it, from settings the card accepts:
 * every option the chosen style uses written out, defaults included (so
 * "match" appears in the YAML), and the options it does not use removed:
 * - paint_color only for Painted,
 * - head_color for every style ("match" is not offered with None, so
 *   switching to None from "match" starts None's head at its default color),
 * - pattern only for styles with something to randomize,
 * - features_style for every style but None,
 * - fasteners color and spacing unless the type is none.
 */
export function explicit(config: Config): Config {
  const c: Config = { ...config };
  const style = c.style ?? DEFAULTS.style;
  c.style = style;
  if (style === "painted") c.paint_color ??= DEFAULT_PAINT;
  else delete c.paint_color;
  if (style === "none" && c.head_color === MATCH[0]) delete c.head_color;
  c.head_color ??= defaultHead(style);
  if (!RANDOMIZED(style)) delete c.pattern;
  if (style === "none") delete c.features_style;
  else c.features_style ??= DEFAULTS.features_style;
  const given = c.fasteners ?? {};
  const type = given.type ?? FASTENER_DEFAULTS.type;
  c.fasteners = type === "none"
    ? { type }
    : { type, color: given.color ?? FASTENER_DEFAULTS.color, spacing: given.spacing ?? FASTENER_DEFAULTS.spacing };
  return c;
}

// The settings as the card reads them, checked the same way (the entity is
// chosen in the tile card's part of the editor, so it may still be missing)
export const settings = (config: Config): Settings => validate({ ...config, entity: config.entity || "-" });
