// TEMPORARY, to remove about 3 months after the release of version 2.0.0:
// options as v1.0.0 saved them, moved into the groups they are in now. The
// card reads them as if they were saved as they are now, and its editor
// saves them so. Until a card is saved, it says so while the dashboard is
// edited. To remove: this file, its uses (card.ts and card-editor.ts), its
// tests (O-1 to O-5) and its README section.
import { css, html, nothing, type TemplateResult } from "lit";
import { groupOf, isGroup, type Config } from "@gizmogoody/card-package";
import { isColor } from "../lampster/colors";
import { parseSpacing } from "../lampster/fasteners";
import { MATCH, patternOf } from "./options";

// v1.0.0's options outside a group. Its style was a text, and is a group now
const OLD_OPTIONS = ["paint_color", "head_color", "pattern", "features_style"];
// What v1.0.0 painted with a color it could not read
const UNREADABLE_PAINT = "#1f6f78";

/** v1.0.0 read a spacing written another way too, such as "4" or 4e. */
function convertSpacing(config: Config): Config {
  const { spacing } = groupOf(config, "fasteners");
  const value = spacing === undefined ? undefined : parseSpacing(spacing)?.value;
  return value === undefined || value === spacing ? config : { ...config, fasteners: { ...config.fasteners, spacing: value } };
}

/** The configuration with every option in its group: the same object when nothing is to move. */
export function convert(saved: Config): Config {
  if (!saved || typeof saved !== "object") return saved;
  const config = convertSpacing(saved);
  if (typeof config.style !== "string" && !OLD_OPTIONS.some((name) => name in config)) return config;
  const { style, paint_color, head_color, pattern, features_style, fasteners, ...next } = config;
  // What v1.0.0 could not read, it drew in another way: the options that draw the same
  const color = (value: unknown, unreadable?: string): unknown => (value === MATCH || isColor(value) ? value : unreadable);
  const paint = paint_color === MATCH ? UNREADABLE_PAINT : color(paint_color, UNREADABLE_PAINT);
  const moved = {
    ...(typeof style === "string" ? { finish: style } : {}),
    ...(style === "painted" && paint_color != null ? { paint_color: paint } : {}),
    ...(color(head_color) === undefined ? {} : { head_color }),
    ...(pattern === undefined ? {} : { pattern: patternOf(pattern) }),
  };
  // An option already in its group wins
  next.style = { ...moved, ...(isGroup(style) ? style : {}) };
  if (features_style !== undefined) next.features_options = { style: features_style, ...groupOf(next, "features_options") };
  if (isGroup(fasteners)) {
    // v1.0.0 did not look at any other name in the group
    const { type, spacing } = fasteners;
    next.fasteners = Object.fromEntries(
      Object.entries({ type, color: color(fasteners.color), spacing }).filter(([, value]) => value !== undefined),
    );
  } else if (fasteners != null) next.fasteners = fasteners;
  return next;
}

export const convertStyles = css`
  :host([noted]) { display: flex; flex-direction: column; }
  :host([noted]) .frame { flex: 1; min-height: 0; height: auto; }
  ha-alert { display: block; margin-bottom: 8px; }
`;

let alertLoaded = false;

const CONVERTED = "Updates since version 2.0.0 save this card's options differently. Reload the page, then open this card's editor and select Save. If Save is not available right after the editor opens, reload the page again. A later version will not read the old options.";

/** While the dashboard is edited, a note on a card whose options were converted: how to save it. */
export function cardNotice(converted: boolean): TemplateResult | typeof nothing {
  if (!converted) return nothing;
  if (!alertLoaded && !customElements.get("ha-alert")) {
    // Home Assistant loads its alert with the markdown card
    alertLoaded = true;
    window.loadCardHelpers?.().then((helpers) => helpers.createCardElement({ type: "markdown", content: "" }));
  }
  return html`<ha-alert alert-type="info">${CONVERTED}</ha-alert>`;
}
