// Colors: arithmetic on #rrggbb, and reading a color as Home Assistant's color picker saves it
export const hex = (rgb: number[]): string => "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
export const shade = (color: string, f: number): string => {
  const n = parseInt(color.slice(1), 16);
  return hex([n >> 16, (n >> 8) & 255, n & 255].map((v) => v * f));
};
export const luma = (color: string): number => {
  const n = parseInt(color.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
};

/** The contrast of two colors, from 1 to 21 (WCAG 2). */
export const contrast = (a: string, b: string): number => {
  const light = (color: string) => {
    const n = parseInt(color.slice(1), 16);
    const [r, g, blue] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [low, high] = [light(a), light(b)].sort((p, q) => p - q);
  return (high + 0.05) / (low + 0.05);
};

// Home Assistant's named theme colors, as its color picker lists them
const THEME_COLORS = [
  "primary", "accent", "red", "pink", "purple", "deep-purple", "indigo", "blue", "light-blue", "cyan", "teal", "green", "light-green",
  "lime", "yellow", "amber", "orange", "deep-orange", "brown", "light-grey", "grey", "dark-grey", "blue-grey", "black", "white", "disabled",
];
let canvas: CanvasRenderingContext2D | undefined;

/** A color from Home Assistant's color picker as #rrggbb, or undefined when it cannot be read. */
function readColor(value: unknown, element: Element): string | undefined {
  if (typeof value !== "string" || !value) return undefined;
  let css = value;
  if (/^[a-z-]+$/.test(value)) {
    css = getComputedStyle(element).getPropertyValue(`--${value}-color`).trim() || value;
  }
  canvas ??= document.createElement("canvas").getContext("2d")!;
  // A color that is not one leaves the one before it
  canvas.fillStyle = "#000001";
  canvas.fillStyle = css;
  if (canvas.fillStyle === "#000001") {
    canvas.fillStyle = "#000002";
    canvas.fillStyle = css;
    if (canvas.fillStyle === "#000002") return undefined;
  }
  const out = canvas.fillStyle;
  if (out.startsWith("#")) return out;
  const rgb = out.match(/[\d.]+/g);
  return rgb ? hex(rgb.slice(0, 3).map(Number)) : undefined;
}

/**
 * A color from Home Assistant's color picker as #rrggbb: a theme color name
 * (such as "teal") or any CSS color.
 */
export const resolveColor = (value: unknown, element: Element, fallback: string): string => readColor(value, element) ?? fallback;

/** Whether a value is a color: a theme color's name or any CSS color. (Only a page can read a CSS color.) */
export const isColor = (value: unknown): boolean =>
  typeof value === "string" && (THEME_COLORS.includes(value) || typeof document === "undefined" || readColor(value, document.documentElement) !== undefined);

// A color as [red, green, blue], from a CSS color such as "rgb(1, 2, 3)"
export const rgbOf = (css: string): number[] => (css.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
