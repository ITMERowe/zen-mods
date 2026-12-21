// Split Controls: an Arc-style "Add Split" toolbar menu, plus a control bar on every split pane.
// It relies on a few private Zen/Firefox internals (named where used). Tested on Zen 1.24.3b.
(() => {
  const ID = "zen-split-menu-button";
  const parent = document.getElementById("nav-bar-customization-target");
  if (!parent || document.getElementById(ID)) return;

  // Tab-matching helpers (no browser objects in here).
  // Same page? Ignore a trailing slash, keep the #fragment (single-page apps use it for different views).
  const normUrl = s => {
    try {
      const u = new URL(s);
      if (u.pathname.length > 1) u.pathname = u.pathname.replace(/\/$/, "");
      return u.href;
    } catch {
      return s;
    }
  };
  const sameUrl = (a, b) => normUrl(a) === normUrl(b);
  // The already-open tab a picked result refers to. Prefer a regular tab: it can join the split
  // without being changed.
  const pickMatch = (tabs, url, origin, workspace) => {
    const matches = tabs.filter(
      t =>
        t !== origin &&
        !t.hasAttribute("zen-empty-tab") &&
        (t.getAttribute("zen-workspace-id") === workspace || t.hasAttribute("zen-essential")) &&
        t.linkedBrowser?.currentURI &&
        sameUrl(t.linkedBrowser.currentURI.spec, url)
    );
    return matches.find(t => !t.pinned) || matches[0] || null;
  };

  // 16x16 menu icon: a thin rounded frame with a panel on the chosen side (one group opacity, so the
  // overlap is not shaded twice).
  const icon = ([x, y, w, h], fill = "context-fill") =>
    "data:image/svg+xml," +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="${fill}">` +
        `<g opacity="0.5"><path fill-rule="evenodd" d="M4.5 2h7A2.5 2.5 0 0 1 14 4.5v7a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 2 11.5v-7A2.5 2.5 0 0 1 4.5 2zm0 1.2a1.3 1.3 0 0 0-1.3 1.3v7a1.3 1.3 0 0 0 1.3 1.3h7a1.3 1.3 0 0 0 1.3-1.3v-7a1.3 1.3 0 0 0-1.3-1.3z"/>` +
        `<clipPath id="c"><rect x="2.7" y="2.7" width="10.6" height="10.6" rx="1.8"/></clipPath>` +
        `<rect clip-path="url(#c)" x="${x}" y="${y}" width="${w}" height="${h}"/></g></svg>`
    );
  // Icons from qumeqa/zen-icons; names it lacks fall back to Zen's own files. Colour comes from CSS fill.
  const PACK_ICONS = {
    back: "url(\"data:image/svg+xml,%3Csvg width='16' height='16' viewBox='0 0 16 16' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M9.75 13L7.01274 10.2627C6.22071 9.47071 5.82469 9.07469 5.67631 8.61803C5.5458 8.21635 5.5458 7.78365 5.67631 7.38197C5.82469 6.92531 6.22071 6.52929 7.01274 5.73726L9.75 3' stroke='context-fill' stroke-opacity='context-fill-opacity' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
    forward: "url(\"data:image/svg+xml,%3Csvg width='16' height='16' viewBox='0 0 16 16' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M6.25 13L8.98726 10.2627C9.77929 9.47071 10.1753 9.07469 10.3237 8.61803C10.4542 8.21635 10.4542 7.78365 10.3237 7.38197C10.1753 6.92531 9.77929 6.52929 8.98726 5.73726L6.25 3' stroke='context-fill' stroke-opacity='context-fill-opacity' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
    reload: "url(\"data:image/svg+xml,%3Csvg width='16' height='16' viewBox='0 0 16 16' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M8 13.5C4.96243 13.5 2.5 11.0376 2.5 8C2.5 4.96243 4.96243 2.5 8 2.5C11.0376 2.5 13.5 4.96243 13.5 8C13.5 9.51878 12.8844 10.8938 11.8891 11.8891L8.5 8.5' stroke='context-fill' stroke-opacity='context-fill-opacity' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
    close: "url(\"data:image/svg+xml,%3Csvg width='18' height='18' viewBox='0 0 18 18' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M9 9L4 4M9 9L14 14M9 9L14 4M9 9L4 14' stroke='context-fill' stroke-opacity='context-fill-opacity' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
    link: "url(\"data:image/svg+xml,%3Csvg width='16' height='16' viewBox='0 0 16 16' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M4.46424 8.70709L3.40358 7.64643C2.84097 7.08382 2.5249 6.32076 2.5249 5.52511C2.5249 4.72946 2.84097 3.9664 3.40358 3.40379C3.96619 2.84118 4.72925 2.52511 5.5249 2.52511C6.32055 2.52511 7.08361 2.84118 7.64622 3.40379L8.70688 4.46445M11.5353 7.29288L12.596 8.35354C13.1586 8.91615 13.4746 9.67921 13.4746 10.4749C13.4746 11.2705 13.1586 12.0336 12.596 12.5962C12.0334 13.1588 11.2703 13.4749 10.4746 13.4749C9.679 13.4749 8.91594 13.1588 8.35333 12.5962L7.29267 11.5355M6.07888 6.07909L9.96487 9.96508' stroke='context-fill' stroke-opacity='context-fill-opacity' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")",
    sliders: "url(\"data:image/svg+xml,%3Csvg width='16' height='16' viewBox='0 0 16 16' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M6.5 4.5C6.5 5.60457 5.60457 6.5 4.5 6.5C3.39543 6.5 2.5 5.60457 2.5 4.5C2.5 3.39543 3.39543 2.5 4.5 2.5C5.60457 2.5 6.5 3.39543 6.5 4.5ZM6.5 4.5H12.5' stroke='context-fill' stroke-opacity='context-fill-opacity' stroke-width='1.5' stroke-linecap='round'/%3E%3Cpath d='M9.5 11.5C9.5 12.6046 10.3954 13.5 11.5 13.5C12.6046 13.5 13.5 12.6046 13.5 11.5C13.5 10.3954 12.6046 9.5 11.5 9.5C10.3954 9.5 9.5 10.3954 9.5 11.5ZM9.5 11.5H3.5' stroke='context-fill' stroke-opacity='context-fill-opacity' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E\")",
  };
  const zenIcon = name => PACK_ICONS[name] || `url("chrome://browser/skin/zen-icons/${name}.svg")`;
  const items = [
    ["right", "Add Right Split", [8, 2, 6, 12]],
    ["left", "Add Left Split", [2, 2, 6, 12]],
    ["top", "Add Top Split", [2, 2, 12, 6]],
    ["bottom", "Add Bottom Split", [2, 8, 12, 6]],
  ];

  const canSplit = typeof gZenViewSplitter?.createEmptySplit === "function";
  const fail = err => console.error("[zen-split-controls]", err);

  // --- State shared between the menu, the address-bar patch and the close handler ---------------
  let pending = false; // a split pick is in progress
  let before = new Set(); // tabs that existed when the pick started
  let originTab = null; // the tab the split started from
  let pickedExisting = null; // already-open tab matching the picked result (set by the pick patch)

  // --- Pinned and Essential tabs ------------------------------------------------------------------
  // A Zen split cannot hold an Essential, or mix pinned and normal tabs, and Zen copies the pinned tab to
  // get round that (so a playing video plays twice). Do it the other way round: an unloaded copy takes the
  // pinned tab's exact place for good, and the live tab becomes a normal tab and joins the split.
  const live = t => t && !t.closing && !t.hidden && !t.hasAttribute("zen-empty-tab");
  // While the tab picker is open, Zen holds the starting tab in a temporary split with an empty tab.
  const inRealSplit = tab => {
    const group = gZenViewSplitter._data?.find(d => d.tabs.includes(tab));
    return !!group && !group.tabs.some(t => t.hasAttribute("zen-empty-tab"));
  };
  const safely = fn => {
    try {
      fn();
    } catch (err) {
      fail(err);
    }
  };
  const replaceSlot = tab => {
    if (!tab.pinned || inRealSplit(tab) || tab.hasAttribute("zen-live-folder-item-id")) return;
    const essential = tab.hasAttribute("zen-essential");
    // Read these first: unpinning makes Zen forget the pinned page.
    const saved = tab._zenPinnedInitialState;
    const url = saved?.entry?.url || tab.linkedBrowser.currentURI.spec;
    const title = tab.zenStaticLabel || saved?.entry?.title || tab.label;
    const image = tab.zenStaticIcon || saved?.image || gBrowser.getIcon(tab);
    const shownImage = tab.getAttribute("image") || image;
    const gridImage = tab.style.getPropertyValue("--zen-essential-tab-icon"); // what the Essentials grid draws
    // Zen moves tabs between sections without refreshing the cached tab list; a stale list leaves a new
    // unloaded tab with no position, and creating it fails.
    const refresh = () => gBrowser.tabContainer._invalidateCachedTabs?.();
    refresh();
    const stand = gBrowser.addTrustedTab(url, {
      createLazyBrowser: true, // loads nothing until clicked
      lazyTabTitle: title,
      userContextId: tab.userContextId,
      skipAnimation: true,
      inBackground: true,
      skipRoute: true,
    });
    if (!stand) return;
    // Set before pinning: without it Zen loads the copy just to record its pinned page.
    stand._zenPinnedInitialState = saved || { entry: { url, title }, image };
    if (tab.zenStaticLabel) stand.zenStaticLabel = tab.zenStaticLabel;
    if (tab.zenStaticIcon) stand.zenStaticIcon = tab.zenStaticIcon;
    if (image) gBrowser.setIcon(stand, image);
    if (essential) {
      // "replicating" skips only the maximum count: the original still takes a place at this moment.
      if (gZenPinnedTabManager.addToEssentials(stand, { replicating: true }) === false) {
        gBrowser.removeTab(stand, { animate: false });
        return;
      }
    } else {
      gBrowser.pinTab(stand);
    }
    gBrowser.moveTabBefore(stand, tab); // same cell or row, and the same folder
    if (essential) gZenPinnedTabManager.removeEssentials(tab); // also unpins, into this space
    else gBrowser.unpinTab(tab);
    refresh();
    // Pinning relabels an unloaded tab "New Tab", partly later on, so name it afterwards.
    const rename = () => !stand.closing && !stand.linkedPanel && gBrowser._setTabLabel(stand, title);
    rename();
    setTimeout(rename, 500);
    // An unloaded copy has no icon, and a loading page clears it until its own arrives. Show the
    // original's icon whenever there is none.
    const keepIcon = () => {
      if (stand.closing || !shownImage) return;
      if (!stand.getAttribute("image")) stand.setAttribute("image", shownImage);
      // The Essentials grid draws this variable, not the image attribute, so fill it on its own.
      if (stand.hasAttribute("zen-essential") && !stand.style.getPropertyValue("--zen-essential-tab-icon"))
        stand.style.setProperty("--zen-essential-tab-icon", gridImage || `url("${shownImage}")`);
    };
    const later = () => setTimeout(keepIcon, 0); // after Zen has redrawn the icon itself
    stand.addEventListener("TabAttrModified", later);
    stand.addEventListener("ZenTabIconChanged", later);
    keepIcon();
    setTimeout(keepIcon, 600);
  };
  const matchUp = list => {
    const tabs = list.filter(live);
    // A split Zen is restoring after a restart is already as it should be.
    if (tabs.length < 2 || gZenViewSplitter._sessionRestoring) return;
    // Zen refuses these splits, so converting pinned tabs first would unpin them for nothing.
    const joined = gZenViewSplitter._data?.find(d => tabs.some(t => t.splitView && d.tabs.includes(t)));
    const total = new Set([...(joined?.tabs ?? []), ...tabs].filter(live)).size;
    if (gZenViewSplitter.canSplit === false || total > (gZenViewSplitter.MAX_TABS ?? 4)) return;
    for (const tab of tabs) replaceSlot(tab);
  };
  // Every way of making a split ends here (tab picker, tab menu, dropping a tab on a page).
  const patchSplit = () => {
    if (typeof gZenViewSplitter?.splitTabs !== "function") return;
    const split = gZenViewSplitter.splitTabs;
    gZenViewSplitter.splitTabs = function (tabs, ...rest) {
      safely(() => matchUp(tabs));
      return split.call(this, tabs, ...rest);
    };
    // Dropping a tab on a page copies it before splitTabs is reached: hand back the live tab instead.
    if (typeof gZenViewSplitter.moveTabToSplitView !== "function") return;
    const drop = gZenViewSplitter.moveTabToSplitView;
    gZenViewSplitter.moveTabToSplitView = function (...args) {
      const duplicate = gBrowser.duplicateTab;
      gBrowser.duplicateTab = (tab, ...rest) => {
        safely(() => replaceSlot(tab));
        // Still pinned (a live folder item, or the copy failed): let Zen copy it as usual.
        return tab.pinned ? duplicate.call(gBrowser, tab, ...rest) : tab;
      };
      try {
        return drop.apply(this, args);
      } finally {
        gBrowser.duplicateTab = duplicate;
      }
    };
  };

  // Runs before Zen's own listener (registered later), so it can fix up the selection first.
  window.addEventListener("ZenURLBarClosed", e => {
    try {
      if (pending && e.detail.onElementPicked) {
        if (pickedExisting?.linkedBrowser) {
          // The pick opened a second copy of a page that is already open: swap it for the existing tab.
          const copy = gBrowser.selectedTab;
          gBrowser.selectedTab = pickedExisting;
          if (copy !== pickedExisting && !copy.hasAttribute("zen-empty-tab") && !copy.pinned && !before.has(copy)) {
            gBrowser.removeTab(copy);
          }
        }
        // Before Zen looks at the pick: it rejects an Essential, which belongs to no space.
        const picked = gBrowser.selectedTab;
        const space = t => t.getAttribute("zen-workspace-id") || gZenWorkspaces.activeWorkspace;
        if (picked !== originTab && !picked.splitView && live(picked) && live(originTab) && space(picked) === space(originTab)) {
          matchUp([originTab, picked]);
        }
      }
    } catch (err) {
      fail(err);
    }
    pending = false;
    pickedExisting = null;
  });

  // While the picker is open the current tab is Zen's empty placeholder, so Firefox opens any picked page
  // in a NEW tab, even one that is already open. Remember which open tab matches the picked result; the
  // handler above swaps the copy for it. Patched on its own, so if a future Firefox/Zen drops
  // pickResult only this fix is lost, not the whole mod.
  const patchPick = () => {
    if (typeof gURLBar?.pickResult !== "function") return;
    const orig = gURLBar.pickResult.bind(gURLBar);
    gURLBar.pickResult = args => {
      const url = args?.result?.payload?.url;
      const wanted = pending && url && gURLBar.hasAttribute("zen-newtab") && !args.element?.dataset.command;
      pickedExisting = wanted
        ? pickMatch([...gBrowser.tabs], url, originTab, originTab?.getAttribute("zen-workspace-id") || gZenWorkspaces.activeWorkspace)
        : null;
      return orig(args);
    };
  };

  const addSplit = side => {
    // Zen's own command also waits a tick; calling while the menu closes steals focus from the
    // address bar, and Zen only reports the pick if the bar is still focused.
    setTimeout(() => {
      try {
        pending = true;
        before = new Set(gBrowser.tabs);
        originTab = gBrowser.selectedTab;
        gZenViewSplitter.createEmptySplit(side);
        // Zen returns silently at the pane limit: then no picker opened and nothing is pending.
        pending = !!gZenViewSplitter._data?.some(g => g.tabs.some(t => t.hasAttribute("zen-empty-tab")));
      } catch (err) {
        pending = false; // no picker opened, so a later new-tab pick is not a split pick
        fail(err);
      }
    }, 100);
  };

  // --- Toolbar menu -------------------------------------------------------------------------------
  const button = document.createXULElement("toolbarbutton");
  button.id = ID;
  button.setAttribute("type", "menu");
  button.setAttribute("class", "toolbarbutton-1");
  button.setAttribute("label", "Split view");
  button.setAttribute("tooltiptext", canSplit ? "Split view" : "Split view (not supported by this Zen version)");

  const popup = document.createXULElement("menupopup");
  const title = document.createXULElement("menuitem");
  title.setAttribute("label", "Split View Controls");
  title.setAttribute("disabled", "true");
  popup.appendChild(title);
  for (const [side, label, panel] of items) {
    const item = document.createXULElement("menuitem");
    item.setAttribute("class", "menuitem-iconic");
    item.setAttribute("label", label);
    item.panel = panel;
    item.setAttribute("image", icon(panel));
    item.addEventListener("command", () => addSplit(side));
    popup.appendChild(item);
  }
  // Flip the split or move the selected pane, as in Arc: shown above the Add items while in a split.
  // Works on Zen's own layout tree (_data, getSplitNodeFromTab, swapNodes, activateSplitView), which Zen
  // saves with the session.
  const flip = node => {
    if (!node.children) return;
    node.direction = node.direction === "row" ? "column" : "row";
    node.children.forEach(flip);
  };
  let arrangeItems = [];
  const buildArrange = () => {
    arrangeItems.forEach(el => el.remove());
    arrangeItems = [];
    const tab = gBrowser.selectedTab;
    if (!inRealSplit(tab)) return;
    const data = gZenViewSplitter._data.find(g => g.tabs.includes(tab));
    const node = gZenViewSplitter.getSplitNodeFromTab?.(tab);
    if (!node?.parent) return;
    const add = (label, panel, enabled, change) => {
      const item = document.createXULElement("menuitem");
      item.setAttribute("class", "menuitem-iconic");
      item.setAttribute("label", label);
      item.panel = panel;
      if (!enabled) item.setAttribute("disabled", "true");
      item.addEventListener("command", () =>
        safely(() => {
          change();
          gZenViewSplitter.activateSplitView(data, true); // redraws the panes and their dividers
        })
      );
      arrangeItems.push(item);
    };
    const side = panel => items.find(([name]) => name === panel)[2];
    const stacked = data.layoutTree.direction === "column";
    add(stacked ? "Flip to Horizontal" : "Flip to Vertical", side(stacked ? "right" : "bottom"), true, () => {
      flip(data.layoutTree);
      if (data.gridType === "vsep") data.gridType = "hsep";
      else if (data.gridType === "hsep") data.gridType = "vsep";
    });
    // One item: trade places with the next pane (the last one trades with the one before it).
    const siblings = node.parent.children;
    const at = siblings.indexOf(node);
    const other = siblings[at + 1] || siblings[at - 1];
    add("Swap Panes", side("left"), !!other, () => gZenViewSplitter.swapNodes(node, other));
    arrangeItems.push(document.createXULElement("menuseparator"));
    title.after(...arrangeItems);
  };

  // A popup menu does not pass the theme's text colour on to context-fill, so the icons come out black
  // on a dark theme. Each time the menu opens, repaint them in the menu's real text colour.
  popup.addEventListener("popupshowing", () => {
    safely(buildArrange);
    for (const item of popup.querySelectorAll("menuitem.menuitem-iconic")) {
      item.setAttribute("image", icon(item.panel, getComputedStyle(item).color));
    }
  });
  button.appendChild(popup);

  // --- Picture-in-Picture -------------------------------------------------------------------------
  // A button on the bar replaces Firefox's floating button over videos. Only the default value is
  // changed, so disabling this mod brings it back, and a value you set in about:config still wins.
  Services.prefs.getDefaultBranch("").setBoolPref("media.videocontrols.picture-in-picture.video-toggle.enabled", false);
  // Lucide's picture-in-picture-2 shape (ISC license), redrawn on the grid and line weight of Zen's split icon.
  const PIP_ICON = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'18\' height=\'18\' viewBox=\'0 0 18 18\' fill=\'none\'%3E%3Cpath d=\'M15.375 7V4.75a2.125 2.125 0 0 0-2.125-2.125h-8.5A2.125 2.125 0 0 0 2.625 4.75v7c0 1.17.955 2.125 2.125 2.125H6.5\' stroke=\'context-fill\' stroke-opacity=\'context-fill-opacity\' stroke-width=\'1.25\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3Crect x=\'9.125\' y=\'9.625\' width=\'6.25\' height=\'5.75\' rx=\'1.4\' stroke=\'context-fill\' stroke-opacity=\'context-fill-opacity\' stroke-width=\'1.25\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E")';
  // Closes this page's PiP window if it has one. Otherwise sends the request Firefox's keyboard shortcut
  // sends, to this page only: it picks the focused or playing video.
  const togglePip = browser => {
    try {
      const { PictureInPicture } = ChromeUtils.importESModule("moz-src:///toolkit/components/pictureinpicture/PictureInPicture.sys.mjs");
      const open = [...Services.wm.getEnumerator("Toolkit:PictureInPicture")].filter(
        win => PictureInPicture.weakWinToBrowser.get(win) === browser
      );
      if (open.length) {
        open.forEach(win => PictureInPicture.closePipWindow(win));
        return;
      }
      browser.browsingContext.currentWindowGlobal
        .getActor("PictureInPictureLauncher")
        .sendAsyncMessage("PictureInPicture:KeyToggle");
    } catch (err) {
      fail(err);
    }
  };

  const PIP_ID = "zen-pip-button";
  if (!document.getElementById(PIP_ID)) {
    const pip = document.createXULElement("toolbarbutton");
    pip.id = PIP_ID;
    pip.setAttribute("class", "toolbarbutton-1");
    pip.setAttribute("label", "Picture-in-Picture");
    pip.setAttribute("tooltiptext", "Picture-in-Picture");
    pip.style.listStyleImage = PIP_ICON;
    pip.style.cssText += "-moz-context-properties: fill, fill-opacity; fill: var(--toolbarbutton-icon-fill);";
    pip.addEventListener("command", () => togglePip(gBrowser.selectedBrowser));
    parent.appendChild(pip);
  }
  parent.appendChild(button); // last, after the PiP button, beside the menu dots

  try {
    patchPick();
  safely(patchSplit);
  } catch (err) {
    fail(err);
  }

  // --- Control bar on every split pane --------------------------------------------------------------
  // Takes one pane out of its split and keeps the other pane(s) on screen. Zen's own handler selects the
  // removed tab; shiftKey makes it leave the selection alone, then we select a remaining tab. The removed
  // tab stays open as a normal tab.
  // Every animation here is skipped when the system asks for reduced motion.
  const motion = (el, frames, duration) =>
    matchMedia("(prefers-reduced-motion: reduce)").matches ? null : el.animate(frames, { duration, easing: "ease-out" });
  const removePane = async container => {
    if (typeof gZenViewSplitter?.removeTabFromSplit !== "function") return;
    // The pane fades out first; the fill is cancelled so the tab is never left invisible.
    const fade = motion(container, [{ opacity: 1 }, { opacity: 0, transform: "scale(0.97)" }], 150);
    await fade?.finished.catch(() => {});
    const tab = gBrowser.getTabForBrowser(container.querySelector("browser"));
    const group = gZenViewSplitter._data.find(g => g.tabs.includes(tab));
    // A second click during the fade: the pane is already out, and Zen would hide the remaining split.
    if (!group) return;
    const other = group.tabs.find(t => t !== tab);
    gZenViewSplitter.removeTabFromSplit({ shiftKey: true }, container);
    if (other) gBrowser.selectedTab = other;
  };

  // Pane buttons are plain divs (no built-in toolbar-button styling), so give them button behaviour:
  // role, keyboard focus, Enter/Space, and a name for screen readers.
  const paneButton = (label, fn) => {
    const b = document.createElement("div");
    b.className = "zsc-btn";
    b.setAttribute("role", "button");
    b.setAttribute("tabindex", "0");
    b.setAttribute("aria-label", label);
    b.title = label;
    const run = e => !b.hasAttribute("disabled") && fn(e);
    b.addEventListener("click", run);
    b.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        run(e);
      }
    });
    return b;
  };
  const iconButton = (name, label, fn) => {
    const b = paneButton(label, fn);
    b.style.backgroundImage = zenIcon(name);
    return b;
  };
  const setDisabled = (b, on) => {
    b.toggleAttribute("disabled", on);
    b.setAttribute("aria-disabled", on);
  };

  // Select this pane's tab first so the toolbar action that follows applies to it.
  const selectPane = async container => {
    const tab = gBrowser.getTabForBrowser(container.querySelector("browser"));
    if (gBrowser.selectedTab !== tab) {
      gBrowser.selectedTab = tab;
      await new Promise(r => setTimeout(r, 150));
    }
  };

  // A popup opens under the toolbar button it belongs to, which is hidden up in the toolbar. So park that
  // button (position: relative, no layout change) right under the pane's own button while the popup is
  // open, then put it back.
  const popupFrom = async (container, own, orig, activate) => {
    await selectPane(container);
    orig._zenRestore?.();
    const o = orig.getBoundingClientRect();
    const p = own.getBoundingClientRect();
    orig._zenParkedStyle ??= [orig.style.position, orig.style.left, orig.style.top]; // keep the true original; key shared with zen-center-bar
    let timer = 0;
    const restore = () => {
      clearTimeout(timer);
      window.removeEventListener("popuphidden", onHidden, true);
      if (!orig._zenParkedStyle) return;
      [orig.style.position, orig.style.left, orig.style.top] = orig._zenParkedStyle;
      orig._zenParkedStyle = null;
    };
    const onHidden = e => e.target.localName === "panel" && restore();
    orig.style.position = "relative";
    orig.style.left = `${p.left + p.width / 2 - (o.left + o.width / 2)}px`;
    orig.style.top = `${p.top + p.height / 2 - (o.top + o.height / 2)}px`;
    window.addEventListener("popuphidden", onHidden, true);
    orig._zenRestore = restore;
    timer = setTimeout(restore, 60000); // safety net if the popup never reports closing
    activate();
  };

  // Per-pane copies of the toolbar's pinned extension buttons (uBlock etc.). Clicking one selects this
  // pane's tab first, so the extension acts on it, then clicks the original (hidden) button for its popup.
  const EXT = "#nav-bar-customization-target > .unified-extensions-item";
  const ACTION = ".unified-extensions-item-action-button";
  const syncExts = (bar, container) => {
    // Pinned means "in the toolbar". Skip a button Zen has hidden there.
    const found = [...document.querySelectorAll(EXT)].filter(item => !item.hidden);
    for (const el of [...bar.exts.children]) {
      if (!found.some(i => i.id === el.dataset.id)) el.remove();
    }
    for (const item of found) {
      const action = item.querySelector(ACTION);
      const iconEl = item.querySelector(".toolbarbutton-icon");
      if (!action || !iconEl) continue;
      let b = [...bar.exts.children].find(el => el.dataset.id === item.id);
      if (!b) {
        b = paneButton("", () => {
          const live = document.getElementById(b.dataset.id);
          if (live) popupFrom(container, b, live, () => live.querySelector(ACTION)?.click());
        });
        b.classList.add("zsc-ext");
        b.dataset.id = item.id;
        bar.exts.append(b);
      }
      const label = action.getAttribute("tooltiptext") || action.label || "";
      b.title = label;
      b.setAttribute("aria-label", label);
      const img = getComputedStyle(iconEl).listStyleImage;
      b.style.backgroundImage = img !== "none" ? img : iconEl.src ? `url("${iconEl.src}")` : "";
    }
  };

  // Reading .host throws on addresses that have none (data:, about:).
  // The base domain, so a long host cut at the end cannot show only a fake front part.
  const hostOf = browser => {
    let uri = browser.currentURI;
    let host = "";
    // A blob page belongs to the site inside its address: name and judge that one.
    if (uri?.schemeIs("blob")) {
      try {
        uri = Services.io.newURI(uri.pathQueryRef);
      } catch {} // blob:null has no site: the address stays
    }
    try {
      host = (uri?.host || "").replace(/^www\./, "");
      host = Services.eTLD.getBaseDomain(uri);
    } catch {} // IP addresses and localhost have no base domain
    // Zen's own warning is in the hidden top bar, so say it here.
    const local = /^(localhost|127\.0\.0\.1|\[?::1\]?)$/.test(host);
    const { STATE_IS_BROKEN, STATE_CERT_USER_OVERRIDDEN } = Ci.nsIWebProgressListener;
    const unsafe =
      (uri?.scheme === "http" && !local) ||
      browser.securityUI?.state & (STATE_IS_BROKEN | STATE_CERT_USER_OVERRIDDEN);
    return host && unsafe ? `Not secure \u00b7 ${host}` : host;
  };

  // Zen's address bar acts on the selected tab, so select the pane first, then open the bar as Ctrl+L
  // does. It is made to float for this one opening, whatever the address bar setting is.
  const editInCentre = tab => {
    if (!tab) return;
    // Until the bar floats, the stylesheet keeps the top one hidden.
    const root = document.documentElement;
    root.setAttribute("zsc-centering", "true");
    setTimeout(() => root.removeAttribute("zsc-centering"), 1500);
    gBrowser.selectedTab = tab;
    setTimeout(() => {
      try {
        Object.defineProperty(gURLBar, "zenUrlbarBehavior", { configurable: true, get: () => "float" });
        document.getElementById("Browser:OpenLocation").doCommand();
      } catch (err) {
        fail(err);
      }
      setTimeout(() => delete gURLBar.zenUrlbarBehavior, 300); // back to Zen's own getter
    }, 60); // the tab switch has to land before the bar reads the page's address
  };

  const makeBar = container => {
    const browserOf = () => container.querySelector("browser");
    const bar = document.createElement("div");
    bar.className = "zsc-bar";
    bar.back = iconButton("back", "Back", () => browserOf().goBack());
    bar.forward = iconButton("forward", "Forward", () => browserOf().goForward());
    bar.reload = iconButton("reload", "Reload", () => {
      motion(bar.reload, [{ rotate: "0deg" }, { rotate: "360deg" }], 500);
      browserOf().reload();
    });

    // This pane's address: shows the host. Clicking it edits the address in Zen's own address bar, in
    // the middle of the screen, so suggestions and autocomplete work.
    const field = (bar.label = document.createElement("input"));
    field.className = "zsc-label";
    field.readOnly = true;
    field.spellcheck = false;
    field.setAttribute("aria-label", "Edit address");
    const edit = () => editInCentre(gBrowser.getTabForBrowser(browserOf()));
    field.addEventListener("mousedown", e => e.preventDefault()); // it never takes the cursor itself
    field.addEventListener("click", e => e.button === 0 && edit());
    field.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        edit();
      }
    });

    const copy = iconButton("link", "Copy link", () => {
      Cc["@mozilla.org/widget/clipboardhelper;1"]
        .getService(Ci.nsIClipboardHelper)
        .copyString(browserOf().currentURI.spec);
      copy.style.backgroundImage = zenIcon("check"); // brief confirmation
      setTimeout(() => (copy.style.backgroundImage = zenIcon("link")), 800);
    });
    // Zen's site-controls panel (share, screenshot, extensions, tracking protection...) for this pane.
    const site = iconButton("sliders", "Site controls", () => {
      const orig = document.getElementById("zen-site-data-icon-button");
      if (orig) popupFrom(container, site, orig, () => orig.click());
    });

    const pill = (bar.pill = document.createElement("div"));
    pill.className = "zsc-pill";
    pill.append(field, site); // the site-controls button sits inside the pill, at its right end
    const center = document.createElement("div"); // copy-link outside the pill, centred together with it
    center.className = "zsc-center";
    center.append(copy, pill);
    bar.exts = document.createElement("div");
    bar.exts.className = "zsc-exts";
    // Pops out this pane's own video, whichever pane is selected.
    const pip = paneButton("Picture-in-Picture", () => togglePip(browserOf()));
    pip.classList.add("zsc-pip");
    pip.style.backgroundImage = PIP_ICON;
    // Volume of this pane's tab, from Zen Volume Control (the button stays hidden without that mod).
    const volume = paneButton("Tab volume", async () => {
      if (!window.zenVolumeControl) return;
      await selectPane(container);
      window.zenVolumeControl.open(volume);
    });
    volume.classList.add("zsc-vol");
    bar.append(bar.back, bar.forward, bar.reload, center, bar.exts, volume, pip, iconButton("close", "Remove from split view", () => removePane(container)));
    return bar;
  };

  const syncBars = () => {
    for (const bar of document.querySelectorAll(".zsc-bar")) {
      if (!bar.parentElement.hasAttribute("is-zen-split")) bar.remove();
    }
    for (const container of document.querySelectorAll(".browserSidebarContainer[is-zen-split]")) {
      const browser = container.querySelector("browser");
      if (!browser) continue;
      let bar = container.querySelector(":scope > .zsc-bar");
      if (!bar) {
        container.prepend((bar = makeBar(container)));
        motion(container, [{ opacity: 0, transform: "scale(0.97)" }, { opacity: 1, transform: "none" }], 180);
      }
      setDisabled(bar.back, !browser.canGoBack);
      setDisabled(bar.forward, !browser.canGoForward);
      syncExts(bar, container);
      // Loading indicator in this pane's own pill: Firefox marks a loading tab with the "busy" attribute.
      bar.pill.toggleAttribute("loading", !!gBrowser.getTabForBrowser(browser)?.hasAttribute("busy"));
      const text = hostOf(browser) || browser.currentURI?.spec || "";
      if (bar.label.value !== text && bar.label !== document.activeElement) bar.label.value = text;
    }
  };

  // --- Blend each pane bar with its page ----------------------------------------------------------
  // Method from kkugot/blended-addressbar (MIT, see THIRD_PARTY.md): the bar takes the most common
  // colour in the top rows of the page, and light or dark text, whichever contrasts more.
  const dominantColor = data => {
    const buckets = new Map();
    for (let i = 0; i + 3 < data.length; i += 4) {
      // Four bits per channel keep small antialiasing differences together.
      const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
      const b = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
      b.n++;
      b.r += data[i];
      b.g += data[i + 1];
      b.b += data[i + 2];
      buckets.set(key, b);
    }
    let best = null;
    for (const b of buckets.values()) if (!best || b.n > best.n) best = b;
    return best && [best.r, best.g, best.b].map(v => Math.round(v / best.n));
  };
  // True when dark text contrasts more than white text (WCAG relative luminance).
  const isLight = rgb => {
    const [r, g, b] = rgb.map(v => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179;
  };
  const sampler = document.createElement("canvas");
  const sampling = new WeakSet();
  const paintBar = (bar, rgb) => {
    bar.style.background = rgb ? `rgb(${rgb.join(", ")})` : "";
    const light = rgb && isLight(rgb);
    bar.style.color = rgb ? (light ? "#0b0d10" : "#f5f7fb") : "";
    // Everything in the bar that uses light-dark() follows the sampled page, not the space theme.
    bar.style.colorScheme = rgb ? (light ? "light" : "dark") : "";
  };
  const blendBar = async (bar, browser) => {
    if (sampling.has(bar)) return;
    sampling.add(bar);
    try {
      let rgb = null;
      if (/^https:\/\/(www\.|m\.)?youtube\.com\//.test(browser.currentURI?.spec || "")) {
        // YouTube's glow keeps changing: a plain bar that follows the system theme instead.
        rgb = matchMedia("(-moz-system-dark-theme)").matches ? [0, 0, 0] : [255, 255, 255];
      } else if (/^(https?|file|data):/.test(browser.currentURI?.spec || "")) {
        // Only the page's top 8px strip, at quarter size: a full-page capture every 700ms costs GPU time.
        // Taken from the browser window: a page's own drawSnapshot rect is in document coordinates, so once
        // scrolled it would read the top of the document, not what is on screen under the bar.
        const { x, y, width: w } = browser.getBoundingClientRect();
        // A toolbar or sidebar hovering over the pane would be sampled too: keep the old colour meanwhile.
        if (document.elementFromPoint(x + w / 2, y + 4) !== browser) return;
        const strip = new DOMRect(x, y, Math.max(1, w), 8);
        const bitmap = await window.browsingContext.currentWindowGlobal.drawSnapshot(strip, 0.25, "white");
        if (bitmap?.width) {
          sampler.width = bitmap.width;
          sampler.height = Math.min(2, bitmap.height);
          const ctx = sampler.getContext("2d", { willReadFrequently: true });
          ctx.drawImage(bitmap, 0, 0);
          rgb = dominantColor(ctx.getImageData(0, 0, sampler.width, sampler.height).data);
        }
        bitmap?.close();
      }
      paintBar(bar, rgb);
    } catch {
      // A page that is mid-navigation cannot be captured; the next pass tries again.
    } finally {
      sampling.delete(bar);
    }
  };
  const blendBars = () => {
    if (document.hidden || !document.documentElement.hasAttribute("zsc-split")) return;
    for (const bar of document.querySelectorAll(".zsc-bar")) {
      const browser = bar.parentElement.querySelector("browser");
      if (browser && bar.getClientRects().length) blendBar(bar, browser);
    }
  };
  // Pages change colour as they load and scroll, so look again regularly, but only while a split is open.
  let blendTimer = 0;
  const blendWhileSplit = split => {
    if (split && !blendTimer) blendTimer = setInterval(blendBars, 700);
    if (!split && blendTimer) blendTimer = clearInterval(blendTimer) ?? 0;
  };
  window.addEventListener("unload", () => clearInterval(blendTimer), { once: true });

  // Pinning or unpinning an extension moves its button into or out of the toolbar: follow at once.
  new MutationObserver(() => syncBars()).observe(parent, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });

  // --- A pane cannot be dragged narrower than half its height --------------------------------------
  // Zen has one minimum, in percent, for every splitter. It is set for the splitter being grabbed.
  let narrowest = null;
  const zenMinimum = canSplit ? gZenViewSplitter.minResizeWidth : 0;
  if (canSplit) {
    Object.defineProperty(gZenViewSplitter, "minResizeWidth", { configurable: true, get: () => narrowest ?? zenMinimum });
  }
  // One bounce each time a drag runs into the limit.
  let bumping = false;
  const bumpAtLimit = node => {
    const stuck = node.children.find(c => c.sizeInParent <= narrowest + 0.01);
    if (stuck && !bumping) {
      const pane = stuck.tab && document.getElementById(stuck.tab.linkedPanel);
      if (pane) motion(pane, [{ scale: "1" }, { scale: "1.04 1" }, { scale: "0.985 1" }, { scale: "1" }], 260);
    }
    bumping = !!stuck;
  };
  window.addEventListener(
    "mousedown",
    event => {
      narrowest = null;
      bumping = false;
      const node = event.target.parentSplitNode;
      if (!node || event.target.getAttribute("orient") !== "vertical") return; // only side-by-side panes
      const area = document.getElementById("tabbrowser-tabpanels").getBoundingClientRect();
      const { left, right, top, bottom } = node.positionToRoot;
      const width = (area.width * (100 - left - right)) / 100;
      const height = (area.height * (100 - top - bottom)) / 100;
      const wanted = (height / 2 / width) * 100;
      // Never above an equal share or the narrowest pane there is: Zen would widen one mid-drag.
      narrowest = Math.min(wanted, 100 / node.children.length, ...node.children.map(c => c.sizeInParent));
      narrowest = Math.max(narrowest, zenMinimum);
      // After Zen's own mousemove handler and the frame in which it resizes the panes.
      const watch = () => requestAnimationFrame(() => bumpAtLimit(node));
      window.addEventListener("mousemove", watch);
      window.addEventListener("mouseup", () => window.removeEventListener("mousemove", watch), { once: true });
    },
    true
  );

  // --- Keep everything in step with the browser ----------------------------------------------------
  // The menu is disabled on an empty tab (new tab page or blank): there is nothing to split.
  const EMPTY = /^about:(blank|newtab|home)/;
  const update = () => {
    // Lets the CSS hide Zen's own top controls while a split is active.
    const split = gBrowser.selectedTab.hasAttribute("split-view");
    document.documentElement.toggleAttribute("zsc-split", split);
    blendWhileSplit(split);
    button.disabled =
      !canSplit || gBrowser.selectedTab.hasAttribute("zen-empty-tab") || EMPTY.test(gBrowser.currentURI.spec);
    syncBars();
    blendBars();
  };
  gBrowser.tabContainer.addEventListener("TabSelect", update);
  gBrowser.addTabsProgressListener({
    // Background tabs navigate constantly; only a split's panes or the selected tab matter.
    onSecurityChange: () => syncBars(),
    onLocationChange: browser => {
      if (browser === gBrowser.selectedBrowser || document.documentElement.hasAttribute("zsc-split")) update();
    },
  });
  // Zen sets/removes the "split-view" attribute on tabs when they join or leave a split.
  new MutationObserver(update).observe(gBrowser.tabContainer, {
    subtree: true,
    attributes: true,
    attributeFilter: ["split-view", "selected", "busy"],
  });
  // Panes get is-zen-split when Zen builds a split; the bars follow it. Attributes only: watching
  // childList here would see syncBars' own edits and loop forever.
  new MutationObserver(update).observe(document.getElementById("tabbrowser-tabpanels"), {
    subtree: true,
    attributes: true,
    attributeFilter: ["is-zen-split"],
  });
  update();
})();
