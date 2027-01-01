// What a style looks like: backgrounds, textures and patterns
import { contrast, luma, shade } from "./colors";
import { ARMY, ARTSY, COLOR, SPLATTER } from "./styles";

/** The pattern of a style that is drawn with one, when none is set. */
export const DEFAULT_PATTERN = 17;

export interface Text {
  text: string;
  shadow: string;
  /** The same for a control that cannot be used now. */
  disabled: string;
}

/** An area in the finish's own color, with the text that reads best on it. */
export interface Plain extends Text {
  color: string;
}

export interface Look {
  /** The background, in CSS. */
  bg: string;
  /** The texture on it, in SVG. */
  svg: string;
  /** The rust, wear or splatter over that, in SVG: left out behind the title and state. */
  pattern?: string;
  gloss?: boolean;
  /** The head's housing color, and the matching fastener color. */
  housing: string;
  metal: string;
  /** A light style gets dark text, a dark one light text; the theme's own tile keeps its text. */
  tone: "light" | "dark" | null;
  /** The color of the title and state, where it can differ from the features' (tone). */
  title?: Text;
  /** The effect menu, the whole of it, on every finish. */
  menu?: Plain;
  /** The theme's own tile card: no style is drawn. */
  theme?: boolean;
}

/** The text on a light and on a dark style, as in the card's CSS. */
const TEXT = {
  light: { text: "#1d2126", shadow: "0 1px 0 rgba(255, 255, 255, .5)", disabled: "rgba(0, 0, 0, .38)" },
  dark: { text: "#f4f4f4", shadow: "0 1px 2px rgba(0, 0, 0, .8)", disabled: "rgba(255, 255, 255, .38)" },
};
/** Dark or light text, whichever reads better on a color. */
export const textOn = (color: string): Text =>
  contrast(TEXT.light.text, color) > contrast(TEXT.dark.text, color) ? TEXT.light : TEXT.dark;

// Seeded random, so a pattern number always draws the same pattern
const rng = (seed: number) => (): number => (seed = (seed * 16807 + 1) % 2147483647) / 2147483647;

export const GLOSS = "linear-gradient(160deg, rgba(255,255,255,0) 12%, rgba(255,255,255,.24) 45%, rgba(255,255,255,0) 78%)";
const POLISH = "linear-gradient(115deg, rgba(255,255,255,0) 8%, rgba(255,255,255,.5) 42%, rgba(255,255,255,0) 76%)";
const POLISH_SOFT = "linear-gradient(115deg, rgba(255,255,255,0) 8%, rgba(255,255,255,.28) 42%, rgba(255,255,255,0) 76%)";
const ALUMINUM = "linear-gradient(180deg, #aeb3b7 0%, #92989d 45%, #a6abb0 70%, #868c92 100%)";
const POLISHED_SHADING = "linear-gradient(180deg, rgba(255,255,255,.25) 0%, rgba(255,255,255,0) 35%, rgba(0,0,0,0) 70%, rgba(0,0,0,.25) 100%), linear-gradient(180deg, #9ea3a7, #8c9196)";
const POLISHED = [
  "linear-gradient(100deg, rgba(0,0,0,.28) 0%, rgba(0,0,0,0) 12%, rgba(255,255,255,.7) 27%, rgba(255,255,255,0) 42%, rgba(0,0,0,.32) 54%, rgba(0,0,0,0) 64%, rgba(255,255,255,.5) 77%, rgba(255,255,255,0) 90%, rgba(0,0,0,.25) 100%)",
  POLISHED_SHADING,
].join(", ");

// Polished aluminum with randomized reflections: angle, number, place,
// width and strength of the light and dark bands
export function polishedBackground(seed?: number): string {
  if (seed === undefined) return POLISHED;
  const r = rng(seed * 31 + 3);
  const angle = Math.round(60 + r() * 70);
  const count = 3 + Math.floor(r() * 4);
  const bands: string[] = [];
  for (let i = 0; i < count; i++) {
    const light = i % 2 === (r() < 0.5 ? 0 : 1);
    const center = ((i + 0.2 + r() * 0.6) / count) * 100;
    const width = 5 + r() * 16;
    const color = light ? `rgba(255,255,255,${(0.35 + r() * 0.45).toFixed(2)})` : `rgba(0,0,0,${(0.15 + r() * 0.25).toFixed(2)})`;
    const clear = light ? "rgba(255,255,255,0)" : "rgba(0,0,0,0)";
    bands.push(`linear-gradient(${angle}deg, ${clear} ${(center - width).toFixed(1)}%, ${color} ${center.toFixed(1)}%, ${clear} ${(center + width).toFixed(1)}%)`);
  }
  return [...bands, POLISHED_SHADING].join(", ");
}

