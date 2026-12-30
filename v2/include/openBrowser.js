const hammer = require('../lib/hammer')
const windowManagement = require('../lib/windowManagement')

const BROWSER_APP_NAME = 'Brave Browser'
const BROWSER_BUNDLE_ID = 'com.brave.Browser'

// New windows open in this profile. It's a directory name, not the name Brave displays: see the last
// part of "Profile Path" in brave://version.
const PROFILE_DIRECTORY = 'Default'

const BROWSER_SOCKET = `${hs.fs.homeDirectory()}/Library/Application Support/BraveSoftware/Brave-Browser/SingletonSocket`
const SOCKET_TIMEOUT = 1

const NEW_WINDOW_TIMEOUT = 3
const NEW_WINDOW_INTERVAL = 0.05

// Asks the running browser for a new window in PROFILE_DIRECTORY, showing url if there is one.
// onUnreachable() is called if the request couldn't be sent.
//
// File > New Window uses whichever profile was used last, and the browser's command line is slow
// because it starts a second browser process, which sends its arguments to the running one over this
// socket and exits. So send them directly. This is Chromium's internal protocol (see
// chrome/browser/process_singleton_posix.cc), so a browser update could break it.
function requestProfileWindow(url, onUnreachable) {
    const args = [`--profile-directory=${PROFILE_DIRECTORY}`, '--new-window']
    if (url) args.push(url)
    // START, the working directory, then argv, starting with the program name.
    const message = ['START', '/', 'brave', ...args].join('\0')

    let connected = false
    let acknowledged = false
    let finished = false
    const socket = hs.socket.create()
    socket.connectTimeout = SOCKET_TIMEOUT
    socket.setCallback((event, sock, data) => {
        if (event === 'connected') {
            connected = true
            sock.write(message).readAvailable()
        } else if (event === 'data') {
            const reply = hs.socket.decodeText(/** @type {Uint8Array} */ (data))
            acknowledged = reply === 'ACK'
            if (!acknowledged) console.warn(`openBrowser.js: unexpected reply from ${BROWSER_APP_NAME}: ${reply}`)
        } else if (event === 'error' || event === 'disconnected') {
            // The browser hangs up after its ACK, which is also reported as an error; ignore that one.
            if (acknowledged || finished) return
            finished = true
            console.warn(`openBrowser.js: ${BROWSER_APP_NAME} socket ${event}: ${data ?? 'no reply'}`)
            // Only if nothing was sent: retrying a request that got through could open two windows.
            if (!connected) onUnreachable()
        }
    }).connectUnix(BROWSER_SOCKET)
}

// Opens a new window and passes it to onOpened(win) once Hammerspoon can see it. If the browser's
// socket can't be reached, calls onFallback() and opens an empty window in the last-used profile.
//
// Since 1.0.0-beta.9, window lists come from a picture Hammerspoon keeps in the background, so a
// window that was only just requested may not be in it yet. Poll for it, and compare window IDs so a
// window that was already open isn't mistaken for the new one.
function openBrowser(url, onOpened, onFallback) {
    const app = hs.application.matchingName(BROWSER_APP_NAME)
    if (!app) {
        hs.ui.alert(`Application not running: ${BROWSER_APP_NAME}`).show()
        return
    }
    console.info(`Found ${BROWSER_APP_NAME}: ${app}`)
    // allWindows can be missing windows on other Spaces that Hammerspoon hasn't found yet. If one turned
    // up while polling, it would look new, and focusing it would switch Spaces. macOS's own list of
    // each Space's windows has them all.
    const existingIds = new Set([
        ...app.allWindows.map(win => win.id),
        ...hs.screen.allSpaces().flatMap(space => space.windowIDs()),
    ])

    let failed = false
    requestProfileWindow(url, () => {
        hs.ui.alert(`Could not choose the ${BROWSER_APP_NAME} profile; using the last one`).show()
        onFallback()
        if (!app.selectMenuItemByPath(['File', 'New Window'])) {
            failed = true
            hs.ui.alert(`Failed to open new ${BROWSER_APP_NAME} window`).show()
        }
    })

    const deadline = Date.now() + NEW_WINDOW_TIMEOUT * 1000
    function checkForNewWindow() {
        if (failed) return
        const win = app.allWindows.find(w => w.isStandard && !existingIds.has(w.id))
        if (win) {
            console.info(`New ${BROWSER_APP_NAME} window: ${win.id} "${win.title}"`)
            onOpened(win)
        } else if (Date.now() < deadline) {
            hs.timer.doAfter(NEW_WINDOW_INTERVAL, checkForNewWindow)
        } else {
            console.warn(`openBrowser.js: no new ${BROWSER_APP_NAME} window after ${NEW_WINDOW_TIMEOUT}s`)
            hs.ui.alert(`Could not find the new ${BROWSER_APP_NAME} window`).show()
        }
    }
    checkForNewWindow()
}

function openBrowserOnCurrentScreen(url) {
    let usedFallback = false
    windowManagement.openNewWindowCenteredHalfWidthOnCurrentScreen(
        onOpened => openBrowser(url, onOpened, () => { usedFallback = true }),
        () => {
            // The fallback window is empty. It's focused by now, so the URL opens in it.
            if (usedFallback && url) hs.urlevent.openURLWithBundle(url, BROWSER_BUNDLE_ID)
        }
    )
}

hammer.bind([], 'b', () => openBrowserOnCurrentScreen())
hammer.bind([], 'a', () => openBrowserOnCurrentScreen('https://claude.ai/new'))
hammer.bind([], 'g', () => openBrowserOnCurrentScreen('https://gemini.google.com/app'))

hammer.bind([], 'u', () => {
    const win = hs.window.focusedWindow()
    if (!win || win.application?.name !== BROWSER_APP_NAME) {
        hs.ui.alert(`Not a ${BROWSER_APP_NAME} window`).show()
        return
    }
    console.info(`Current window: ${win}`)
    win.application.selectMenuItemByPath(['Bookmarks', 'Copy Link'])
})

module.exports = {}
