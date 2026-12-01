# Zen Logo Menu

Moves Zen's main menu button (the three dots) to the left of the sidebar toggle and shows the Zen logo
on it, tinted like the other toolbar icons, much as Arc shows its menu. The menu itself is unchanged,
and opens from the button's left edge.

The logo is Zen's own installed file (`chrome://branding/content/about-logo.svg`), used as a mask.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. With Zen closed, copy
this folder to `<profile>\chrome\sine-mods\zen-logo-menu`, back up `mods.json`, add an entry under
`"zen-logo-menu"` (the contents of `theme.json` plus `"enabled": true` and `"no-updates": true`), then
start Zen.

## Tested

Headless on Zen 1.24.3b with the top toolbar. Not tested: the sidebar's single toolbar, compact mode,
customising the toolbar, light theme.