// A single soft sheen; a pattern number moves and tilts it
function sheen(seed: number | undefined, fallback: string, strength: number): string {
  if (seed === undefined) return fallback;
  const r = rng(seed * 17 + 5);
  const angle = Math.round(95 + r() * 80);
  const center = 25 + r() * 50, width = 20 + r() * 20;
  return `linear-gradient(${angle}deg, rgba(255,255,255,0) ${(center - width).toFixed(1)}%, ` +
    `rgba(255,255,255,${strength}) ${center.toFixed(1)}%, rgba(255,255,255,0) ${(center + width).toFixed(1)}%)`;
}

// Noise textures shared by the styles; "p" is a prefix that keeps the ids unique per card
export function textureFilters(p: string, seed?: number): string {
  const noise = (id: string, freq: string, octaves: number, s: number, matrix: string, srgb = false) =>
    `<filter id="${p}${id}" x="0" y="0" width="100%" height="100%"${srgb ? ' color-interpolation-filters="sRGB"' : ""}>` +
    `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="${s}"/>` +
    `<feColorMatrix values="${matrix}"/></filter>`;
  return [
    noise("mottle", "0.012 0.03", 3, seed ?? 4, "0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .22 0"),
    noise("mottleDark", "0.008 0.02", 3, (seed ?? 4) + 8, "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .3 -.05"),
    noise("matte", "0.9", 2, 3, "0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .16 0"),
    noise("matteDark", "0.7", 2, 8, "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .14 0"),
    noise("rustBlotch", "0.018 0.03", 5, 11, "0 0 0 0 .7  0 0 0 0 .32  0 0 0 0 .11  0 0 0 3 -1.25", true),
    noise("rustScale", "0.05", 5, 21, "0 0 0 0 .22  0 0 0 0 .09  0 0 0 0 .04  0 0 0 6 -3.2", true),
    noise("rustGrain", "0.8", 1, 6, "0 0 0 0 .78  0 0 0 0 .38  0 0 0 0 .14  0 0 0 2.5 -1.4", true),
    noise("rustPits", "0.4", 2, 2, "0 0 0 0 .12  0 0 0 0 .04  0 0 0 0 .02  0 0 0 6 -3.5", true),
    `<filter id="${p}soft"><feGaussianBlur stdDeviation="6"/></filter>`,
    `<filter id="${p}edgeSoft"><feGaussianBlur stdDeviation="2"/></filter>`,
    `<filter id="${p}textSoft" filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"><feGaussianBlur stdDeviation="1.5"/></filter>`,
  ].join("");
}

export function splatter(colors: string[], W: number, H: number, seed: number): string {
  const r = rng(seed * 7919);
  const out: string[] = [];
  for (let i = 0; i < 14; i++) {  // long thin drips
    let x = r() * W, y = r() * H, d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let k = 0; k < 4; k++) {
      x += (r() - 0.5) * 140;
      y += (r() - 0.5) * 60;
      d += ` Q${(x + (r() - 0.5) * 60).toFixed(1)} ${(y + (r() - 0.5) * 40).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    out.push(`<path d="${d}" fill="none" stroke="${colors[i % 2]}" stroke-width="${(0.5 + r() * 1.3).toFixed(2)}" stroke-linecap="round" opacity=".9"/>`);
  }
  for (let i = 0; i < 40; i++) {  // drops
    out.push(`<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * H).toFixed(1)}" r="${(0.4 + r() * 1.6).toFixed(2)}" fill="${colors[i % 2]}"/>`);
  }
  return out.join("");
}

/**
 * What a style looks like: background CSS, an SVG texture, whether it gets
 * the gloss, the head's housing color, the matching fastener color, and
 * whether its text should be dark ("light" style) or light ("dark" style).
 */
