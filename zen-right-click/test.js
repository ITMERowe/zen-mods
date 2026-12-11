// Self-check for the ordering and separator logic, on a fake menu. Run: node test.js
const fs = require("fs");
const path = require("path");
const assert = require("assert");

class El {
  constructor(localName, id = "") {
    Object.assign(this, { localName, id, className: "", hidden: false, attrs: {}, children: [], on: {}, parent: null });
  }
  get isConnected() { return !!this.parent; }
  closest(name) { return this.localName === name ? this : this.parent?.closest(name) ?? null; }
  setAttribute(k, v) { this.attrs[k] = v; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  toggleAttribute(k, on) { on ? (this.attrs[k] = "") : delete this.attrs[k]; }
  addEventListener(type, fn) { this.on[type] = fn; }
  remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = null; }
  take(nodes) { for (const n of nodes) { if (n.parent) n.remove(); n.parent = this; } return nodes; }
  append(...n) { this.children.push(...this.take(n)); }
  prepend(...n) { this.children.unshift(...this.take(n)); }
  querySelectorAll(selector) { if (selector === "menu, menuitem") return this.children; return this.children.filter(c => c.className === "zarc-sep"); }
  querySelector() { return this.workspaces ? {} : null; }
}

const menu = new El("menupopup", "tabContextMenu");
let animated = 0;
menu.shadowRoot = { querySelector: () => ({ animate: () => animated++ }) };
global.matchMedia = () => ({ matches: false });
const ids = ["context_openANewTab", "", "context_reloadTab", "context_pinTab", "context_duplicateTab",
  "context_moveTabOptions", "context_closeTab", "context_closeTabOptions", "ext-menuitem-1"];
for (const id of ids) menu.append(new El(id ? "menuitem" : "menuseparator", id));
const popupSet = new El("popupset", "mainPopupSet");
const find = id => (id === popupSet.id ? popupSet : id === menu.id ? menu : menu.children.find(c => c.id === id) || null);
const cssHidden = ["context_openANewTab", "context_reloadTab", "context_pinTab", "context_closeTabOptions"];

global.document = { getElementById: find, createXULElement: name => new El(name) };
global.getComputedStyle = el => ({ display: cssHidden.includes(el.id) ? "none" : "flex" });
global.MutationObserver = class { observe() {} };
global.Services = { prefs: { getBoolPref: () => false } };
global.TabContextMenu = { contextTabs: [new El("tab")], contextTab: new El("tab") };
eval(fs.readFileSync(path.join(__dirname, "tab-menu.uc.js"), "utf8"));
find("context_moveTabOptions").workspaces = true;

const visible = () => menu.children
  .filter(c => !c.hidden && !cssHidden.includes(c.id) && !(c.localName === "menuseparator" && c.className !== "zarc-sep"))
  .map(c => (c.className === "zarc-sep" ? "|" : c.id))
  .join(" ");
const want = "zarc-header zarc-copy-link | context_duplicateTab context_moveTabOptions | context_closeTab ext-menuitem-1";

for (let open = 0; open < 2; open++) {
  menu.on.popupshowing({ target: menu });
  popupSet.on.popupshowing({ target: menu });
  assert.strictEqual(visible(), want);
}
assert.strictEqual(animated, 2, "drop-down starts on every open");

// "Close Tab" shows only for a loaded pinned tab, and asks Zen to reset and unload it.
const closeItem = find("zarc-close-pinned");
assert(closeItem.hidden, "no Close Tab on a normal tab");
const pinned = new El("tab");
Object.assign(pinned, { pinned: true, linkedPanel: "panel-1" });
global.TabContextMenu = { contextTabs: [pinned], contextTab: pinned };
menu.on.popupshowing({ target: menu });
assert(!closeItem.hidden && visible().includes("zarc-close-pinned"), "Close Tab on a loaded pinned tab");
let asked;
global.gZenPinnedTabManager = { onCloseTabShortcut: async (e, tabs, options) => (asked = [tabs, options.behavior]) };
closeItem.on.command({});
assert.deepStrictEqual(asked, [[pinned], "reset-unload-switch"]);
pinned.setAttribute("pending", "true");
menu.on.popupshowing({ target: menu });
assert(closeItem.hidden, "no Close Tab once unloaded");
global.TabContextMenu = { contextTabs: [new El("tab")], contextTab: new El("tab") };
menu.on.popupshowing({ target: menu });
const sub = new El("menupopup");
sub.parentElement = new El("menu");
popupSet.on.popupshowing({ target: sub });
popupSet.on.popupshowing({ target: menu, defaultPrevented: true });
assert.strictEqual(animated, 2, "submenus and cancelled menus do not drop");
assert.strictEqual(find("context_moveTabOptions").attrs.label, "Move to");
assert.strictEqual(find("context_closeTab").attrs.label, "Archive Tab");
assert.strictEqual(menu.children.filter(c => c.id === "zarc-copy-link").length, 1);

// Trimming: a text-field menu keeps only listed rows and never doubles or dangles a separator.
const page = new El("menupopup", "contentAreaContextMenu");
for (const id of ["context-undo", "", "context-cut", "context-delete", "", "context-translate-selection", "", "spell-x", "", "context-inspect", ""])
  page.append(new El(id ? "menuitem" : "menuseparator", id));
for (const el of page.children) el.classList = { contains: c => el.id === "spell-x" && c === "spell-suggestion" };
page.shadowRoot = menu.shadowRoot;
popupSet.on.popupshowing({ target: page });
assert.strictEqual(
  page.children.filter(c => !("zarc-off" in c.attrs)).map(c => c.id || "|").join(" "),
  "context-undo | context-cut | spell-x | context-inspect");

page.children[0].setAttribute("accesskey", "Q");
page.children[0].setAttribute("acceltext", "Q");
popupSet.on.popupshowing({ target: page });
assert(!page.children[0].hasAttribute("accesskey") && !page.children[0].hasAttribute("acceltext"), "no key hints");

for (const f of ["theme.json", "preferences.json"]) JSON.parse(fs.readFileSync(path.join(__dirname, f), "utf8"));
const css = fs.readFileSync(path.join(__dirname, "chrome.css"), "utf8");
assert.strictEqual(css.split("{").length, css.split("}").length);
// Every preference is read by the CSS or the script.
const js = fs.readFileSync(path.join(__dirname, "tab-menu.uc.js"), "utf8");
for (const { property } of require("./preferences.json").filter(p => p.type !== "separator")) assert(css.includes(`-moz-pref("${property}")`) || js.includes(`"${property}"`), property);
console.log("ok");
