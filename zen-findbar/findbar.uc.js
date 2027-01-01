// Arc Find Bar: shows "1/28" or "NOT FOUND" inside the bar, as Arc does.
// Relies on Firefox's findbar internals (onMatchesCountResult, _updateStatusUI, _foundMatches). Zen 1.24.3b.
(() => {
  // Sine can run this before the window is ready, and then runs it again once it is.
  if (document.readyState !== "complete") return;
  const patch = bar => {
    const count = bar?._foundMatches;
    const field = bar?._findField;
    if (!count || !field || bar.zfindPatched) return;
    bar.zfindPatched = true;
    field.after(count); // chrome.css lays it over the right end of the field

    const motion = (el, frames) =>
      matchMedia("(prefers-reduced-motion: reduce)").matches || el.animate(frames, { duration: 220, easing: "ease-out" });
    const showCount = (text, notFound) => {
      // A changed count pops; running out of matches shakes the bar.
      if (notFound && !bar.hasAttribute("zfind-notfound")) {
        motion(bar, [0, -6, 6, -4, 4, 0].map(x => ({ translate: `${x}px` })));
      } else if (text && text !== count.getAttribute("value")) {
        motion(count, [{ scale: "1" }, { scale: "1.25" }, { scale: "1" }]);
      }
      bar.toggleAttribute("zfind-notfound", notFound);
      // A plain value replaces Firefox's translated text.
      count.removeAttribute("data-l10n-id");
      count.removeAttribute("data-l10n-args");
      count.setAttribute("value", text);
      count.hidden = !text;
    };

    const onCount = bar.onMatchesCountResult;
    bar.onMatchesCountResult = function (result) {
      if (!result.total) {
        const out = onCount.call(this, result);
        if (bar.hasAttribute("zfind-notfound")) showCount("NOT FOUND", true);
        return out;
      }
      // total is -1 past the limit.
      showCount(result.total === -1 ? `${result.limit}+` : `${result.current}/${result.total}`, false);
    };

    // Firefox reports "not found" here; Arc shows it where the count normally is.
    const onState = bar._updateStatusUI;
    bar._updateStatusUI = function (result, findPrevious) {
      const out = onState.call(this, result, findPrevious);
      if (result === Ci.nsITypeAheadFind.FIND_NOTFOUND && field.value) showCount("NOT FOUND", true);
      else if (bar.hasAttribute("zfind-notfound")) showCount("", false);
      return out;
    };
  };

  // Each tab gets its own find bar, created the first time it is used.
  gBrowser.tabContainer.addEventListener("TabFindInitialized", event => patch(gBrowser.getCachedFindBar(event.target)));
  for (const tab of gBrowser.tabs) patch(gBrowser.getCachedFindBar(tab));
})();
