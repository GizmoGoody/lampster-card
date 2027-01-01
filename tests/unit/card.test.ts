import { compactNote, type Config } from "@gizmogoody/card-package";
import { describe, expect, it } from "vitest";
import { convert } from "../../src/card/convert";
import { checkConfig, innerTileConfig, minimal, opensCompact, settings, tileConfig } from "../../src/card/options";
import { connectionOf, type Connection } from "../../src/lampster/connection";
import { contrast } from "../../src/lampster/colors";
import { drawStyle } from "../../src/lampster/drawing";
import { fastenerPositions, parseSpacing } from "../../src/lampster/fasteners";
import { headPicture, lensColor } from "../../src/lampster/head";
import { FINISHES, RANDOMIZED } from "../../src/lampster/styles";

const finishes = FINISHES.map(([id]) => id);
const entity = "light.the_lampster";

describe("S-1, S-2 drawings", () => {
  it("has 21 finishes", () => expect(finishes).toHaveLength(21));
  it.each(finishes)("%s: a pattern number always gives the same drawing", (finish) => {
    const draw = (pattern?: number) => JSON.stringify(drawStyle({ finish, pattern }, "#1f6f78", "p", 400, 112));
    expect(draw(4242)).toBe(draw(4242));
    expect(draw()).toBe(draw());
    if (!["none", "brushed"].includes(finish)) expect(draw(4242)).not.toBe(draw(7));
  });
});

describe("S-6, S-7 the text's color", () => {
  const dark = "#1d2126", light = "#f4f4f4";
  // The text that reads best on the finish's own color, which is never shifted
  const texts: Record<string, string> = {
    rusted: dark, painted: dark, army_black: light, army_blue: light, army_gold: dark, army_green: dark, army_red: light, army_white: dark,
    artsy_black: light, artsy_gold: dark, artsy_green: dark, artsy_red: light, artsy_white: dark,
    color_black: light, color_blue: light, color_gold: dark, color_green: dark, color_red: light,
  };
  it.each(finishes)("%s", (finish) => {
    const { title, pattern } = drawStyle({ finish }, "#009688", "p", 400, 112);
    expect(title?.text).toBe(texts[finish]);
    // Only rust, wear and splatter are left out behind the text
    expect(!!pattern).toBe(finish === "rusted" || /^(army|artsy)_/.test(finish));
  });
  it("the effect menu's: every finish but None, at least 4.5:1 but for the four", () => {
    for (const finish of finishes) {
      const { menu, title } = drawStyle({ finish }, "#009688", "p", 400, 112);
      expect(!!menu).toBe(finish !== "none");
      if (title) expect(menu).toMatchObject(title);
      if (menu) expect(contrast(menu.text, menu.color) >= 4.5).toBe(!["painted", "army_green", "artsy_red", "color_red"].includes(finish));
    }
  });
  it("follows the paint", () => {
    const text = (paint: string) => drawStyle({ finish: "painted" }, paint, "p", 400, 112).title?.text;
    expect([text("#009688"), text("#7a1f5c")]).toEqual([dark, light]);
  });
});

describe("N-2, N-3 fastener places", () => {
  it("reads a spacing", () => {
    expect(parseSpacing(4)).toEqual({ gaps: 4, ends: false, value: 4 });
    expect(parseSpacing("4e")).toEqual({ gaps: 4, ends: true, value: "4E" });
    expect(parseSpacing("0E")).toEqual({ gaps: 0, ends: true, value: "0E" });
    for (const wrong of [3, "E", "", "4F", -4, null]) expect(parseSpacing(wrong)).toBeNull();
  });
  it("divides the long edges, and the short ones by halves that are not closer", () => {
    const count = (spacing: number, W: number, H: number) => fastenerPositions(spacing, W, H, 12, 7, false).length;
    expect([0, 2, 4, 8].map((n) => count(n, 400, 112))).toEqual([4, 6, 10, 18]);
    expect(count(16, 400, 112)).toBe(4 + 30 + 2);
    expect(count(16, 112, 400)).toBe(count(16, 400, 112));
  });
});