export function drawStyle(config: { finish: string; pattern?: number }, paint: string, p: string, W: number, H: number): Look {
  const { finish } = config;
  const seed = config.pattern ?? DEFAULT_PATTERN;
  const rect = (attrs: string) => `<rect width="100%" height="100%" ${attrs}/>`;
  const tone = (color: string) => (luma(color) > 0.6 ? "light" : "dark");
  const menu = (color: string): Plain => ({ color, ...textOn(color) });
  if (finish === "none") {
    // The theme's own tile card: only the head and the fasteners are drawn
    return { bg: "none", svg: "", housing: paint, metal: paint, tone: null, theme: true };
  }
  if (finish === "polished") {
    return {
      bg: polishedBackground(config.pattern),
      svg: rect(`filter="url(#${p}mottle)"`) + rect(`filter="url(#${p}mottleDark)"`),
      housing: "#b4b9be", metal: "#c3c8cc", tone: "light", menu: menu("#959a9f"), // the middle of the metal, between its reflections
    };
  }
  if (finish === "brushed") {
    return {
      bg: `${POLISH}, radial-gradient(120% 140% at 30% 0%, #c9cdd1 0%, #b3b8bd 50%, #9da3a9 100%)`,
      svg: rect(`filter="url(#${p}matte)"`) + rect(`filter="url(#${p}matteDark)"`),
      housing: "#aeb3b8", metal: "#b8bdc2", tone: "light", menu: menu("#b3b8bd"), // the middle of the metal
    };
  }
  if (finish === "painted") {
    return { bg: `${sheen(config.pattern, POLISH, 0.5)}, linear-gradient(180deg, ${shade(paint, 1.3)}, ${paint} 55%, ${shade(paint, 0.72)})`, svg: "", housing: paint, metal: paint, tone: tone(paint), title: textOn(paint), menu: menu(paint) };
  }
  if (finish === "rusted") {
    // Gray metal with heavy rust in patches and a lighter, speckled stain
    // around them; the pattern number moves the patches
    const mask = (id: string, matrix: string) =>
      `<filter id="${p}${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
      `<feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="5" seed="${seed}"/>` +
      `<feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${matrix}"/></filter>`;
    const use = (f: string) => rect(`filter="url(#${p}${f})"`);
    return {
      bg: `${POLISH_SOFT}, ${ALUMINUM}`,
      svg: use("mottleDark"),
      pattern: `<defs>${mask("heavy", "0 0 0 10 -5.9")}${mask("light", "0 0 0 3 -1.35")}
              <filter id="${p}specks" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.3" numOctaves="2" seed="${seed + 7}"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .2  0 0 0 0 .06  0 0 0 6 -3.4"/></filter>
              <mask id="${p}H">${use("heavy")}</mask><mask id="${p}L">${use("light")}</mask></defs>
            <g mask="url(#${p}L)">${rect('fill="#b0602a" opacity=".5"')}${use("specks")}</g>
            <g mask="url(#${p}H)">${rect('fill="#6a2e12"')}${use("rustBlotch")}${use("rustScale")}${use("rustGrain")}${use("rustPits")}</g>`,
      housing: "#b3aaa2", metal: "#b0a294", tone: "light", title: textOn("#9da2a7"), menu: menu("#9da2a7"), // the middle of the bare metal
    };
  }
  const [group, c] = finish.split("_");
  if (group === "color") {  // glossy solid paint
    const color = COLOR[c];
    return { bg: `${sheen(config.pattern, GLOSS, 0.24)}, linear-gradient(180deg, ${shade(color, 1.25)}, ${color} 50%, ${shade(color, 0.65)})`, svg: "", housing: color, metal: color, tone: tone(color), title: textOn(color), menu: menu(color) };
  }
  if (group === "artsy") {  // paint splatter
    const color = ARTSY[c];
    return {
      bg: `linear-gradient(180deg, ${shade(color, 1.15)}, ${color} 55%, ${shade(color, 0.8)})`,
      svg: "", pattern: splatter(SPLATTER[c], W, H, seed + c.length), gloss: true, housing: color, metal: color, tone: tone(color), title: textOn(color), menu: menu(color),
    };
  }
  // Army: worn paint showing rust (near-black on Army Red) in patches and
  // along the edges, and a stenciled star
  const color = ARMY[c];
  const star = c === "white" ? "#a3261c" : "#e9e9e6";
  const wear = c === "red" ? "0 0 0 0 .02  0 0 0 0 .015  0 0 0 0 .012" : "0 0 0 0 .42  0 0 0 0 .2  0 0 0 0 .07";
  const edge = c === "red" ? "0 0 0 0 .02  0 0 0 0 .015  0 0 0 0 .012" : "0 0 0 0 .38  0 0 0 0 .18  0 0 0 0 .06";
  const sx = W / 2, sy = H / 2;  // centered on the card
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 7 : 17;
    return `${(sx + r * Math.cos(a)).toFixed(1)},${(sy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return {
    bg: `linear-gradient(180deg, ${shade(color, 1.08)}, ${color} 60%, ${shade(color, 0.82)})`,
    svg: "",
    pattern: `<defs>
            <filter id="${p}wear" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.045 0.06" numOctaves="4" seed="${seed}"/><feColorMatrix values="${wear}  0 0 0 -14 4.6"/></filter>
            <filter id="${p}edge" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed="${seed + 50}"/><feColorMatrix values="${edge}  0 0 0 -10 4.3"/></filter>
            <mask id="${p}edgeMask">${rect('fill="white"')}<rect x="16" y="14" width="${Math.max(0, W - 32)}" height="${Math.max(0, H - 28)}" rx="8" fill="black" filter="url(#${p}soft)"/></mask>
          </defs>
          <polygon points="${points}" fill="${star}" opacity=".85"/>
          ${rect(`filter="url(#${p}wear)"`)}
          ${rect(`filter="url(#${p}edge)" mask="url(#${p}edgeMask)"`)}`,
    gloss: true, housing: color, metal: color, tone: tone(color), title: textOn(color), menu: menu(color),
  };
}
