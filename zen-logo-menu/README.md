# Zen Logo Menu

Moves Zen's main menu button (the three dots) to the left of the sidebar toggle and shows the Zen logo on
it, as Arc shows its menu.

- **The Zen logo**, tinted like the other toolbar icons, so it fits any theme.
- **Top left, beside the sidebar toggle**, as in Arc.
- **The same menu**, unchanged, opening from the button's left edge.

The logo is Zen's own installed file (`chrome://branding/content/about-logo.svg`), used as a mask.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-logo-menu`.

Manual install: with Zen closed, copy this folder to `<profile>\chrome\sine-mods\zen-logo-menu`, back up
`mods.json`, add an entry under `"zen-logo-menu"` (the contents of `theme.json` plus `"enabled": true` and
`"no-updates": true`), then start Zen.

## Changes

**0.1.1**, checked against the Zen 1.28b sources: the button stays visible when the sidebar is narrow, and it no
longer gets in the way of customising the toolbar or ends up in the saved toolbar layout. Not yet tried in a
running Zen 1.28.

## Tested

Headless on Zen 1.24.3b with the top toolbar. Not tested: the sidebar's single toolbar, compact mode,
customising the toolbar, light theme.

MIT licence.
