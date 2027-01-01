# Zen Tab Menu

Short, text-only right-click menus in Arc's layout and wording, for every right-click menu in Zen.

- **Shorter menus:** tab, page, link, image, text, toolbar, space and folder menus keep a
  short list. The rest can be turned back on in settings.
- **Copy Link** on any tab, one URL per line for several tabs.
- **Arc's layout and wording:** a greyed header, 30px rows, Archive for closing, Remove Favorite
  for Essentials.
- **Arc-style Close Tab on pinned tabs:** the tab stays in place, unloads and resets to its pinned
  page.
- **The same look on every menu:** frosted, 10px corners, faint hover, and a 180ms drop (off with reduced
  motion).

**Status:** 0.2.4 was checked against the Zen 1.28b sources, not yet run in it. `node test.js` passes on
a fake menu. A scripted headless run of an earlier version in Zen 1.24.3b, in a throwaway profile with a
copy of the installed Sine loader and mods, passed its checks of the menus and main actions (see Testing
for what it does not cover).

## New in 0.2.4

- Move to: the Essentials row follows its checkbox again, and no line is left at the bottom.
- "Add to Group" follows the tab group checkbox.
- Zen 1.28's hover buttons on split panes keep their own animation.

## What changed

- Layout follows Arc: text only (no icons), a greyed header, 30px rows, 10px popup corners, faint hover.
- Colours come from your theme.
- Items are regrouped by moving them in the DOM, so arrow-key order matches what you see.
- New item: **Copy Link**. With several tabs selected it copies one URL per line.
- Arc wording throughout, including Archive for closing and Remove Favorite for Essentials.
- Close Tabs Below and Close Other Tabs moved out of their submenu to the top level.
- A 180ms drop-down when the menu opens, off if the system asks for reduced motion.
- Every right-click menu shares the compact look and drop-down. Tab, page, toolbar, space and folder menus are also trimmed.

No menu shows key hints (no "(Q)", underlined letters or shortcut text). Arrow keys and Enter work;
pressing a single letter no longer picks a row.

## Menu layout

An item appears only when Zen itself would offer it for that tab.

1. Header, Copy Link
2. Rename, Mute (greyed out on silent tabs), Zen's pinned-page row (Edit Pinned or Essential URL)
3. Open in Split View or Separate All Tabs, Duplicate, Move to (workspaces and folders)
4. Archive Other Tabs, Archive Tab, Archive Tabs Below, Remove Favorite

"Archive" is only Arc's wording: **these close the tabs.** An Essential shows Remove Favorite and no
close items, and Zen offers no Rename for it. The split view menu lacks Arc's "Add Tab" and per-tab submenus. Extension items stay
at the bottom, and anything this mod does not know about appears above group 4.

## Link menu

Open link in new tab, new window, Split View, incognito (private) window / Save link as,
Copy link address / Inspect. Items appear only when Zen offers them; Inspect needs
developer tools enabled.

## Other right-click menus

Each keeps a short list (`KEEP` in `tab-menu.uc.js`); Zen decides which of those rows apply.

- **Text fields and selected text:** spelling suggestions, Undo, Redo, Cut, Copy, Paste, Paste Without
  Formatting, Select All, Search, Inspect, plus password filling.
- **Images, video and audio:** open, save, copy, and playback controls.
- **Page:** back/forward/reload, Save Page As, Select All, View Page Source, Inspect.
- **Toolbar:** extension manage/remove, new tab, reopen tab, move, pin, remove, customize, full screen.
- **Space:** edit name, icon, theme, manage, delete.
- **Folder:** rename, icon, subfolder, move to space, unpack, delete, live folder options.

Removed rows include Delete, Print Selection, Translate, Check Spelling and Languages, Bookmark,
Send to Device, Screenshot, This Frame, PDF editing rows, sharing, and extension items on pages.
Keyboard shortcuts still work. **To restore everything**, turn on `zarc.show.fullmenus`. Other
menus keep all their rows.

## Close Tab on pinned tabs

On a loaded pinned tab or Essential, **Close Tab** works as in Arc: the tab stays in its place, is
unloaded and goes back to its pinned URL. It does not remove the tab.

## Hidden by default

Each one has a checkbox in the mod's settings in Sine, grouped under: this tab; pinning and organizing;
selecting and closing; sharing and extras; other right-click menus.

