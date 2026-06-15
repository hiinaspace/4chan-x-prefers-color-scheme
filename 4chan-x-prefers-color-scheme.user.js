// ==UserScript==
// @name         4chan prefers-color-scheme
// @namespace    https://hiina.space/
// @version      0.1.0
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
  // href to one of the advertised alternate stylesheets. 4chan X watches that href to derive
  // the <html> theme class, so swapping it re-themes both native 4chan and 4chan X.
  const MAIN_SELECTOR = 'link[title=switch]';
  const ALT_SELECTOR = 'link[rel="alternate stylesheet"]';

  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  function desiredTheme() {
    return darkQuery.matches ? DARK_THEME : LIGHT_THEME;
  }

  // Match 4chan X's title normalization: "Yotsuba B New" -> "yotsuba-b", "Tomorrow" -> "tomorrow".
  function normalizeTitle(title) {
    return (title || '').toLowerCase().replace('new', '').trim().replace(/\s+/g, '-');
  }

  // Returns true once the swap has been applied (or was already correct).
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

  // The head links may not exist yet at document-start; retry until the main stylesheet shows up.
  if (!apply()) {
    const observer = new MutationObserver(function () {
      if (apply()) {
        observer.disconnect();
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  // Re-theme live when the OS light/dark preference changes (no polling needed).
  if (typeof darkQuery.addEventListener === 'function') {
    darkQuery.addEventListener('change', apply);
  } else if (typeof darkQuery.addListener === 'function') {
    darkQuery.addListener(apply); // older Safari
  }
})();
