// Zen Shorts Scroll: puts ShortsScroll.sys.mjs into every YouTube page. Registered once for the whole browser.
try {
    const actor = "chrome://sine/content/zen-shorts-scroll/ShortsScroll.sys.mjs";
    ChromeUtils.registerWindowActor("ZenShortsScroll", {
        parent: { esModuleURI: actor },
        // The browser side accepts no requests from pages, so page processes may hold this actor.
        safeForUntrustedWebProcess: true,
        child: { esModuleURI: actor, events: { timeupdate: { capture: true } } },
        matches: ["https://www.youtube.com/*"],
        messageManagerGroups: ["browsers"],
    });
} catch (e) {
    if (e.name !== "NotSupportedError") console.error(e); // NotSupportedError: an earlier window registered it
}
