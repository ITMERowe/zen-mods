# Zen Miniplayer

A player at the bottom of the sidebar for any tab playing a video with sound, so you can control it from
another tab.

- **Shows:** title, artist, artwork, a seek bar, and previous, play, next and mute
  buttons.
- **Hides when not needed:** it hides while you are on the playing tab and while the video is paused,
  and comes back when it plays.
- **Always dark**, so the artwork and text read well on any theme.
- **Expands on hover:** the artwork blurs more so the text is easier to read. The small collapsed
  player keeps its mute button.
- **Moves up** while Zen's downloads/library stack is open.

Audio-only sites (Spotify) and muted autoplay get no player. Zen's own media player is hidden.
`natsumi.miniplayer.pin-by-default` keeps it visible on the playing tab too. It loads the artwork address
that the playing site supplies.

## Changes from Natsumi

- The pin, picture-in-picture and site-icon parts of Natsumi's player are removed; open
  picture-in-picture from the video or with Zen's shortcut.
- The site name row and close button are removed. Expanded, the mute button is left out.
- The progress bar and its knob are white instead of the accent colour (last section of `chrome.css`).
- Always dark, and the lift above the downloads stack.

## What changed in 0.4.5

Checked against the Zen 1.28b sources. The seek bar shows the time as soon as the player appears, a track without
artwork no longer keeps the previous picture, very long live streams hide the seek bar, and tabs in every space are
covered.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-media-player`.

Manual install: with Zen closed, copy this folder into `<profile>\chrome\sine-mods\`, back up `mods.json`,
add an entry under the folder name (the contents of `theme.json` plus `"enabled": true` and
`"no-updates": true`), then start Zen.

Do not enable it together with the full Natsumi theme.

## Credit

Ported from [Natsumi Browser](https://github.com/greeeen-dev/natsumi-browser) by Green (@greeeen-dev).
Natsumi is licensed under the GPLv3, so this mod is too (see `LICENSE`). Natsumi does not officially
support Zen. Icons from Lucide (ISC).