describe("C-3 the head", () => {
  it("has the light's color in the lens", () => {
    const light = (state: string, rgb_color?: number[]) => ({ entity_id: entity, state, attributes: { rgb_color } });
    expect(lensColor(light("on", [255, 0, 128]))).toBe("#ff0080");
    expect(lensColor(light("on"))).toBe("#fff4e0");
    expect(lensColor(light("off", [255, 0, 128]))).toBeNull();
    expect(headPicture("#ff0080", "#b4b9be")).not.toBe(headPicture(null, "#b4b9be"));
  });
});

describe("C-1, C-7, E-1, E-5 options", () => {
  const error = (config: object): string => {
    try {
      checkConfig({ entity, ...config });
      return "";
    } catch (err) {
      return (err as Error).message;
    }
  };
  it.each(finishes)("%s: is saved without defaults, and saving it again changes nothing", (finish) => {
    const defaults = { finish, paint_color: "teal", head_color: finish === "none" ? "light-grey" : "match" };
    const saved = minimal({ entity, style: defaults, features_options: { style: "console" }, fasteners: { type: "rivets", color: "match", spacing: 4 }, vertical: false, features_position: "inline" });
    expect(saved).toEqual({ entity, ...(finish === "polished" ? {} : { style: { finish } }) });
    expect(error(saved)).toBe("");
    expect(minimal(saved)).toEqual(saved);
    expect(settings(saved)).toEqual({ ...defaults, features_style: "console", fasteners: { type: "rivets", color: "match", spacing: 4 } });
  });
  it.each(finishes)("%s: is saved without options that do nothing on it", (finish) => {
    const style = { finish, paint_color: "red", head_color: "amber", pattern: 17 };
    const saved = minimal({ entity, style, features_options: { style: "flat" }, fasteners: { type: "none", color: "red", spacing: 8 } });
    expect("paint_color" in saved.style).toBe(finish === "painted");
    expect(saved.style.pattern).toBe(RANDOMIZED(finish) ? 17 : undefined);
    expect(saved.style.head_color).toBe("amber");
    expect(saved.features_options).toEqual(finish === "none" ? undefined : { style: "flat" });
    expect(saved.fasteners).toEqual({ type: "none" });
  });
  it("keeps the card's own options from the tile card", () => {
    expect(tileConfig({ entity, style: { finish: "painted", pattern: 5 }, fasteners: { type: "hex" }, features_options: { style: "flat" }, name: "Desk" })).toEqual({ type: "tile", entity, name: "Desk", features_position: "inline", show_entity_picture: true });
  });
  it("puts the features beside the name, unless the card says otherwise, and keeps that", () => {
    expect(tileConfig({ entity }).features_position).toBe("inline");
    const below = { entity, features_position: "bottom" };
    expect(tileConfig(below).features_position).toBe("bottom");
    expect(minimal(below)).toEqual(below);
  });
  it("reads a pattern as a whole number above 0, or as 17", () => {
    expect([4.6, -9, 0].map((pattern) => settings({ entity, style: { pattern } }).pattern)).toEqual([5, 9, 17]);
    expect("pattern" in settings({ entity })).toBe(false);
  });
  it("names what an option can be", () => {
    expect(error({ entity: undefined })).toBe("Choose The Lampster's light entity");
    expect(error({ style: { finish: "nope" } })).toMatch(/^Unknown style\.finish: nope\. Use none, polished, .*color_green or color_red$/);
    expect(error({ style: { colour: "red" } })).toBe("Unknown option: style.colour. Use finish, paint_color, head_color or pattern");
    expect(error({ style: { pattern: "abc" } })).toBe("Unknown style.pattern: abc. Use a number");
    expect(error({ style: { finish: "none", head_color: "match" } })).toMatch(/^style\.head_color cannot be match with finish none.*Use a theme color/);
    expect(error({ style: { head_color: 5 } })).toMatch(/^Unknown style\.head_color: 5\. Use match, a theme color such as amber/);
    expect(error({ style: { paint_color: ["red"] } })).toMatch(/^Unknown style\.paint_color: \["red"\]\. Use a theme color such as amber/);
    expect(error({ fasteners: "rivets" })).toBe("fasteners must be a group with type, color or spacing");
    expect(error({ fasteners: { type: "nails" } })).toBe("Unknown fasteners.type: nails. Use rivets, phillips, hex, socket or none");
    expect(error({ fasteners: { size: 3 } })).toBe("Unknown option: fasteners.size. Use type, color or spacing");
    expect(error({ fasteners: { spacing: 3 } })).toMatch(/^Unknown fasteners\.spacing: 3\. Use 0, 2, 4, 8, 16, 32, 64, 0E, .*or 64E$/);
    expect(error({ features_options: { style: "channel" } })).toBe("Unknown features_options.style: channel. Use match, flat or console");
    expect(error({ views: { card_load: "small" } })).toBe("Unknown views.card_load: small. Use collapsed, compact or expanded");
    expect(error({ finish: "rusted" })).toBe("Unknown option: finish. Use style, fasteners, features_options, badges or views");
    expect(error({ features_position: "inline", view_layout: {}, visibility: [] })).toBe("");
  });
});

