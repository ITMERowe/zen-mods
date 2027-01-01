// Loads ball-frame.js into YouTube pages, and into no other site.
(() => {
  // Sine can run this before the window is ready, and then runs it again once it is.
  if (document.readyState !== "complete") return;
  const FRAME = "chrome://sine/content/zen-sponsorblock-bonus/ball-frame.js";
  const YOUTUBE = /(^|\.)(youtube\.com|youtube-nocookie\.com)$/;

  // One script per page process: the frame loader changes when the tab switches process, which drops the script.
  const loaded = new WeakSet();
  const inject = browser => {
    try {
      const uri = browser.currentURI;
      const loader = browser.frameLoader;
      if (uri?.scheme !== "https" || !YOUTUBE.test(uri.host) || !loader || loaded.has(loader)) return;
      loaded.add(loader);
      browser.messageManager.loadFrameScript(FRAME, false);
    } catch (err) {
      console.error("[sponsorblock-bonus]", err);
    }
  };

  const listener = {
    onStateChange(browser, webProgress, request, flags) {
      const done = Ci.nsIWebProgressListener.STATE_STOP | Ci.nsIWebProgressListener.STATE_IS_WINDOW;
      if (webProgress.isTopLevel && (flags & done) === done) inject(browser);
    },
    onLocationChange(browser, webProgress) {
      if (webProgress.isTopLevel) inject(browser);
    },
  };
  gBrowser.addTabsProgressListener(listener);
  for (const browser of gBrowser.browsers) inject(browser);
  window.addEventListener("unload", () => gBrowser.removeTabsProgressListener(listener), { once: true });
})();
