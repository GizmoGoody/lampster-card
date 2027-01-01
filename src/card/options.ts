// The card's own options: their checks, their defaults, and the
// configuration as the editor saves it. Without a page to work on (a color
// is only read on one), so the unit tests can check them.
import {
  cardActionOf, checkGroup, checkInteractions, checkOptions, connectionBadgeOption, doesAny, featuresIn, featuresStyleOption, groupOf, inCompact,
  INTERACTIONS as INTERACTION_KEYS, isGroup, minimalInteractions, minimalOptions, minimalTile, optionsOf, setCompact, VIEW_ACTIONS, VIEW_DEFAULTS, withCardActions,
  type Config, type Interactions, type OptionGroup, type OptionGroups, type View,
} from "@gizmogoody/card-package";
import { isColor } from "../lampster/colors";
import { DEFAULT_PATTERN } from "../lampster/drawing";
import { FASTENERS, SPACINGS } from "../lampster/fasteners";
import { FINISHES, RANDOMIZED } from "../lampster/styles";

/** The views the card can load in, with their labels. */
export const CARD_LOADS: [View, string][] = [["collapsed", "Collapsed"], ["compact", "Compact"], ["expanded", "Expanded"]];

/** The settings as the card uses them, defaults filled in. */
export interface Settings {
  finish: string;
  paint_color: string;
  head_color: string;
  pattern?: number;
  features_style: string;
  fasteners: { type: string; color: string; spacing: number | string };
}

/** The value of a color that follows the finish. */
export const MATCH = "match";
const DEFAULT_FINISH = "polished";
const DEFAULT_FASTENERS = "rivets";

const finishIn = (c: Config): string => groupOf(c, "style").finish ?? DEFAULT_FINISH;
const TILE_DEFAULTS: Config = { features_position: "inline" };
/** Whether the card arranges the features in two columns at the section's full width; a vertical tile card has its own layout. */
export const inline = (c: Config): boolean => (c.features_position ?? TILE_DEFAULTS.features_position) === "inline" && !c.vertical;
const fastened = (c: Config): boolean => (groupOf(c, "fasteners").type ?? DEFAULT_FASTENERS) !== "none";

/**
 * The card's options in groups, described once: their values, their
 * defaults, and when they do anything. The colors are checked below.
 */
export const GROUPS: OptionGroups = {
  style: {
    finish: { choices: FINISHES, default: DEFAULT_FINISH },
    // The panel's paint, and the head's unless it has a color of its own
    paint_color: { default: "teal", needs: (c) => finishIn(c) === "painted" },
    // None has no finish for the head to match
    head_color: { default: (c: Config) => (finishIn(c) === "none" ? "light-grey" : MATCH) },
    // No default: without a pattern, a finish has a look that no number gives
    pattern: { type: "number", needs: (c) => !!RANDOMIZED(finishIn(c)) },
  },
  fasteners: {
    type: { choices: FASTENERS, default: DEFAULT_FASTENERS },
    color: { default: MATCH, needs: fastened },
    spacing: { choices: SPACINGS, default: 4, needs: fastened },
  },
  features_options: {
    title_row: { type: "boolean", default: false, needs: inline },
    last_full_width: { type: "boolean", default: true, needs: inline },
    style: { ...featuresStyleOption, needs: (c) => finishIn(c) !== "none" },
  },
  badges: { connection: connectionBadgeOption },
  views: { card_load: { choices: CARD_LOADS, default: "collapsed" } },
};
// In each feature: whether it shows in the compact view
const FEATURE_VIEWS: OptionGroup = { compact: { type: "boolean", default: false } };
export const OWN_KEYS = Object.keys(GROUPS);
// Names that can only be this card's: one that is not an option is a mistake
const OWN_PREFIXES = ["style", "finish", "paint", "head", "pattern", "fastener", "features_options", "features_style", "badge", "views"];

// The card's own actions for the interactions, by the names they are saved under
const TOGGLE = "toggle-lamp";
export const INTERACTIONS: Interactions = {
  actions: { [TOGGLE]: { label: "Toggle lamp", help: "Turns the lamp on or off." }, ...VIEW_ACTIONS },
  defaults: { ...VIEW_DEFAULTS, icon_tap_action: TOGGLE },
};

/** Whether an interaction can change the card's view (no view changes by itself). */
export const viewChanges = (config: Config): boolean => doesAny(config, Object.keys(VIEW_ACTIONS), INTERACTIONS);
/** The Connection badge: true, "disconnected" or false. */
export const connectionBadgeOf = (config: Config): unknown => optionsOf(config, "badges", GROUPS).connection;
/** The view the first time the card loads in a browser. */
export const cardLoadOf = (config: Config): View => optionsOf(config, "views", GROUPS).card_load;
/** Whether the first feature of each view is beside the name, and the collapsed view has one. Otherwise every feature is below the name. */
export const titleRowOf = (config: Config): boolean => inline(config) && optionsOf(config, "features_options", GROUPS).title_row;
/** Whether a last feature alone in its row takes both columns. */
export const lastWideOf = (config: Config): boolean => optionsOf(config, "features_options", GROUPS).last_full_width !== false;
/** The view of each lamp's card while the dashboard is edited: a new editor starts expanded. */
export const PREVIEW_VIEW = new Map<string, View>();

