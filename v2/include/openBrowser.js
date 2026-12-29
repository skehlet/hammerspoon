const hammer = require('../lib/hammer')
const windowManagement = require('../lib/windowManagement')

const BROWSER_APP_NAME = 'Brave Browser'

const NEW_WINDOW_TIMEOUT = 3
const NEW_WINDOW_INTERVAL = 0.05

// Opens a new window and passes it to onOpened(win) once Hammerspoon can see it.
//
// Since 1.0.0-beta.9, window lists come from a picture Hammerspoon keeps in the background, so a
// window that was only just requested may not be in it yet. Poll for it, and compare window IDs so a
// "New Tab" window that was already open isn't mistaken for the new one.
function openBrowser(onOpened) {
    const app = hs.application.matchingName(BROWSER_APP_NAME)
    if (!app) {
        hs.ui.alert(`Application not running: ${BROWSER_APP_NAME}`).show()
        return
    }
    console.info(`Found ${BROWSER_APP_NAME}: ${app}`)
    const existingIds = new Set(app.allWindows.map(win => win.id))
    if (!app.selectMenuItemByPath(['File', 'New Window'])) {
        hs.ui.alert(`Failed to open new ${BROWSER_APP_NAME} window`).show()
        return
    }

    const deadline = Date.now() + NEW_WINDOW_TIMEOUT * 1000
    function checkForNewWindow() {
        const win = app.findWindow('New Tab').find(w => !existingIds.has(w.id))
        if (win) {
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

function openBrowserBookmark(win, bookmarkPath) {
    if (!win.application?.selectMenuItemByPath(bookmarkPath)) {
        hs.ui.alert(`Failed to open bookmark in ${BROWSER_APP_NAME}`).show()
        return null
    }
    return win
}

hammer.bind([], 'b', () => {
    windowManagement.openNewWindowCenteredHalfWidthOnCurrentScreen(openBrowser)
})

hammer.bind([], 'a', () => {
    windowManagement.openNewWindowCenteredHalfWidthOnCurrentScreen(
        openBrowser,
        win => openBrowserBookmark(win, ['Bookmarks', 'AI', 'Claude'])
    )
})

hammer.bind([], 'g', () => {
    windowManagement.openNewWindowCenteredHalfWidthOnCurrentScreen(
        openBrowser,
        win => openBrowserBookmark(win, ['Bookmarks', 'AI', 'Gemini'])
    )
})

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
