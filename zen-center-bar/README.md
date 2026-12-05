# Zen Center Bar

An Arc-like address bar for Zen Browser.

## The floating bar

Zen's address bar opens in the middle of the window (not of the page area) every time, including when you
click the toolbar's address. It looks like the right-click menus: neutral grey frosted glass (its own
blur, since a bar inside the window cannot use Windows' Mica), 10px round corners, a thin outline, 13px
text, a soft grey highlight and a short drop animation (off if you reduce motion). Suggestions open below
the typing row, so it does not move as you type.

To do this, `center-bar.uc.js` sets the default of `zen.urlbar.behavior` to `float`; a value you set
yourself still wins.

## The toolbar address

With the top toolbar, the address looks as in Arc: copy link, the short site name (without "www."), site
controls. Only the name gets a background, on hover or while the floating bar is open. An unencrypted page
says "Not secure". **Zen's other icons in that field (reader mode, zoom level, tracking shield and the
like) are not shown**; during a permission request Zen's own field comes back. With the sidebar's single
toolbar, this part changes nothing.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed (`sine.allow-unsafe-js`).
With Zen closed, copy this folder to `<profile>\chrome\sine-mods\zen-center-bar`, back up `mods.json`,
add an entry under `"zen-center-bar"` (the contents of `theme.json` plus `"enabled": true` and
`"no-updates": true`), then start Zen.

## Tested

Headless on Zen 1.24.3b: the floating bar's place and style, a simulated click on the toolbar address, the
toolbar address on hover and while open, and the site-controls button. Not tested: the "Not secure" label,
permission requests, copy link from the toolbar, compact mode, light theme and small windows.
