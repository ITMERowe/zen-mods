// Loads ball-frame.js into YouTube pages, and into no other site.
(() => {
  const FRAME = "chrome://sine/content/zen-sponsorblock-bonus/ball-frame.js";
  const YOUTUBE = /(^|\.)(youtube\.com|youtube-nocookie\.com)$/;

  const inject = browser => {
    try {
      const uri = browser.currentURI;
      if (uri?.scheme === "https" && YOUTUBE.test(uri.host)) browser.messageManager.loadFrameScript(FRAME, false);
    } catch (err) {
      console.error("[sponsorblock-bonus]", err);
    }
  };

  // The frame script ignores a document it has already set up, so injecting again is harmless.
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
