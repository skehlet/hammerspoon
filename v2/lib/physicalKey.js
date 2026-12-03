// Pin hotkeys to physical key positions, so they stay put when switching keyboard layouts (e.g. to
// Dvorak) and muscle memory keeps working.
//
// Hammerspoon 2 resolves a key name like 'f' through the current layout, and by default moves the
// hotkey when the layout changes (hs.hotkey.followsKeyboardLayout). A numeric key code always means
// the same physical key, so this turns a character into the key code of the key that types it on a
// US-ANSI (QWERTY) keyboard. hs.keycodes.map can't be used for this, since it follows the current
// layout. Names like 'left' or 'f20' are passed through, since they don't depend on the layout.

// macOS virtual key codes (kVK_ANSI_* in Carbon's Events.h).
const ANSI_KEY_CODES = {
    a: 0, s: 1, d: 2, f: 3, h: 4, g: 5, z: 6, x: 7, c: 8, v: 9,
    b: 11, q: 12, w: 13, e: 14, r: 15, y: 16, t: 17,
    '1': 18, '2': 19, '3': 20, '4': 21, '6': 22, '5': 23, '=': 24, '9': 25, '7': 26,
    '-': 27, '8': 28, '0': 29, ']': 30, o: 31, u: 32, '[': 33, i: 34, p: 35,
    l: 37, j: 38, "'": 39, k: 40, ';': 41, '\\': 42, ',': 43, '/': 44, n: 45, m: 46, '.': 47,
    '`': 50,
}

/**
 * @param {string | number} key
 * @returns {string | number}
 */
function physicalKey(key) {
    if (typeof key !== 'string') return key
    const code = ANSI_KEY_CODES[key.toLowerCase()]
    return code === undefined ? key : code
}

module.exports = physicalKey
