/**
 * Checks of how a card is drawn, for every page that draws cards. addCard()
 * puts a card on the page; checkLooks() checks them all, by the IDs in
 * tests/SPEC.md. The pages name the options of the groups without their
 * group (style: the finish); grouped() is the configuration they stand for,
 * with every feature shown.
 */
const cards = [];
window.features = (...types) => types.map((type) => ({ type }));
window.everyFeature = features("light-brightness", "light-color-temp", "light-color-favorites", "light-effect", "toggle");

window.grouped = ({ style: finish, paint_color, head_color, pattern, features_style, title_row, last_full_width, ...config }) => {
  const given = (options) => Object.fromEntries(Object.entries(options).filter(([, value]) => value !== undefined));
  const style = given({ finish, paint_color, head_color, pattern }), features_options = given({ style: features_style, title_row, last_full_width });
  return {
    type: "custom:lampster-card", entity: "light.the_lampster", ...config, views: { card_load: "expanded", ...config.views },
    ...(Object.keys(style).length ? { style } : {}), ...(Object.keys(features_options).length ? { features_options } : {}),
  };
};

/** Add a card: a title, its configuration, its size, a CSS class on its cell, and what to expect (head, pressed). */
window.addCard = (title, config, { width = 400, height = 112, className = "", hass = makeHass(), ...expected } = {}) => {
  const card = document.createElement("lampster-card");
  card.setConfig(grouped(config));
  card.hass = hass;
  const cell = document.createElement("div");
  cell.className = className;
  place(title, cell, { width, height });
  cell.style.cssText = "width: 100%; height: 100%";
  cell.append(card);
  cards.push({ title, config, card, expected });
  return card;
};

/** The fasteners drawn, by their middles, and the card's size. */
window.fastenersOf = (card) => {
  const frame = card.shadowRoot.querySelector(".frame");
  const at = [...card.shadowRoot.querySelectorAll("#fasteners use")].map((use) => {
    const [x, y, size] = ["x", "y", "width"].map((name) => parseFloat(use.getAttribute(name)));
    return [x + size / 2, y + size / 2];
  });
  return { at, W: frame.clientWidth, H: frame.clientHeight };
};
/** What is drawn on the panel, without the ids that differ from card to card. */
window.drawingOf = (card) => [card.shadowRoot.getElementById("bg").style.background, card.shadowRoot.getElementById("texture").innerHTML]
  .join("\n").replace(/lc\d+/g, "lc");
window.headOf = (card) => decodeURIComponent(deep(card, "ha-tile-icon img")[0]?.src ?? "");

const near = (a, b, by = 1) => Math.abs(a - b) < by;

