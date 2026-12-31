# The Lampster card: what it does

Every behavior has an ID, and each check starts with the ID it covers:

- **unit**: `tests/unit/`, run by Vitest.
- **browser**: `tests/browser/<page>.html`, run by the card package's runner on stand-ins for Home Assistant's elements (`stand-ins.js`). `looks.js` checks every card a page draws. The pages also pass on the released v1.0.0: `run.py <its lampster-card.js>`.
- **pictures**: `tests/pictures/`. Every style and option is drawn by this build and by v1.0.0, on a dark and a light page. No pixel may differ. v1.0.0 is drawn twice, to show that a picture does not change by itself. The pictures are drawn without transitions, because a key that is still pressing in is drawn a little differently each time.
- **real HA**: `tests/ui/page_tests.js`, run by the card package's `card-ui.yml` on the newest Home Assistant, with a stand-in for the integration that adds the lamps in `tests/ui/devices.json`. The test's name starts with the IDs it covers: C-1 to C-3, C-5, C-6, N-1, P-1, P-3 to P-7, T-1, T-2, E-1 to E-3, E-6 and E-8. These tests fail when an update of Home Assistant renames the parts of its controls that the console look changes. The gallery shows every style, and its pictures can be compared with an earlier version (Actions > Real Home Assistant > Run workflow, with a baseline).

The card package's standard checks (STD-1 to STD-12) come with the views, badges and defaults they test.

## The card

| ID | Behavior | Tested by |
| --- | --- | --- |
| C-1 | Home Assistant's tile card is inside, with every tile option, and none of the card's own. A light Home Assistant does not have is left to it | card, every page |
| C-2 | Nothing clips the tile card, so its callouts can pass the card's edge. Only the decorations are clipped to the outline | every page |
| C-3 | The Lampster's head is in place of the icon, with the light's color in the lens: warm white without a color, dark glass when it is off or unavailable. Home Assistant's own state is not changed, and the tile card gets a new state only when the light or the head changes | card, unit |
| C-4 | The tile card is loaded when it is not there yet | loading |
| C-5 | Size and grid options are the tile card's, and an estimate until it has loaded. `preview` and `layout` go to it | card, loading |
| C-6 | A new card has The Lampster (or else the first light), brightness, and every default written out | card |
| C-7 | Wrong options are refused with a message: entity, style, head color with None, features style, fasteners | card, unit |
| C-8 | One entry in the card picker, "The Lampster", with a preview | card |
| C-9 | The drawing follows the card's size | card |

## Styles

| ID | Behavior | Tested by |
| --- | --- | --- |
| S-1 | 21 styles, each with its own look and a raised edge. None keeps the theme's own tile, with the head and the fasteners | styles, unit, pictures |
| S-2 | A pattern number always gives the same drawing. Without one, a style has its default look, which is not the same as 17. 0 and what is not a number are drawn as 17, and a minus sign is ignored | styles, unit, pictures |
| S-3 | Dark text on a light style and light text on a dark one. None keeps the theme's | styles, pictures |
| S-4 | Painted takes a theme color's name or any CSS color. A color that cannot be read is teal | styles, pictures |
| S-5 | The head has the style's color, or its own | styles, pictures |

## Fasteners

| ID | Behavior | Tested by |
| --- | --- | --- |
| N-1 | Rivets, Phillips, Hex, Socket or None. Smaller on a single row | styles, pictures |
| N-2 | The spacing is the number of gaps on each long edge (0: corners only). The short edges are halved while that is not closer than the long edges' gaps. All are the same distance from the edge, and the top and bottom match | styles, unit, pictures |
| N-3 | An E after the spacing: on a single row, one fastener at each end in place of the corners. No effect on taller cards | styles, unit, pictures |
| N-4 | No fastener is ever left out: with a close spacing on a single row, some are over the edge of a control | styles, pictures |
| N-5 | They match the style, or have a theme color or any CSS color | styles, pictures |

## Features style

| ID | Behavior | Tested by |
| --- | --- | --- |
| P-1 | Match: the features are on the style itself, with Home Assistant's look. Always so with None | styles, features, pictures |
| P-2 | Flat and Console: rust, wear and splatter are kept off the features. The style shows between the color favorites | styles, features, pictures |
| P-3 | Console: a channel around each feature and each color favorite, with an even gap and concentric corners, also on a scaled card (the editor's preview) and with a pill-shaped theme | features, pictures |
| P-4 | Console: the brightness slider's bar is slatted and ends in a ridge | features, pictures |
| P-5 | Console: the color temperature marker is a round loupe in a bezel of the style's metal, showing the color it is on | features, pictures |
| P-6 | Console: color favorites are keys, and the one with the light's color stays pressed | features, pictures |
| P-7 | Console: the toggle is a slide on a rail | features, pictures |
| P-8 | Controls that render late are styled too | late |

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
| E-1 | Every option the style uses is written out, defaults included | editor, unit |
| E-2 | The tile card's own editor, without Icon and Show entity picture | editor |
| E-3 | The fields: Collection, Style, Head color, Features style and the fasteners, and Paint color with Painted | editor |
| E-4 | A new collection starts on its first style | editor |
| E-5 | Options the style does not use are left out, and have no fields | editor, unit |
| E-6 | Randomize draws a new pattern and names what it changes. Off with Brushed Aluminum | editor |
| E-7 | The spacing shows without an E, and keeps it when it changes | editor |
| E-8 | The fasteners are chosen by picture, as radio buttons with names and arrow keys. None keeps only the type | editor |
| E-9 | Settings the card refuses are refused, not repaired. The tile card's own refusal is shown | editor |
