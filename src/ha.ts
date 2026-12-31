// The parts of Home Assistant's frontend the card uses
// (replaced by the card package's own when the card takes its parts)

/** A card's configuration, as saved. */
export type Config = Record<string, any>;

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
}

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  entities?: Record<string, { platform?: string }>;
  callService(domain: string, service: string, data?: Record<string, unknown>): Promise<unknown>;
}

/** Home Assistant's tile card, as an element. */
export interface TileCard extends HTMLElement {
  setConfig(config: Config): void;
  hass?: HomeAssistant;
  preview?: boolean;
  layout?: string;
  updateComplete?: Promise<unknown>;
  getCardSize?(): number | Promise<number>;
  getGridOptions?(): Record<string, unknown>;
}

/** Home Assistant's tile card editor, as an element. */
export interface TileEditor extends HTMLElement {
  setConfig(config: Config): void;
  hass?: HomeAssistant;
  lovelace?: unknown;
}

declare global {
  interface Window {
    loadCardHelpers?: () => Promise<{ createCardElement(config: Config): HTMLElement }>;
    customCards?: Record<string, unknown>[];
  }
}
