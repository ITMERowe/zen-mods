// Zen X Scroll: puts XScroll.sys.mjs into every x.com page. Registered once for the whole browser.
try {
    const actor = "chrome://sine/content/zen-x-scroll/XScroll.sys.mjs";
    ChromeUtils.registerWindowActor("ZenXScroll", {
        parent: { esModuleURI: actor },
        // The browser side accepts no requests from pages, so page processes may hold this actor.
        safeForUntrustedWebProcess: true,
        child: { esModuleURI: actor, events: { DOMContentLoaded: {} } },
        matches: ["https://x.com/*", "https://twitter.com/*"],
        messageManagerGroups: ["browsers"],
    });
} catch (e) {
    if (e.name !== "NotSupportedError") console.error(e); // NotSupportedError: an earlier window registered it
}
