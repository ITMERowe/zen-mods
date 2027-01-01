# Zen Essentials Gradient

The selected Essential gets a soft glow in its icon's colours, as Arc's favourites do.

- **A colour glow** behind the selected Essential, taken from its icon.
- **A dark overlay** on the selected tile keeps light icons visible, even on a light space theme.
- **A faint tile** behind every Essential that darkens or lightens on hover.

It needs Zen's `zen.theme.essentials-favicon-bg` setting, which is on by default. To change how far the
selected tile is darkened over its glow, set `--arc-essentials-opacity` (default 0.6) in `chrome.css`.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine). In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-essentials-gradient`.

Manual install: with Zen closed, copy this folder into `<profile>\chrome\sine-mods\`, back up `mods.json`,
add an entry under the folder name (the contents of `theme.json` plus `"enabled": true` and
`"no-updates": true`), then start Zen.

Do not enable it together with the full Arc 2.0 theme.

## Changes

**0.1.2**, checked against the Zen 1.28b sources: split-view Essentials keep Zen's own tiles, without a second
tint on top. Not yet tried in a running Zen 1.28.

## Credit

Taken from [Arc 2.0](https://github.com/YashjitPal/Arc-2.0) by YashjitPal, whose README allows forking and
redistribution with credit.