export const featuresOf = (config: Config): Config[] => (Array.isArray(config.features) ? config.features : []);
/** The note on a card that can show its compact view, and has features, but none for it. */
export const compactNote = (config: Config): string => {
  const features = featuresOf(config);
  return features.length && !features.some(inCompact) && (cardLoadOf(config) === "compact" || doesAny(config, ["view-compact", "view-cycle"], INTERACTIONS))
    ? "The compact view shows no feature yet. To choose one, open this card's editor, open Views under The Lampster, turn on a feature under Show in the compact view, and select Save."
    : "";
};

/** A color that cannot be read, or one that is not allowed there, throws. */
function checkColor(name: string, value: unknown, match: boolean): void {
  if (value === undefined || (match && value === MATCH) || isColor(value)) return;
  const text = typeof value === "string" ? value : JSON.stringify(value);
  throw new Error(`Unknown ${name}: ${text}. Use ${match ? `${MATCH}, ` : ""}a theme color such as amber, or a CSS color such as "#1f6f78"`);
}

/** Check the card's own options; a wrong one throws, naming what it can be. */
export function checkConfig(config: Config): void {
  if (!config?.entity) throw new Error("Choose The Lampster's light entity");
  checkOptions(config, GROUPS, { prefixes: OWN_PREFIXES });
  checkInteractions(config, INTERACTIONS);
  featuresOf(config).forEach((feature, i) => checkGroup(feature?.views, FEATURE_VIEWS, `features[${i}].views`));
  const style = groupOf(config, "style");
  if (finishIn(config) === "none" && style.head_color === MATCH)
    throw new Error("style.head_color cannot be match with finish none, which has no color to match. Use a theme color such as amber, or a CSS color such as \"#1f6f78\"");
  checkColor("style.paint_color", style.paint_color, false);
  checkColor("style.head_color", style.head_color, finishIn(config) !== "none");
  checkColor("fasteners.color", groupOf(config, "fasteners").color, true);
}

/** A pattern as it is drawn: a whole number above 0. */
export const patternOf = (value: unknown): number => Math.abs(Math.round(Number(value))) || DEFAULT_PATTERN;

/** The settings of a configuration the card accepts. */
export function settings(config: Config): Settings {
  const { finish, paint_color, head_color, pattern } = optionsOf(config, "style", GROUPS);
  const { type, color, spacing } = optionsOf(config, "fasteners", GROUPS);
  return {
    finish, paint_color, head_color,
    ...(pattern === undefined ? {} : { pattern: patternOf(pattern) }),
    features_style: optionsOf(config, "features_options", GROUPS).style,
    fasteners: { type, color, spacing },
  };
}

/** Whether the card takes the section's full width, in every view: with its features inline. */
export const fullWidth = (config: Config): boolean =>
  inline(config) && featuresOf(config).length > 0;

/** The tile card's part of the configuration: the card's own options left out, the card's defaults, the head as its picture. */
export function tileConfig(config: Config): Config {
  const tile: Config = { ...TILE_DEFAULTS, ...config, type: "tile", show_entity_picture: true };
  for (const key of OWN_KEYS) delete tile[key];
  return tile;
}

/**
 * The tile card inside the card, in a view: with that view's features, and
 * the card's own actions as actions it can do. It toggles the lamp itself.
 * With the features inline, only features_options.title_row puts the first
 * of them beside the name, also in the collapsed view. (Every feature Home
 * Assistant has for a light is one row, so each fits there.) Otherwise they
 * are all below it, where the card has them in two columns.
 */
export function innerTileConfig(config: Config, view: View): Config {
  const tile = withCardActions(tileConfig(config), config, INTERACTIONS);
  for (const i of INTERACTION_KEYS) if (cardActionOf(config, i, INTERACTIONS) === TOGGLE) tile[i] = { action: "toggle" };
  const features = view === "collapsed" && titleRowOf(config) ? featuresOf(config).slice(0, 1) : featuresIn(view, config.features);
  if (inline(config) && !titleRowOf(config)) tile.features_position = "bottom";
  if (features.length) tile.features = features;
  else delete tile.features;
  return tile;
}

/**
 * The configuration as the editor saves it: without options and
 * interactions at their defaults (the card applies them), and without
 * options that do nothing, such as a paint color on a finish that is not
 * painted.
 */
export function minimal(config: Config): Config {
  const out = minimalTile(minimalInteractions(minimalOptions(config, GROUPS), INTERACTIONS), TILE_DEFAULTS);
  if (Array.isArray(out.features)) out.features = out.features.map((f: Config) => (isGroup(f?.views) && !inCompact(f) ? setCompact(f, false) : f));
  return out;
}
