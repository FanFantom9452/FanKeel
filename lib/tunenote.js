'use strict';
// docs/90-agent/todo/mockup-tune-1.md: which tune requests belong to the
// mockup page being served now, and (Task 5) the line that tells a session
// about the ones nobody has taken.

const path = require('node:path');

// A static serve (`serve.json` carrying a `dir`) answers for the files under
// that directory; a proxy has no files to compare, so every request is its
// own. No record, or one with no `dir`, changes nothing: what `wait` did
// before. A row with no `file` is kept.
function ownRows(rows, serve, cwd) {
    if (!serve || serve.proxy || typeof serve.dir !== 'string') return rows;
    const dir = path.resolve(serve.dir);
    return rows.filter((r) => {
        if (!r.file) return true;
        const file = path.resolve(cwd || '.', r.file);
        return file === dir || file.startsWith(dir + path.sep);
    });
}

module.exports = { ownRows };