describe("V-1, V-2, V-6, V-8 views", () => {
  const features = [{ type: "light-brightness" }, { type: "toggle", views: { compact: true } }];
  it("gives the tile card the features of the view", () => {
    const shown = (view: "collapsed" | "compact" | "expanded") => innerTileConfig({ entity, features }, view).features;
    expect([shown("collapsed"), shown("compact"), shown("expanded")]).toEqual([undefined, [features[1]], features]);
  });
  it("V-12 has the first feature in the collapsed view with title_row, only beside the name", () => {
    const shown = (view: "collapsed" | "compact" | "expanded", more = {}) => innerTileConfig({ entity, features, features_options: { title_row: true }, ...more }, view).features;
    expect([shown("collapsed"), shown("compact"), shown("expanded")]).toEqual([[features[0]], [features[1]], features]);
    expect([shown("collapsed", { features_position: "bottom" }), shown("collapsed", { vertical: true }), shown("collapsed", { features: [] })]).toEqual([undefined, undefined, undefined]);
    const position = (more: object, view: "collapsed" | "expanded" = "expanded") => innerTileConfig({ entity, features, ...more }, view).features_position;
    expect([position({}), position({}, "collapsed"), position({ features_options: { title_row: true } }), position({ features_position: "bottom", features_options: { title_row: true } })]).toEqual(["bottom", "bottom", "inline", "bottom"]);
    const saved = (more: object) => minimal({ entity, ...more }).features_options;
    expect([saved({ features_options: { title_row: true } }), saved({ style: { finish: "none" }, features_options: { title_row: true } })]).toEqual([{ title_row: true }, { title_row: true }]);
    expect([saved({ features_options: { last_full_width: false } }), saved({ features_options: { last_full_width: true } })]).toEqual([{ last_full_width: false }, undefined]);
    expect([saved({ features_options: { title_row: false } }), saved({ features_position: "bottom", features_options: { title_row: true } })]).toEqual([undefined, undefined]);
  });
  it("gives the tile card actions it can do", () => {
    const { tap_action, icon_tap_action, double_tap_action, hold_action } = innerTileConfig({ entity, hold_action: { action: "toggle-lamp" } }, "collapsed");
    expect([tap_action.action, icon_tap_action, double_tap_action.action, hold_action]).toEqual(["fire-dom-event", { action: "toggle" }, "fire-dom-event", { action: "toggle" }]);
    expect(innerTileConfig({ entity, tap_action: { action: "more-info" } }, "collapsed").tap_action).toEqual({ action: "more-info" });
  });
  it("saves no view option at its default", () => {
    const off = [{ type: "toggle", views: { compact: false } }];
    expect(minimal({ entity, features: off, views: { card_load: "collapsed" }, tap_action: { action: "view-compact" }, icon_tap_action: { action: "toggle-lamp" } })).toEqual({ entity, features: [{ type: "toggle" }] });
  });
  it("notes a compact view without a feature", () => {
    const note = (config: Config) => compactNote(config, opensCompact(config), "The Lampster");
    expect(note({ entity, features: [features[0]] })).toMatch(/^The compact view shows no feature yet/);
    const noView = { tap_action: { action: "none" }, double_tap_action: { action: "none" } };
    expect(note({ entity, features: [features[0]], ...noView })).toBe("");
    expect(note({ entity, features: [features[0]], ...noView, views: { card_load: "compact" } })).toMatch(/^The compact view shows no feature yet/);
    expect([note({ entity, features }), note({ entity })]).toEqual(["", ""]);
  });
});

