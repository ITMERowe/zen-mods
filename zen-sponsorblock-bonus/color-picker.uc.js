// Adds the colour picker (picker-frame.js) to SponsorBlock's settings page, and to no other page.
(() => {
  // Sine can run this before the window is ready, and then runs it again once it is.
  if (document.readyState !== "complete") return;
  const ADDON = "sponsorBlocker@ajay.app";
  const FRAME = "chrome://sine/content/zen-sponsorblock-bonus/picker-frame.js";

  const isSettingsPage = uri => {
    if (uri?.scheme !== "moz-extension" || !uri.filePath.endsWith("/options/options.html")) return false;
    // The host must be SponsorBlock's own, so another extension's options page is never touched.
    const policy = WebExtensionPolicy.getByID(ADDON);
    return !!policy && uri.host === policy.mozExtensionHostname;
  };

  const inject = browser => {
    try {
      if (isSettingsPage(browser.currentURI)) browser.messageManager.loadFrameScript(FRAME, false);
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
  };
  gBrowser.addTabsProgressListener(listener);
  for (const browser of gBrowser.browsers) inject(browser);
  window.addEventListener("unload", () => gBrowser.removeTabsProgressListener(listener), { once: true });
})();
