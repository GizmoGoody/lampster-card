// Fasteners: the kinds, their spacing, how they are drawn and where they go
import type { Choice } from "./styles";

export const FASTENERS: Choice[] = [["rivets", "Rivets"], ["phillips", "Phillips"], ["hex", "Hex"], ["socket", "Socket"], ["none", "None"]];
export interface Spacing {
  gaps: number;
  ends: boolean;
  value: number | string;
}

type Point = [x: number, y: number];

/**
 * Fastener spacing: the number is how many gaps each long edge is divided
 * into (0 is corners only). An E after it (such as 4E) puts one fastener at
 * each end of a single-row card instead of in its corners. The E is set in
 * YAML only; the editor offers the fractions and keeps an E that is there.
 */
export const GAPS: Choice<number>[] = [[0, "Corners"], [2, "1/2"], [4, "1/4"], [8, "1/8"], [16, "1/16"], [32, "1/32"], [64, "1/64"]];
export function parseSpacing(value: unknown): Spacing | null {
  const m = String(value).trim().match(/^(\d+)\s*(E?)$/i);
  const gaps = Number(m?.[1]);
  if (!m || !GAPS.some(([n]) => n === gaps)) return null;
  return { gaps, ends: Boolean(m[2]), value: m[2] ? `${gaps}E` : gaps };
}

/** Every spacing, as it is saved. */
export const SPACINGS: Choice<number | string>[] = [...GAPS, ...GAPS.map(([gaps, label]): Choice => [`${gaps}E`, `${label}, ends`])];

// Fasteners take their color from "color" on each <use>, so they can match the style or be custom
export function fastenerSymbols(p: string): string {
  return `
    <radialGradient id="${p}shine" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".45" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
    <linearGradient id="${p}face" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
    <symbol id="${p}rivets" viewBox="0 0 12 12">
      <circle cx="6.4" cy="6.9" r="4.6" fill="rgba(0,0,0,.4)"/><circle cx="6" cy="6" r="4.4" fill="currentColor"/><circle cx="6" cy="6" r="4.4" fill="url(#${p}shine)"/>
    </symbol>
    <symbol id="${p}phillips" viewBox="0 0 12 12">
      <circle cx="6.4" cy="6.9" r="5" fill="rgba(0,0,0,.4)"/><circle cx="6" cy="6" r="4.8" fill="currentColor"/><circle cx="6" cy="6" r="4.8" fill="url(#${p}shine)" opacity=".8"/>
      <path d="M6 2.9v6.2M2.9 6h6.2" stroke="rgba(0,0,0,.65)" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M6.35 3.2v5.6M3.2 6.35h5.6" stroke="rgba(255,255,255,.25)" stroke-width=".4"/>
    </symbol>
    <symbol id="${p}hex" viewBox="0 0 12 12">
      <polygon points="6.5,1.4 10.9,3.9 10.9,9 6.5,11.5 2.1,9 2.1,3.9" fill="rgba(0,0,0,.4)"/>
      <polygon points="6,.8 10.5,3.4 10.5,8.6 6,11.2 1.5,8.6 1.5,3.4" fill="currentColor"/>
      <polygon points="6,.8 10.5,3.4 10.5,8.6 6,11.2 1.5,8.6 1.5,3.4" fill="url(#${p}face)"/>
      <polygon points="6,2.4 9.1,4.2 9.1,7.8 6,9.6 2.9,7.8 2.9,4.2" fill="currentColor"/>
      <polygon points="6,2.4 9.1,4.2 9.1,7.8 6,9.6 2.9,7.8 2.9,4.2" fill="url(#${p}shine)" opacity=".55"/>
    </symbol>
    <symbol id="${p}socket" viewBox="0 0 12 12">
      <circle cx="6.4" cy="6.9" r="5" fill="rgba(0,0,0,.4)"/><circle cx="6" cy="6" r="4.8" fill="currentColor"/><circle cx="6" cy="6" r="4.8" fill="url(#${p}face)"/>
      <circle cx="6" cy="6" r="4.1" fill="none" stroke="rgba(255,255,255,.3)" stroke-width=".4"/>
      <polygon points="6,3.7 8,4.85 8,7.15 6,8.3 4,7.15 4,4.85" fill="rgba(0,0,0,.7)"/>
      <polygon points="8,4.85 8,7.15 6,8.3" fill="rgba(255,255,255,.18)"/>
    </symbol>`;
}

/**
 * Where the fasteners go. Every fastener is the same distance (inset) from
 * its nearest edge; the corner ones are measured from the rounded corner.
 *
 * Spacing 0 is corners only; otherwise each long edge is divided into
 * "spacing" gaps, and each short edge is halved again whenever the long-edge
 * gap is at most half of the short edge's current gap.
 *
 * A single-row card can instead have one fastener at each end, centered
 * between the top and bottom (ends), with the top and bottom edges divided
 * by the spacing and none along the ends.
 */
export function fastenerPositions(spacing: number, W: number, H: number, radius: number, inset: number, ends: boolean): Point[] {
  if (ends) {
    const points: Point[] = [[inset, H / 2], [W - inset, H / 2]];
    const gap = (W - 2 * inset) / Math.max(spacing, 1);
    for (let i = 1; i < spacing; i++) points.push([inset + i * gap, inset], [inset + i * gap, H - inset]);
    return points;
  }
  const c = radius - (radius - inset) / Math.SQRT2;
  const points: Point[] = [[c, c], [W - c, c], [c, H - c], [W - c, H - c]];
  if (!spacing) return points;
  const wide = W >= H;
  const long = wide ? W : H, short = wide ? H : W;
  const L = long - 2 * c, S = short - 2 * c, gap = L / spacing;
  let shortParts = 1;
  while (gap <= S / (shortParts * 2)) shortParts *= 2;
  const add = (a: number, b: number) => points.push(wide ? [a, b] : [b, a]);
  for (let i = 1; i < spacing; i++) {
    add(c + i * gap, inset);
    add(c + i * gap, short - inset);
  }
  for (let i = 1; i < shortParts; i++) {
    add(inset, c + (i * S) / shortParts);
    add(long - inset, c + (i * S) / shortParts);
  }
  return points;
}

// A small picture of each fastener for the Fasteners choice
export function fastenerPicture(kind: string): string {
  const body = kind === "none"
    ? `<circle cx="6" cy="6" r="4.4" fill="none" stroke="#8a9096" stroke-width=".6" stroke-dasharray="1.2 1"/>`
    : `<defs>${fastenerSymbols("f")}</defs><use href="#f${kind}" color="#b9bfc5" width="12" height="12"/>`;
  return "data:image/svg+xml," + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 12 12" width="40" height="40">${body}</svg>`);
}
