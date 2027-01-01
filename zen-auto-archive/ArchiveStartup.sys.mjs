// Zen Auto Archive, shared part. Sine loads it once, before the session is restored, so it can hide old
// tabs in the same step that creates them: they are never seen. Hiding closes nothing. auto-archive.uc.js
// then archives them and shows again any it had to keep.
const HOUR = 3600e3;

// ---- The rules, with no browser objects in them (see test.js). -----------------------------------
// `tabs` are plain descriptions. Tabs in one split share a `split` id and are treated as one: used
// as recently as the most recent of them, and left alone if any one must be.
export const decide = (tabs, now, { maxAge, installedAt, archive = true, reset = true }) => {
  const groups = new Map();
  for (const t of tabs) {
    const key = t.split ?? t;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  const out = { archive: [], reset: [] };
  for (const group of groups.values()) {
    if (group.some(t => t.busy)) continue;
    // Never older than the day the mod was installed, so existing tabs get the full time first.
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
// `tabs` without those `isOut` picks, nor the rest of their splits: half a split is never closed.
export const dropWithSplit = (tabs, isOut) => {
  const out = new Set(tabs.filter(isOut).map(t => t.split ?? t));
  return tabs.filter(t => !out.has(t.split ?? t));
};
// The setting is text: a number of hours, or "never".
export const hoursFrom = text => {
  if (text === "never") return Infinity;
  const n = parseFloat(text);
  return n > 0 ? n : 12;
};
// When every existing tab's time started. It starts over after a week without the mod running, so
// switching it back on later does not archive everything at once.
// shortcut: a week with Zen closed looks the same and also starts over; fine, it only delays.
export const installTime = (installed, lastRun, now) =>
  !installed || (lastRun && now - lastRun > 168 * HOUR) ? now : installed;

// ---- Reading Zen ---------------------------------------------------------------------------------
const time = name => Number(Services.prefs.getStringPref("zaa." + name, "")) || 0;
export const settings = now => ({
  // Hours may be typed as text in about:config (for example "0.5").
  maxAge: hoursFrom(Services.prefs.getStringPref("zaa.hours", "12")) * HOUR,
  installedAt: installTime(time("installed-at"), time("last-run"), now),
  archive: Services.prefs.getBoolPref("zaa.archive", true),
});
export const windows = () =>
  [...Services.wm.getEnumerator("navigator:browser")].filter(
    w => !w.closed && w.gZenWorkspaces && w.gBrowser && !w.gZenWorkspaces.privateWindowOrDisabled && w.toolbar?.visible !== false
  );
const FLAGS = ["multiselected", "zen-empty-tab", "zen-glance-tab", "glance-id", "zen-live-folder-item-id",
  "customizemode", "undiscardable", "soundplaying", "muted", "pictureinpicture"];
// What is read the same way at start-up and later. With window sync, `copies` are one tab in each window.
export const describe = copies => {
  const group = copies[0].group?.hasAttribute("split-view-group") ? copies[0].group : null;
  return {
    pinned: copies[0].pinned,
    split: group?.id || group, // synced windows hold their own element for one group
    // An unknown last-used time counts from the install date (see decide), so the tab still ages.
    lastUsed: Math.max(...copies.map(t => (Number.isFinite(t.lastAccessed) ? t.lastAccessed : 0))),
    busy: copies.some(t => t.selected || t.closing || FLAGS.some(a => t.hasAttribute(a))),
  };
};

// ---- Hiding old tabs at start-up -----------------------------------------------------------------
const STALE = "zaa-stale";
let finished = false; // after the first sweep, tabs are archived on time and nothing needs hiding

// Shows every tab still hidden. Called after the first sweep, or by the timer below if none comes.
export const reveal = () => {
  finished = true;
  for (const win of Services.wm.getEnumerator("navigator:browser")) {
    for (const tab of win.document.querySelectorAll(`[${STALE}]`)) tab.removeAttribute(STALE);
  }
};

const hideOld = win => {
  if (finished) return;
  const now = Date.now();
  const byId = new Map();
  for (const w of windows()) {
    // Not allStoredTabs: Zen caches that list, and it is still incomplete here.
    for (const tab of w.document.querySelectorAll("tab.tabbrowser-tab")) {
      const key = tab.id || tab;
      if (!byId.has(key)) byId.set(key, []);
      byId.get(key).push(tab);
    }
  }
  const items = [...byId.values()].map(copies => {
    const item = { ...describe(copies), copies };
    item.busy ||= copies.some(t => t.linkedPanel); // a loaded page may hold a draft: the sweep asks it
    return item;
  });
  const old = decide(items, now, { ...settings(now), reset: false }).archive;
  if (!old.length) return;
  for (const { copies } of old) for (const tab of copies) tab.setAttribute(STALE, "true");
  win.setTimeout(reveal, 60e3); // if the sweep never runs, no tab stays hidden
};

const watched = new WeakSet();
const watch = win => {
  if (watched.has(win.document)) return; // found open already, and then announced as well
  watched.add(win.document);
  // A user sheet: Zen's own "display: flex !important" on tabs beats an author sheet.
  const sheet = `tab[${STALE}]:not([selected]), tab-group[split-view-group]:has(tab[${STALE}]):not(:has(tab:not([${STALE}]))) { display: none !important; }`;
  win.windowUtils.loadSheetUsingURIString("data:text/css," + encodeURIComponent(sheet), win.windowUtils.USER_SHEET);
  // Fires just before the tabs are created, all in one task: a microtask runs after them, before any paint.
  win.addEventListener("SSWindowRestoring", () => win.queueMicrotask(() => hideOld(win)));
  win.addEventListener("SSWindowRestored", () => hideOld(win)); // for a window restored before we listened
};

if (globalThis.Services) {
  Services.obs.addObserver(watch, "browser-window-before-show");
  for (const win of Services.wm.getEnumerator("navigator:browser")) {
    try {
      watch(win);
      if (win.gBrowserInit?.delayedStartupFinished) hideOld(win);
    } catch (err) {
      console.error("[zen-auto-archive]", err); // archiving must still load
    }
  }
}
