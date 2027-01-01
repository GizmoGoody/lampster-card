// Only to draw the README's pictures, not to be merged: a section's width, at
// twice the size.
(() => {
  const { deep, gallery, test, tileOf } = window.cardUi;
  test("nothing to test here", async () => {});
  const features = ["light-brightness", "light-color-temp", "light-color-favorites", "toggle"].map((type, i) => ({ type, ...(i < 2 ? { views: { compact: true } } : {}) }));
  const entity = "light.lampster", name = "The Lampster";
  const finishes = ["polished", "brushed", "rusted", "painted", "army_green", "army_blue", "artsy_white", "artsy_red", "color_gold", "color_green"];
  gallery(() => [
    { name: "main", config: { entity, name, features, style: { finish: "rusted" }, fasteners: { spacing: 8 } } },
    ...["collapsed", "compact", "expanded"].map((view) => ({ name: view, config: { entity, name, features } })),
    ...finishes.map((finish) => ({ name: finish, config: { entity, name, features: features.slice(0, 1), style: { finish }, features_options: { title_row: true } } })),
    ...["match", "flat", "console"].map((style) => ({ name: `style-${style}`, config: { entity, name, features, style: { finish: "rusted" }, features_options: { style } } })),
  ]);
  setInterval(() => {
    const stage = document.querySelector("home-assistant")?.shadowRoot.getElementById("card-stage");
    if (!stage) return;
    Object.assign(stage.style, { width: "1040px", gridTemplateColumns: "492px 492px", alignItems: "start", transformOrigin: "0 0", transform: "scale(2)" });
    [...stage.querySelectorAll("lampster-card")].slice(1, 3).forEach((card, i) => {
      card.style.height = "auto"; // not as high as the card next to it
      const view = ["collapsed", "compact"][i];
      if (card._view !== view) { card._view = view; card._configureTile(); }
    });
  }, 30);
  window.cardUi.readability = async (picture, { x, y }) => window.__galleryCards.map(({ name, el }) => {
    const r = el.getBoundingClientRect();
    return { name: `place ${name}`, ok: true, detail: JSON.stringify({ x: r.left + scrollX - x, y: r.top + scrollY - y, width: r.width, height: r.height }) };
  });
})();
