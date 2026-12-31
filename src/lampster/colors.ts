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

/**
 * A color from Home Assistant's color picker as #rrggbb: a theme color name
 * (such as "teal") or any CSS color.
 */
let canvas: CanvasRenderingContext2D | undefined;
export function resolveColor(value: unknown, element: Element, fallback: string): string {
  if (typeof value !== "string" || !value) return fallback;
  let css = value;
  if (/^[a-z-]+$/.test(value)) {
    css = getComputedStyle(element).getPropertyValue(`--${value}-color`).trim() || value;
  }
  canvas ??= document.createElement("canvas").getContext("2d")!;
  canvas.fillStyle = "#000001";
  canvas.fillStyle = css;
  const out = canvas.fillStyle;
  if (out === "#000001") return fallback;
  if (out.startsWith("#")) return out;
  const rgb = out.match(/[\d.]+/g);
  return rgb ? hex(rgb.slice(0, 3).map(Number)) : fallback;
}

// A color as [red, green, blue], from a CSS color such as "rgb(1, 2, 3)"
export const rgbOf = (css: string): number[] => (css.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
