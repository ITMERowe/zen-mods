// Zen Auto Archive, following Arc's rules. In every space:
//  - a normal tab not opened for more than 12 hours is archived (saved to a file, then closed), checked
//    every minute and also on start-up and after sleep;
//  - on start-up and after sleep only, a pinned tab or Essential that old is unloaded and sent back to its
//    pinned page.
// "Opened" is Firefox's own last-accessed time, which survives restarts. Anything that might lose work
// (typed form text, sound even when muted, picture-in-picture, capture or a call) is left alone.
(() => {
  "use strict";
  // Sine can run this before the window is ready, or twice. Two sweeps at once would overwrite the archive file.
  if (document.readyState !== "complete" || window.zenAutoArchive) return;
  const BASE = "chrome://sine/content/zen-auto-archive/";
  // The rules, and the hiding of old tabs at start-up.
  const { decide, dropWithSplit, installTime, settings, windows, describe: describeTab, reveal } =
    ChromeUtils.importESModule(BASE + "ArchiveStartup.sys.mjs");

  const fail = (...args) => console.error("[zen-auto-archive]", ...args);
  const time = (name, fallback) => Number(Services.prefs.getStringPref("zaa." + name, "")) || fallback;
  const setTime = (name, value) => Services.prefs.setStringPref("zaa." + name, String(value));
  setTime("installed-at", installTime(time("installed-at", 0), time("last-run", 0), Date.now()));
  setTime("last-run", Date.now());

  // Rich-text drafts (mail, chat) are not in Firefox's saved form data, so the page is asked.
  const ACTOR = "ZenAutoArchive";
  try {
    ChromeUtils.registerWindowActor(ACTOR, {
      parent: { esModuleURI: BASE + "DraftParent.sys.mjs" },
      child: { esModuleURI: BASE + "DraftChild.sys.mjs" },
      // Without this, Zen allows no actor in web pages. Safe: the browser side takes no requests.
      safeForUntrustedWebProcess: true,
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
      // A hung page never answers: treat it as holding a draft, or archiving stops for the session.
      const timeout = new Promise(r => setTimeout(r, 2000, true));
      if (actor && (await Promise.race([actor.sendQuery("HasDraft"), timeout]))) return true;
    }
    return false;
  };

  const FILE = PathUtils.join(PathUtils.profileDir, "zen-auto-archive.json");
  const KEEP = 500; // archived tabs remembered in the file

  // ---- Reading Zen -------------------------------------------------------------------------------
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

  const describe = copies => {
    const real = copies.find(c => c.tab._zenContentsVisible && c.tab.linkedPanel) || copies.find(c => c.tab.linkedPanel) || copies[0];
    const { tab, win } = real;
    // "Leave page?" guards are ignored: sites like GitHub set them on every page. Typed text is checked below.
    const info = describeTab([tab, ...copies.map(c => c.tab)]);
    info.busy ||= copies.some(({ tab: t }) => t.linkedPanel && t.linkedBrowser?._sharingState?.webRTC);
    const pinnedUrl = tab._zenPinnedInitialState?.entry?.url || "";
    const loaded = !!tab.linkedPanel;
    const currentUrl = loaded ? tab.linkedBrowser.currentURI.spec : win.SessionStore.getLazyTabValue(tab, "url") || tab.linkedBrowser?.currentURI?.spec;
    return {
      ...info, copies, win, tab, state: null, pinnedUrl,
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

  // Takes a whole split apart before its tabs are closed. Closing them one at a time would make Zen lay
  // out the panes that are left.
  const unsplit = ({ copies }) => {
    for (const { win, tab } of copies) {
      try {
        const splitter = win.gZenViewSplitter;
        const index = splitter._data.findIndex(g => g.tabs.includes(tab));
        if (index >= 0) splitter.removeGroup(index);
      } catch (err) {
        fail("could not take a split apart", err); // Zen still removes each tab from it on close
      }
    }
  };

  const archiveTabs = async items => {
    if (!items.length) return;
    // Never close more than the file holds; the rest go next minute.
    items = dropWithSplit(items, (_, i) => i >= KEEP);
    const now = Date.now();
    const saved = items.map(i => ({
      closedAt: new Date(now).toISOString(), title: i.title, url: i.url,
      space: i.tab.getAttribute("zen-workspace-id") || "", state: i.state,
    }));
    // Written first: if saving fails, nothing is closed.
    const older = await readArchive();
    const write = list => IOUtils.writeJSON(FILE, [...list, ...older].slice(0, KEEP), { tmpPath: FILE + ".tmp" });
    await write(saved);
    // A tab may have been opened while the file was being written: then it, and the split it is in, stay
    // open and off the list.
    const closing = new Set(dropWithSplit(items, i => {
      const now = describeTab(i.copies.map(c => c.tab)); // used or started playing since it was planned
      return now.busy || now.lastUsed !== i.lastUsed;
    }));
    for (const item of closing) if (item.split) unsplit(item);
    const kept = new Set();
    for (const [i, item] of items.entries()) {
      try {
        if (!closing.has(item)) {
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
    if (!items.some(i => i.copies.length > 1)) return;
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
      const options = settings(now);
      options.reset = reset && Services.prefs.getBoolPref("zaa.reset-pinned", true);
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
      reveal(); // tabs hidden at start-up that had to be kept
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
    soon(0); // at once: the old tabs are already hidden
    every = setInterval(tick, 60e3);
  });

  window.zenAutoArchive = { sweep, file: FILE }; // for the browser console and the tests
})();
