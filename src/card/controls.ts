// The controls inside Home Assistant's features: finding them, measuring
// their corners, and their console look
import { shade } from "../lampster/colors";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The area a feature (or a color favorite) takes, with its control's corner radius. */
export interface Area extends Box {
  radius: number;
  /** A toggle. */
  slide?: boolean;
  /** A menu. */
  menu?: boolean;
}

/** Where the tile card's icon and controls are, in the card's own pixels. */
export interface Controls {
  icon: Box[];
  /** The title and state: each line's text. */
  lines: Box[];
  features: Area[];
  sliders: HTMLElement[];
  /** Home Assistant's hue controls: a spectrum that slides under a marker in the middle. */
  scrubbers: HTMLElement[];
  swatches: HTMLElement[];
  switches: HTMLElement[];
  menus: HTMLElement[];
}

// Elements matching a selector, looking inside shadow roots (a few levels deep)
export function findDeep(el: Element, selector: string, depth = 5): HTMLElement[] {
  const root = el.shadowRoot;
  if (!root || depth === 0) return [];
  const found = [...root.querySelectorAll<HTMLElement>(selector)];
  for (const child of root.querySelectorAll("*")) found.push(...findDeep(child, selector, depth - 1));
  return found;
}

// A corner radius as drawn: CSS limits it to half the shorter side, so a
// theme's "pill" radius (such as 9999px) draws as a half circle
export const drawnRadius = (radius: number, w: number, h: number): number => Math.max(0, Math.min(radius, w / 2, h / 2));

// The corner radius of a control, as drawn, in the card's own pixels: the
// roundest element inside it (through its shadow roots) that is about its
// size. Sizes on screen are divided by the scale (the editor preview zooms);
// the radius from the style is already in the card's own pixels.
export function controlRadius(el: Element, scale: number): number {
  const outer = el.getBoundingClientRect();
  let found = 0;
  let stack = [el];
  for (let depth = 0; depth < 6 && stack.length; depth++) {
    const next: Element[] = [];
    for (const node of stack) {
      for (const child of node.shadowRoot ? node.shadowRoot.querySelectorAll("*") : []) {
        const r = child.getBoundingClientRect();
        if (Math.abs(r.width - outer.width) < 3 * scale && Math.abs(r.height - outer.height) < 3 * scale) {
          const radius = parseFloat(getComputedStyle(child).borderTopLeftRadius) || 0;
          found = Math.max(found, drawnRadius(radius, r.width / scale, r.height / scale));
        }
        if (child.shadowRoot) next.push(child);
      }
    }
    stack = next;
  }
  return found || drawnRadius(12, outer.width / scale, outer.height / scale);
}

/**
 * A slider in a channel: the unused part shows the channel's floor, and
 * the used part looks like a slatted roll-up door sliding along it, with no
 * handle; its end is a raised ridge. The marker of a slider that shows a
 * scale (color temperature, saturation) becomes a loupe. The slider's shape is not changed, and the channel around it is concentric
 * with it. This styles parts inside Home Assistant's slider; if an update
 * renames them, the slider simply keeps its usual look.
 *
 * With every features style, the color temperature slider moves in 100 K
 * steps.
 */
const TEMPERATURE_STEP = 100;

/**
 * A round loupe in a beveled bezel of the card's material (--lampster-bezel),
 * filled with only the color it is on: the control's own gradient, magnified
 * so far that one color fills the glass, so it follows the marker while it
 * is dragged. The gradient repeats, as a hue control's value can be outside
 * 0 to 1 while its spectrum goes around.
 */
const BEZEL = `
  border: 0; border-radius: 50%; background: var(--lampster-bezel, #c3c8cc);
  box-shadow: 0 0 3px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.6), inset 0 -1px 0 rgba(0,0,0,.35);`;
const glass = (gradient: string): string => `
  inset: 4px; width: auto; height: auto; margin: 0; border-radius: 50%;
  background:
    radial-gradient(70% 55% at 32% 25%, rgba(255,255,255,.75), rgba(255,255,255,0) 60%),
    radial-gradient(circle, rgba(0,0,0,0) 60%, rgba(0,0,0,.18)),
    var(${gradient});
  background-size: 100% 100%, 100% 100%, 100000% 100%;
  background-position: 0 0, 0 0, calc(var(--value, 0) * 100%) 50%;
  background-repeat: no-repeat, no-repeat, repeat-x;
  box-shadow: inset 0 0 3px rgba(0,0,0,.5);`;
