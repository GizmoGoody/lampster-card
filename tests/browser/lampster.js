/**
 * The lamps of the pages that run on the card package's stand-ins (the
 * editor and the standard checks). The pages that check how the controls
 * are drawn have stand-ins of their own, with those controls (stand-ins.js).
 */
window.LAMP = "light.the_lampster";
window.OTHER_LAMP = "light.desk_lamp";
const lamp = (name, light, sensor) => ({
  name, model: "LA-2017B", platform: "lampster",
  entities: [
    [light, "lamp", "on", { friendly_name: name, rgb_color: [51, 51, 255], brightness: 150 }],
    [sensor, "connection", "connected", { friendly_name: `${name} Connection` }],
  ],
});
window.DEVICES = {
  dev_lamp: lamp("The Lampster", LAMP, "sensor.renamed"),
  dev_desk: lamp("Desk lamp", OTHER_LAMP, "sensor.desk_connection"),
  dev_hue: { name: "Bulb", platform: "hue", entities: [["light.bulb", null, "on"]] },
};
// The names Home Assistant gives its features (one is left out, as in a language without it)
const NAMES = { "ui.panel.lovelace.editor.features.types.light-brightness.label": "Brightness" };
window.makeHass = (changes = {}) => ({ ...makeHassFrom(DEVICES, changes), localize: (key) => NAMES[key] ?? "" });
window.features = (...types) => types.map((type) => ({ type }));
