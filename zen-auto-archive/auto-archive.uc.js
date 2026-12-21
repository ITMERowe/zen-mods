// Zen Auto Archive, following Arc's rules. In every space:
//  - a normal tab not opened for more than 12 hours is archived (saved to a file, then closed), checked
//    every minute and also on start-up and after sleep;
//  - on start-up and after sleep only, a pinned tab or Essential that old is unloaded and sent back to its
//    pinned page.
// "Opened" is Firefox's own last-accessed time, which survives restarts. Anything that might lose work
// (typed form text, sound even when muted, picture-in-picture, capture or a call) is left alone.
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
      if (!(now - used > maxAge)) continue; // strictly longer, as in Arc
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
  // The setting is text: a number of hours, or "never".
  const hoursFrom = text => {
    if (text === "never") return Infinity;
    const n = parseFloat(text);
    return n > 0 ? n : 12;
  };
  // When every existing tab's time started. It starts over after a week without the mod running, so
  // switching it back on later does not archive everything at once.
  // shortcut: a week with Zen closed looks the same and also starts over; fine, it only delays.
  const installTime = (installed, lastRun, now) =>
    !installed || (lastRun && now - lastRun > 168 * HOUR) ? now : installed;
  if (typeof module !== "undefined") {
    module.exports = { decide, hoursFrom, installTime };
    return;
  }

  const fail = (...args) => console.error("[zen-auto-archive]", ...args);
  const pref = {
    bool: (name, fallback) => Services.prefs.getBoolPref("zaa." + name, fallback),
    // Hours may be typed as text in about:config (for example "0.5").
    hours: () => hoursFrom(Services.prefs.getStringPref("zaa.hours", "12")),
  };
  const time = (name, fallback) => Number(Services.prefs.getStringPref("zaa." + name, "")) || fallback;
  const setTime = (name, value) => Services.prefs.setStringPref("zaa." + name, String(value));
  setTime("installed-at", installTime(time("installed-at", 0), time("last-run", 0), Date.now()));
  setTime("last-run", Date.now());

  // Rich-text drafts (mail, chat) are not in Firefox's saved form data, so the page is asked.
  const ACTOR = "ZenAutoArchive";
  const BASE = "chrome://sine/content/zen-auto-archive/";
  try {
    ChromeUtils.registerWindowActor(ACTOR, {
      parent: { esModuleURI: BASE + "DraftParent.sys.mjs" },
      child: { esModuleURI: BASE + "DraftChild.sys.mjs" },
      allFrames: true,
      matches: ["http://*/*", "https://*/*"],
      messageManagerGroups: ["browsers"],
    });
  } catch (err) {
    if (err.name !== "NotSupportedError") fail(err);
  }
  const hasDraft = async tab => {
    if (!tab.linkedPanel) return false; // unloaded: there is no page to hold a draft
    for (const context of tab.linkedBrowser.browsingContext?.getAllBrowsingContextsInSubtree() ?? []) {
      let actor;
      try {
        actor = context.currentWindowGlobal?.getActor(ACTOR);
      } catch {
        continue; // not a web page
      }
      if (actor && (await actor.sendQuery("HasDraft"))) return true;
    }
    return false;
  };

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
    "customizemode", "undiscardable", "soundplaying", "muted", "pictureinpicture"];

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
      split: group?.id || group, // synced windows hold their own element for one group
      // An unknown last-used time counts from the install date (see decide), so the tab still ages.
      lastUsed: Math.max(...copies.map(c => (Number.isFinite(c.tab.lastAccessed) ? c.tab.lastAccessed : 0))),
      atPinnedUrlUnloaded: !loaded && currentUrl === pinnedUrl,
      url: currentUrl || "",
      title: tab.label,
    };
  };

  // Reading a tab's full session state is slow, so it is done only for tabs about to be archived or reset.
  const readState = async item => {
    try {
      item.state = item.win.SessionStore.getTabState(item.tab);
      const data = JSON.parse(item.state);
      // Text typed into a page and not yet sent would be lost.
      if (data.formdata && Object.keys(data.formdata).length) item.busy = true;
      else if (await hasDraft(item.tab)) item.busy = true;
    } catch (err) {
      item.busy = true; // when in doubt, leave it
    }
  };

  // ---- Acting ------------------------------------------------------------------------------------
  const readArchive = async () => {
    try {
      const list = await IOUtils.readJSON(FILE);
      if (Array.isArray(list)) return list;
      throw new DOMException("not a list", "DataError"); // set aside below, never overwritten
    } catch (err) {
      if (err.name === "NotFoundError") return [];
      // Broken JSON: set the file aside, so archiving carries on and nothing in it is lost.
      if (["SyntaxError", "DataError", "NotReadableError"].includes(err.name)) {
        await IOUtils.move(FILE, `${FILE}.corrupt-${Date.now()}`);
        fail("archive file was unreadable and has been set aside", err);
        return [];
      }
      throw err; // an unreadable file must not be overwritten
    }
  };

  const archiveTabs = async items => {
    if (!items.length) return;
    items = items.slice(0, KEEP); // never close more than the file holds; the rest go next minute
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
  const sweep = async ({ reset = true } = {}) => {
    if (running) return null;
    running = true;
    try {
      const items = (await allTabs()).map(describe);
      const now = Date.now();
      const options = {
        maxAge: pref.hours() * HOUR,
        installedAt: time("installed-at", now),
        archive: pref.bool("archive", true),
        reset: reset && pref.bool("reset-pinned", true),
      };
      let plan = decide(items, now, options);
      const candidates = [...plan.archive, ...plan.reset];
      await Promise.all(candidates.map(readState));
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
  // Pinned tabs are reset only on start-up and wake, so the flag waits out a sweep already running.
  let resetDue = false;
  const tick = async () => {
    if (running) return;
    const reset = resetDue;
    resetDue = false;
    if (windows()[0] !== window) return;
    setTime("last-run", Date.now());
    await sweep({ reset });
  };
  let first = null;
  let every = null;
  const soon = delay => {
    resetDue = true;
    clearTimeout(first);
    first = setTimeout(tick, delay);
  };
  const wake = { observe: () => soon(0) }; // right on wake
  Services.obs.addObserver(wake, "wake_notification");
  window.addEventListener("unload", () => {
    clearTimeout(first);
    clearInterval(every);
    Services.obs.removeObserver(wake, "wake_notification");
  }, { once: true });

  // shortcut: Arc's timer interval is unknown, one minute is our own choice.
  SessionStore.promiseAllWindowsRestored.then(() => {
    soon(10e3);
    every = setInterval(tick, 60e3);
  });

  window.zenAutoArchive = { sweep, file: FILE }; // for the browser console and the tests
})();
