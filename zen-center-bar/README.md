# Zen Center Bar

**Arc's address bar, in Zen.** Press Ctrl+L or click the address and a clean, frosted command bar drops
into the middle of your window. The toolbar shows just the site's name.

## The floating bar

- 🎯 **Always centred** in the window (not just the page), every time, including when you click the
  toolbar's address.
- 🧊 **Matches your menus:** neutral frosted glass, 10px round corners, a thin outline, 13px text and a
  soft grey highlight. It uses its own blur, since a bar inside the window cannot use Windows' Mica.
- ✨ **A short drop animation**, off if your system asks for reduced motion.
- ⌨️ **Stays put as you type:** suggestions open below the typing row.

`center-bar.uc.js` sets the default of `zen.urlbar.behavior` to `float`. A value you set yourself still
wins.

## The toolbar address

With the top toolbar, the address looks as in Arc: copy link, the short site name (without "www."), site
controls.
- Only the name gets a background, on hover or while the floating bar is open.
- An unencrypted page says "Not secure".
- **Zen's other icons in that field (reader mode, zoom level, tracking shield and the like) are not
  shown.** During a permission request Zen's own field comes back.

With the sidebar's single toolbar, this part changes nothing.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed
(`sine.allow-unsafe-js`). In Sine, add `https://github.com/ITMERowe/zen-mods/tree/main/zen-center-bar`.

Manual install: with Zen closed, copy this folder to `<profile>\chrome\sine-mods\zen-center-bar`, back up
`mods.json`, add an entry under `"zen-center-bar"` (the contents of `theme.json` plus `"enabled": true` and
`"no-updates": true`), then start Zen.

## Tested

Headless on Zen 1.24.3b:
- the floating bar's place and style
- a simulated click on the toolbar address
- the toolbar address on hover and while open
- the site-controls button

Not tested: the "Not secure" label, permission requests, copy link from the toolbar, compact mode, light
theme and small windows.

MIT licence.
