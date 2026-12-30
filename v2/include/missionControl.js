// F3: open Mission Control with the desktop previews already expanded, instead of the short bar that
// only shows "Desktop 1", "Desktop 2", etc. until you move the mouse up to it.
//
// When Mission Control opens, macOS (WindowManager) looks at the mouse once: if it's within 40pt of
// the menu bar on any screen, the previews start out expanded, and they stay that way after the mouse
// leaves. So: move the mouse to the top of its screen, let the real F3 key press through, and put the
// mouse back as soon as Mission Control is open. There's no setting for this. Worked out on macOS
// 27.2.1; none of it is documented, so a macOS update may break it.
//
// NOTE: return hs.eventtap.consume to discard an event, hs.eventtap.emit to pass it on (inverted from v1).

const MISSION_CONTROL_KEYCODE = 160
const POLL_INTERVAL = 0.005 // seconds
// Mission Control normally opens within about 50ms. Only give up when it clearly isn't going to,
// since moving the mouse back too early is what makes this unreliable on a busy system.
const GIVE_UP_AFTER = 2000 // ms

let isKeyDown = false
let isOpening = false

function windowManagerElement() {
    const app = hs.application.matchingBundleID('com.apple.WindowManager')
    return app ? hs.ax.applicationElement(app) : null
}

// WindowManager has one of these accessibility elements per screen, only while Mission Control is open.
function isMissionControlOpen(windowManager) {
    return windowManager.children().some(child => child.attributeValue('AXIdentifier') === 'mc.display')
}

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max)
}

// Don't use hs.mouse.setAbsolutePosition() here: macOS ignores the physical mouse for 250ms after it,
// so the mouse freezes and any movement is lost. A mouse event moves it without that.
function moveMouse(x, y) {
    hs.eventtap.makeMouseEvent(hs.eventtap.eventTypes.mouseMoved, x, y, 0)?.post()
}

function onMissionControlKeyDown() {
    const windowManager = windowManagerElement()
    const screen = hs.mouse.getCurrentScreen()
    if (!windowManager || !screen) {
        console.error('missionControl.js: no WindowManager or screen, leaving the mouse alone')
        return
    }
    if (isMissionControlOpen(windowManager)) return // this key press closes it

    const frame = screen.fullFrame
    const original = hs.mouse.absolutePosition()
    const top = { x: original.x, y: frame.y + 1 }
    const startedAt = Date.now()

    function restoreMouse() {
        // Keep any movement made in the meantime.
        const now = hs.mouse.absolutePosition()
        moveMouse(
            clamp(original.x + now.x - top.x, frame.x, frame.x + frame.w - 1),
            clamp(original.y + now.y - top.y, frame.y, frame.y + frame.h - 1)
        )
        isOpening = false
    }

    function restoreMouseOnceOpen() {
        const elapsed = Date.now() - startedAt
        try {
            if (isMissionControlOpen(windowManager)) {
                console.info(`missionControl.js: open after ${elapsed}ms`)
            } else if (elapsed < GIVE_UP_AFTER) {
                hs.timer.doAfter(POLL_INTERVAL, restoreMouseOnceOpen)
                return
            } else {
                console.error(`missionControl.js: Mission Control didn't open within ${elapsed}ms`)
            }
        } catch (e) {
            console.error(`missionControl.js: ${e}`)
        }
        restoreMouse()
    }

    isOpening = true
    moveMouse(top.x, top.y)
    hs.timer.doAfter(POLL_INTERVAL, restoreMouseOnceOpen)
}

const tap = hs.eventtap.addWatcher([
    hs.eventtap.eventTypes.keyDown,
    hs.eventtap.eventTypes.keyUp
], event => {
    if (event.keyCode !== MISSION_CONTROL_KEYCODE) return hs.eventtap.emit

    if (event.code === hs.eventtap.eventTypes.keyUp) {
        isKeyDown = false
        return hs.eventtap.emit
    }

    const isRepeat = isKeyDown
    isKeyDown = true

    // With these modifiers F3 does something else, such as cmd+F3 to show the desktop.
    const hasModifier = ['cmd', 'ctrl', 'alt'].some(mod => event.flags.includes(mod))
    // Moving the mouse mid-drag would drag whatever is being held.
    const isDragging = Object.values(hs.eventtap.checkMouseButtons()).some(Boolean)

    if (!isRepeat && !isOpening && !hasModifier && !isDragging) {
        try {
            onMissionControlKeyDown()
        } catch (e) {
            console.error(`missionControl.js: ${e}`)
        }
    }
    return hs.eventtap.emit // always let macOS handle the key itself
}, false)?.start()

if (!tap) {
    console.error('missionControl.js: failed to create event tap (Accessibility permission?)')
}

module.exports = { tap }