describe("B-1 to B-4 the connection", () => {
  const hass = (light: string, sensor?: string, entry = {}) => ({
    states: {
      [entity]: { entity_id: entity, state: light, attributes: {} },
      ...(sensor === undefined ? {} : { "sensor.renamed": { entity_id: "sensor.renamed", state: sensor, attributes: {} } }),
      "sensor.other": { entity_id: "sensor.other", state: "failed", attributes: {} },
    },
    entities: {
      [entity]: { entity_id: entity, device_id: "lamp", platform: "lampster" },
      "sensor.renamed": { entity_id: "sensor.renamed", device_id: "lamp", platform: "lampster", translation_key: "connection", ...entry },
      "sensor.other": { entity_id: "sensor.other", device_id: "other", platform: "lampster", translation_key: "connection" },
    },
  }) as never;
  it.each([
    // sensor, light on, light off
    ["connected", "connected", "connected"], ["standby", "connected", "connected"], ["disconnected", "disconnected", "resting"], ["failed", "disconnected", "disconnected"],
    ["checking", "disconnected", "resting"], ["connecting", "disconnected", "resting"], ["reconnecting", "disconnected", "resting"],
  ])("%s: %s while the lamp is on, %s while it is off", (sensor, on, off) => {
    expect([connectionOf(hass("on", sensor), entity), connectionOf(hass("off", sensor), entity)]).toEqual([on, off]);
  });
  it("keeps the last badge while the integration connects or checks", () => {
    for (const before of ["connected", "resting", "disconnected"] as Connection[])
      for (const sensor of ["checking", "connecting", "reconnecting"]) expect(connectionOf(hass("off", sensor), entity, before)).toBe(before);
  });
  it("is not connected while the light is unavailable, whatever the sensor says", () => {
    for (const sensor of ["unavailable", "connected", undefined]) expect(connectionOf(hass("unavailable", sensor), entity, "connected")).toBe("disconnected");
  });
  it("is not known without the sensor, or another lamp's", () => {
    expect(connectionOf(hass("on"), entity, "connected")).toBeUndefined();
    expect(connectionOf(hass("on", "unknown"), entity)).toBeUndefined();
    expect(connectionOf(hass("on", "connected", { device_id: "other" }), entity)).toBeUndefined();
    expect(connectionOf({ states: {} } as never, entity)).toBeUndefined();
  });
});

