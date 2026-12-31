import { css } from "lit";

export const cardStyles = css`
  :host { display: block; height: 100%; }
  .frame {
    position: relative; height: 100%; box-sizing: border-box; isolation: isolate;
    /* Exactly the tile card's own corners (ha-card), from the theme */
    border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg));
  }
  /* Only the decorations are clipped to the rounded outline; the tile
     card is not, so its callouts (such as a slider's value tooltip)
     can extend past the card's edge, as on a plain tile card */
  .clip { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; }
  #over { z-index: 2; }
  .frame.styled { box-shadow: 0 1px 2px rgba(0, 0, 0, .45), 0 4px 10px rgba(0, 0, 0, .3); }
  .frame:not(.styled) #bevel { display: none; }
  .layer { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  /* A slightly raised panel: lit top and left edges, shaded bottom and right */
  #bevel {
    border-radius: inherit; z-index: 1;
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, .55), inset 1px 0 0 rgba(255, 255, 255, .3),
      inset 0 -1px 0 rgba(0, 0, 0, .45), inset -1px 0 0 rgba(0, 0, 0, .3),
      inset 3px 3px 4px -1px rgba(255, 255, 255, .22), inset -3px -3px 5px -1px rgba(0, 0, 0, .3);
  }
  .tile { position: relative; display: block; height: 100%; --ha-tile-icon-border-radius: 0; }
  .styled .tile {
    --ha-card-background: transparent; --card-background-color: transparent;
    --ha-card-box-shadow: none; --ha-card-border-width: 0; --ha-card-border-color: transparent;
  }
  .tile.light { --primary-text-color: #1d2126; --secondary-text-color: #3c434b; text-shadow: 0 1px 0 rgba(255, 255, 255, .5); }
  .tile.dark { --primary-text-color: #f4f4f4; --secondary-text-color: #dadada; text-shadow: 0 1px 2px rgba(0, 0, 0, .8); }
  /* The badge is outside the tile card, and has its colors */
  .icon-badge.light { --secondary-text-color: #3c434b; }
  .icon-badge.dark { --secondary-text-color: #dadada; }
  /* The plain area behind each line of the title and state: a small margin
     around the text, and then a soft edge */
  .plain { position: absolute; padding: 1px 3px; margin: -1px -3px; border-radius: 3px; box-shadow: 0 0 6px 3px var(--plain-color); background: var(--plain-color); }
  #fasteners { z-index: 2; }
  /* Channel features: a channel pressed into the panel */
  .channel {
    position: absolute; box-sizing: border-box;
    background: linear-gradient(180deg, rgba(0, 0, 0, .16), rgba(0, 0, 0, .06));
    box-shadow:
      inset 0 2px 3px rgba(0, 0, 0, .5), inset 0 1px 1px rgba(0, 0, 0, .35),
      inset 0 -1px 0 rgba(255, 255, 255, .25), 0 1px 0 rgba(255, 255, 255, .45);
  }
  /* A toggle's channel: a magnetic rail along its middle */
  .channel.rail::before {
    content: ""; position: absolute; left: 12%; right: 12%; top: 50%; height: 3px; margin-top: -1.5px;
    border-radius: 2px;
    background: linear-gradient(180deg, rgba(0, 0, 0, .55), rgba(60, 64, 70, .5) 60%, rgba(255, 255, 255, .25));
    box-shadow: 0 1px 0 rgba(255, 255, 255, .2);
  }
`;
