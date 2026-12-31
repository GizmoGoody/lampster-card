// The finishes, grouped like the collections in The Lampster's shop

export type Choice<T = string> = [value: T, label: string];

interface Collection {
  id: string;
  name: string;
  finishes: Choice[];
}

export const ARMY: Record<string, string> = { black: "#2b2b2b", blue: "#2563c9", gold: "#c9a743", green: "#5f8f57", red: "#cf2e1f", white: "#ecebe6" };
export const ARTSY: Record<string, string> = { black: "#262626", gold: "#cfb04f", green: "#79a774", red: "#d9261c", white: "#efefec" };
export const COLOR: Record<string, string> = { black: "#1e1e1e", blue: "#1f63d6", gold: "#cda43c", green: "#2e9b3a", red: "#e0201b" };
export const SPLATTER: Record<string, string[]> = {
  black: ["#e0201b", "#f2f2f2"], gold: ["#3a2f12", "#fff6d8"], green: ["#f2f2f2", "#1f3a1c"],
  red: ["#1a1a1a", "#f2f2f2"], white: ["#1a1a1a", "#d9261c"],
};
// The finishes with a pattern or texture that is hard to read text on: their
// title and state sit on a plain area in the finish's own color. That color is
// never made lighter or darker, also where the text stays just below 4.5:1
export const PLAIN_TITLE = ["rusted", "painted", "army_blue", "army_green", "army_red", "artsy_black", "artsy_green", "artsy_red", "artsy_white",
  "color_blue", "color_green", "color_red"];
// The finishes whose effect menu has a plain area behind its text too
export const PLAIN_MENU = ["polished", "rusted"];
const cap = (s: string): string => s[0].toUpperCase() + s.slice(1);

// Finishes, grouped like the collections in The Lampster's shop
export const COLLECTIONS: Collection[] = [
  { id: "none", name: "None (theme)", finishes: [["none", "None (theme)"]] },
  { id: "metal", name: "Metal", finishes: [
    ["polished", "Polished aluminum"], ["brushed", "Brushed aluminum"],
    ["rusted", "Rusted steel"], ["painted", "Painted"],
  ] },
  { id: "army", name: "Lampster Army", finishes: Object.keys(ARMY).map((c): Choice => [`army_${c}`, `Army ${cap(c)}`]) },
  { id: "artsy", name: "Lampster Artsy", finishes: Object.keys(ARTSY).map((c): Choice => [`artsy_${c}`, `Artsy ${cap(c)}`]) },
  { id: "color", name: "Lampster Color", finishes: Object.keys(COLOR).map((c): Choice => [`color_${c}`, `Color ${cap(c)}`]) },
];
export const FINISHES: Choice[] = COLLECTIONS.flatMap((c) => c.finishes);
export const collectionOf = (finish: string): string => COLLECTIONS.find((c) => c.finishes.some(([id]) => id === finish))!.id;
// What the Randomize button redraws for a finish, if anything
export const RANDOMIZED = (finish: string): string | null =>
  finish === "polished" ? "polish" : finish === "rusted" ? "rust"
    : finish.startsWith("army_") ? "wear" : finish.startsWith("artsy_") ? "splatter"
      : finish === "painted" || finish.startsWith("color_") ? "sheen" : null;
