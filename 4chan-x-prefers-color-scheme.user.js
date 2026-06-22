// ==UserScript==
// @name         4chan prefers-color-scheme
// @namespace    https://hiina.space/
// @version      0.3.0
// @description  Switch 4chan between Yotsuba B (light) and Tomorrow (dark) to follow the OS prefers-color-scheme, live. Coexists with 4chan X.
// @author       s
// @license      WTFPL
// @match        https://boards.4chan.org/*
// @match        https://boards.4channel.org/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  // Normalized theme names (as 4chan X derives them, see ../4chan-x src/main/Main.coffee).
  const DARK_THEME = 'tomorrow';
  const LIGHT_THEME = 'yotsuba-b';

  // 4chan's main/active stylesheet carries title="switch"; native theme switching swaps its
  // href to one of the advertised alternate stylesheets. 4chan X only *reads* that href (to
  // derive the <html> theme class), so swapping it re-themes both native 4chan and 4chan X.
  const MAIN_SELECTOR = 'link[title=switch]';
  const ALT_SELECTOR = 'link[rel="alternate stylesheet"]';

  // 4chan's native theme dropdown at the bottom of the page. Since the theme now always follows
  // the OS, this control no longer does anything, so we hide it and show a disabled "System"
  // stand-in to make that obvious.
  const SELECTOR = '#styleSelector';
  const INDICATOR_ID = 'pcs-style-indicator';

  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function desiredTheme() {
    return darkQuery.matches ? DARK_THEME : LIGHT_THEME;
  }

  // Match 4chan X's title normalization: "Yotsuba B New" -> "yotsuba-b", "Tomorrow" -> "tomorrow".
  function normalizeTitle(title) {
    return (title || '').toLowerCase().replace('new', '').trim().replace(/\s+/g, '-');
  }

  // Point the active stylesheet at the alternate matching the OS preference. Returns true once
  // the matching alternate exists (whether or not a swap was needed). Safe to call repeatedly:
  // it only writes when the href actually differs, so it converges and never loops.
  function apply() {
    const main = document.querySelector(MAIN_SELECTOR);
    if (!main) {
      return false;
    }

    const target = desiredTheme();
    for (const alt of document.querySelectorAll(ALT_SELECTOR)) {
      if (normalizeTitle(alt.title) === target) {
        if (main.href !== alt.href) {
          main.href = alt.href;
        }
        return true;
      }
    }

    console.debug('[4chan-x-prefers-color-scheme] no alternate stylesheet for theme:', target);
    return false;
  }

  // Once the active stylesheet exists, keep re-asserting our theme. 4chan's *native* code applies
  // the saved theme from localStorage['4chan-settings'] on load, often after our document-start
  // run, which would otherwise win the race. Watching the href (same mechanism 4chan X uses)
  // lets us flip it back whenever anything changes it to a non-preferred theme.
  let watched = false;
  function watch(main) {
    if (watched) {
      return;
    }
    watched = true;
    new MutationObserver(apply).observe(main, {
      attributes: true,
      attributeFilter: ['href'],
    });
  }

  // Hide 4chan's native theme dropdown and drop in a disabled "System" stand-in beside it.
  // We leave the native <select> in the DOM (just hidden) so 4chan's own code can keep poking
  // it harmlessly; our indicator is a separate element nothing else touches. Returns true once
  // the native select exists (and has been handled).
  function decorateSelector() {
    const sel = document.querySelector(SELECTOR);
    if (!sel) {
      return false;
    }
    if (!document.getElementById(INDICATOR_ID)) {
      sel.style.display = 'none';

      const indicator = document.createElement('select');
      indicator.id = INDICATOR_ID;
      indicator.disabled = true;
      indicator.title = 'Theme follows your OS light/dark setting (prefers-color-scheme).';
      const option = document.createElement('option');
      option.textContent = 'System';
      indicator.appendChild(option);

      sel.parentNode.insertBefore(indicator, sel.nextSibling);
    }
    return true;
  }

  function tick() {
    const main = document.querySelector(MAIN_SELECTOR);
    if (main) {
      watch(main);
    }
    // Evaluate both every tick (don't short-circuit); finder stops only once both are handled.
    const themeReady = apply();
    const selectorReady = decorateSelector();
    return themeReady && selectorReady;
  }

  // The relevant elements may not exist yet at document-start; retry until both are handled,
  // and give up at the latest by load (the native select is absent on some pages, e.g. 404s).
  if (!tick()) {
    const finder = new MutationObserver(function () {
      if (tick()) {
        finder.disconnect();
      }
    });
    finder.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('load', function () {
      tick();
      finder.disconnect();
    });
  }

  // Re-theme live when the OS light/dark preference changes (no polling needed).
  if (typeof darkQuery.addEventListener === 'function') {
    darkQuery.addEventListener('change', apply);
  } else if (typeof darkQuery.addListener === 'function') {
    darkQuery.addListener(apply); // older Safari
  }
})();