/** Turn the loupe on (or off) for a control, in the bezel of the card's material. */
function setLoupe(control: HTMLElement, on: boolean, bezel: string): void {
  control.toggleAttribute("lampster-loupe", on);
  if (on) control.style.setProperty("--lampster-bezel", bezel);
  else control.style.removeProperty("--lampster-bezel");
}

let sliderSheet: CSSStyleSheet | undefined;
export function styleSlider(slider: HTMLElement & { step?: number }, on: boolean, bezel: string): void {
  const root = slider.shadowRoot;
  if (!root) return;
  if (!sliderSheet) {
    sliderSheet = new CSSStyleSheet();
    sliderSheet.replaceSync(`
      .tooltip { z-index: 3; }
      :host([lampster-channel]) .slider .slider-track-background { opacity: 0; }
      :host([lampster-channel]) .slider .slider-track-bar {
        background-image:
          repeating-linear-gradient(90deg,
            rgba(255,255,255,.28) 0, rgba(255,255,255,.08) 4px, rgba(0,0,0,.12) 8px,
            rgba(0,0,0,.6) 8px, rgba(0,0,0,.6) 10px),
          linear-gradient(180deg, rgba(255,255,255,.3), rgba(255,255,255,0) 40%, rgba(0,0,0,.3));
        box-shadow: inset 0 1px 0 rgba(255,255,255,.3), inset 0 -1px 0 rgba(0,0,0,.35);
      }
      :host([lampster-channel]) .slider .slider-track-bar::after {
        top: 0; bottom: 0; right: 0; margin: 0; width: 5px; height: auto;
        border-top-right-radius: inherit; border-bottom-right-radius: inherit;
        background: linear-gradient(90deg, rgba(255,255,255,.35) 0, rgba(0,0,0,.55) 1px, rgba(0,0,0,.75) 55%, rgba(0,0,0,.6));
        box-shadow: -1px 0 0 rgba(255,255,255,.3), 1px 0 2px rgba(0,0,0,.55);
      }
      :host([lampster-loupe]) .slider .slider-track-cursor {
        --cursor-size: calc(var(--control-slider-thickness) - 4px);
        top: 50%; bottom: auto; margin-top: calc(var(--cursor-size) / -2);
        width: var(--cursor-size); height: var(--cursor-size);${BEZEL}
      }
      :host([lampster-loupe]) .slider .slider-track-cursor::after {${glass("--control-slider-background")}
      }
      :host([lampster-loupe][lampster-away]) .container:not(.pressed) .slider .slider-track-cursor { display: none; }
    `);
  }
  if (!root.adoptedStyleSheets.includes(sliderSheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sliderSheet];
  if (isTemperature(slider) && slider.step !== TEMPERATURE_STEP) slider.step = TEMPERATURE_STEP;
  // The slatted bar only for sliders whose unused part is a dim copy of the
  // bar (such as brightness); a slider showing a scale keeps its look
  const scale = slider.getAttribute("mode") === "cursor";
  const opacity = parseFloat(getComputedStyle(slider).getPropertyValue("--control-slider-background-opacity"));
  slider.toggleAttribute("lampster-channel", on && !scale && !(opacity >= 1));
  setLoupe(slider, on && scale, bezel);
}

// A beveled ring in a material's color, lit from the top left
export const bezelOf = (color: string): string =>
  `conic-gradient(from 210deg, ${shade(color, 1.45)}, ${shade(color, 0.55)} 25%, ${shade(color, 1.2)} 45%, ` +
  `${shade(color, 0.5)} 65%, ${shade(color, 1.45)} 85%, ${color})`;

/**
 * Console styling for other controls, by an attribute on the control: color
 * favorites as 3D keys that press in when touched (and stay in while they
 * match the light), and the toggle as a slide whose tab is beveled and
 * whose off side shows the channel's floor. Like the slider, this styles
 * parts inside Home Assistant's controls; if an update renames them, they
 * keep their usual look.
 */
const CONTROL_SHEET = `
  :host([lampster-key]) button {
    background-image: linear-gradient(180deg, rgba(255,255,255,.35), rgba(255,255,255,0) 45%, rgba(0,0,0,.18));
    box-shadow: inset 0 1px 0 rgba(255,255,255,.55), inset 0 -2px 2px rgba(0,0,0,.3), 0 2px 3px rgba(0,0,0,.5);
    transition: transform 120ms ease-in-out, box-shadow 120ms ease-in-out;
  }
  :host([lampster-key]) button:active,
  :host([lampster-key][lampster-pressed]) button {
    transform: translateY(1px) scale(.96);
    background-image: linear-gradient(180deg, rgba(0,0,0,.22), rgba(0,0,0,0) 55%, rgba(255,255,255,.08));
    box-shadow: inset 0 2px 4px rgba(0,0,0,.55), inset 0 -1px 0 rgba(255,255,255,.2);
  }
  @media (prefers-reduced-motion: reduce) {
    :host([lampster-key]) button { transition: none; }
  }
  :host([lampster-loupe]) .window { top: 2px; bottom: 2px; width: auto; aspect-ratio: 1;${BEZEL} }
  :host([lampster-loupe]) .window::after { content: ""; position: absolute;${glass("--control-scrubber-background")} }
  :host([lampster-loupe][lampster-away]) .container:not(.pressed) .window { display: none; }
  :host([lampster-slide]) .switch .background,
  :host([lampster-slide]) .switch:hover .background,
  :host([lampster-slide]) .switch:focus-visible .background { opacity: 0 !important; }
  :host([lampster-slide]) { --control-switch-padding: 0px !important; }
  :host([lampster-slide]) .switch { padding: 0 !important; }
  :host([lampster-slide]) .switch .button {
    position: relative;
    background-color: var(--control-switch-on-color);
    background-image:
      linear-gradient(180deg, rgba(255,255,255,.4), rgba(255,255,255,.05) 40%, rgba(0,0,0,.05) 60%, rgba(0,0,0,.3));
    box-shadow:
      inset 0 1px 0 rgba(255,255,255,.6), inset 0 -1px 0 rgba(0,0,0,.35),
      inset 1px 0 0 rgba(255,255,255,.25), inset -1px 0 0 rgba(0,0,0,.25),
      0 1px 2px rgba(0,0,0,.55);
  }
  /* A shallow dish in the tab, for a thumb to rest in */
  :host([lampster-slide]) .switch .button::after {
    content: ""; position: absolute; inset: 4px;
    border-radius: 9999px;
    background: radial-gradient(ellipse at 50% 30%, rgba(0,0,0,.26), rgba(0,0,0,.1) 55%, rgba(255,255,255,.1));
    box-shadow: inset 0 2px 3px rgba(0,0,0,.35), inset 0 -1px 1px rgba(255,255,255,.35);
  }
  :host([lampster-slide]) .switch .button ha-svg-icon,
  :host([lampster-slide]) .switch .button slot { display: none; }
`;
let controlSheet: CSSStyleSheet | undefined;
export function styleControl(control: HTMLElement, attribute: string, on: boolean): void {
  const root = control.shadowRoot;
  if (!root) return;
  if (!controlSheet) {
    controlSheet = new CSSStyleSheet();
    controlSheet.replaceSync(CONTROL_SHEET);
  }
  if (!root.adoptedStyleSheets.includes(controlSheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, controlSheet];
  control.toggleAttribute(attribute, on);
}

/**
 * A hue control: its marker becomes the same loupe, and stays in the middle
 * while the spectrum slides under it, as Home Assistant has it.
 */
export function styleScrubber(scrubber: HTMLElement, on: boolean, bezel: string): void {
  styleControl(scrubber, "lampster-loupe", on);
  setLoupe(scrubber, on, bezel);
}

/**
 * A menu in the finish's own color: its text, icon and arrow in the color
 * that reads best on it, fainter while the lamp is unavailable, and no gray
 * shade of Home Assistant's over it.
 */
export function styleMenu(menu: HTMLElement, plain: { text: string; shadow: string; disabled: string } | undefined): void {
  for (const [property, value] of [
    ["--primary-text-color", plain?.text], ["--disabled-color", plain?.disabled], ["text-shadow", plain?.shadow], ["--control-select-menu-background-opacity", plain && "0"],
  ] as const) {
    if (value) menu.style.setProperty(property, value);
    else menu.style.removeProperty(property);
  }
}

// The measured layout as text, to tell whether it moved: positions and
// sizes only. (The controls themselves cannot be turned into text: Home
// Assistant's controls hold data that refers back to itself.)
export const layoutSignature = (controls: Controls): string =>
  [...controls.icon, ...controls.lines, ...controls.features].map((b: Box | Area) => `${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.w)},${Math.round(b.h)},${Math.round("radius" in b ? b.radius : 0)}`).join(";");

/** Whether a slider is Home Assistant's color temperature slider. */
export const isTemperature = (slider: HTMLElement): boolean =>
  (slider.getRootNode() as ShadowRoot).host?.localName === "hui-light-color-temp-card-feature";