| Item | Preference |
|---|---|
| Reload Tab | `zarc.show.reload` |
| Pin and Unpin | `zarc.show.pin` |
| Play Tab | `zarc.show.play` |
| Reset Pinned Tab | `zarc.show.resetpinned` |
| Ungroup | `zarc.show.ungroup` |
| New Tab Below | `zarc.show.newtab` |
| Unload Tab | `zarc.show.unload` |
| Move to Essentials (inside Move to) | `zarc.show.essentials` |
| Change Tab Icon | `zarc.show.icon` |
| Add to group, new group | `zarc.show.groups` |
| Bookmark Tab, tab notes | `zarc.show.bookmark` |
| AI chat actions | `zarc.show.ai` |
| Open in New Container Tab | `zarc.show.container` |
| Select All Tabs | `zarc.show.selectall` |
| Share, Send to Device | `zarc.show.share` |
| Add domain to Space Routing | `zarc.show.routing` |
| Close Duplicates, Close Multiple Tabs (includes Close Tabs Above) | `zarc.show.closemore` |
| Reopen Closed Tab | `zarc.show.reopen` |
| Move to Start / End / New Window (inside Move to) | `zarc.show.movepositions` |

Keyboard shortcuts for these actions are not affected.

## Install

Needs [Sine](https://github.com/CosmoCreeper/Sine) with unsafe JavaScript allowed (`sine.allow-unsafe-js`).
In Sine, add `https://github.com/ITMERowe/zen-mods/tree/main/zen-right-click`, or install by hand:

1. Close Zen.
2. Open your profile folder (`about:profiles`, "Root Directory") and go to `chrome\sine-mods`.
3. Copy this folder there as `zen-right-click`.
4. Back up `mods.json`, then add an entry under the key `"zen-right-click"`: the contents of
   `theme.json` plus `"id": "zen-right-click"` (already in it) and `"enabled": true`.
   Separate it from the other entries with a comma.
5. Start Zen. If the menu is unchanged, clear the startup cache from `about:support` and restart.

Do not enable it together with another context menu mod, such as KiKaraage's "Zen Context Menu".

**Uninstall:** disable or remove it in Sine, then restart Zen.

## Maintain

- Order and grouping: `TOP` and `CLOSE` in `tab-menu.uc.js`.
- Look and hidden items: `chrome.css`. A new hidden item needs a CSS block and, for a new
  checkbox, a line in `preferences.json`.
- To find a new item's ID, enable the Browser Toolbox and inspect `#tabContextMenu`.
- Run `node test.js` after editing. Then check in Zen: a normal tab, pinned tab, Essential,
  several selected tabs, a split tab, and a tab playing sound. Check light, dark and keyboard use.
- After a Zen update, look for `[zen-right-click]` errors in the Browser Console.

## Testing

The headless run used synthesized right-clicks and checked rows, separators, blank labels, key hints
and that the drop animation starts.

- **Passed:** page, link, image, linked image, selected text, text field, spelling suggestions,
  password, mail link, video, audio and frame menus; the full-menu restore switch; tab menus (normal,
  background, pinned, several selected, split, Essential, muted); space, folder and one toolbar menu.
- **Actions passed:** Copy link address, Open link in new tab, Copy Link (one and several tabs),
  Duplicate, Rename (pinned tab), Unmute, Open in Split View, Separate All Tabs, the three Archive
  rows, Remove Favorite, Move to another workspace. Move to Folder's submenu opens.
- **Not covered:** how it looks (frosted glass, corners, light theme, how the drop moves), a tab
  that is playing sound, keyboard navigation, reduced motion, extension items, a removable toolbar
  button, PDF pages, moving a tab into a folder, Edit URL, and the save, new-window, incognito,
  Split View link, search and Inspect rows.

## Known limitations

- It relies on private IDs and `TabContextMenu`, so a Zen update can break parts of it.
- A new tab menu item added by a Zen update shows up above group 4 until you place or hide it. In the
  trimmed menus, new items stay hidden.
- Split, Move to Folder and similar items follow Zen's rules and are not always shown.
- The mod's own labels are English only.
- On Windows with Mica popups, Windows controls the popup's outer corners, so the 10px radius may not apply.
- With Mica popups, the backdrop may appear at once while only the contents animate.
- Toggling `browser.tabs.contextmenu.altstructure.enabled` while Zen runs needs a restart.
- Extension items keep Firefox's own placement at the bottom.