function checkLook({ title, config, card, expected }) {
  const root = card.shadowRoot, frame = root.querySelector(".frame"), tile = tileOf(card);
  const none = config.style === "none", style = none ? "match" : config.features_style ?? "console";

  check(`C-1 ${title}`, !!tile, "the tile card is inside the card");
  check(`C-2 ${title}`, [card, frame, tile].every((el) => getComputedStyle(el).overflow === "visible"), "nothing clips the tile card");
  check(`C-2 ${title}`, [...root.querySelectorAll(".clip")].every((el) => getComputedStyle(el).overflow === "hidden"), "the decorations are clipped to the outline");
  check(`C-3 ${title}`, headOf(card).startsWith("data:image/svg+xml"), "the head is shown in place of the icon");
  if (expected.head) check(`S-5 ${title}`, headOf(card).includes(`stop-color="${expected.head}"`), `the head is ${expected.head}`);

  const { at, W, H } = fastenersOf(card);
  if (config.fasteners?.type === "none") check(`N-1 ${title}`, !at.length, "no fasteners");
  else {
    check(`N-1 ${title}`, at.length > 0, `fasteners are drawn (${at.length})`);
    check(`N-2 ${title}`, at.every(([x, y]) => x > 0 && x < W && y > 0 && y < H), "every fastener is on the card");
    check(`N-2 ${title}`, at.every(([x, y]) => at.some(([x2, y2]) => near(x, x2, 0.5) && near(y2, H - y, 0.5))), "the top and bottom fasteners match");
  }

  const texture = root.getElementById("texture").innerHTML;
  const textured = !!texture.replace(/<defs>[\s\S]*?<\/defs>/, "").trim();
  const swatches = deep(tile, "ha-favorite-color-button");
  const areas = deep(tile, "hui-card-feature").filter((f) => !deep(f, "ha-favorite-color-button").length).length + swatches.length;
  const channels = [...root.querySelectorAll("#channels .channel")];
  const sliders = deep(tile, "ha-control-slider"), scrubbers = deep(tile, "ha-control-scrubber"), toggles = deep(tile, "ha-control-switch");
  const isTemperature = (slider) => slider.getAttribute("mode") === "cursor";
  check(`P-2 ${title}`, texture.includes("clear)") === (style !== "match" && textured && areas > 0), "the texture is kept off the features with Flat and Console only");
  for (const slider of sliders.filter(isTemperature)) check(`T-1 ${title}`, slider.step === 100, `color temperature in steps of 100 K (${slider.step})`);

  if (style !== "console") {
    check(`P-1 ${title}`, !channels.length, "no channels");
    check(`P-1 ${title}`, ![...sliders, ...scrubbers, ...swatches, ...toggles].some((el) => ["channel", "loupe", "key", "slide"].some((name) => el.hasAttribute(`lampster-${name}`))), "the controls keep Home Assistant's look");
    return;
  }
  check(`P-3 ${title}`, channels.length === areas, `a channel around each feature and color favorite (${channels.length} of ${areas})`);
  for (const slider of sliders) {
    const temperature = isTemperature(slider);
    check(`P-4 ${title}`, slider.hasAttribute("lampster-channel") === !temperature, temperature ? "the color temperature slider keeps its scale" : "the brightness slider's bar is slatted");
    check(`P-5 ${title}`, slider.hasAttribute("lampster-loupe") === temperature, temperature ? "the color temperature marker is a loupe" : "no loupe on brightness");
    if (!temperature) continue;
    const cursor = slider.shadowRoot.querySelector(".slider-track-cursor"), r = cursor.getBoundingClientRect();
    check(`P-5 ${title}`, near(r.width, r.height, 0.5) && getComputedStyle(cursor).borderTopLeftRadius === "50%", "the loupe is round");
    check(`P-5 ${title}`, getComputedStyle(cursor).backgroundImage.includes("conic-gradient"), "in a beveled bezel");
  }
  for (const scrubber of scrubbers) {
    const marker = scrubber.shadowRoot.querySelector(".window"), r = marker.getBoundingClientRect(), all = scrubber.getBoundingClientRect();
    check(`P-10 ${title}`, scrubber.hasAttribute("lampster-loupe") && getComputedStyle(marker).backgroundImage.includes("conic-gradient"), "the color marker is a loupe in a beveled bezel");
    check(`P-10 ${title}`, near(r.width, r.height, 0.5) && r.height < all.height && getComputedStyle(marker).borderTopLeftRadius === "50%", "it is round");
    check(`P-10 ${title}`, near(r.left + r.width / 2, all.left + all.width / 2) && near(r.top + r.height / 2, all.top + all.height / 2), "it is in the middle");
  }
  check(`P-7 ${title}`, toggles.every((el) => el.hasAttribute("lampster-slide")), "the toggle is a slide");
  check(`P-6 ${title}`, swatches.every((el) => el.hasAttribute("lampster-key")), "the color favorites are keys");
  if (expected.pressed) {
    const pressed = swatches.filter((el) => el.hasAttribute("lampster-pressed")).map((el) => el.getAttribute("color"));
    check(`P-6 ${title}`, same(pressed, expected.pressed), `the pressed key: ${pressed.join(", ") || "none"}`);
  }

  // Each channel surrounds its control (not a padded wrapper) with an even
  // gap, and its corners follow the control's, in the card's own pixels
  const origin = frame.getBoundingClientRect(), scale = origin.width / frame.offsetWidth;
  const controls = [...sliders, ...scrubbers, ...toggles, ...swatches, ...deep(tile, "[data-control]")].map((el) => {
    const r = el.getBoundingClientRect(), shape = el.shadowRoot?.querySelector(".slider, .scrubber, .switch, button") ?? el;
    const w = r.width / scale, h = r.height / scale;
    return { x: (r.left - origin.left) / scale, y: (r.top - origin.top) / scale, w, h, radius: Math.min(parseFloat(getComputedStyle(shape).borderTopLeftRadius) || 0, w / 2, h / 2) };
  });
  for (const channel of channels) {
    const [x, y, w, h, radius] = ["left", "top", "width", "height", "borderRadius"].map((name) => parseFloat(channel.style[name]));
    const control = controls.find((b) => {
      const gap = b.x - x;
      return gap > 0.5 && gap < 4 && near(b.y - y, gap) && near((w - b.w) / 2, gap) && near((h - b.h) / 2, gap);
    });
    check(`P-3 ${title}`, !!control, `the channel at ${Math.round(x)}, ${Math.round(y)} surrounds its control evenly`);
    if (control) check(`P-3 ${title}`, near(radius, Math.min(control.radius + control.x - x, w / 2, h / 2)), `the channel at ${Math.round(x)}, ${Math.round(y)} follows its control's corners (${radius.toFixed(1)})`);
  }
}

/** Check every card on the page, once they have settled. */
window.checkLooks = async (ms = 1500) => {
  await wait(ms);
  cards.forEach(checkLook);
};
