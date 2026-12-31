// The Lampster card: Home Assistant's tile card for The Lampster, in a metal
// or Lampster finish (see card/card.ts)
import { CARD_TYPE, EDITOR_TYPE, VERSION } from "./const";
import { LampsterCard } from "./card/card";
import { LampsterCardEditor } from "./editor/card-editor";

if (!customElements.get(CARD_TYPE)) {
  customElements.define(CARD_TYPE, LampsterCard);
  customElements.define(EDITOR_TYPE, LampsterCardEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: CARD_TYPE,
    name: "The Lampster",
    description: "A tile card for The Lampster, in a metal or Lampster finish with fasteners.",
    preview: true,
    documentationURL: "https://github.com/GizmoGoody/lampster-card#readme",
  });
  console.info(`%c THE LAMPSTER CARD %c ${VERSION} `, "color: #fff; background: #555; font-weight: bold", "color: #fff; background: #e0201b");
}
