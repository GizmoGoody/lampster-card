# The Lampster card: what it does

Every behavior has an ID, and each check starts with the ID it covers:

- **unit**: `tests/unit/`, run by Vitest.
- **browser**: `tests/browser/<page>.html`, run by the card package's runner on stand-ins for Home Assistant's elements (`stand-ins.js`). `looks.js` checks every card a page draws. The pages editor and standard run on the package's own stand-ins, with the lamps in `lampster.js`.
- **pictures**: `tests/pictures/`. Every finish and option, saved as v1.0.0 saved them, is drawn by this build and by v1.0.0, on a dark and a light page. So they test the conversion (O-1) too. No pixel may differ. Features style and the features' position are always given, as their defaults changed since v1.0.0. What S-6 changes is left out of the pictures, as it is new. A picture counts only once the same one was drawn twice in a row, because the browser can take one before the last controls are painted. The pictures are drawn without transitions, because a key that is still pressing in is drawn a little differently each time.
- **real HA**: `tests/ui/page_tests.js`, run by the card package's `card-ui.yml` on the newest Home Assistant, with a stand-in for the integration that adds the lamps in `tests/ui/devices.json`. It takes the package's standard tests too. A test's name starts with the IDs it covers: C-1 to C-3, C-5, C-6, S-6, S-7, N-1, P-1, P-3 to P-7, P-10, T-1, T-2, E-1 to E-3, E-6, E-8, E-10, B-1, V-1, V-6, V-7, V-8, V-11 to V-13, O-1, O-3 and O-4. These tests fail when an update of Home Assistant renames the parts of its controls that the console look changes. The gallery shows every style, and its pictures can be compared with an earlier version (Actions > Real Home Assistant > Run workflow, with a baseline).

The card package's standard checks (STD-1 to STD-17) run on the page standard. STD-12 is left out: the card has no keys of its own.

## The card

| ID | Behavior | Tested by |
| --- | --- | --- |
| C-1 | Home Assistant's tile card is inside, with every tile option, and none of the card's own. A light Home Assistant does not have is left to it | card, every page |
| C-2 | Nothing clips the tile card, so its callouts can pass the card's edge. Only the decorations are clipped to the outline | every page |
| C-3 | The Lampster's head is in place of the icon, with the light's color in the lens: warm white without a color, dark glass when it is off or unavailable. Home Assistant's own state is not changed, and the tile card gets a new state only when the light or the head changes | card, unit |
| C-4 | The tile card is loaded when it is not there yet | loading |
| C-5 | Its size is the tile card's, and an estimate until it has loaded. `preview` and `layout` go to it. Its grid options: see V-11 | card, loading |
| C-6 | A new card has The Lampster (or else the first light) and brightness, and no default written out | card |
| C-7 | A wrong option or value is refused with a message that names what it can be, in every group: an unknown name, a value that is not one of the choices, a pattern that is not a number, a color that cannot be read, and Match for the head with None | card, unit, standard |
| C-8 | One entry in the card picker, "The Lampster", with a preview | card |
| C-9 | The drawing follows the card's size | card |

## Finishes

| ID | Behavior | Tested by |
| --- | --- | --- |
| S-1 | 21 finishes, each with its own look and a raised edge. None (theme) keeps the theme's own tile, with the head and the fasteners | styles, unit, pictures |
| S-2 | A pattern number always gives the same drawing. Without one, a finish has its default look, which is not the same as 17. 0 is drawn as 17, and a minus sign is ignored | styles, unit, pictures |
| S-3 | Dark text on a light style and light text on a dark one. None keeps the theme's. The title and state: see S-6 | styles, pictures |
| S-4 | Painted takes a theme color's name or any CSS color | styles, pictures |
| S-5 | The head has the style's color, or its own | styles, pictures |
| S-6 | The title and state: dark or light text, whichever reads better on the finish's own color. The finish is drawn as it is behind them, only rust, wear (with the star) and splatter are left out right behind each line of text: as wide as the line (or as its room, when it is cut off), with a soft edge outside the letters. It follows the name, the state and the card's width. No color is shifted, so the title or state on Painted, Army blue, Army red, Artsy red, Color blue, Color green and Color red is below 4.5:1, and on Polished with some pattern numbers, whose reflections leave dark metal behind them. The real HA test leaves them out by name (decided 2026-12-31, and Polished 2027-01-01) | unit, styles, real HA |
| S-7 | With every features style, on every finish but None: the whole effect menu is the finish's own color, without the pattern, the channel's shading or Home Assistant's gray shade. Its text, icon and arrow are dark or light, whichever reads better. The color is never shifted, so the menu on Painted, Army green, Artsy red and Color red stays just below 4.5:1, and the real HA test leaves it out by name (decided 2026-12-31) | unit, real HA |
| S-8 | The corners follow the theme, and are the same in every view: a theme with rounder corners than half the title row gives the collapsed view's corners (28 px) everywhere | views, real HA |
| S-9 | While the lamp is unavailable, the effect menu's text and icon are black or white at 38 %, whichever suits the menu's color, on every finish but None. Its background stays as it is | standard, real HA |

