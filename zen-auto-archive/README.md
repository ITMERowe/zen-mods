# Zen Auto Archive

Keeps every space tidy, much as Arc's auto-archive does.

- **Normal tabs** not opened for **12 hours** are archived: saved to a file, then closed.
- **Pinned tabs and Essentials** not opened for 12 hours stay where they are, are **unloaded** and go back
  to their **pinned page**.
- It covers **all spaces**, whether you are in them or not.

It checks about 2 minutes after start-up, then every 5 minutes, and a minute after the computer wakes.
The 12 hours are real time, so time with Zen closed counts. When you first install it, every existing
tab gets a full 12 hours.

## Left alone

The selected tab; a tab playing sound, in picture-in-picture or using the camera or microphone; a page
with typed text not yet sent or a "leave page?" guard; several tabs you have selected together; Glance
tabs and live folder tabs. A split view counts as one: it is kept while any of its tabs is recent or must
be left alone. These checks rely on what the browser reports, so a web app that keeps unsaved work in
some other way can still be closed.

## Getting a tab back

- **Ctrl+Shift+T** reopens recently closed tabs. Zen keeps only the latest 25 per window.
- Every archived tab (the latest 500) is listed with its title, address and time in
  `zen-auto-archive.json` in your profile folder (`about:profiles`, "Root Directory"). The file holds
  your browsing addresses and page state, so keep it private.

There is no "View Archive" screen yet.

## Settings

In Sine's settings for this mod: pick the **time before a tab is archived or reset** (1 hour to 30 days,
12 hours by default), and switch archiving or pinned-tab reset off. A new time applies from the next
check, so choosing a shorter one can archive older tabs within 5 minutes. For another value, set the text
preference `zaa.hours` in `about:config`.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed. With Zen closed, copy
this folder to `<profile>\chrome\sine-mods\zen-auto-archive`, back up `mods.json`, add an entry under
`"zen-auto-archive"` (the contents of `theme.json` plus `"enabled": true` and `"no-updates": true`),
then start Zen.

## Tested

`node test.js` checks the rules. A headless run on Zen 1.24.3b with two spaces and aged tabs checked
archiving, pinned and Essential reset, the typed-text and "leave page?" exceptions, and reopening an
archived tab from recently closed. Not tested: several windows, split views, picture-in-picture, sound,
camera or microphone, folders, restarting Zen, and waking from sleep.
