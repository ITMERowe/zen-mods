# Zen Auto Archive

Archives tabs you have not opened for more than 12 hours, in every space, following Arc's rules.

- **Normal tabs** left unopened for more than **12 hours** are archived: saved to a file, then closed.
- **Pinned tabs and Essentials** stay where they are, but are **unloaded** and reset to their
  **pinned page**, so they are fresh the next time you click them.
- **Every space**, whether you are in it or not.
- **Checked every minute**, about 10 seconds after start-up and when your computer wakes, so a tab can
  close while you are browsing. Pinned tabs and Essentials are reset only on start-up and wake.

The hours are real time, so time with Zen closed counts. When you first install it, every existing tab
gets the full time, and again after a week in which the mod did not run.

## What it never touches

- the selected tab
- a tab playing sound (muted or not), in picture-in-picture, sharing the screen, or using the camera or microphone
- a page with typed text not yet sent, including rich-text boxes such as mail and chat ("leave page?" guards alone do not count)
- several tabs you have selected together
- Glance tabs and live folder tabs

A split view counts as one: it is kept while any of its tabs is recent or must be left alone. These checks
rely on what the browser reports, so a web app that keeps unsaved work in some other way can still be
closed.

## Getting a tab back

- **Ctrl+Shift+T** reopens recently closed tabs. Zen keeps only the latest 25 per window.
- The archive (the latest 500 tabs) is kept in `zen-auto-archive.json` in your profile folder
  (`about:profiles`, "Root Directory"). It holds your browsing addresses and page state, so keep it
  private.

## Settings

In Sine's settings for this mod:
- pick the **time before a tab is archived or reset** (1, 6, 12 or 24 hours, 7 or 30 days, or never; 12 hours by default)
- switch archiving or pinned-tab reset off

A new time applies from the next check. For another value, set the text
preference `zaa.hours` in `about:config`.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. In Sine, add
`https://github.com/ITMERowe/zen-mods/tree/main/zen-auto-archive`.

Manual install: with Zen closed, copy this folder to `<profile>\chrome\sine-mods\zen-auto-archive`, back up
`mods.json`, add an entry under `"zen-auto-archive"` (the contents of `theme.json` plus `"enabled": true`
and `"no-updates": true`), then start Zen.

## Tested

`node test.js` checks the rules. A headless run of version 0.3.0 on Zen 1.24.3b with two spaces and aged tabs
checked:
- archiving
- pinned and Essential reset
- the typed-text and "leave page?" exceptions
- reopening an archived tab from recently closed

Not tested: the one-minute timer, muted tabs, several windows, split views, picture-in-picture, sound, camera or microphone, folders,
restarting Zen, and waking from sleep.

MIT licence.
