import { css } from "lit";

export const editorStyles = css`
  ha-expansion-panel {
    display: block; margin-top: 24px;
    --expansion-panel-content-padding: 0;
    border-radius: var(--ha-border-radius-md, 8px);
    --ha-card-border-radius: var(--ha-border-radius-md, 8px);
  }
  ha-expansion-panel ha-svg-icon { color: var(--secondary-text-color); }
  ha-expansion-panel > [slot="header"] { margin: 0; font-size: inherit; font-weight: inherit; }
  .content { padding: 12px; }
  ha-form { display: block; }
  .row { display: flex; align-items: center; gap: 12px; margin: 24px 0; }
  .row ha-form { flex: 1; }
  .label { color: var(--primary-text-color); margin-bottom: 8px; }
  .choices { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 24px; }
  .choices button {
    width: 56px; height: 56px; padding: 0; display: grid; place-items: center; cursor: pointer;
    background: var(--card-background-color, transparent);
    border: 1px solid var(--outline-color, var(--divider-color)); border-radius: var(--ha-border-radius-md, 8px);
  }
  .choices button[aria-checked="true"] {
    border: 2px solid var(--primary-color);
    background: color-mix(in srgb, var(--primary-color) 12%, transparent);
  }
  .choices button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .choices img { width: 36px; height: 36px; pointer-events: none; }
`;
