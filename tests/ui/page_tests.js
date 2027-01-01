// The Lampster card's page tests, in the real Home Assistant with its own
// frontend. The lamps are stand-ins in fixed states (see devices.json):
// nothing here reaches a real lamp. The IDs are those in tests/SPEC.md, after
// the tests every card takes (cardUi.standard).
(() => {
  const { deep, expect, expectEqual, formOf, gallery, hass, host, isShown, lovelace, realClick, setForm, show, sleep, standard, test, tileEditorIn, tileOf, until } = window.cardUi;
  const lamp = "light.lampster";
  const feature = (...types) => types.map((type) => ({ type }));
  const all = feature("light-brightness", "light-color-temp", "light-color-favorites", "light-effect", "toggle");
  // With the card's defaults: Console, and the features below the name in two columns
  const large = { entity: lamp, features: all, views: { card_load: "expanded" } };
  const head = (card) => decodeURIComponent(deep(deep(tileOf(card), "ha-tile-icon")[0], "img")[0]?.src ?? "");
  const channels = (card) => [...card.shadowRoot.querySelectorAll("#channels .channel")];
  // The parts of Home Assistant's controls the console look changes
  const controls = async (card) => {
    const found = () => ({
      sliders: deep(tileOf(card), "ha-control-slider"), keys: deep(tileOf(card), "ha-favorite-color-button"), toggles: deep(tileOf(card), "ha-control-switch"),
    });
    await until(() => found().sliders.length === 2 && found().keys.length && found().toggles.length, "every feature's control");
    const { sliders, keys, toggles } = found();
    const temperature = sliders.find((el) => el.getRootNode().host.localName === "hui-light-color-temp-card-feature");
    return { brightness: sliders.find((el) => el !== temperature), temperature, keys, toggle: toggles[0] };
  };
  const part = (el, selector) => {
    const found = el.shadowRoot.querySelector(selector);
    expect(found, `Home Assistant's ${el.localName} has no ${selector}`);
    return found;
  };

  // The tests every card takes, with the control: Home Assistant's own editor, hosted the same way
  standard({ config: { entity: lamp, features: [{ type: "light-brightness", views: { compact: true } }, { type: "light-color-favorites" }] } });

  test("C-1, C-3 tile: the lamp's name, and the head with the light's color in place of the icon", async () => {
    const card = await show({ entity: lamp });
    await until(() => tileOf(card).shadowRoot.querySelector("ha-tile-info")?.textContent !== undefined && head(card).startsWith("data:image/svg"), "the head");
    expect(head(card).includes("#3333ff"), "the lens is not in the light's color");
    for (const entity of ["light.lampster_off", "light.lampster_gone"]) {
      const dark = await show({ entity });
      await until(() => head(dark).includes("#3a3f45"), `dark glass for ${entity}`);
    }
  });

  test("C-2 callouts: nothing clips the tile card", async () => {
    const card = await show(large);
    for (let el = tileOf(card); el !== card; el = el.parentElement ?? el.getRootNode().host) {
      expect(getComputedStyle(el).overflow === "visible", `${el.localName}.${el.className} clips it`);
    }
  });

  test("C-5, V-11 size: as high as its view, and the full width with a feature beside the name", async () => {
    localStorage.clear();
    const { views, ...collapsed } = large;
    const card = await show(collapsed);
    const height = () => card.getBoundingClientRect().height;
    await until(() => height() > 40 && height() < 70, `one row when it is collapsed (${height()} px)`);
    const options = card.getGridOptions();
    expect(options.columns === 12 && options.rows === "auto", `the grid options (${JSON.stringify(options)})`);
    localStorage.clear();
    const open = await show(large);
    await until(() => open.getBoundingClientRect().height > 150, "more rows when it is expanded");
  });

  test("V-6 icon tap: toggles the lamp, and changes no view", async () => {
    localStorage.clear();
    const card = await show({ entity: lamp, features: feature("light-brightness") });
    const calls = [];
    card.hass = { ...hass(), callService: async (...call) => { calls.push(call); } };
    await realClick(await until(() => deep(tileOf(card), "ha-tile-icon")[0], "the head"));
    await until(() => calls.length, "the lamp to be toggled");
    expect(["light", "homeassistant"].includes(calls[0][0]) && /^(toggle|turn_off)$/.test(calls[0][1]) && calls[0][2].entity_id === lamp, `the action performed (${JSON.stringify(calls)})`);
    await sleep(400);
    expect(!deep(tileOf(card), "hui-card-feature").length, "the view changed");
  });

  test("B-1 connection badge: Connected and Not connected, on the head's bottom right", async () => {
    for (const [entity, label] of [[lamp, "Connected"], ["light.lampster_gone", "Not connected"]]) {
      const card = await show({ entity });
      const badge = await until(() => card.shadowRoot.querySelector(".icon-badge[data-placed]"), `the badge of ${entity}`);
      expect(badge.getAttribute("aria-label") === label, `${entity} says ${badge.getAttribute("aria-label")}`);
      await until(() => deep(badge, "ha-svg-icon")[0]?.getBoundingClientRect().width > 0, "its icon");
      const icon = deep(tileOf(card), "ha-tile-icon")[0].getBoundingClientRect(), at = badge.getBoundingClientRect();
      const [x, y] = [at.left + at.width / 2, at.top + at.height / 2];
      expect(x > icon.left + icon.width / 2 && x < icon.right && y > icon.top + icon.height / 2 && y < icon.bottom, "it is not at the bottom right of the head");
    }
  });

  test("V-8 compact switches: named as Home Assistant names the features, and kept by its editor", async () => {
    const { editor, saved, tile, section, form } = await editorFor({ entity: lamp, features: feature("light-brightness", "light-color-favorites") });
    await section("Views");
    const switches = await form("compact");
    await until(() => deep(switches, "ha-selector-boolean").length === 2, "two switches");
    const labels = switches.schema.map((s) => s.label);
    expect(labels.every((label) => /^[A-Z]/.test(label)), `the features' names (${labels.join(", ")})`);
    setForm(switches, { 1: true });
    await until(() => saved.at(-1)?.features[1].views?.compact === true, "the switch to be saved");
    setForm(formOf(tile), { color: "red" });
    await until(() => saved.at(-1).color === "red", "a tile option to be saved");
    expectEqual(saved.at(-1).features, [{ type: "light-brightness" }, { type: "light-color-favorites", views: { compact: true } }], "the features saved");
  });

  test("V-8 compact switch in Home Assistant's own dialog: a click and Save, and a tap shows the only feature", async () => {
    const memory = `lampster-card:${lamp}`, before = lovelace().config;
    const onDashboard = () => deep(document, "hui-root").flatMap((root) => deep(root, "lampster-card"))[0];
    const dialog = () => deep(document, "hui-dialog-edit-card")[0];
    const editor = () => dialog() && deep(dialog(), "lampster-card-editor")[0];
    const save = () => deep(dialog(), "ha-button").find((button) => button.textContent.trim() === "Save");
    localStorage.removeItem(memory);
    // The stage would cover the dashboard; the next test makes a new one
    document.querySelector("home-assistant").shadowRoot.getElementById("card-stage")?.remove();
    try {
      const card = { type: "custom:lampster-card", entity: lamp, features: feature("light-brightness") };
      await lovelace().saveConfig({ views: [{ title: "Test", path: "test", type: "sections", sections: [{ type: "grid", cards: [card] }] }] });
      await until(() => onDashboard() && tileOf(onDashboard()), "the card on the dashboard");
      lovelace().setEditMode(true);
      const overlay = await until(() => deep(document, "hui-card-edit-mode")[0], "the card's edit mode");
      await sleep(1000);
      await realClick(overlay);
      await until(editor, "the card's editor in the dialog");
      await tileEditorIn(editor());
      await sleep(1000); // the dialog moves while it opens
      const header = deep(editor(), "ha-expansion-panel").map((panel) => panel.querySelector('[slot="header"]')).find((el) => el?.textContent.trim() === "Views");
      header.scrollIntoView({ block: "center" });
      await sleep(300);
      await realClick(header);
      const compact = () => deep(deep(editor(), ".feature-switches ha-form")[0], "ha-switch");
      await until(() => compact().length === 1 && isShown(compact()[0]), "the only feature's switch");
      await sleep(800); // the section opens
      compact()[0].scrollIntoView({ block: "center" });
      await sleep(300);
      expect(save()?.disabled, "Save is not there, or not waiting for a change");
      await realClick(compact()[0]);
      await until(() => compact()[0].checked && !save().disabled, "the switch to turn on, and Save with it");
      await sleep(1000);
      expect(compact()[0].checked, "the switch did not stay on");
      await realClick(save());
      await until(() => !editor(), "the dialog to close");
      const saved = () => lovelace().config.views[0].sections[0].cards[0].features;
      await until(() => saved()[0].views, "the dashboard to be saved");
      expectEqual(saved(), [{ type: "light-brightness", views: { compact: true } }], "the features saved");
      lovelace().setEditMode(false);
      await sleep(1000); // the dashboard draws its cards again
      const slider = () => deep(tileOf(onDashboard()), "ha-control-slider").some(isShown);
      await until(() => onDashboard() && tileOf(onDashboard()) && !slider(), "the collapsed view");
      await realClick(tileOf(onDashboard()).shadowRoot.querySelector("ha-tile-info"));
      await until(slider, "the brightness slider after a tap");
      expect(JSON.parse(localStorage.getItem(memory)).view === "compact", "the tap did not lead to the compact view");
    } finally {
      if (lovelace().editMode) lovelace().setEditMode(false);
      await lovelace().saveConfig(before);
      localStorage.removeItem(memory);
    }
  });

  test("V-1, V-7 when the card loads: Compact is offered and saved, shows its features, and a remembered view comes first", async () => {
    localStorage.clear();
    const features = [{ type: "light-brightness", views: { compact: true } }, { type: "light-effect" }];
    const { saved, section, form } = await editorFor({ entity: lamp, features });
    await section("Views");
    const views = await form("views");
    expect(["Collapsed", "Compact", "Expanded"].every((label, i, all) => JSON.stringify(views.schema).indexOf(`"${label}"`) > (i ? JSON.stringify(views.schema).indexOf(`"${all[i - 1]}"`) : 0)), `the choices (${JSON.stringify(views.schema)})`);
    setForm(views, { card_load: "compact" });
    await until(() => saved.at(-1)?.views?.card_load === "compact", "Compact to be saved");
    const config = saved.at(-1), shown = (card, n) => until(() => window.cardUi.featuresShown(card).length === n, `${n} features`);
    await shown(await show(config), 1);
    const card = await show(config);
    await realClick(tileOf(card).shadowRoot.querySelector("ha-tile-info"), 2);
    await shown(card, 2);
    await shown(await show(config), 2);
    localStorage.clear();
  });

  test("S-8 corners: the same in every view with a theme of very round corners, on the finish and the tile card", async () => {
    const found = [];
    let row;
    for (const card_load of ["collapsed", "compact", "expanded"]) {
      localStorage.clear();
      const config = { type: "custom:lampster-card", entity: lamp, features: [{ type: "light-brightness", views: { compact: true } }, { type: "light-effect" }, { type: "light-color-temp" }], views: { card_load } };
      const card = await show(config);
      // A theme is there before the card draws: draw again with it
      card.style.setProperty("--ha-card-border-radius", "60px");
      card.layout = "grid";
      card.setConfig(config);
      await until(() => window.cardUi.featuresShown(card).length === { collapsed: 0, compact: 1, expanded: 3 }[card_load], "the features");
      await sleep(1500);
      found.push(...[card.shadowRoot.querySelector(".frame"), deep(tileOf(card), "ha-card")[0]].map((el) => parseFloat(getComputedStyle(el).borderTopLeftRadius)));
      row = getComputedStyle(deep(tileOf(card), "ha-tile-container")[0].shadowRoot.querySelector(".content")).minHeight;
    }
    expect(found.every((corner) => corner === found[0]) && Math.abs(found[0] - 28) <= 1, `the corners differ (${found.join(", ")}; the title row's least height ${row})`);
  });

  test("V-12 features in title row: chosen in the editor, the first feature is beside the title when collapsed, clear of the fasteners", async () => {
    localStorage.clear();
    const features = feature("light-brightness", "light-color-temp", "light-effect");
    const { saved, section, form } = await editorFor({ entity: lamp, features, fasteners: { spacing: 32 } });
    await section("Features");
    const options = await form("features");
    await until(() => deep(options, "ha-selector-boolean").length === 2, "the two switches");
    setForm(options, { title_row: true });
    await until(() => saved.at(-1)?.features_options?.title_row === true, "the switch to be saved");
    const count = (card) => window.cardUi.featuresShown(card).length;
    const plain = await show({ entity: lamp, features });
    plain.layout = "grid";
    await sleep(500);
    expect(count(plain) === 0, "a feature shows when it is off");
    const card = await show(saved.at(-1));
    card.layout = "grid"; // as in a dashboard's section
    await until(() => count(card) === 1, "the first feature");
    await sleep(1500);
    const slider = deep(tileOf(card), "ha-control-slider")[0].getBoundingClientRect(), title = tileOf(card).shadowRoot.querySelector("ha-tile-info").getBoundingClientRect();
    const [height, before] = [card, plain].map((el) => el.getBoundingClientRect().height);
    expect(Math.abs(height - before) < 1 && slider.left >= title.right - 1 && Math.abs(slider.height - 36) < 1, `the slider is not beside the title (${height} px high, ${before} without; the slider ${slider.height})`);
    const drawn = [...card.shadowRoot.querySelectorAll("#fasteners use")].map((el) => el.getBoundingClientRect());
    const over = drawn.filter((r) => r.left < slider.right && r.right > slider.left && r.top < slider.bottom && r.bottom > slider.top);
    expect(drawn.length > 60 && !over.length, `${over.length} of ${drawn.length} fasteners over the slider`);
    await realClick(tileOf(card).shadowRoot.querySelector("ha-tile-info"), 2);
    await until(() => count(card) === 3, "every feature in the expanded view");
    localStorage.clear();
  });

  test("V-12, V-13 two columns: every feature is below the title, the last one alone at the full width or not, and a single one too", async () => {
    const three = feature("light-brightness", "light-color-temp", "light-effect");
    for (const [features, last_full_width] of [[three, true], [three, false], [three.slice(0, 1), true]]) {
      localStorage.clear();
      const card = await show({ entity: lamp, features, fasteners: { spacing: 32 }, features_options: { last_full_width }, views: { card_load: "expanded" } });
      card.layout = "grid";
      const items = () => deep(tileOf(card), "hui-card-feature");
      await until(() => items().length === features.length, "the features");
      await sleep(1500);
      const at = items().map((el) => el.getBoundingClientRect()), title = tileOf(card).shadowRoot.querySelector("ha-tile-info").getBoundingClientRect(), all = card.getBoundingClientRect();
      const told = at.map((r) => [r.left, r.top, r.width].map(Math.round).join(" ")).join(", ");
      expect(at.every((r) => r.top >= title.bottom), `a feature is not below the title (${told})`);
      if (features.length === 3) expect(Math.abs(at[0].top - at[1].top) < 1 && at[1].left > at[0].right && at[2].top > at[0].bottom && Math.abs(at[0].width - at[1].width) < 1, `not in two columns (${told})`);
      const last = at.at(-1).width;
      expect(last_full_width ? last > all.width - 30 : Math.abs(last - at[0].width) < 1, `the last feature's width with Last feature full width ${last_full_width ? "on" : "off"} (${told})`);
      const channel = channels(card).map((el) => el.getBoundingClientRect()), drawn = [...card.shadowRoot.querySelectorAll("#fasteners use")].map((el) => el.getBoundingClientRect());
      const controls = [...deep(tileOf(card), "ha-control-slider"), ...deep(tileOf(card), "ha-control-select-menu")].map((el) => el.getBoundingClientRect());
      const over = drawn.filter((r) => [...controls, ...channel].some((c) => r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top));
      expect(channel.length === features.length && !over.length, `${channel.length} channels, and ${over.length} of ${drawn.length} fasteners over a control or its channel`);
    }
    localStorage.clear();
  });

  test("P-11 columns: no line and 12 px between them in every features style, and the feature beside the title over the second column and 36 px high, clear of the fasteners", async () => {
    const wrong = [];
    for (const style of ["console", "flat", "match"]) for (const title_row of [false, true]) {
      localStorage.clear();
      const card = await show({ entity: lamp, features: all, fasteners: { spacing: 32 }, features_options: { style, title_row }, views: { card_load: "expanded" } });
      card.layout = "grid";
      const items = () => deep(tileOf(card), "hui-card-feature");
      await until(() => items().length === all.length, "the features");
      await sleep(1000);
      const at = items().map((el) => el.getBoundingClientRect()), [left, right] = title_row ? at.slice(1) : at;
      const lines = items().filter((el) => parseFloat(getComputedStyle(el).borderInlineStartWidth) > 0).length, gap = right.left - left.right;
      const apart = title_row ? [at[0].left - right.left, at[0].right - right.right] : [0, 0];
      const boxes = [...channels(card), ...items()].map((el) => el.getBoundingClientRect()), tall = title_row ? at[0].height : 36;
      const over = [...card.shadowRoot.querySelectorAll("#fasteners use")].map((el) => el.getBoundingClientRect())
        .filter((r) => boxes.some((c) => r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top)).length;
      if (lines || over || Math.abs(tall - 36) > 0.6 || Math.abs(gap - 12) > 0.6 || apart.some((by) => Math.abs(by) > 0.6)) wrong.push(`${style}, title row ${title_row ? "on" : "off"}: ${lines} lines, ${gap} px, ${apart.join(" and ")} px apart, ${tall} px high, ${over} fasteners over a feature`);
    }
    expect(!wrong.length, wrong.join("; "));
    localStorage.clear();
  });

  test("V-14 unavailable: collapsed while the lamp is, without a view action, and back to its view after", async () => {
    localStorage.clear();
    const config = { entity: lamp, features: feature("light-brightness", "light-effect"), views: { card_load: "expanded" } };
    const card = await show(config);
    const count = () => window.cardUi.featuresShown(card).length;
    const info = () => tileOf(card).shadowRoot.querySelector("ha-tile-info");
    await until(() => count() === 2, "the expanded view");
    const states = hass().states;
    card.hass = { ...hass(), states: { ...states, [lamp]: { ...states[lamp], state: "unavailable" } } };
    await until(() => count() === 0, "the collapsed view while the lamp is unavailable");
    await realClick(info());
    await sleep(600);
    expect(count() === 0, "a tap opened it");
    card.hass = hass();
    await until(() => count() === 2, "its view again");
    localStorage.clear();
  });

  test("S-9 disabled text: the effect menu of a lamp that is unavailable, on a light and a dark finish, on the same background", async () => {
    const look = async (entity, finish) => {
      localStorage.clear();
      const card = await show({ entity, style: { finish }, features_options: { title_row: true }, features: feature("light-effect") });
      const menu = await until(() => deep(tileOf(card), "ha-control-select-menu")[0], "the effect menu");
      const anchor = await until(() => menu.shadowRoot.querySelector(".select-anchor"), "its button");
      await sleep(800);
      const back = getComputedStyle(anchor, "::before"), channel = card.shadowRoot.querySelector("#channels .channel");
      return { off: menu.disabled, text: getComputedStyle(anchor).color, shade: back.opacity, channel: getComputedStyle(channel).backgroundColor };
    };
    for (const [finish, text] of [["brushed", "rgba(0, 0, 0, 0.38)"], ["army_black", "rgba(255, 255, 255, 0.38)"]]) {
      const there = await look("light.lampster_off", finish), gone = await look("light.lampster_gone", finish);
      expect(!there.off && gone.off && gone.text === text && gone.shade === "0" && gone.shade === there.shade && gone.channel === there.channel, `${finish}: ${JSON.stringify({ there, gone })}`);
    }
    localStorage.clear();
  });

  test("C-6 new card: starts with The Lampster", async () => {
    const stub = customElements.get("lampster-card").getStubConfig(hass());
    expect(hass().entities[stub.entity]?.platform === "lampster", `it starts with ${stub.entity}`);
    await show(stub);
  });

  test("S-6 pattern: left out behind each line's letters, and only there; it follows the name, the state and the card's width", async () => {
    const rectOf = (node) => { const range = document.createRange(); range.selectNodeContents(node); return range.getBoundingClientRect(); };
    const look = (card) => {
      const info = deep(tileOf(card), "ha-tile-info")[0], room = info?.getBoundingClientRect();
      const texts = info ? [info, ...deep(info, "*"), ...info.querySelectorAll("*")].flatMap((el) => [...el.childNodes]).filter((n) => n.nodeType === 3 && n.textContent.trim() && n.parentElement.tagName !== "STYLE") : [];
      return { room, texts: [...new Set(texts)].map(rectOf).filter((r) => r.width), areas: [...card.shadowRoot.querySelectorAll("#texture .text-hole")].map((el) => {
        // An element in a mask has no place on the page
        const frame = card.shadowRoot.querySelector(".frame").getBoundingClientRect(), [x, y, w, h] = ["x", "y", "width", "height"].map((name) => Number(el.getAttribute(name)));
        return new DOMRect(frame.left + x, frame.top + y, w, h);
      }) };
    };
    // Each line's area is its text (as far as it shows) with 4 px around it, which its soft edge takes
    const fits = (card, lines) => {
      const { room, texts, areas } = look(card);
      return areas.length === lines && texts.length >= lines && areas.every((a) => {
        const own = texts.filter((t) => t.top + t.height / 2 > a.top && t.top + t.height / 2 < a.bottom);
        const right = Math.min(room.right, Math.max(...own.map((t) => t.right)));
        return own.length && Math.abs(a.left - (own[0].left - 4)) < 1 && Math.abs(a.right - (right + 4)) < 1 && own.every((t) => a.top <= t.top - 3 && a.bottom >= t.bottom + 3);
      });
    };
    const widths = (card) => look(card).areas.map((a) => Math.round(a.width));
    const config = (name) => ({ type: "custom:lampster-card", entity: lamp, name, style: { finish: "artsy_red" }, features: feature("light-brightness"), features_options: { title_row: true }, views: { card_load: "expanded" } });
    const card = await show(config("L"));
    await until(() => fits(card, 2), "the areas of a short name");
    const [title, state] = widths(card);
    expect(title < state, `the title's area is not shorter than the state's (${title}, ${state})`);
    const text = getComputedStyle(deep(tileOf(card), "ha-tile-info")[0].shadowRoot.querySelector(".secondary")).color;
    expect(text === "rgb(244, 244, 244)", `the state's color (${text})`);
    card.setConfig(config("A longer name"));
    await until(() => widths(card)[0] > state && fits(card, 2), "the areas of a longer name");
    const now = hass(), light = now.states[lamp];
    card.hass = { ...now, states: { ...now.states, [lamp]: { ...light, state: "off", attributes: { ...light.attributes, brightness: null } } } };
    await until(() => widths(card)[1] !== state && fits(card, 2), "the state's area to follow the state");
    card.setConfig(config("A name that is much longer than the room it has beside the brightness slider"));
    await until(() => fits(card, 2) && look(card).texts.some((t) => t.right > look(card).room.right), "the area of a name that is cut off");
    const [cut] = widths(card);
    card.style.width = "360px";
    await until(() => widths(card)[0] < cut - 10 && fits(card, 2), "the areas to follow the card's width");
    card.setConfig({ ...config("Lamp"), hide_state: true });
    await until(() => fits(card, 1), "one area without the state");
  });

  test("S-7 effect menu: in the finish's own color, without Home Assistant's shade", async () => {
    for (const [finish, features_style, color] of [["polished", "console", "rgb(149, 154, 159)"], ["rusted", "console", "rgb(157, 162, 167)"], ["brushed", "console", "rgb(179, 184, 189)"], ["color_blue", "console", "rgb(31, 99, 214)"], ["rusted", "match", "rgb(157, 162, 167)"], ["artsy_white", "flat", "rgb(239, 239, 236)"], ["none", "console"]]) {
      const card = await show({ ...large, style: { finish }, features_options: { style: features_style } });
      const menu = await until(() => deep(tileOf(card), "ha-control-select-menu")[0], "the effect menu");
      await sleep(1500);
      const r = menu.getBoundingClientRect(), [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
      const found = [...card.shadowRoot.querySelectorAll("#channels > div")].filter((el) => {
        const at = el.getBoundingClientRect();
        return at.left < x && at.right > x && at.top < y && at.bottom > y && getComputedStyle(el).backgroundImage === "none";
      }).map((el) => getComputedStyle(el).backgroundColor);
      expectEqual(found, color ? [color] : [], `the area on ${finish} with ${features_style}`);
      const shade = getComputedStyle(menu).getPropertyValue("--control-select-menu-background-opacity").trim();
      expect((shade === "0") === !!color, `Home Assistant's shade on ${finish} with ${features_style} (${shade})`);
    }
  });

  test("N-1 fasteners: drawn all around the card", async () => {
    const card = await show({ entity: lamp, fasteners: { spacing: 8 } });
    await until(() => card.shadowRoot.querySelectorAll("#fasteners use").length === 18, "18 fasteners");
  });

  test("N-1 fasteners: clear of the control beside the name in Console, in the compact and the expanded view", async () => {
    const features = [{ type: "light-brightness", views: { compact: true } }, ...feature("light-color-temp", "light-effect")];
    for (const type of ["rivets", "hex"]) {
      const card = await show({ entity: lamp, features, fasteners: { type, spacing: 32 }, features_options: { title_row: true }, views: { card_load: "expanded" } });
      card.layout = "grid"; // as in a dashboard's section, where Home Assistant gives the control more height
      const drawn = () => [...card.shadowRoot.querySelectorAll("#fasteners use")].map((el) => el.getBoundingClientRect());
      for (const [view, clicks, count] of [["expanded", 0, 3], ["compact", 1, 1]]) {
        if (clicks) await realClick(tileOf(card).shadowRoot.querySelector("ha-tile-info"), clicks);
        await until(() => window.cardUi.featuresShown(card).length === count, `the ${view} view`);
        await sleep(1500);
        const control = deep(tileOf(card), "ha-control-slider")[0].getBoundingClientRect();
        const over = drawn().filter((r) => r.left < control.right && r.right > control.left && r.top < control.bottom && r.bottom > control.top);
        expect(Math.abs(control.height - 36) < 1, `the slider is ${control.height} px high in the ${view} view`);
        expect(drawn().length > 60 && !over.length, `${over.length} of ${drawn().length} ${type} over the slider in the ${view} view (${over[0]?.bottom} past ${control.top})`);
      }
      localStorage.clear();
    }
  });

  test("P-3 console: a channel around each control, following its corners", async () => {
    const card = await show(large);
    const { brightness, temperature, keys, toggle } = await controls(card);
    await until(() => channels(card).length === 4 + keys.length, `a channel for each feature and color favorite (${channels(card).length} for ${4 + keys.length})`);
    await sleep(1500);
    const frame = card.shadowRoot.querySelector(".frame").getBoundingClientRect();
    for (const [what, el] of [["brightness", brightness], ["color temperature", temperature], ["toggle", toggle], ...keys.map((key, i) => [`color favorite ${i + 1}`, key])]) {
      const r = el.getBoundingClientRect(), x = r.left - frame.left, y = r.top - frame.top;
      const near = channels(card).find((c) => {
        const [left, top, width, height] = ["left", "top", "width", "height"].map((name) => parseFloat(c.style[name]));
        const gap = x - left;
        return gap > 0.5 && gap < 4 && [y - top, (width - r.width) / 2, (height - r.height) / 2].every((g) => Math.abs(g - gap) < 1);
      });
      expect(near, `no channel evenly around the ${what} control`);
    }
  });

  // These fail when a Home Assistant update renames the parts the card styles
  test("P-4 console: the brightness slider's bar is slatted", async () => {
    const { brightness } = await controls(await show(large));
    await until(() => getComputedStyle(part(brightness, ".slider .slider-track-bar")).backgroundImage.includes("repeating-linear-gradient"), "the slats");
    expect(getComputedStyle(part(brightness, ".slider .slider-track-background")).opacity === "0", "the unused part does not show the channel's floor");
  });

  test("P-5 console: the color temperature marker is a round loupe in a bezel", async () => {
    const { temperature } = await controls(await show({ ...large, entity: "light.lampster_white" }));
    const cursor = await until(() => temperature.shadowRoot.querySelector(".slider .slider-track-cursor"), "the marker");
    await until(() => getComputedStyle(cursor).backgroundImage.includes("conic-gradient"), "the bezel");
    const r = cursor.getBoundingClientRect();
    expect(r.width > 20 && Math.abs(r.width - r.height) < 0.5, `the loupe is not round (${r.width} by ${r.height})`);
  });

  test("P-6 console: the color favorites are keys", async () => {
    const { keys } = await controls(await show(large));
    await until(() => keys.every((key) => getComputedStyle(part(key, "button")).boxShadow.includes("inset")), "raised keys");
  });

  test("P-10 console: the color marker is a loupe that stays in the middle while the spectrum slides under it", async () => {
    const card = await show({ entity: lamp, features: [{ type: "light-color", controls: "hue_saturation" }, { type: "light-color", controls: "saturation" }], views: { card_load: "expanded" } });
    const scrubber = await until(() => deep(tileOf(card), "ha-control-scrubber")[0], "Home Assistant's hue control");
    const saturation = await until(() => deep(tileOf(card), "ha-control-slider")[0], "the saturation slider");
    const marker = await until(() => scrubber.shadowRoot.querySelector(".window"), "the marker");
    await until(() => getComputedStyle(marker).backgroundImage.includes("conic-gradient"), "the bezel");
    await until(() => getComputedStyle(part(saturation, ".slider .slider-track-cursor")).backgroundImage.includes("conic-gradient"), "the saturation slider's loupe");
    const place = () => { const r = marker.getBoundingClientRect(), all = scrubber.getBoundingClientRect(); return { w: r.width, h: r.height, off: r.left + r.width / 2 - all.left - all.width / 2 }; };
    const track = () => part(scrubber, ".track").getBoundingClientRect().left;
    const glass = () => getComputedStyle(marker, "::after");
    const { w, h, off } = place();
    expect(w > 20 && Math.abs(w - h) < 0.5 && Math.abs(off) < 1, `the loupe is not round and in the middle (${w} by ${h}, ${off} off)`);
    expect(glass().backgroundImage.includes("linear-gradient"), `the glass does not show the spectrum (${glass().backgroundImage})`);
    const from = track();
    scrubber.value = 120; // as after a drag: the feature takes the lamp's state from Home Assistant, not from the card
    await until(() => Math.abs(track() - from) > 20, "the spectrum to slide");
    await sleep(400);
    expect(Math.abs(place().off) < 1, `the loupe moved (${place().off})`);
    // In white, Home Assistant still gives the nearest color: the loupes are away
    const markers = [marker, part(saturation, ".slider .slider-track-cursor")];
    const shown = () => markers.filter((el) => getComputedStyle(el).display !== "none").length;
    const inMode = (color_mode) => {
      const now = hass(), light = now.states[lamp];
      card.hass = { ...now, states: { ...now.states, [lamp]: { ...light, attributes: { ...light.attributes, color_mode } } } };
    };
    expect(shown() === 2, "a loupe is away in a color");
    inMode("color_temp");
    expect(shown() === 0, `${shown()} color loupes in white`);
    scrubber.pressed = true;
    await until(() => shown() === 1, "the loupe to show while it is dragged");
    scrubber.pressed = false;
    await until(() => shown() === 0, "the loupe to go when it is let go");
    inMode("rgb");
    expect(shown() === 2, "the loupes did not come back in a color");
  });

  test("P-7 console: the toggle is a slide", async () => {
    const { toggle } = await controls(await show(large));
    await until(() => getComputedStyle(part(toggle, ".switch .button")).backgroundImage.includes("linear-gradient"), "the beveled tab");
    expect(getComputedStyle(part(toggle, ".switch .background")).opacity === "0", "the toggle's own background still shows");
  });

  test("P-1 match: the controls keep Home Assistant's look", async () => {
    const card = await show({ ...large, features_options: { style: "match" } });
    const { brightness, keys, toggle } = await controls(card);
    await sleep(300);
    expect(!channels(card).length, "there are channels");
    expect(getComputedStyle(part(brightness, ".slider .slider-track-bar")).backgroundImage === "none", "the slider is changed");
    expect(getComputedStyle(part(toggle, ".switch .button")).backgroundImage === "none" && !keys.some((key) => key.hasAttribute("lampster-key")), "the toggle or the keys are changed");
  });

  test("T-1, T-2 color temperature: steps of 100 K, followed while it is dragged", async () => {
    const card = await show(large);
    const { temperature } = await controls(card);
    await until(() => temperature.step === 100, "steps of 100 K");
    const calls = [];
    card.hass = { ...hass(), callService: async (...call) => { calls.push(call); } };
    for (const value of [3000, 3100, 3200]) temperature.dispatchEvent(new CustomEvent("slider-moved", { detail: { value }, bubbles: true, composed: true }));
    await until(() => calls.length, "the light to be set");
    await sleep(400);
    expectEqual(calls, [["light", "turn_on", { entity_id: lamp, color_temp_kelvin: 3200 }]], "the actions performed");
  });

  const editorFor = async (config) => {
    const { editor, saved } = host(await customElements.get("lampster-card").getConfigElement(), { type: "custom:lampster-card", ...config });
    const tile = await tileEditorIn(editor);
    await sleep(500);
    // The product's inner sections are collapsed until they are opened
    const section = async (name) => {
      const panel = await until(() => deep(editor, "ha-expansion-panel").find((p) => p.querySelector(":scope > [slot=header]")?.textContent.trim() === name), `the ${name} section`);
      panel.expanded = true;
      return panel;
    };
    const form = (id) => until(() => (id === "compact" ? editor.shadowRoot.querySelector(".feature-switches ha-form") : editor.shadowRoot.getElementById(id)), `the ${id} form`);
    return { editor, saved, tile, section, form };
  };

  test("E-1 to E-3, E-10 editor: defaults are not saved, and the lamp, the tile options and the card's are there", async () => {
    const { editor, saved, tile, section, form } = await editorFor({ entity: lamp });
    expect(!saved.length, `opening the editor saves ${JSON.stringify(saved.at(-1))}`);
    const schema = JSON.stringify(formOf(tile).schema);
    expect(!/"name":"(entity|icon|show_entity_picture)"/.test(schema), "Entity, Icon or Show entity picture is offered");
    expect(/"name":"color"/.test(schema), "the other tile options are not there");
    expect(deep(editor, "ha-selector-device")[0]?.value === hass().entities[lamp].device_id, "the Lamp field does not show the lamp");
    await section("Style");
    await until(() => deep(editor, "ha-selector-select").length >= 2 && deep(editor, "ha-selector-ui_color").length >= 1, "the style's fields");

    setForm(await form("style"), { finish: "rusted" });
    await until(() => saved.at(-1)?.style?.finish === "rusted", "the finish to be saved");
    setForm(formOf(tile), { color: "red" });
    await until(() => saved.at(-1).color === "red", "a tile option to be saved");
    expectEqual(saved.at(-1), { type: "custom:lampster-card", entity: lamp, color: "red", style: { finish: "rusted" } }, "the card saved");
  });

  test("E-12 editor: a light the Lamp field does not offer is kept", async () => {
    // A light without a device, as a group of lights
    const card = { type: "custom:lampster-card", entity: "light.room_group", features: feature("light-brightness") };
    const { editor, saved, tile, section, form } = await editorFor(card);
    await until(() => deep(editor, "ha-selector-device")[0], "the Lamp field");
    expect(!saved.length, `opening the editor saves ${JSON.stringify(saved.at(-1))}`);
    await section("Style");
    setForm(await form("style"), { finish: "rusted" });
    await until(() => saved.at(-1)?.style?.finish === "rusted", "the finish to be saved");
    setForm(formOf(tile), { color: "red" });
    await until(() => saved.at(-1).color === "red", "a tile option to be saved");
    expectEqual(saved.at(-1), { ...card, color: "red", style: { finish: "rusted" } }, "the card saved");
  });

  test("E-6, E-8 editor: Randomize, and the fasteners by picture", async () => {
    const { editor, saved, section } = await editorFor({ entity: lamp });
    await section("Style");
    await realClick(await until(() => deep(editor, "#randomize").find(isShown), "Randomize"));
    await until(() => saved.at(-1)?.style?.pattern > 0, "a new pattern");
    await section("Fasteners");
    await realClick(await until(() => deep(editor, '#fastenerChoices [data-value="hex"]').find(isShown), "the fasteners"));
    await until(() => saved.at(-1).fasteners?.type === "hex", "hex fasteners");
  });

  // Temporary, see src/card/convert.ts
  test("O-1, O-3, O-4 options as v1.0.0 saved them: drawn, noted while the dashboard is edited, and converted by the editor", async () => {
    const old = { entity: lamp, style: "army_green", head_color: "match", pattern: 42, features_style: "match", fasteners: { type: "rivets", color: "match", spacing: 4 } };
    const card = await show(old);
    await until(() => card.shadowRoot.querySelectorAll("#fasteners use").length, "the card to be drawn");
    card.preview = true;
    const alert = await until(() => card.shadowRoot.querySelector("ha-alert"), "the note");
    await until(() => alert.shadowRoot && alert.getBoundingClientRect().height > 20, "Home Assistant's alert");
    const { saved } = await editorFor(old);
    expectEqual(saved.at(-1), { type: "custom:lampster-card", entity: lamp, style: { finish: "army_green", pattern: 42 }, features_options: { style: "match" } }, "the options for Save");
  });

  // Every style, and the controls with every features style
  const colors = (group, names) => names.map((name) => `${group}_${name}`);
  const styles = ["none", "polished", "brushed", "rusted", "painted", ...colors("army", ["black", "blue", "gold", "green", "red", "white"]),
    ...colors("artsy", ["black", "gold", "green", "red", "white"]), ...colors("color", ["black", "blue", "gold", "green", "red"])];
  const inline = { features: feature("light-brightness", "light-effect") }; // the gallery shows every card expanded
  // Texts below 4.5:1, by name, as a finish's color is never shifted: the
  // effect menu on four finishes, and the title and state on eight (the
  // owner's decisions of 2026-12-31, and of 2027-01-01 for Polished: with some
  // pattern numbers, its reflections leave dark metal behind the title)
  const menuBelow = ["painted", "army_green", "artsy_red", "color_red"];
  const titleBelow = ["polished", "painted", "army_blue", "army_red", "artsy_red", "color_blue", "color_green", "color_red"];
  const below = (style) => {
    const selector = [titleBelow.includes(style) && "ha-tile-info", menuBelow.includes(style) && "ha-control-select-menu"].filter(Boolean).join(", ");
    return selector ? { unmeasured: { selector, reason: "the finish's own color; see S-6 and S-7" } } : {};
  };
  // As in a dashboard's section, where Home Assistant makes the feature beside the title taller once others are below it
  // (the gallery adds its cards one after the other)
  const inSection = () => {
    const each = setInterval(() => {
      for (const card of deep(document, "lampster-card")) if (card._config?.features_options?.title_row) card.layout = "grid";
    }, 250);
    setTimeout(() => clearInterval(each), 60000);
  };
  gallery(() => (inSection(), [
    ...styles.map((style) => ({ name: style, config: { entity: lamp, style: { finish: style }, ...inline }, ...below(style) })),
    ...["polished", "rusted", "army_black", "artsy_white"].flatMap((style) => ["match", "flat", "console"].map((features_style) =>
      ({ name: `${style}, ${features_style}, all features`, config: { ...large, style: { finish: style }, features_options: { style: features_style } } }))),
    ...["match", "console"].map((features_style) => ({
      name: `color and color temperature, ${features_style}`,
      config: { ...large, style: { head_color: "red" }, fasteners: { spacing: 16 }, features_options: { style: features_style }, features: feature("light-brightness", "light-color", "light-color-temp", "light-effect") },
    })),
    // The same card in every view, with Features in title row off and on
    ...[false, true].flatMap((title_row) => ["collapsed", "compact", "expanded"].map((card_load) => ({
      name: `${card_load}, features in title row ${title_row ? "on" : "off"}`,
      config: {
        entity: lamp, views: { card_load }, style: { head_color: "red" }, fasteners: { spacing: 16 }, features_options: { title_row },
        features: [{ type: "light-brightness", views: { compact: true } }, ...feature("light-color", "light-color-temp")],
      },
    }))),
    // The two columns in every features style, with a feature beside the title
    ...["console", "match", "flat"].map((style) => ({
      name: `columns, ${style}`,
      config: {
        entity: lamp, views: { card_load: "expanded" }, style: { head_color: "red" }, fasteners: { spacing: 16 }, features_options: { style, title_row: true },
        features: feature("light-brightness", "light-color", "light-color-temp"),
      },
    })),
    { name: "white light", config: { ...large, entity: "light.lampster_white", style: { finish: "rusted" } } },
    { name: "off", config: { ...large, entity: "light.lampster_off", style: { finish: "color_red" } }, ...below("color_red") },
    { name: "unavailable", config: { entity: "light.lampster_gone", style: { finish: "brushed" }, ...inline } },
    // Disabled text: the effect menu of a lamp that is unavailable, beside the title
    ...["brushed", "army_black"].map((finish) => ({
      name: `disabled text, ${finish}`,
      config: { entity: "light.lampster_gone", style: { finish }, features_options: { title_row: true }, features: feature("light-effect") },
    })),
  ]));
})();
