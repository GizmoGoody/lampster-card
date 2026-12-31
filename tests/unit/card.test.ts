import { describe, expect, it } from "vitest";
import { explicit, tileConfig, validate } from "../../src/card/options";
import { drawStyle } from "../../src/lampster/drawing";
import { fastenerPositions, parseSpacing } from "../../src/lampster/fasteners";
import { headPicture, lensColor } from "../../src/lampster/head";
import { STYLES } from "../../src/lampster/styles";

const styles = Object.keys(STYLES);
const entity = "light.the_lampster";

describe("S-1, S-2 drawings", () => {
  it("has 21 styles", () => expect(styles).toHaveLength(21));
  it.each(styles)("%s: a pattern number always gives the same drawing", (style) => {
    const draw = (pattern?: number) => JSON.stringify(drawStyle({ style, pattern }, "#1f6f78", "p", 400, 112));
    expect(draw(4242)).toBe(draw(4242));
    expect(draw()).toBe(draw());
    if (!["none", "brushed"].includes(style)) expect(draw(4242)).not.toBe(draw(7));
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
  it.each(styles)("%s: what the editor saves is accepted, and saving it again changes nothing", (style) => {
    const saved = explicit({ entity, style });
    expect(() => validate(saved)).not.toThrow();
    expect(explicit(saved)).toEqual(saved);
    expect(saved.head_color).toBe(style === "none" ? "light-grey" : "match");
    expect("features_style" in saved).toBe(style !== "none");
    expect("paint_color" in saved).toBe(style === "painted");
  });
  it("keeps the card's own options from the tile card", () => {
    expect(tileConfig({ ...explicit({ entity, style: "painted", pattern: 5 }), name: "Desk" })).toEqual({ type: "tile", entity, name: "Desk", show_entity_picture: true });
  });
  it("reads a pattern as a whole number, or as 17", () => {
    expect([4.6, -9, "12", 0, "abc"].map((pattern) => validate({ entity, pattern }).pattern)).toEqual([5, 9, 12, 17, 17]);
  });
});
