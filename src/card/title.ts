// The title and state, on a plain area in the finish's own color
import type { Box } from "./controls";

/**
 * Where the title and state are written, in the card's own pixels: a box for
 * each line, as wide as its text. A line that is cut off ends with its room.
 */
export function textLines(info: Element, frame: HTMLElement): Box[] {
  const room = info.getBoundingClientRect();
  const lines: { left: number; right: number; top: number; bottom: number }[] = [];
  const add = (r: DOMRect): void => {
    const left = Math.max(r.left, room.left), right = Math.min(r.right, room.right);
    if (right <= left || !r.height) return;
    // Texts side by side, such as the parts of a state, are one line
    const middle = (r.top + r.bottom) / 2;
    const line = lines.find((l) => middle > l.top && middle < l.bottom);
    if (!line) lines.push({ left, right, top: r.top, bottom: r.bottom });
    else Object.assign(line, { left: Math.min(line.left, left), right: Math.max(line.right, right), top: Math.min(line.top, r.top), bottom: Math.max(line.bottom, r.bottom) });
  };
  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim() && !["STYLE", "SCRIPT"].includes(node.parentElement?.tagName ?? "")) {
      const range = document.createRange();
      range.selectNodeContents(node);
      [...range.getClientRects()].forEach(add);
    }
    const root = (node as Element).shadowRoot;
    if (root) walk(root);
    node.childNodes.forEach(walk);
  };
  walk(info);
  const origin = frame.getBoundingClientRect(), scale = origin.width / frame.offsetWidth || 1;
  return lines.map((l) => ({ x: (l.left - origin.left) / scale, y: (l.top - origin.top) / scale, w: (l.right - l.left) / scale, h: (l.bottom - l.top) / scale }));
}
