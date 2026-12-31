// The Lampster card: Home Assistant's tile card for The Lampster, in a metal
// or Lampster finish (see card/card.ts)
import { define, printBadge } from "@gizmogoody/card-package";
import { CARD_TYPE, EDITOR_TYPE, VERSION } from "./const";
import { LampsterCard } from "./card/card";
import { LampsterCardEditor } from "./editor/card-editor";

if (!customElements.get(CARD_TYPE)) {
  define(CARD_TYPE, LampsterCard);
  define(EDITOR_TYPE, LampsterCardEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: CARD_TYPE,
    name: "The Lampster",
    description: "A tile card for The Lampster, in a metal or Lampster finish with fasteners.",
    preview: true,
    documentationURL: "https://github.com/GizmoGoody/lampster-card#readme",
  });
  printBadge({
    icon: "💡",
    name: "The Lampster card",
    version: VERSION,
    description: "Controls The Lampster, in a metal or Lampster finish.",
    repo: "lampster-card",
  });
}
