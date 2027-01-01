// Self-check for the rules about which tabs are archived or reset. Run: node test.js
const assert = require("assert");

import("./ArchiveStartup.sys.mjs").then(({ decide, dropWithSplit, describe, hoursFrom, installTime }) => {
const H = 3600e3;
const now = 1000 * H;
const opts = { maxAge: 12 * H, installedAt: 0 };
const tab = (name, hoursAgo, extra = {}) => ({ name, lastUsed: now - hoursAgo * H, pinned: false, busy: false, ...extra });
const names = list => list.map(t => t.name).join(" ");

let r = decide([tab("old", 13), tab("edge", 12), tab("recent", 11.9), tab("busy", 99, { busy: true })], now, opts);
assert.strictEqual(names(r.archive), "old", "exactly 12 hours is not yet old enough");
assert.strictEqual(r.reset.length, 0);

r = decide([
  tab("pin", 20, { pinned: true, pinnedUrl: "https://a/" }),
  tab("fresh-pin", 1, { pinned: true, pinnedUrl: "https://a/" }),
  tab("done-already", 20, { pinned: true, pinnedUrl: "https://a/", atPinnedUrlUnloaded: true }),
  tab("no-pinned-url", 20, { pinned: true, pinnedUrl: "" }),
], now, opts);
assert.strictEqual(names(r.reset), "pin");
assert.strictEqual(r.archive.length, 0, "a pinned tab is never closed");

// A split counts as one: used as recently as its newest tab, and blocked by any busy one.
r = decide([tab("s1", 30, { split: "x" }), tab("s2", 1, { split: "x" }), tab("t1", 30, { split: "y" }), tab("t2", 30, { split: "y", busy: true }), tab("u1", 30, { split: "z" }), tab("u2", 15, { split: "z" })], now, opts);
assert.strictEqual(names(r.archive), "u1 u2");

// A split is never half closed.
const some = [tab("a", 30), tab("b", 30, { split: "x" }), tab("c", 30, { split: "x" }), tab("d", 30, { split: null })];
assert.strictEqual(names(dropWithSplit(some, t => t.name === "c")), "a d", "an opened pane keeps its whole split");
assert.strictEqual(names(dropWithSplit(some, (_, i) => i >= 2)), "a", "the file limit does not cut a split");
assert.strictEqual(names(dropWithSplit(some, () => false)), "a b c d");

// Reading tabs: the newest copy counts, an unknown time is 0, and a split is known by its group.
const fake = (lastAccessed, extra = {}, flags = []) => ({ lastAccessed, pinned: false, hasAttribute: a => flags.includes(a), ...extra });
const split = { id: "g", hasAttribute: a => a === "split-view-group" };
assert.deepStrictEqual(describe([fake(5, { group: split }), fake(9)]), { pinned: false, split: "g", lastUsed: 9, busy: false });
assert.strictEqual(describe([fake(undefined, { group: { id: "folder", hasAttribute: () => false } })]).split, null, "a folder is not a split");
assert.strictEqual(describe([fake(undefined)]).lastUsed, 0);
assert.ok(describe([fake(1), fake(1, { selected: true })]).busy);
assert.ok(describe([fake(1, {}, ["muted"])]).busy);

// A new install gives every existing tab a full 12 hours.
r = decide([tab("ancient", 500)], now, { ...opts, installedAt: now - 11 * H });
assert.strictEqual(r.archive.length, 0);

r = decide([tab("old", 13), tab("pin", 13, { pinned: true, pinnedUrl: "https://a/" })], now, { ...opts, archive: false, reset: false });
assert.strictEqual(r.archive.length + r.reset.length, 0, "both can be switched off");

assert.strictEqual(hoursFrom("24"), 24);
assert.strictEqual(hoursFrom("junk"), 12);
r = decide([tab("old", 9999)], now * 100, { ...opts, maxAge: hoursFrom("never") * H });
assert.strictEqual(r.archive.length, 0, "never means never");

const DAY = 24 * H;
assert.strictEqual(installTime(0, 0, now), now, "first install starts now");
assert.strictEqual(installTime(1, now - DAY, now), 1, "a day closed keeps the date");
assert.strictEqual(installTime(1, now - 8 * DAY, now), now, "a week without running starts over");

// Start-up: old tabs are hidden in the step that restores them, and shown again by reveal().
const day = Date.now() - 24 * H;
const made = (id, extra = {}) => {
  const attrs = new Map();
  return { id, lastAccessed: day, pinned: false, hasAttribute: a => attrs.has(a), setAttribute: (a, v) => attrs.set(a, v), removeAttribute: a => attrs.delete(a), ...extra };
};
const group = { id: "s", hasAttribute: () => true };
const group2 = { id: "s2", hasAttribute: () => true };
const made1 = [made("old"), made("pinned", { pinned: true }), made("open", { selected: true }), made("loaded", { linkedPanel: "p" }), made("new", { lastAccessed: Date.now() }),
  made("pane1", { group }), made("pane2", { group }), made("pane3", { group: group2 }), made("pane4", { group: group2, selected: true })];
const hidden = () => made1.filter(t => t.hasAttribute("zaa-stale")).map(t => t.id).join(" ");
const on = {};
const win = {
  gBrowser: {}, gZenWorkspaces: {}, setTimeout() {}, queueMicrotask: f => f(), windowUtils: { loadSheetUsingURIString() {} },
  addEventListener: (type, f) => { on[type] = f; },
  document: { querySelectorAll: s => made1.filter(t => s === "tab.tabbrowser-tab" || t.hasAttribute("zaa-stale")) },
};
globalThis.Services = {
  prefs: { getStringPref: (name, d) => ({ "zaa.installed-at": "1", "zaa.last-run": String(day) })[name] ?? d, getBoolPref: (_, d) => d },
  obs: { addObserver() {} },
  wm: { getEnumerator: () => [win] },
};
return import("./ArchiveStartup.sys.mjs?startup").then(startup => {
  on.SSWindowRestoring();
  assert.strictEqual(hidden(), "old pane1 pane2", "a split is hidden only as a whole");
  startup.reveal();
  assert.strictEqual(hidden(), "");
  on.SSWindowRestored();
  assert.strictEqual(hidden(), "", "nothing is hidden after the first sweep");
  return import("./DraftChild.sys.mjs");
});
}).then(({ hasDraft }) => {
  const page = (...texts) => ({ querySelectorAll: () => texts.map(textContent => ({ textContent })) });
  assert.strictEqual(hasDraft(page(" ")), false);
  assert.strictEqual(hasDraft(page("", "hi")), true);
  console.log("ok");
});
