# Zen Split Controls

Arc-style split view for [Zen Browser](https://zen-browser.app): every pane gets its own address,
navigation, extensions and volume.

![Two split panes, each with its own control bar](screenshot/split-panes.png)

- **Add a split** from the toolbar: right, left, top or bottom.
- **A control bar on every pane:** back, forward, reload, address, copy link, site controls, your
  extensions, volume and picture-in-picture.
- **Bars take the colour** at the top of each page.
- **Pinned tabs and Essentials join a split without being duplicated.**

## Everything it does

- **Split view menu** in the toolbar: Add Right / Left / Top / Bottom Split. Each item starts Zen's own
  "pick a tab" prompt (`createEmptySplit`), the same one used when you drop a tab on a pane edge.
  The menu is greyed out on an empty tab.
- **Arrange panes** (top of the Split view menu, while in a split): flip between side by side and top and bottom,
  or swap panes.
- **A control bar on every split pane**: back, forward, reload, copy link, the short address, Zen's
  site-controls panel, your pinned extensions (uBlock etc.), volume (with Zen Volume Control installed),
  Picture-in-Picture and a button that removes the pane from the split. Extension, site-controls and
  volume popups open under the pane's own button.
- **Editing the address:** click a pane's address to edit it in Zen's address bar, which opens floating
  with suggestions and autocomplete (in the middle of the window with Center Bar installed).
- **Split tabs in the sidebar** share one box with a thin divider, as in Arc.
- **A loading line** along the bottom of each pane's address field.
- **Picture-in-Picture** from a toolbar button, and from a button on each split pane for that pane's video.
  Firefox's floating button over videos is turned off. A video inside an embedded frame may not be found.
- **Each bar blends with its page:** it takes the colour at the top of the page, with light or dark text.
- While a split is active, Zen's own overlay (drag handle, unsplit button), top address bar, top
  back/forward/reload, pinned extensions and loading pill are hidden, because every pane has its own.
- Picking a page that is already open uses that tab.
- **Pinned tabs and Essentials are not duplicated:** the live tab moves to the normal tabs and joins the
  split, and an unloaded copy takes its pinned place. The copy loads only when clicked. Adding a pinned tab
  to an existing split of normal tabs can still copy it.
- Toolbar order: Picture-in-Picture before the split view button.

## Screenshots

These screenshots are from version 0.1.0, so the pane bar looks older.

The Split view menu in the toolbar:

![The Split view menu with Add Right, Left, Top and Bottom Split](screenshot/menu.png)

Two split panes, each with its own control bar (back, forward, reload, address field, copy link, site controls, extensions, remove):

![Two split panes, each with its own control bar](screenshot/split-panes.png)

## Install

In Sine, add `https://github.com/ITMERowe/zen-mods/tree/main/zen-split-controls`.

## Requirements

- [Sine](https://github.com/CosmoCreeper/Sine) (this mod ships JavaScript).
- Zen 1.28b: 0.3.7 was checked against its sources and loaded in a headless run (menu and pane icons), not yet tried by hand. Earlier versions were tested on Zen
  1.24.3b. It uses private Zen/Firefox internals, so a newer Zen may break parts of it;
  if the split menu's internals are missing, the button greys out instead of failing.

## Known limits

- Zen's drag handle for rearranging panes is not replaced; drag a tab onto a pane edge instead.
- An extension's toolbar icon shows the state of the selected tab, so a copy on another pane can show a
  stale icon until you select that pane.