## Fasteners

| ID | Behavior | Tested by |
| --- | --- | --- |
| N-1 | Rivets, Phillips, Hex, Socket or None. Smaller on a single row, and in every view with the features inline, where they clear the channels in Console. The feature beside the name (`title_row`) is 36 px high in every view, with every features style, also where Home Assistant makes it 42 px | styles, pictures |
| N-2 | The spacing is the number of gaps on each long edge (0: corners only). The short edges are halved while that is not closer than the long edges' gaps. All are the same distance from the edge, and the top and bottom match | styles, unit, pictures |
| N-3 | An E after the spacing: on a single row, one fastener at each end in place of the corners. No effect on taller cards | styles, unit, pictures |
| N-4 | No fastener is ever left out. With the features inline, none is over a feature, with every features style | styles, pictures, real HA |
| N-5 | They match the style, or have a theme color or any CSS color | styles, pictures |

## Features style

| ID | Behavior | Tested by |
| --- | --- | --- |
| P-0 | Features style is Console by default | unit, features, real HA |
| P-1 | Match: the features are on the style itself, with Home Assistant's look (the effect menu: see S-7). Always so with None | styles, features, pictures |
| P-2 | Flat and Console: rust, wear and splatter are kept off the features. The style shows between the color favorites | styles, features, pictures |
| P-3 | Console: a channel around each feature and each color favorite, with an even gap and concentric corners, also on a scaled card (the editor's preview) and with a pill-shaped theme | features, pictures |
| P-4 | Console: the brightness slider's bar is slatted and ends in a ridge | features, pictures |
| P-5 | Console: the color temperature marker is a round loupe in a bezel of the style's metal, showing the color it is on. So is the saturation slider's, also while the lamp is off | features, pictures |
| P-6 | Console: color favorites are keys, and the one with the light's color stays pressed | features, pictures |
| P-7 | Console: the toggle is a slide on a rail | features, pictures |
| P-8 | Controls that render late are styled too | late |
| P-9 | The keys press in with a short movement, and at once when the person asks for reduced motion. It is the only movement of the card's own | features |
| P-10 | Console: the color (hue) marker is the same loupe, in the middle of its control, and the spectrum slides under it. Its glass shows the color it is on, also when the spectrum goes around. While the lamp is in white, the hue and saturation loupes are away, except while one is dragged | features, real HA |
| P-11 | With every features style, and with or without a feature beside the name: no line between the two columns, and the theme's feature gap (12 px at first) between them. The feature beside the name has the width of the column below it | features, real HA |

## Color temperature

| ID | Behavior | Tested by |
| --- | --- | --- |
| T-1 | The slider moves in steps of 100 K, with every features style | drag, every page |
| T-2 | The Lampster follows the slider while it is dragged: at most every 200 ms, and the last step is always sent | drag |
| T-3 | Letting go is left to Home Assistant's slider | drag |
| T-4 | Other sliders are not followed | drag |

## Editor

| ID | Behavior | Tested by |
| --- | --- | --- |
| E-1 | Options at their defaults are left out on every save, and when a card that has them is opened. A saved pattern is always kept: no number is the same as none | editor, unit, standard |
| E-2 | The tile card's own editor, without Entity, Icon and Show entity picture | editor, standard |
| E-3 | The Lampster section has Style (Collection, Finish, Paint color with Painted, Head color), Fasteners (type, spacing, color), Features (Features in title row, Last feature full width, Features style), Badges (Connection badge) and Views | editor |
| E-4 | A new collection starts on its first finish | editor |
| E-5 | Options the finish does not use are left out, and have no fields | editor, unit |
| E-6 | Randomize draws a new pattern and names what it changes. Not there with Brushed aluminum and None | editor |
| E-7 | The spacing shows without an E, and keeps it when it changes | editor |
| E-8 | The fasteners are chosen by picture, as radio buttons with names and arrow keys. None keeps only the type | editor |
| E-9 | Settings the card refuses are refused, not repaired. The tile card's own refusal is shown | editor |
| E-10 | The Lamp field is Home Assistant's device picker with the integration's lamps. The card saves the lamp's light | editor, standard |
| E-11 | Every field says what it is for, and then only what the chosen option does | editor |
| E-12 | A card for another light, which only YAML can set, keeps that light: its editor opens without a change, and saves every option with it | editor, real HA |

## Views

| ID | Behavior | Tested by |
| --- | --- | --- |
| V-1 | Collapsed (the title row) when it loads, or Compact or Expanded with `views.card_load`. A view this browser remembers comes first. The lamp's state opens no view, and only an unavailable lamp closes one (V-14) | views, unit, real HA |
| V-2 | A tap shows the compact view (the features turned on for it), and a double tap every feature. The same again collapses it | views, standard, unit, real HA |
| V-3 | The finish, the fasteners and the channels follow the card's height | views |
| V-4 | A tap among the features changes no view | views |
| V-5 | This browser remembers the view of each lamp's card | views, standard |
| V-6 | Each interaction has a menu with the card's actions: Toggle lamp, Compact view, Expanded view and Cycle through the views. An icon tap toggles the lamp, with Home Assistant's own toggle action | views, editor, unit, real HA |
| V-7 | When the card loads: Collapsed, Compact or Expanded | editor, unit, real HA |
| V-8 | Show in the compact view: a switch for each feature, in the Views section, with Home Assistant's name for the feature. It is saved in the feature (`views.compact`), and Home Assistant's editor keeps it. All are off at first | editor, unit, real HA |
| V-9 | While the dashboard is edited, the card starts expanded, and the dashboard's view is kept | views |
| V-10 | While the dashboard is edited, a card that can show its compact view, and has features but none for it, says how to turn one on. One note, together with O-4's | views, unit |
| V-11 | The height follows the view. With the features inline (`features_position: inline`, the default), the card has the section's full width in every view. With `bottom`, or a vertical card, it has the tile card's own columns | views, unit, real HA |
| V-12 | Features in title row (`features_options.title_row`): off at first, and there only while the features are inline. Off: every feature is below the name, in two columns. On: the first feature of the view is beside it, and Collapsed has the first one in the list, without it being turned on for Compact. Every feature Home Assistant has for a light is one row, so each fits | features, views, editor, unit, real HA |
| V-13 | Last feature full width (`features_options.last_full_width`): on at first, and there only while the features are inline. A last feature alone in its row takes both columns, and one of them when it is off | features, editor, real HA |
| V-14 | While the lamp is unavailable, the card is collapsed and no view action opens it. The view it had is back with the lamp, and is the one this browser remembers | standard, real HA |

## Connection badge

At the bottom right of the head, from the integration's Connection sensor.

| ID | Behavior | Tested by |
| --- | --- | --- |
| B-1 | Connected: Home Assistant holds the connection (`connected`, `standby`). Resting: `disconnected` while the lamp is off. Not connected: `disconnected` while the lamp is on, `failed`, or the light is unavailable | badge, unit, real HA |
| B-2 | The badge stays as it was during `checking`, `connecting` and `reconnecting`. When there was none yet: Resting while the lamp is off, and Not connected while it is on. Another lamp starts anew | badge, unit |
| B-3 | The sensor is found through the lamp's device, not by its name | unit |
| B-4 | Without the sensor, or with it disabled: Not connected while the light is unavailable, and otherwise no badge | unit |
| B-5 | `badges.connection`: always (the default), only when not connected (Resting does not count as that), or never | badge |
| B-6 | The Connection badge menu: Show, Show only when not connected, Hide | editor |
| B-7 | Its halo suits the finish | badge |

## Options saved by v1.0.0

Temporary, with `src/card/convert.ts`: to remove about 3 months after the release of version 2.0.0.

| ID | Behavior | Tested by |
| --- | --- | --- |
| O-1 | A card with v1.0.0's options is drawn as v1.0.0 drew it, for every finish. What the card did not save has the defaults of now | card, unit, pictures |
| O-2 | An option already in its group wins over the old one | unit |
| O-3 | The editor moves the old options to their groups, without those at their defaults, for the person to save. A saved Match style is kept, as it is no longer the default | editor, unit |
| O-4 | While the dashboard is edited, a note above such a card says how to save it | card |
| O-5 | What v1.0.0 read another way becomes the option that draws the same: a pattern that is not a whole number above 0, a color that cannot be read, a spacing written as text | card, unit, pictures |
