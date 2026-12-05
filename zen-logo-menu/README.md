# Zen Logo Menu

**Your browser's menu, behind its own logo.** Zen's main menu button (the three dots) moves to the left of
the sidebar toggle and becomes the Zen logo, much as Arc shows its menu.

- 🪶 **The Zen logo**, tinted like the other toolbar icons, so it fits any theme.
- 📍 **Top left, beside the sidebar toggle**, where Arc users expect it.
- 🧭 **The same menu**, unchanged, opening from the button's left edge.

The logo is Zen's own installed file (`chrome://branding/content/about-logo.svg`), used as a mask.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-logo-menu`.

Manual install: with Zen closed, copy this folder to `<profile>\chrome\sine-mods\zen-logo-menu`, back up
`mods.json`, add an entry under `"zen-logo-menu"` (the contents of `theme.json` plus `"enabled": true` and
`"no-updates": true`), then start Zen.

## Tested

Headless on Zen 1.24.3b with the top toolbar. Not tested: the sidebar's single toolbar, compact mode,
customising the toolbar, light theme.

MIT licence.
