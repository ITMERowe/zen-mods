# Zen Essentials Gradient

**Make your Essentials glow.** The selected Essential lights up with a soft gradient in its own icon's
colours, like Arc's favourites.

- 🌈 **A colour glow** behind the selected Essential, taken from its icon.
- 🌓 **A dark overlay** on the selected tile keeps light icons crisp, even on a light space theme.
- 🔲 **A faint tile** behind every Essential that darkens or lightens on hover.

It needs Zen's `zen.theme.essentials-favicon-bg` setting, which is on by default. To change the glow
strength, set `--arc-essentials-opacity` (default 0.6) in `chrome.css`.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine). In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-essentials-gradient`.

Manual install: with Zen closed, copy this folder into `<profile>\chrome\sine-mods\`, back up `mods.json`,
add an entry under the folder name (the contents of `theme.json` plus `"enabled": true` and
`"no-updates": true`), then start Zen.

Do not enable it together with the full Arc 2.0 theme.

## Credit

Taken from [Arc 2.0](https://github.com/YashjitPal/Arc-2.0) by YashjitPal, whose README allows forking and
redistribution with credit.
