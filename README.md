# 4chan prefers-color-scheme

Standalone userscript that makes 4chan follow your OS light/dark preference
(`prefers-color-scheme`) by switching between the native themes:

- **light** → Yotsuba B
- **dark** → Tomorrow

It switches *live*: flip your OS to dark mode (e.g. at night) and an open 4chan
tab re-themes without a reload.

## How it works

4chan's active stylesheet is the `<link title="switch">` element; the native theme
switcher just points it at one of the page's advertised alternate stylesheets. This
script does the same — it copies the Yotsuba B / Tomorrow alternate's `href` onto that
link based on `window.matchMedia('(prefers-color-scheme: dark)')`.

Because it switches the *native* theme rather than overriding colors, it coexists with
[4chan X](https://www.4chan-x.net/): 4chan X already watches that stylesheet and re-derives
its own theme styling from it, so both restyle together. It works fine without 4chan X too.

## Install

[Install the userscript](https://raw.githubusercontent.com/hiinaspace/4chan-x-prefers-color-scheme/master/4chan-x-prefers-color-scheme.user.js)
in Violentmonkey/Tampermonkey.

No GM permissions or network access are needed (`@grant none`); it only swaps which of
4chan's own stylesheets is active.

## Notes

- You can still change the theme manually with 4chan's native dropdown for the current
  session; the OS preference is re-asserted on the next page load or when the OS toggles.
- There may be a brief flash of your saved 4chan theme on load if it differs from your OS
  preference, before the script swaps it.
