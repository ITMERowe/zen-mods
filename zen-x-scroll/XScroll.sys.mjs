// Zen X Scroll. One child per x.com page: when the page has loaded, it runs x-scroll.user.js (the same file
// as the userscript) as the page itself: the page's principal, no Xrays.

export class ZenXScrollChild extends JSWindowActorChild {
  handleEvent() {
    const win = this.contentWindow;
    if (!win) return;
    const sandbox = Cu.Sandbox(win, { sandboxPrototype: win, wantXrays: false, sameZoneAs: win });
    Services.scriptloader.loadSubScript("chrome://sine/content/zen-x-scroll/x-scroll.user.js", sandbox);
  }
}

// The browser side takes no requests from pages.
export class ZenXScrollParent extends JSWindowActorParent {
  receiveMessage() {
    return null;
  }
}
