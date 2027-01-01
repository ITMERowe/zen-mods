# Zen Volume Control

Per-tab volume: boost a quiet video above 100 %, lower a loud one, even out loudness, or mix to mono,
without changing the system volume.

- **-32 to +32 dB per tab**, from a toolbar button or the scroll wheel over it.
- **Normalize** evens out loudness, so quiet speech comes up and loud music comes down.
- **Mono** mixes both channels into one.
- **Per pane in split view** with Zen Split Controls.
- **Nothing saved:** settings end with the tab.

A toolbar button that opens a panel, styled like Arc Tab Menu's right-click menus, for the sound of
**the current tab**. In Split Controls' split view, each pane's bar has its own button instead.

- **Level:** -32 to +32 dB. Double-click the slider, or click the number, to return to 0. The scroll wheel over the toolbar button
  changes it by 1 dB.
- **Mute:** mutes the tab.
- **Normalize:** evens out loudness, aiming for about -16 dB: quiet sound comes up by 1 dB a second (at most
  12 dB), loud sound comes down by 6 dB a second (at most 18 dB). It follows the overall loudness, weighted
  roughly as the ear hears it, and holds still in pauses. A limiter after the volume catches the peaks.
- **Mono:** mixes both channels into one.

Two tabs on the same site never change each other. While the tab's sound
is changed, the toolbar button shows its level in dB, and a dot for each switch that is on: mute (left),
normalize (middle), mono (right). Hover over it to read them in words.

## Credit

A Zen mod based on the audio method (a Web Audio gain node, with mono down-mix) of
[Volume Control](https://github.com/rtrn/volumecontrol) by Dustin Fechner and its fork
[Chaython/volumecontrol](https://github.com/Chaython/volumecontrol) by Chaython Meredith, both under
the ISC licence (see `LICENSE`, which keeps their notices). It is rewritten as a Sine mod. Normalize follows the fork's feature, written
anew here; their other features and options pages are not included.

## How it behaves

- A tab at 0 dB without mono or normalize is left untouched.
- A tab keeps its setting while you browse in it. Settings are forgotten when the tab is closed or Zen
  restarts; nothing is saved to disk.
- Protected (DRM) players are boosted once the site has set up its keys, and streaming players once they
  have started playing (the DRM timing follows Chaython Meredith's fork). Not yet tested on a real DRM service.
- Some players can only be made **quieter**: live streams
  such as calls, media loaded from another site without permission to read it, pages that already
  process their own audio, and pages the browser will not let start audio processing. Mono and normalize
  do not apply to them.
- Once a tab's audio has been routed through the mod, it stays routed (at 0 dB it passes through
  unchanged) until the page is reloaded.
- It works on web pages (`http`/`https`), including embedded players, not on local files or browser pages.

## Safety

`volume.uc.js` and the `.sys.mjs` files run with browser privileges. The page side reads and changes
only the page's audio and video elements. It is registered as usable by web page processes
(`safeForUntrustedWebProcess`); the browser side answers a single request with the tab's volume setting
and accepts nothing else.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-volume-control`.

Manual install: with Zen closed, copy
this folder to `<profile>\chrome\sine-mods\zen-volume-control`, back up `mods.json`, add an entry under
`"zen-volume-control"` (the contents of `theme.json` plus `"enabled": true` and `"no-updates": true`),
then start Zen. Disable other volume extensions, so that two do not process the same tab.

## Tested

`node test.mjs` checks the routing and normalising rules. A headless run on Zen 1.28b with local test
tones checked normalize (raising a quiet tone with loud peaks, lowering a loud one), the level and dots on the
button, mono and mute. An earlier one on 1.24.3b checked the level range and separate tabs. Not tested: real sites such as YouTube, how it sounds, embedded players,
the scroll wheel and the panel's look on screen.
