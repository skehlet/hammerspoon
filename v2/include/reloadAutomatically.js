// Reload when any .js file in the v2 config directory changes. The v1 .lua files elsewhere in the
// repo don't trigger it. Hammerspoon 2 batches path events, so expect ~1 second of latency.

// Ignore other events: the hourly apfs-snap backup clones these files, which macOS reports as
// "itemCloned" on the original.
const CHANGE_FLAGS = ['itemCreated', 'itemRemoved', 'itemRenamed', 'itemModified']

const watcher = hs.fs.createPathWatcher(hs.appinfo.configDir)
    .setCallback((paths, flags) => {
        const changed = paths.some((path, i) =>
            path.endsWith('.js') && flags[i].some(flag => CHANGE_FLAGS.includes(flag)))
        if (changed) {
            hs.reload()
        }
    })
    .start()

module.exports = { watcher }
