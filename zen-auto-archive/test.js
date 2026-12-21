// Self-check for the rules about which tabs are archived or reset. Run: node test.js
const assert = require("assert");
const { decide, hoursFrom, installTime } = require("./auto-archive.uc.js");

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

import("./DraftChild.sys.mjs").then(({ hasDraft }) => {
  const page = (...texts) => ({ querySelectorAll: () => texts.map(textContent => ({ textContent })) });
  assert.strictEqual(hasDraft(page(" ")), false);
  assert.strictEqual(hasDraft(page("", "hi")), true);
  console.log("ok");
});
