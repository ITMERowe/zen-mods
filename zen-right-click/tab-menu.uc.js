// Arc Tab Menu: regroups Zen's tab right-click menu, adds "Copy Link", and trims the link menu.
// Native items are moved, never cloned, so their commands and enabled/hidden states stay Zen's own.
// The order is changed in the DOM (not with CSS "order") so arrow keys follow what you see.
// Tested against the Zen 1.24.3b sources.
(() => {
  const menu = document.getElementById("tabContextMenu");
  if (!menu || menu.hasAttribute("zarc")) return;
  menu.setAttribute("zarc", "true");

  // Top-level groups, in Arc's order. A missing id is skipped.
  const TOP = [
    ["zarc-copy-link"],
    [
      "context_zen-edit-tab-title",
      "context_playTab", "context_playSelectedTabs",
      "context_toggleMuteTab", "context_toggleMuteSelectedTabs",
      "context_zen-edit-pinned-page", "context_zen-reset-pinned-tab",
    ],
    [
      "context_zenSplitTabs", "context_moveTabToSplitView",
      "context_separateSplitView", "context_reverseSplitView",
      "context_reloadTab", "context_reloadSelectedTabs",
      "context_duplicateTab", "context_duplicateTabs",
      "context_pinTab", "context_unpinTab", "context_pinSelectedTabs", "context_unpinSelectedTabs",
      "context_zen-add-essential",
      "context_moveTabOptions",
      "context_ungroupTab", "context_ungroupSplitView",
    ],
  ];
  const CLOSE = ["zarc-close-pinned", "context_closeOtherTabs", "context_closeTab", "context_closeTabsToTheEnd", "context_zen-remove-essential"];

  // Greyed title at the top, as in Arc. A menucaption is not selectable, so arrow keys skip it.
  const header = document.createXULElement("menucaption");
  header.id = "zarc-header";

  const copyLink = document.createXULElement("menuitem");
  copyLink.id = "zarc-copy-link";
  copyLink.setAttribute("label", "Copy Link");
  copyLink.addEventListener("command", event => {
    event.stopPropagation();
    // An unloaded tab's browser reports about:blank; its real URL is in the session store.
    const urls = TabContextMenu.contextTabs.map(t =>
      t.linkedPanel ? t.linkedBrowser.currentURI.spec : SessionStore.getLazyTabValue(t, "url") || t.linkedBrowser.currentURI.spec);
    Cc["@mozilla.org/widget/clipboardhelper;1"]
      .getService(Ci.nsIClipboardHelper)
      .copyString(urls.join("\n"));
  });

  // Arc's "Close Tab" on a pinned tab or Essential: it stays in its place, unloads and goes back to its
  // pinned URL. This is Zen's own close behaviour for pinned tabs.
  const loadedPinned = () => TabContextMenu.contextTabs.filter(t => t.pinned && !t.hasAttribute("pending") && t.linkedPanel);
  const closePinned = document.createXULElement("menuitem");
  closePinned.id = "zarc-close-pinned";
  closePinned.setAttribute("label", "Close Tab");
  closePinned.addEventListener("command", event => {
    gZenPinnedTabManager
      .onCloseTabShortcut(event, loadedPinned(), { behavior: "reset-unload-switch" })
      .catch(err => console.error("[zen-right-click]", err));
  });

  const separator = () => {
    const el = document.createXULElement("menuseparator");
    el.className = "zarc-sep";
    return el;
  };
  const shown = el => !el.hidden && getComputedStyle(el).display !== "none";
  // WebExtension items are appended by Firefox and must stay at the end.
  const isExtensionItem = el => el.id.includes("-menuitem-");

  const arrange = () => {
    for (const el of menu.querySelectorAll(":scope > .zarc-sep")) el.remove();
    // Inserted on first open, after Firefox has validated and ordered its own items.
    if (!copyLink.isConnected) menu.append(copyLink);
    if (!closePinned.isConnected) menu.append(closePinned);

    const byId = ids => ids.map(id => document.getElementById(id)).filter(Boolean);
    const groups = TOP.map(byId);
    const close = byId(CLOSE);
    const placed = new Set([header, ...groups.flat(), ...close]);
    // Everything else is hidden by chrome.css unless switched on; it shows just above the close group.
    const rest = [...menu.children].filter(
      el => !placed.has(el) && el.localName !== "menuseparator" && !isExtensionItem(el)
    );
    groups.push(rest, close);

    const nodes = [];
    for (const group of groups) {
      const sep = separator();
      nodes.push(sep, ...group);
    }
    // Native separators and extension items stay behind our block.
    menu.prepend(header, ...nodes);

    // A separator shows only between two groups that both have something visible.
    let seen = false;
    let sep = null;
    for (const el of nodes) {
      if (el.className === "zarc-sep") {
        el.hidden = true;
        sep = el;
      } else if (shown(el)) {
        if (sep && seen) sep.hidden = false;
        sep = null;
        seen = true;
      }
    }
  };

  // A plain label replaces the Fluent id. Zen and Firefox set their own id again where the text can change.
  const setLabel = (id, label) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.removeAttribute("data-l10n-id");
    el.removeAttribute("data-lazy-l10n-id");
    el.setAttribute("label", label);
  };

  // Arc's wording. English only.
  const relabel = () => {
    const isSplit = TabContextMenu.contextTabs.every(t => t.group?.hasAttribute("split-view-group"));
    header.setAttribute("label", isSplit ? "Split View Context Menu" : "Tab Context Menu");
    setLabel("context_zenSplitTabs", isSplit ? "Separate All Tabs" : "Open in Split View");
    setLabel("context_zen-edit-tab-title", "Rename\u2026");
    setLabel("context_duplicateTab", "Duplicate");
    // Arc's close wording. These still close the tabs: Zen has no archive.
    setLabel("context_closeOtherTabs", "Archive Other Tabs");
    setLabel("context_closeTab", TabContextMenu.contextTabs.length > 1 ? "Archive Tabs" : "Archive Tab");
    setLabel("context_closeTabsToTheEnd", "Archive Tabs Below");
    setLabel("context_zen-remove-essential", "Remove Favorite");
    // Like Arc, Mute is greyed out while the tab has no sound.
    const tab = TabContextMenu.contextTab;
    const muted = tab.hasAttribute("muted");
    const mute = document.getElementById("context_toggleMuteTab");
    if (mute) {
      setLabel("context_toggleMuteTab", muted ? "Unmute" : "Mute");
      mute.disabled = !muted && !tab.hasAttribute("soundplaying");
    }
    closePinned.hidden = !loadedPinned().length;
    menu.toggleAttribute("zarc-essential", tab.hasAttribute("zen-essential"));
    // "Move Tab" holds the workspace list; only reword it when that list is there.
    const move = document.getElementById("context_moveTabOptions");
    const hasWorkspaces = !!move?.querySelector("menuitem.zen-workspace-context-menu-item");
    move?.toggleAttribute("zarc-workspaces", hasWorkspaces);
    // Arc has one "Move to" row, so Zen's folder submenu goes inside it. Zen 1.27 builds folders in itself.
    const folder = document.getElementById("context_zenMoveToFolder");
    const popup = document.getElementById("moveTabOptionsMenu");
    if (folder && popup) popup.append(folder);
    if (move) move.disabled = false; // spaces and folders stay reachable even when the tab cannot be repositioned
    setLabel("context_moveTabOptions", "Move to");
  };

  // Registered after Firefox's own popupshowing handler, so item states are already up to date.
  menu.addEventListener("popupshowing", event => {
    if (event.target !== menu) return; // submenus bubble here too
    try {
      relabel();
      arrange();
    } catch (err) {
      console.error("[zen-right-click]", err);
    }
  });

  // What stays in the other menus. Zen already hides whatever does not apply to the click, so one
  // list per menu covers text, selection, link, image, video and page clicks.
  const KEEP = {
    contentAreaContextMenu: { ids: new Set("context-navigation spell-no-suggestions spell-add-to-dictionary context-openlinkintab context-openlink context-zenSplitLink context-openlinkprivate context-savelink context-copyemail context-copyphone context-copylink context-media-play context-media-pause context-media-mute context-media-unmute context-media-playbackrate context-media-loop context-leave-dom-fullscreen context-video-fullscreen context-media-showcontrols context-viewvideo context-video-pictureinpicture context-viewimage context-saveimage context-savevideo context-saveaudio context-copyimage-contents context-copyimage context-copyvideourl context-copyaudiourl context-savepage fill-login fill-login-generated-password context-undo context-redo context-cut context-copy context-paste context-paste-no-formatting context-selectall context-searchselect context-viewsource context-inspect".split(" ")), classes: ["spell-suggestion"] },
    "toolbar-context-menu": { ids: new Set("toolbar-context-manage-extension toolbar-context-remove-extension toolbar-context-openANewTab toolbar-context-undoCloseTab toolbar-context-move-to-panel toolbar-context-remove-from-toolbar toolbar-context-pin-to-toolbar toolbar-context-customize toolbar-context-full-screen-autohide toolbar-context-full-screen-exit".split(" ")) },
    zenWorkspaceMoreActions: { ids: new Set("context_zenEditWorkspace context_zenEditWorkspaceIcon context_zenChangeWorkspaceTheme context_zenManageWorkspaces context_zenDeleteWorkspace".split(" ")), classes: ["zen-workspace-context-menu-item"] },
    zenFolderActions: { ids: new Set("context_zenLiveFolderOptions context_zenFolderRename context_zenFolderChangeIcon context_zenFolderNewSubfolder context_zenChangeFolderSpace context_zenFolderToSpace context_zenFolderUnpack context_zenFolderDelete".split(" ")) },
  };

  // Hides rows that are not on the list, then any separator left without something on both sides.
  // Only the zarc-off mark is changed, so Zen's own hidden and disabled states stay untouched.
  const trim = popup => {
    const children = [...popup.children];
    for (const el of children) el.removeAttribute("zarc-off");
    const keep = KEEP[popup.id];
    if (!keep || Services.prefs.getBoolPref("zarc.show.fullmenus", false)) return;
    let seen = false;
    let pending = null;
    for (const el of children) {
      if (el.localName === "menuseparator") {
        el.setAttribute("zarc-off", "true");
        if (!el.hidden) pending = el;
        continue;
      }
      if (!keep.ids.has(el.id) && !keep.classes?.some(c => el.classList.contains(c))) {
        el.setAttribute("zarc-off", "true");
      } else if (shown(el)) {
        if (pending && seen) pending.removeAttribute("zarc-off");
        pending = null;
        seen = true;
      }
    }
  };

  // No key hints: "(Q)" suffixes and underlined letters. Arrow keys and Enter still work; single-letter
  // picking inside these menus does not. Translation can add an accesskey after the menu has opened,
  // so watch for that too. Dropdown lists are left alone. Shortcut text is hidden by chrome.css: a
  // menu item writes its acceltext back as soon as it is removed, and removing it again froze Zen.
  const HINTS = ["accesskey"];
  const stripHints = el => {
    // menus only: a permission popup keeps its Allow and Block keys
    if (el.closest?.("menulist") || !el.closest?.("menupopup")) return;
    for (const name of HINTS) if (el.hasAttribute(name)) el.removeAttribute(name);
  };
  const popupSet = document.getElementById("mainPopupSet");
  if (popupSet) {
    new MutationObserver(records => records.forEach(r => stripHints(r.target)))
      .observe(popupSet, { subtree: true, attributes: true, attributeFilter: HINTS });
  }

  // Every right-click menu drops down. Submenus and dropdown lists are left alone. This listener sits
  // above the menus' own handlers, so it runs after them and skips a menu they cancelled.
  document.getElementById("mainPopupSet")?.addEventListener("popupshowing", event => {
    const popup = event.target;
    if (event.defaultPrevented || popup.localName !== "menupopup") return;
    if (["menu", "menulist"].includes(popup.parentElement?.localName)) return;
    try {
      popup.querySelectorAll("menu, menuitem").forEach(stripHints);
      trim(popup);
    } catch (err) {
      console.error("[zen-right-click]", err);
    }
  });

  // --- Every menu and panel unrolls, and rolls back up when it closes -----------------------------
  // Windows paints Mica behind the whole popup window and nothing fades it, so the window itself is
  // resized frame by frame. While [zarc-roll] is set, chrome.css gives the window the height in
  // --zarc-h and the content keeps its full size: the window edge clips it, nothing reflows. A popup
  // appears at 40% of its height and closes from 40%, so it is never an empty sliver.
  // Windows shows a bigger window a frame before Gecko has painted it. So the content hangs from the
  // window's top edge (a popup that opens upward slides out of its anchor edge and stays in place in
  // such a frame), and its edge on the moving side fades out, so the unpainted strip blends in.
  const OPEN_MS = 220;
  const CLOSE_MS = 200;
  const START = 0.4;
  const FADE = 32; // px
  const runs = new WeakMap(); // popup -> the roll running on it
  const closing = new Set(); // popups rolling up; Gecko still counts them as open
  const chosen = new Set(); // popups whose item was just picked: Gecko has already hidden them
  let keyClose = false; // Escape or an arrow key closes a single submenu level
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const content = popup => popup.shadowRoot?.querySelector("[part~='content']");
  const rolls = popup =>
    ["menupopup", "panel"].includes(popup.localName) && popup.getAttribute("type") !== "autocomplete-richlistbox" &&
    !popup.closest("menulist") && !!content(popup);
  const parentPopup = popup => popup.parentElement?.closest("menupopup, panel");
  // Another popup is open beside this one (not its submenu or parent menu).
  const stacked = popup =>
    [...document.querySelectorAll("menupopup, panel")].some(p =>
      p !== popup && ["open", "showing"].includes(p.state) && !p.contains(popup) && !popup.contains(p) && p.getAttribute("noautohide") !== "true");
  // The content's full height. Reading it lays the popup out.
  const natural = popup => {
    const part = content(popup);
    const style = getComputedStyle(part);
    return part.getBoundingClientRect().height + parseFloat(style.marginTop) + parseFloat(style.marginBottom);
  };
  // The popup's place on screen, in the units moveTo takes.
  const box = popup => {
    const r = popup.getBoundingClientRect();
    return { left: mozInnerScreenX + r.left, top: mozInnerScreenY + r.top, height: r.height };
  };
  // Window height h. The edge on the anchor side stays put: Gecko would flip or slide a popup that is
  // still short, so it is pinned with moveTo whenever Gecko places it elsewhere.
  const size = (popup, run, h) => {
    popup.style.setProperty("--zarc-h", `${h}px`);
    // The tint fades out towards the moving edge; gone by the time the popup is fully open. A
    // background, not a mask: a mask makes Gecko repaint the whole content on every frame.
    const fade = Math.min(FADE, Math.max(0, run.full - h));
    const part = content(popup);
    const bottom = h - (part.getBoundingClientRect().top - popup.getBoundingClientRect().top);
    part.style.setProperty("background", `linear-gradient(var(--panel-background-color) ${bottom - fade}px, transparent ${bottom}px)`, "important");
    const b = box(popup);
    const top = run.up ? run.edge - h : run.edge;
    if (Math.abs(b.top - top) >= 1) popup.moveTo(Math.round(b.left), Math.round(top));
  };
  // The content keeps its full height. Set inline and important: Firefox's ::part() rule outranks a
  // plain inline style, and a mod's own ::part() rule does not reach it.
  const hold = popup => {
    const { style } = content(popup);
    style.setProperty("max-height", "none", "important");
    style.setProperty("flex-shrink", "0", "important");
    popup.setAttribute("zarc-roll", "");
  };
  const rest = popup => {
    popup.removeAttribute("zarc-roll");
    popup.style.removeProperty("--zarc-h");
    for (const name of ["max-height", "flex-shrink", "background"]) content(popup).style.removeProperty(name);
  };
  const roll = (popup, run, from, ms, done) => {
    const start = performance.now();
    const step = () => {
      if (runs.get(popup) !== run || popup.state === "closed") return;
      const k = Math.min(1, (performance.now() - start) / ms);
      if (!run.closing) run.full = natural(popup); // a menu can still change while it opens
      const eased = run.closing ? k ** 3 : 1 - (1 - k) ** 3; // closing plays the opening backwards
      size(popup, run, Math.round(from + ((run.closing ? run.to : run.full) - from) * eased));
      if (k < 1) requestAnimationFrame(step);
      else done();
    };
    step();
  };
  // The second request to hide, or this one, closes it for real.
  const finish = popup => {
    if (!closing.delete(popup)) return;
    try {
      popup.hidePopup();
    } catch (err) {
      console.error("[zen-right-click]", err);
    }
  };

  globalThis.addEventListener?.("popupshowing", event => {
    const popup = event.originalTarget;
    if (event.defaultPrevented || !rolls(popup) || still()) return;
    // Gecko keeps one chain of open menus: one still rolling up would take this one down with it.
    for (const other of closing) if (!other.contains(popup)) finish(other);
    const run = {};
    runs.set(popup, run);
    hold(popup);
    // Its first frame is already short, so it never shows at full size.
    popup.style.setProperty("--zarc-h", `${Math.round(natural(popup) * START)}px`);
    const opened = performance.now();
    requestAnimationFrame(() => {
      if (runs.get(popup) !== run) return;
      if (popup.state === "closed") return rest(popup);
      // Where Gecko puts the full popup (flipped, slid or shortened to fit), then the short one.
      run.full = natural(popup);
      const from = Math.round(run.full * START);
      popup.style.setProperty("--zarc-h", `${run.full}px`);
      const end = box(popup);
      popup.style.setProperty("--zarc-h", `${from}px`);
      run.up = end.top < box(popup).top - 0.5;
      run.edge = Math.round(run.up ? end.top + end.height : end.top);
      size(popup, run, from);
      // It grows once Gecko has painted it (popupshown): before that a bigger window would only show
      // more empty Mica. A popup that opens a while after the last one can take a few frames.
      const wait = () => {
        if (runs.get(popup) !== run) return;
        if (popup.state !== "open" && performance.now() - opened < 500) return requestAnimationFrame(wait);
        roll(popup, run, from, OPEN_MS, () => rest(popup));
      };
      wait();
    });
  });

  // Closing: the first request is held back while the popup rolls up, then it is closed for real. Caught
  // before anything else hears it, so the popup's own handlers run once, at the real close.
  globalThis.addEventListener?.("popuphiding", event => {
    const popup = event.originalTarget;
    if (!rolls(popup)) return;
    const run = runs.get(popup);
    if (run?.closing) {
      closing.delete(popup); // popuphidden tidies up after it
      return;
    }
    if (still() || chosen.has(popup)) return;
    // A submenu rolls up on its own when a key closed it or the pointer left its row (the row lost its
    // highlight). Otherwise its whole menu is closing and it goes at once, as does a popup stacked over
    // another open one: holding it back would keep Gecko from closing the rest.
    const row = popup.parentElement;
    const alone = parentPopup(popup)
      ? keyClose || (row.localName === "menu" && !row.hasAttribute("_moz-menuactive"))
      : !stacked(popup);
    if (!alone) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const b = box(popup);
    const up = !!run?.up;
    const full = natural(popup);
    // Down to 40% of its full height, even when it was still opening.
    const next = { closing: true, up, edge: Math.round(up ? b.top + b.height : b.top), full, to: Math.round(full * START) };
    runs.set(popup, next);
    closing.add(popup);
    // A click on its button during the roll reopens it instead of being swallowed.
    if (!popup.hasAttribute("consumeoutsideclicks")) {
      popup.setAttribute("consumeoutsideclicks", "false");
      next.consume = true;
    }
    popup.style.setProperty("--zarc-h", `${b.height}px`);
    hold(popup);
    roll(popup, next, b.height, CLOSE_MS, () => finish(popup));
    setTimeout(() => finish(popup), CLOSE_MS + 300); // never left open
  }, true);

  globalThis.addEventListener?.("popuphidden", event => {
    const popup = event.originalTarget;
    if (!rolls(popup)) return;
    if (runs.get(popup)?.consume) popup.removeAttribute("consumeoutsideclicks");
    runs.delete(popup);
    closing.delete(popup);
    rest(popup);
  });

  // A picked menu item: Gecko hides the menus before the command runs, so they just close.
  globalThis.addEventListener?.("command", event => {
    // An item with a command attribute passes its click on to that <command>, with the original attached.
    const item = event.originalTarget.localName === "command" ? event.sourceEvent?.originalTarget : event.originalTarget;
    if (item?.localName !== "menuitem") return;
    for (let p = item.closest("menupopup"); p; p = parentPopup(p)) chosen.add(p);
    setTimeout(() => chosen.clear());
  }, true);

  // Typing never lands in a menu that is rolling up.
  globalThis.addEventListener?.("keydown", event => {
    for (const popup of closing) finish(popup);
    keyClose = ["Escape", "ArrowLeft", "ArrowRight"].includes(event.key);
    if (keyClose) setTimeout(() => (keyClose = false));
  }, true);

  // Pointing back at a submenu's row while it rolls up opens it again.
  globalThis.addEventListener?.("DOMMenuItemActive", event => {
    const popup = event.originalTarget.querySelector?.(":scope > menupopup");
    if (popup && closing.has(popup)) finish(popup);
  });

  // --- Link menu -------------------------------------------------------------------------------
  const page = document.getElementById("contentAreaContextMenu");
  if (!page) return;

  // [id, Arc's label]
  const LINK = [
    ["context-openlinkintab", "Open link in new tab"],
    ["context-openlink", "Open link in new window"],
    ["context-zenSplitLink", "Open Link in Split View"],
    ["context-openlinkprivate", "Open link in incognito window"],
    ["context-savelink", "Save link as\u2026"],
    ["context-copylink", "Copy link address"],
    ["context-inspect", "Inspect"],
  ];

  // Registered after Firefox's own handler, which creates gContextMenu.
  page.addEventListener("popupshowing", event => {
    if (event.target !== page) return;
    try {
      if (Services.prefs.getBoolPref("zarc.show.fullmenus", false)) return;
      for (const [id, label] of LINK) setLabel(id, label);
      const split = document.getElementById("context-zenSplitLink");
      if (split) document.getElementById("context-openlinkprivate")?.before(split);
    } catch (err) {
      console.error("[zen-right-click]", err);
    }
  });
})();
