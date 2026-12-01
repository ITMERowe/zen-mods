# Natsumi Miniplayer

Ported from [Natsumi Browser](https://github.com/greeeen-dev/natsumi-browser) by Green (@greeeen-dev). Natsumi is licensed under the GPLv3,
so this mod is too (see `LICENSE`). Natsumi does not officially support Zen.

A sidebar player for each tab playing media: site name, title, artist, artwork, a seek bar, and previous,
play, next and mute buttons. It hides while you are on the playing tab; `natsumi.miniplayer.pin-by-default`
keeps it visible there. Zen's own media player is hidden. The pin, picture-in-picture and site-icon parts
of Natsumi's player are removed; open picture-in-picture from the video or with Zen's shortcut.

It loads the artwork address that the playing site supplies.


## Changes from Natsumi

Besides the removed parts above, the progress bar and its knob are white instead of the accent colour
(last section of `chrome.css`).

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. With Zen closed, copy
this folder into `<profile>\chrome\sine-mods\`, back up `mods.json`, add an entry under the folder name
(the contents of `theme.json` plus `"enabled": true` and `"no-updates": true`), then start Zen.
Do not enable it together with the full Natsumi theme.
