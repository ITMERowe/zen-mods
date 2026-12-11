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
    // Arc has one "Move to" row, so Zen's folder submenu goes inside it.
    const folder = document.getElementById("context_zenMoveToFolder");
    const popup = document.getElementById("moveTabOptionsMenu");
    if (folder && popup) {
      popup.append(folder);
      move.disabled = false; // folders stay reachable even when the tab cannot be repositioned
    }
    setLabel("context_moveTabOptions", "Move to");
  };

  // Quick drop-down: unrolls from the top edge while sliding. It has to be started from script,
  // because Gecko ignores a CSS "animation" on the popup's ::part(content). Tune it here.
  const dropDown = popup => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    popup.shadowRoot.querySelector("[part~=content]")?.animate(
      [
        { opacity: 0, transform: "translateY(-8px)", clipPath: "inset(0 0 100% 0 round 10px)" },
        { opacity: 1, offset: 0.4 },
        { opacity: 1, transform: "none", clipPath: "inset(0 0 0 0 round 10px)" },
      ],
      { duration: 180, easing: "cubic-bezier(0, 0, 0, 1)" }
    );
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

  // No key hints: "(Q)" suffixes, underlined letters and shortcut text. Arrow keys and Enter still
  // work; single-letter picking inside these menus does not. Translation can add an accesskey after
  // the menu has opened, so watch for that too. Dropdown lists are left alone.
  const HINTS = ["accesskey", "acceltext"];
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
      dropDown(popup);
    } catch (err) {
      console.error("[zen-right-click]", err);
    }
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
