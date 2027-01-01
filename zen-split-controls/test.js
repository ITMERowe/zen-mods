// Self-check for which pinned tabs are converted when a split is made. Run: node test.js
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const source = fs.readFileSync(path.join(__dirname, "split-menu.uc.js"), "utf8");
new Function(source); // the whole script parses
const from = source.indexOf("  const live = t =>");
const to = source.indexOf("  // Runs before Zen's own listener");
assert(from > 0 && to > from);

const run = groups => {
  const splitter = { _data: groups.map(tabs => ({ tabs })), canSplit: true, MAX_TABS: 4, splitTabs: tabs => tabs };
  const gBrowser = {
    tabContainer: {}, addTrustedTab: () => tab(), pinTab: t => (t.pinned = true), unpinTab: t => (t.pinned = false),
    moveTabBefore() {}, setIcon() {}, _setTabLabel() {}, getIcon: () => "",
  };
  new Function("gZenViewSplitter", "gBrowser", "fail", "setTimeout", source.slice(from, to) + "patchSplit();")(
    splitter, gBrowser, err => { throw err; }, () => {});
  return splitter;
};
const tab = (pinned = false, attrs = []) => ({
  pinned, splitView: false, label: "", linkedBrowser: { currentURI: { spec: "https://a.test/" } },
  hasAttribute: k => attrs.includes(k), getAttribute: () => "", setAttribute() {}, addEventListener() {},
  style: { getPropertyValue: () => "", setProperty() {} },
});
const empty = () => tab(false, ["zen-empty-tab"]);
const inSplit = (...tabs) => tabs.map(t => Object.assign(t, { splitView: true }));

let [a, b, c] = [tab(true), tab(), tab()];
run([]).splitTabs([a, b]);
assert(!a.pinned, "a new split takes the live pinned tab as a normal one");

a = tab(true);
run([]).splitTabs([a, b], "grid", -1);
assert(a.pinned, "a split Zen copies from elsewhere is left alone");

a = tab(true);
run([inSplit(a, empty())]).splitTabs([a, b]);
assert(!a.pinned, "the picker's temporary split does not count");

[a, b, c] = [tab(true), tab(true), tab(true)];
run([inSplit(a, b, empty())]).splitTabs([a, c]);
assert(a.pinned && b.pinned && c.pinned, "a pinned split keeps its tabs, and takes a pinned one as it is");

[a, b, c] = [tab(), tab(), tab(true)];
run([inSplit(a, b, empty())]).splitTabs([a, c]);
assert(!c.pinned, "a pinned tab joins a normal split as a normal tab");
console.log("ok");
