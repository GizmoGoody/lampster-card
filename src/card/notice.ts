// The note above a card while the dashboard is edited
import { css, html, nothing, type TemplateResult } from "lit";

export const noticeStyles = css`
  :host([noted]) { display: flex; flex-direction: column; }
  :host([noted]) .frame { flex: 1; min-height: 0; height: auto; }
  ha-alert { display: block; margin-bottom: 8px; }
`;

let alertLoaded = false;

/** One of Home Assistant's alerts with every text there is, or nothing. */
export function cardNotice(texts: string[]): TemplateResult | typeof nothing {
  const said = texts.filter(Boolean);
  if (!said.length) return nothing;
  if (!alertLoaded && !customElements.get("ha-alert")) {
    // Home Assistant loads its alert with the markdown card
    alertLoaded = true;
    window.loadCardHelpers?.().then((helpers) => helpers.createCardElement({ type: "markdown", content: "" }));
  }
  return html`<ha-alert alert-type="info">${said.join(" ")}</ha-alert>`;
}
