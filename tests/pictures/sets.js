// The cards the picture comparison draws, in sets of one size, each a list
// of [name, configuration, settings]. The settings are the lamp's state
// (hass: "on", "off" or "unavailable") and a CSS class on the cell. Used by
// pictures.html (which draws a set) and compare.mjs (which names what differs).
{
  const brightness = [{ type: "light-brightness" }];
  const all = ["light-brightness", "light-color-temp", "light-color-favorites", "light-effect", "toggle"].map((type) => ({ type }));
  const names = (group, colors) => colors.map((c) => `${group}_${c}`);
  const styles = ["none", "polished", "brushed", "rusted", "painted",
    ...names("army", ["black", "blue", "gold", "green", "red", "white"]),
    ...names("artsy", ["black", "gold", "green", "red", "white"]),
    ...names("color", ["black", "blue", "gold", "green", "red"])];
  const looks = ["match", "flat", "console"];

  const sets = {};
  // Every style with every features style, with the default pattern and with one of its own
  for (const pattern of [undefined, 4242]) {
    sets[`styles-${pattern ?? "default"}`] = {
      width: 400, height: 112,
      cards: styles.flatMap((style) => looks.map((features_style) =>
        [`${style}, ${features_style}`, { style, features_style, features: brightness, ...(pattern ? { pattern } : {}) }])),
    };
  }
  sets["single-row"] = {
    width: 400, height: 56,
    cards: [
      ...styles.map((style) => [style, { style, features_style: "console", features: brightness, features_position: "inline" }]),
      ...["rivets", "phillips", "hex", "socket", "none"].flatMap((type) => [0, 2, 4, 8, 16, 32, 64, "0E", "4E", "8E", "64E"].map((spacing) =>
        [`${type} ${spacing}`, { style: "rusted", fasteners: { type, spacing }, features: brightness, features_position: "inline" }])),
      ...looks.map((features_style) => [`army_green ${features_style}`, { style: "army_green", features_style, features: brightness, features_position: "inline" }]),
    ],
  };
  sets.options = {
    width: 400, height: 112,
    cards: [
      ["no options", { features: brightness }],
      ["no features", { style: "brushed" }],
      ...["rivets", "phillips", "hex", "socket", "none"].flatMap((type) => [0, 2, 4, 8, 16, 32, 64, "4E"].map((spacing) =>
        [`${type} ${spacing}`, { fasteners: { type, spacing }, features: brightness }])),
      ...["match", "amber", "#7a1f5c", "goldenrod", "not a color"].flatMap((color) => [
        [`fastener color ${color}`, { style: "color_blue", fasteners: { color }, features: brightness }],
        [`head color ${color}`, { style: "rusted", head_color: color, features: brightness }],
        ...(color === "match" ? [] : [
          [`paint color ${color}`, { style: "painted", paint_color: color, features: brightness }],
          [`none, head color ${color}`, { style: "none", head_color: color, features: brightness }],
        ]),
      ]),
      ["painted, own head color", { style: "painted", paint_color: "teal", head_color: "#7a1f5c", features: brightness }],
      ["pattern 0", { pattern: 0, features: brightness }],
      ["pattern 17", { pattern: 17, features: brightness }],
      ["pattern that is not a number", { pattern: "abc", features: brightness }],
      ["lamp off", { style: "rusted", features: brightness }, { hass: "off" }],
      ["lamp unavailable", { style: "rusted", features: brightness }, { hass: "unavailable" }],
      ["pill theme", { style: "polished", fasteners: { spacing: 16 }, features: brightness }, { className: "pill" }],
    ],
  };
  const inline = { features: all, features_position: "inline" };
  sets.features = {
    width: 420, height: 320,
    cards: [
      ...["polished", "rusted", "artsy_red", "color_gold", "none"].flatMap((style) => looks.flatMap((features_style) => [
        [`${style} ${features_style}, inline`, { style, features_style, fasteners: { spacing: 32 }, ...inline }],
        [`${style} ${features_style}, below`, { style, features_style, features: all }],
      ])),
      ...["pill", "scaled", "scaled pill"].flatMap((className) => ["polished", "rusted", "color_gold"].map((style) =>
        [`${style}, ${className}`, { style, features_style: "console", ...inline }, { className }])),
      ["lamp off", { features_style: "console", ...inline }, { hass: "off" }],
      ["lamp unavailable", { features_style: "console", ...inline }, { hass: "unavailable" }],
    ],
  };
  globalThis.pictureSets = sets;
  // Where a set's card is on the page, with room for its shadow
  globalThis.pictureColumns = 4;
  globalThis.pictureCell = (set, index) => {
    const [w, h] = [set.width + 40, set.height + 40];
    return { x: (index % 4) * w, y: Math.floor(index / 4) * h, w, h };
  };
}
