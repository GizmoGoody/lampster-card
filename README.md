# The Lampster card

A dashboard card for [The Lampster](https://github.com/yamanote1138/lampster-ha-integration) RGB Bluetooth lamp in Home Assistant. It began as part of [GizmoGoody's fork](https://github.com/GizmoGoody/lampster-ha-integration) of that integration and moved here when the integration's maintainer chose to keep that repository focused on the integration.

<img src="https://raw.githubusercontent.com/GizmoGoody/lampster-card/main/docs/card.png" alt="The Lampster card in rusted steel with rivets, a brightness slider, color temperature, color keys and a toggle" width="508">

The card needs the [The Lampster integration](https://github.com/yamanote1138/lampster-ha-integration), which provides the light it controls.

## Install

Home Assistant 2026.11 and later include the Marketplace, which replaces HACS. The card needs a Home Assistant version with the Marketplace, or HACS on an older one.

1. Go to **Settings** → **Marketplace**. On the first visit, select **I understand the risks and agree**.
2. In the upper-right corner, select **Add from link**, enter `GizmoGoody/lampster-card` under **GitHub link**, and select **Add**. If asked for the type, choose the dashboard type.
3. Open **The Lampster card** and select **Install**, then **Install** again in the dialog.
4. Reload the browser page (in the Companion app, pull down to refresh).

The Marketplace adds the card to **Settings** → **Dashboards** → **Resources** for you. To add the card, edit a dashboard, select **Add card**, and search for **The Lampster**.

Adding a repository from a link needs a connection to GitHub, which the Marketplace asks for the first time. With HACS on an older Home Assistant, use ⋮ → **Custom repositories**, add the same address with the type **Dashboard**, then select **Download**.

If you used the card that was built into the fork of the integration, remove its old resource at `/lampster/lampster-card.js` from **Settings** → **Dashboards** → **Resources** once you have installed this one.

## The Lampster card

The card is Home Assistant's tile card in a finish of your choice, with The Lampster's head in place of the icon. The light's current color fills the lens. Every tile card option works the same way and appears in the same editor, except **Icon** and **Show entity picture**, because the card shows the head there. Choose the lamp under **Lamp**, above the tile card's options. With **Features position** at **Inline** (the default), the card takes the section's full width, and the features sit below the title in two columns. To put the first one beside the title, turn on **Features in title row** (see below). With **Bottom**, the features are in one column, at the tile card's own width.

![Ten of the finishes: polished and brushed aluminum, rusted steel, painted, Army green and blue, Artsy white and red, Color gold and green, each with Features in title row on](https://raw.githubusercontent.com/GizmoGoody/lampster-card/main/docs/finishes.png)

The name and state are dark or light, whichever reads better on the finish. Rust, wear and splatter are left out right behind their letters, so they stay readable.

Below the tile card's options, the **The Lampster** section adds:

- **Style**:
  - **Collection** and **Finish**: Metal (polished aluminum, brushed aluminum, rusted steel, or painted in any color), Lampster Army, Lampster Artsy or Lampster Color. **None (theme)** keeps your theme's own tile card and adds only the head and the fasteners.
  - **Paint color** (Painted only): the paint on the card.
  - **Head color**: the finish's color (**Match style**), or any color you choose. With None (theme), it is a color.
  - **Randomize** draws new reflections, rust, wear or splatter, or moves the sheen, and keeps every other setting. Brushed aluminum and None (theme) have nothing to randomize.
- **Fasteners**:
  - **Fastener type**: Rivets, Phillips, Hex, Socket or None.
  - **Fastener spacing**: only in the corners, or all the way around at 1/2, 1/4, 1/8, 1/16, 1/32 or 1/64 of the card's length. Every fastener is always drawn. They are smaller with the features inline, to fit around them.
  - **Fastener color**: the finish's color (**Match style**), or any color you choose.
- **Features** (the first two are there while **Features position** is **Inline**):
  - **Features in title row** (off at first): the first feature sits beside the title, also in the collapsed view. The compact view has the first feature turned on for it there. Off, the title row shows only the title, and every feature is below it.
  - **Last feature full width** (on at first): a last feature alone in its row takes both columns.
  - **Features style** (with a finish): how the features' controls sit on it:
    - **Match style**: directly on the finish, which shows through them.
    - **Flat**: each on a patch of the finish's base color, without rust, wear or splatter.
    - **Console** (the default): each in a channel pressed into the panel. The brightness slider's bar looks like a slatted roll-up door, the color temperature and color markers are round loupes (color's stays in the middle while the spectrum slides under it), the color favorites are keys that press in (the one matching the light stays pressed), and the toggle is a slide.
- **Badges**: **Connection badge** (see [Connection badge](#connection-badge)).
- **Views**: **When the card loads**, and **Show in the compact view** for each feature (see [Views](#views)).

<img src="https://raw.githubusercontent.com/GizmoGoody/lampster-card/main/docs/features-style.png" alt="The features styles on rusted steel, from top to bottom: Match style, Flat and Console" width="508">

The color pickers list the theme colors (such as Teal or Amber). For any other color, type it into the picker as a CSS color, such as `#1f6f78`, `rgb(31, 111, 120)` or a color name like `goldenrod`, and select **Custom color**.

On this card, the color temperature slider moves in steps of 100 K, and The Lampster follows it while it is dragged.

### Views

The card has three views, and this browser remembers the view each card was left in:

- **Collapsed**: only the title row (name, state and head), with the first feature beside the title when **Features in title row** is on.
- **Compact**: the title row and the features that have **Show in the compact view** turned on.
- **Expanded**: every feature.

<img src="https://raw.githubusercontent.com/GizmoGoody/lampster-card/main/docs/views.png" alt="The three views, from top to bottom: Collapsed, Compact and Expanded" width="508">

A tap opens the compact view and a double tap the expanded view. The same again collapses the card. A tap on the head toggles the lamp. Change these under Interactions: each behavior offers **Toggle lamp**, **Compact view**, **Expanded view** and **Cycle through the views** (collapsed, compact, expanded, and back), or a Home Assistant action. A tap between the features changes no view.

While the lamp is unavailable, the card is collapsed and does not open. When the lamp is back, so is the view the card had.

**When the card loads** sets the view the first time: Collapsed (the default), Compact or Expanded. With no interaction set to a view, the card always shows that view.

Until a feature is turned on for it, the compact view shows only the title row. While the dashboard is edited, the card says how to turn one on. While the dashboard is edited, and in the editor's preview, the card starts expanded.

### Connection badge

The badge at the bottom right of the head shows the lamp's Bluetooth connection:

- **Connected**: Home Assistant holds the connection.
- **Resting**: the lamp is off, and Home Assistant let go of the connection on purpose.
- **Not connected**: the lamp cannot be reached.

Show it always (the default), only when the lamp is not connected (Resting does not count as that), or never. It reads the integration's Connection sensor. With that sensor disabled, the badge shows only while the light is unavailable.

### YAML

```yaml
type: custom:lampster-card
entity: light.the_lampster
features:
  - type: light-brightness
    views:
      compact: true          # also show this feature in the compact view
  - type: light-color-favorites
style:
  finish: rusted             # see the list below
  pattern: 4242              # each number draws a different pattern
fasteners:
  type: hex                  # rivets, phillips, hex, socket or none
  spacing: 8                 # 0 (corners), 2, 4, 8, 16, 32 or 64
badges:
  connection: disconnected   # true, disconnected or false
views:
  card_load: expanded        # collapsed, compact or expanded
hold_action:
  action: view-cycle         # the card's own actions: toggle-lamp, view-compact, view-expanded, view-cycle
```

| Option | Values | Default |
|--------|--------|---------|
| `style.finish` | `none` (your theme's tile card), `polished`, `brushed`, `rusted`, `painted`, `army_black`, `army_blue`, `army_gold`, `army_green`, `army_red`, `army_white`, `artsy_black`, `artsy_gold`, `artsy_green`, `artsy_red`, `artsy_white`, `color_black`, `color_blue`, `color_gold`, `color_green`, `color_red` | `polished` |
| `style.paint_color` | For `painted`: a theme color such as `teal`, or any CSS color such as `"#1f6f78"` | `teal` |
| `style.head_color` | `match` (the finish's color), a theme color or any CSS color. With `none`, only a color | `match`; `light-grey` with `none` |
| `style.pattern` | Any whole number, for every finish but `brushed` and `none`. Each number draws a different pattern | None: the finish's default look |
| `fasteners.type` | `rivets`, `phillips`, `hex`, `socket` or `none` | `rivets` |
| `fasteners.color` | `match` (the finish's color), a theme color or any CSS color | `match` |
| `fasteners.spacing` | How many gaps each long edge is divided into: `0` (corners only), `2`, `4`, `8`, `16`, `32` or `64`. Add `E` (such as `4E`, or `0E` for ends only) to put one fastener at each end of a single-row card instead of in its corners. The editor shows the spacing without the E, and keeps it | `4` |
| `features_options.title_row` | `true` or `false`: the first feature sits beside the title, also in the collapsed view. Used only with `features_position: inline` | `false` |
| `features_options.last_full_width` | `true` or `false`: a last feature alone in its row takes both columns. Used only with `features_position: inline` | `true` |
| `features_options.style` | `match`, `flat` or `console`. Not used with `none` | `console` |
| `badges.connection` | `true`, `disconnected` (only when not connected) or `false` | `true` |
| `views.card_load` | `collapsed`, `compact` or `expanded` | `collapsed` |
| `views.compact`, in a feature | `true` or `false` | `false` |

All other options are the [tile card's](https://www.home-assistant.io/dashboards/tile/), with these defaults of the card's own: `features_position: inline`, `tap_action` opens the compact view, `double_tap_action` the expanded view, and `icon_tap_action` toggles the lamp.

The editor leaves out options at their defaults, and options that do nothing on the chosen finish. An option or a value the card does not know shows an error that names the ones it does.

## Troubleshooting

### The card asks to be opened and saved

Version 2.0.0 keeps the card's options in groups. Cards saved before version 2.0.0 keep working, and show a note saying so while you edit the dashboard. Reload the page once after the update, then for each card open its editor and select **Save**. If **Save** is not available right after the editor opens, the page still has the old version: reload it again. A later version will stop reading the old options.

In YAML, change them yourself:

| Before version 2.0.0 | Now |
|----------------------|-----|
| `style` | `finish`, in the group `style` |
| `paint_color`, `head_color`, `pattern` | The same names, in the group `style` |
| `features_style` | `style`, in the group `features_options` |

Some defaults changed too. To keep the earlier look and behavior on a card that did not save these options, add `features_options.style: match`, `features_position: bottom`, `views.card_load: expanded`, `tap_action` with the action `more-info`, and `double_tap_action` with the action `none`. On a card that did save `features_position: inline`, add `features_options.title_row: true`.

### The card shows "Custom element does not exist"

- Check that **Settings** → **Dashboards** → **Resources** lists the card as a JavaScript module. The Marketplace adds it when you install the card.
- Reload the browser page once. A dashboard opened before the card was available can keep showing the error until then.
- If your dashboard resources are defined in YAML (`lovelace:` `resource_mode: yaml`), the Marketplace cannot add the resource. Add it yourself:

```yaml
lovelace:
  resources:
    - url: /local/community/lampster-card/lampster-card.js
      type: module
```

## Development

The card is written in TypeScript and Lit. Rollup builds it, with the parts it uses from the shared [GizmoGoody card package](https://github.com/GizmoGoody/gizmogoody-card-package), into one file, `dist/lampster-card.js`. The built file is not in the repository: it is attached to each release.

```bash
npm ci
npm run build
npm run typecheck
npm test
npm run test:browser
```

[`tests/SPEC.md`](tests/SPEC.md) lists what the card does, with an ID for each behavior and the tests that cover it. The browser tests run in headless Chrome, Chromium or Edge, with stand-ins for Home Assistant's elements. `node tests/pictures/compare.mjs <released card> dist/lampster-card.js` compares the pictures of every style with a released version. GitHub runs all of them for every push, and tests the card in the real Home Assistant.

## License

MIT, see [LICENSE](LICENSE).
