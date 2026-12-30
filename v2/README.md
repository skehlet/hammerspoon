# Hammerspoon 2 port

A port of the v1 config in the repo root to [Hammerspoon 2](https://github.com/Hammerspoon/Hammerspoon2), which is a JavaScript rewrite. Requires 2.0.0 or later. Same features, same files: `lib/` and `include/` mirror their v1 counterparts.

## Setup

1. Download Hammerspoon 2 from its [releases page](https://github.com/Hammerspoon/Hammerspoon2/releases) and move it to `/Applications`, or run `brew install --cask hammerspoon/tap/hammerspoon2` (which also puts `hs2` on your `PATH`).
2. **Quit Hammerspoon (v1).** Both apps bind the Hammer key and watch the mouse buttons, so only run one at a time.
3. Launch Hammerspoon 2. When onboarding asks where to keep your config, choose `~/.hammerspoon/v2`. It never overwrites existing files, but it does add `bundle.js` and `package.json` (an optional npm bundler); delete them if you don't need it.
4. Grant Accessibility (and Notifications, when prompted) in System Settings → Privacy & Security.

To go back to v1, quit Hammerspoon 2 and launch Hammerspoon.

## Differences from v1

* **Object lifetime:** since Hammerspoon 2 0.0.14, running objects (enabled hotkeys, started watchers and timers, shown menubar items) stay alive without a reference. Anything not running, like the Hammer modal's hotkeys while the Hammer key is up, still needs one: `lib/hammer.js` keeps it. Each include also exports what it creates, and `init.js` holds every include's exports.
* **Event taps:** return `hs.eventtap.consume` to discard an event and `hs.eventtap.emit` to pass it on. This is inverted from v1's `return true -- discard`.
* **Includes are listed explicitly** in `init.js`, not discovered from `include/`. A failing include is logged and skipped.
* **Secure Input:** `macosSanityChecks.js` also names the app holding Secure Input, via `hs.eventtap.secureInputPID()` (Hammerspoon 2 0.0.15+).
* **Moving windows between screens** (`hammer`+`cmd`+`left`/`right`) is reimplemented, since `moveOneScreenWest/East` are gone. (`HSWindow.moveToScreen()`, added in 1.0.0-beta.9, could now replace most of it.)
* **Window animation:** `hs.window.animationDuration` arrived in 1.0.0-beta.6, defaulting to 0.2 seconds. `lib/windowManagement.js` sets it to 0, like v1's `hammerspoonSetup.lua`.
* **Finding new windows:** since 1.0.0-beta.9, `allWindows` and `findWindow()` answer from a window list Hammerspoon keeps in the background, so a window opened a moment ago may not be there yet. `openBrowser.js` polls for it.
* **Browser profile:** `hammer`+`b`/`a`/`g` always open in one Brave profile, whichever was used last. `openBrowser.js` asks the running Brave directly, over the same local socket Brave's command line uses, which avoids the delay of starting a second Brave process. To change the profile, set `PROFILE_DIRECTORY` to the last part of "Profile Path" in `brave://version`. The socket protocol is internal to Chromium; if Brave can't be reached that way, an alert appears and the window opens in the last-used profile.
* **Claude and Gemini** (`hammer`+`a`/`g`) open by URL, not from the Bookmarks menu.
* **Mission Control (F3)** opens with the desktop previews already expanded (`missionControl.js`, new in v2). It moves the mouse to the top of the screen for a few hundredths of a second, because that's what macOS checks when deciding whether to expand them. This relies on undocumented macOS behavior (tested on 27.2.1), so check it after macOS updates.
* **Not ported:** `lib/screen.lua` (the includes call `hs.power` directly).

## Editor support

`hammerspoon.d.ts` (currently for 2.0.1, from the [Hammerspoon 2 docs](https://www.hammerspoon.org/2/2.0.1/js/typescript-guide.html)), `globals.d.ts` (declares `require`, `module` and `__dirname`, which v2 provides but its `.d.ts` doesn't yet) and `jsconfig.json` give VS Code autocomplete and type checking for the plain-JS config, with no build step. When you update Hammerspoon 2, replace it with the matching version's file:

```bash
curl -fL https://www.hammerspoon.org/2/<version>/hammerspoon.d.ts -o v2/hammerspoon.d.ts
```

## Feedback

Hammerspoon 2 issues: https://github.com/Hammerspoon/Hammerspoon2/issues