// Temporary, see src/card/convert.ts
describe("O-1 to O-3 options as v1.0.0 saved them", () => {
  // What v1.0.0's editor wrote: every option the style uses, defaults included
  const old = (style: string, own: Record<string, unknown> = {}) => ({
    type: "custom:lampster-card", entity, features: [{ type: "light-brightness" }], style,
    ...(style === "painted" ? { paint_color: "teal" } : {}),
    head_color: style === "none" ? "light-grey" : "match",
    ...(style === "none" ? {} : { features_style: "match" }),
    fasteners: { type: "rivets", color: "match", spacing: 4 },
    ...own,
  });
  it.each(finishes)("%s: with every default, as v1.0.0 wrote it", (finish) => {
    const now = convert(old(finish));
    expect(() => checkConfig(now)).not.toThrow();
    expect(now).toEqual({
      type: "custom:lampster-card", entity, features: [{ type: "light-brightness" }],
      style: { finish, ...(finish === "painted" ? { paint_color: "teal" } : {}), head_color: finish === "none" ? "light-grey" : "match" },
      ...(finish === "none" ? {} : { features_options: { style: "match" } }),
      fasteners: { type: "rivets", color: "match", spacing: 4 },
    });
    expect(convert(now)).toBe(now);
    // Match was the default then, and is not now: it is kept
    expect(minimal(now).features_options).toEqual(finish === "none" ? undefined : { style: "match" });
  });
  it.each(finishes)("%s: with options of its own", (finish) => {
    const own = {
      head_color: "#7a1f5c", fasteners: { type: "hex", color: "amber", spacing: "8E" }, name: "Desk",
      ...(finish === "painted" ? { paint_color: "red" } : {}), ...(RANDOMIZED(finish) ? { pattern: 17 } : {}), ...(finish === "none" ? {} : { features_style: "console" }),
    };
    const now = convert(old(finish, own));
    expect(() => checkConfig(now)).not.toThrow();
    expect(minimal(now)).toEqual({
      type: "custom:lampster-card", entity, features: [{ type: "light-brightness" }], name: "Desk",
      style: { ...(finish === "polished" ? {} : { finish }), head_color: "#7a1f5c", ...(finish === "painted" ? { paint_color: "red" } : {}), ...(RANDOMIZED(finish) ? { pattern: 17 } : {}) },
      fasteners: { type: "hex", color: "amber", spacing: "8E" },
    });
  });
  it("leaves a card alone that has none of them", () => {
    for (const now of [{ entity }, { entity, style: { finish: "rusted" }, fasteners: { spacing: "4E" } }, { entity, features_options: { style: "flat" } }]) expect(convert(now)).toBe(now);
  });
  it("lets an option in its group win", () => {
    expect(convert({ entity, style: { finish: "rusted", pattern: 3 }, pattern: 9, features_style: "flat", features_options: { style: "console" } }))
      .toEqual({ entity, style: { finish: "rusted", pattern: 3 }, features_options: { style: "console" } });
  });
  it("gives what v1.0.0 read another way the options that draw the same", () => {
    const pattern = (value: unknown) => convert({ entity, pattern: value }).style.pattern;
    expect([4.6, -9, "12", 0, "abc", null].map(pattern)).toEqual([5, 9, 12, 17, 17, 17]);
    expect(convert({ entity, fasteners: { spacing: "4" } })).toEqual({ entity, fasteners: { spacing: 4 } });
    expect(convert({ entity, fasteners: { spacing: "8e" } })).toEqual({ entity, fasteners: { spacing: "8E" } });
    expect(convert({ entity, style: "rusted", paint_color: "red", head_color: null, fasteners: { type: "hex", size: 3 } })).toEqual({ entity, style: { finish: "rusted" }, fasteners: { type: "hex" } });
    expect(convert({ entity, style: "rusted", fasteners: null })).toEqual({ entity, style: { finish: "rusted" } });
  });
  it("leaves a wrong value for the card to refuse", () => {
    for (const wrong of [{ style: "nope" }, { features_style: "channel" }, { style: "rusted", fasteners: "rivets" }, { style: "none", head_color: "match" }])
      expect(() => checkConfig(convert({ entity, ...wrong }))).toThrow(/Use |must be a group/);
  });
});
