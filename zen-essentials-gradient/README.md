# Zen Essentials Gradient

Taken from [Arc 2.0](https://github.com/YashjitPal/Arc-2.0) by YashjitPal, whose README allows forking and redistribution with credit.

The selected Essential gets a soft glow in its icon's colours. All Essentials get a faint tile that
darkens or lightens on hover.

It needs Zen's `zen.theme.essentials-favicon-bg` setting, which is on by default. To change the glow
strength, set `--arc-essentials-opacity` (default 0.6) in `chrome.css`.


## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine). With Zen closed, copy this folder into
`<profile>\chrome\sine-mods\`, back up `mods.json`, add an entry under the folder name (the contents
of `theme.json` plus `"enabled": true` and `"no-updates": true`), then start Zen.
Do not enable it together with the full Arc 2.0 theme.
