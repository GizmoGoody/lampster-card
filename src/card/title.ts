// The title and state, on a plain area in the finish's own color
import type { Box } from "./controls";

/**
 * Where the title and state are written, in the card's own pixels: the text
 * itself, not the room it has. A text that is cut off ends with its room.
 */
export function textBox(info: Element, frame: HTMLElement): Box | undefined {
  const rects: DOMRect[] = [];
  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim() && !["STYLE", "SCRIPT"].includes(node.parentElement?.tagName ?? "")) {
      const range = document.createRange();
      range.selectNodeContents(node);
      rects.push(...[...range.getClientRects()].filter((r) => r.width && r.height));
    }
    const root = (node as Element).shadowRoot;
    if (root) walk(root);
    node.childNodes.forEach(walk);
  };
  walk(info);
  if (!rects.length) return undefined;
  const origin = frame.getBoundingClientRect(), scale = origin.width / frame.offsetWidth || 1, room = info.getBoundingClientRect();
  const left = Math.max(room.left, Math.min(...rects.map((r) => r.left))), right = Math.min(room.right, Math.max(...rects.map((r) => r.right)));
  const top = Math.min(...rects.map((r) => r.top)), bottom = Math.max(...rects.map((r) => r.bottom));
  return { x: (left - origin.left) / scale, y: (top - origin.top) / scale, w: (right - left) / scale, h: (bottom - top) / scale };
}

/** A mask from nothing to full and back, with a smooth step of the fade's width on each side. */
function ramp(angle: number, from: number, to: number, fade: number): string {
  const steps = Array.from({ length: 11 }, (_, i) => i / 10).map((v) => [v, v * v * (3 - 2 * v)]);
  return `linear-gradient(${angle}deg, ${[
    ...steps.map(([v, a]) => `rgba(0,0,0,${a.toFixed(3)}) ${(from - fade * (1 - v)).toFixed(1)}px`),
    ...[...steps].reverse().map(([v, a]) => `rgba(0,0,0,${a.toFixed(3)}) ${(to + fade * (1 - v)).toFixed(1)}px`),
  ].join(", ")})`;
}

/** The area's style: the finish's color behind the text, fading out around it. */
export const plainArea = (color: string, { x, y, w, h }: Box): Record<string, string> => ({
  background: color,
  maskImage: `${ramp(90, x - 1, x + w + 1, 72)}, ${ramp(180, y + 2, y + h - 2, 14)}`,
  maskComposite: "intersect",
});
