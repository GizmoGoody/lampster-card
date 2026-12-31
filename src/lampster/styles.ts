// The styles (finishes), grouped like the collections in The Lampster's shop

export type Choice<T = string> = [value: T, label: string];

interface Collection {
  id: string;
  name: string;
  styles: Choice[];
}

export const ARMY: Record<string, string> = { black: "#2b2b2b", blue: "#2563c9", gold: "#c9a743", green: "#5f8f57", red: "#cf2e1f", white: "#ecebe6" };
export const ARTSY: Record<string, string> = { black: "#262626", gold: "#cfb04f", green: "#79a774", red: "#d9261c", white: "#efefec" };
export const COLOR: Record<string, string> = { black: "#1e1e1e", blue: "#1f63d6", gold: "#cda43c", green: "#2e9b3a", red: "#e0201b" };
export const SPLATTER: Record<string, string[]> = {
  black: ["#e0201b", "#f2f2f2"], gold: ["#3a2f12", "#fff6d8"], green: ["#f2f2f2", "#1f3a1c"],
  red: ["#1a1a1a", "#f2f2f2"], white: ["#1a1a1a", "#d9261c"],
};
const cap = (s: string): string => s[0].toUpperCase() + s.slice(1);

// Styles, grouped like the collections in The Lampster's shop
export const COLLECTIONS: Collection[] = [
  { id: "none", name: "None", styles: [["none", "None"]] },
  { id: "metal", name: "Metal", styles: [
    ["polished", "Polished Aluminum"], ["brushed", "Brushed Aluminum"],
    ["rusted", "Rusted Steel"], ["painted", "Painted"],
  ] },
  { id: "army", name: "Lampster Army", styles: Object.keys(ARMY).map((c): Choice => [`army_${c}`, `Army ${cap(c)}`]) },
  { id: "artsy", name: "Lampster Artsy", styles: Object.keys(ARTSY).map((c): Choice => [`artsy_${c}`, `Artsy ${cap(c)}`]) },
  { id: "color", name: "Lampster Color", styles: Object.keys(COLOR).map((c): Choice => [`color_${c}`, `Color ${cap(c)}`]) },
];
export const STYLES: Record<string, string> = Object.fromEntries(COLLECTIONS.flatMap((c) => c.styles));
export const collectionOf = (style: string): string => COLLECTIONS.find((c) => c.styles.some(([id]) => id === style))!.id;
// What the Randomize button redraws for a style, if anything
export const RANDOMIZED = (style: string): string | null =>
  style === "polished" ? "polish" : style === "rusted" ? "rust"
    : style.startsWith("army_") ? "wear" : style.startsWith("artsy_") ? "splatter"
      : style === "painted" || style.startsWith("color_") ? "sheen" : null;
