// Zen Auto Archive. On start-up and after sleep, in every space:
//  - a normal tab not opened for 8 hours is archived (saved to a file, then closed);
//  - a pinned tab or Essential not opened for 8 hours is unloaded and sent back to its pinned page.
// "Opened" is Firefox's own last-accessed time, which survives restarts. Anything that might lose work
// (typed form text, sound, picture-in-picture, camera or microphone) is left alone.
(() => {
  "use strict";
  const HOUR = 3600e3;

  // ---- The decision, with no browser objects in it (see test.js). --------------------------------
  // `tabs` are plain descriptions. Tabs in one split share a `split` id and are treated as one: used
  // as recently as the most recent of them, and left alone if any one must be.
  const decide = (tabs, now, { maxAge, installedAt, archive = true, reset = true }) => {
    const groups = new Map();
    for (const t of tabs) {
      const key = t.split ?? t;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(t);
    }
    const out = { archive: [], reset: [] };
    for (const group of groups.values()) {
      if (group.some(t => t.busy)) continue;
      // Never older than the day the mod was installed, so existing tabs get a full 8 hours first.
      const used = Math.max(installedAt, ...group.map(t => t.lastUsed));
      if (!(now - used >= maxAge)) continue;
      for (const t of group) {
        if (!t.pinned) {
          if (archive) out.archive.push(t);
        } else if (reset && t.pinnedUrl && !t.atPinnedUrlUnloaded) {
          out.reset.push(t);
        }
      }
    }
    return out;
  };
  if (typeof module !== "undefined") {
    module.exports = { decide };
    return;
  }

  const fail = (...args) => console.error("[zen-auto-archive]", ...args);
  const pref = {
    bool: (name, fallback) => Services.prefs.getBoolPref("zaa." + name, fallback),
    // Hours may be typed as text in about:config (for example "0.5").
    hours: () => {
      const n = parseFloat(Services.prefs.getStringPref("zaa.hours", "8"));
      return n > 0 ? n : 8;
    },
  };
  const time = (name, fallback) => Number(Services.prefs.getStringPref("zaa." + name, "")) || fallback;
  const setTime = (name, value) => Services.prefs.setStringPref("zaa." + name, String(value));
  if (!time("installed-at", 0)) setTime("installed-at", Date.now());

  const FILE = PathUtils.join(PathUtils.profileDir, "zen-auto-archive.json");
  const KEEP = 500; // archived tabs remembered in the file

  // ---- Reading Zen -------------------------------------------------------------------------------
  const windows = () =>
    [...Services.wm.getEnumerator("navigator:browser")].filter(
      w => !w.closed && w.gZenWorkspaces && w.gBrowser && !w.gZenWorkspaces.privateWindowOrDisabled && w.toolbar?.visible !== false
    );

  // With window sync, each tab has a copy in every window (same id). Group them: the one showing the
  // page is the real one.
  const allTabs = async () => {
    const byId = new Map();
    for (const win of windows()) {
      await win.gZenWorkspaces.promiseInitialized;
      for (const tab of win.gZenWorkspaces.allStoredTabs) { // every space, Essentials and folders
        const key = tab.id || tab;
        if (!byId.has(key)) byId.set(key, []);
        byId.get(key).push({ win, tab });
      }
    }
    return [...byId.values()];
  };

  const FLAGS = ["multiselected", "zen-empty-tab", "zen-glance-tab", "glance-id", "zen-live-folder-item-id",
    "customizemode", "undiscardable", "soundplaying", "pictureinpicture"];

  const describe = copies => {
    const real = copies.find(c => c.tab._zenContentsVisible && c.tab.linkedPanel) || copies.find(c => c.tab.linkedPanel) || copies[0];
    const { tab, win } = real;
    // "Leave page?" guards are ignored: sites like GitHub set them on every page. Typed text is checked below.
    let busy = copies.some(({ tab: t }) =>
      t.selected || t.closing || FLAGS.some(a => t.hasAttribute(a)) ||
      (t.linkedPanel && t.linkedBrowser?._sharingState?.webRTC));
    const pinnedUrl = tab._zenPinnedInitialState?.entry?.url || "";
    const loaded = !!tab.linkedPanel;
    const currentUrl = loaded ? tab.linkedBrowser.currentURI.spec : win.SessionStore.getLazyTabValue(tab, "url") || tab.linkedBrowser?.currentURI?.spec;
    const group = tab.group?.hasAttribute("split-view-group") ? tab.group : null;
    return {
      copies, win, tab, state: null, busy, pinnedUrl,
      pinned: tab.pinned,
      split: group,
      // An unknown last-used time counts from the install date (see decide), so the tab still ages.
      lastUsed: Math.max(...copies.map(c => (Number.isFinite(c.tab.lastAccessed) ? c.tab.lastAccessed : 0))),
      atPinnedUrlUnloaded: !loaded && currentUrl === pinnedUrl,
      url: currentUrl || "",
      title: tab.label,
    };
  };

  // Reading a tab's full session state is slow, so it is done only for tabs about to be archived or reset.
  const readState = item => {
    try {
      item.state = item.win.SessionStore.getTabState(item.tab);
      const data = JSON.parse(item.state);
      // Text typed into a page and not yet sent would be lost.
      if (data.formdata && Object.keys(data.formdata).length) item.busy = true;
    } catch (err) {
      item.busy = true; // when in doubt, leave it
    }
  };

  // ---- Acting ------------------------------------------------------------------------------------
  const readArchive = async () => {
    try {
      const list = await IOUtils.readJSON(FILE);
      return Array.isArray(list) ? list : [];
    } catch (err) {
      if (err.name !== "NotFoundError") throw err; // an unreadable file must not be overwritten
      return [];
    }
  };

  const archiveTabs = async items => {
    if (!items.length) return;
    const now = Date.now();
    const saved = items.map(i => ({
      closedAt: new Date(now).toISOString(), title: i.title, url: i.url,
      space: i.tab.getAttribute("zen-workspace-id") || "", state: i.state,
    }));
    // Written first: if saving fails, nothing is closed.
    const older = await readArchive();
    const write = list => IOUtils.writeJSON(FILE, [...list, ...older].slice(0, KEEP), { tmpPath: FILE + ".tmp" });
    await write(saved);
    const kept = new Set();
    for (const [i, item] of items.entries()) {
      try {
        // It may have been opened while the file was being written: then it stays open and off the list.
        if (item.copies.some(c => c.tab.selected || c.tab.closing)) {
          kept.add(i);
          continue;
        }
        item.win.gBrowser.removeTab(item.tab, { animate: false, skipPermitUnload: true, closeWindowWithLastTab: false });
      } catch (err) {
        fail("could not close", item.title, err);
        kept.add(i);
      }
    }
    if (kept.size) await write(saved.filter((_, i) => !kept.has(i)));
    // Copies in other windows can survive when the event is missed.
    await new Promise(r => setTimeout(r, 500));
    for (const item of items) {
      if (!item.tab.closing && item.tab.isConnected) continue;
      for (const { win, tab } of item.copies) {
        if (tab !== item.tab && tab.isConnected && !tab.closing) {
          win.gBrowser.removeTab(tab, { animate: false, skipPermitUnload: true, closeWindowWithLastTab: false });
        }
      }
    }
  };

  const resetPinned = async items => {
    for (const { win, tab, title } of items) {
      try {
        if (tab.selected || tab.closing) continue;
        const manager = win.gZenPinnedTabManager;
        if (tab.linkedPanel) {
          // Zen's own "reset and unload", as its close shortcut does it.
          await manager.onCloseTabShortcut({ stopPropagation() {}, preventDefault() {} }, [tab], { behavior: "reset-unload-switch" });
        } else {
          manager.resetPinnedTab(tab); // already unloaded: only send it back to its pinned page
        }
      } catch (err) {
        fail("could not reset", title, err);
      }
    }
  };

  let running = false;
  const sweep = async () => {
    if (running) return null;
    running = true;
    try {
      const items = (await allTabs()).map(describe);
      const now = Date.now();
      const options = {
        maxAge: pref.hours() * HOUR,
        installedAt: time("installed-at", now),
        archive: pref.bool("archive", true),
        reset: pref.bool("reset-pinned", true),
      };
      let plan = decide(items, now, options);
      const candidates = [...plan.archive, ...plan.reset];
      candidates.forEach(readState);
      // A tab with typed text blocks its whole split, so plan again with what was found.
      if (candidates.some(i => i.busy)) plan = decide(items, now, options);
      await archiveTabs(plan.archive);
      await resetPinned(plan.reset);
      return { archived: plan.archive.map(i => i.title), reset: plan.reset.map(i => i.title) };
    } catch (err) {
      fail(err);
      return null;
    } finally {
      running = false;
    }
  };

  // ---- When --------------------------------------------------------------------------------------
  // The script runs in every window; only the oldest one does the work.
  const tick = () => {
    if (windows()[0] === window) sweep();
  };
  let first = null;
  const soon = delay => {
    clearTimeout(first);
    first = setTimeout(tick, delay);
  };
  const wake = { observe: () => soon(0) }; // right on wake
  Services.obs.addObserver(wake, "wake_notification");
  window.addEventListener("unload", () => {
    clearTimeout(first);
    Services.obs.removeObserver(wake, "wake_notification");
  }, { once: true });

  // Only on start-up and wake, never while in use, so a tab never vanishes mid-session.
  SessionStore.promiseAllWindowsRestored.then(() => {
    soon(10e3);
  });

  window.zenAutoArchive = { sweep, file: FILE }; // for the browser console and the tests
})();
