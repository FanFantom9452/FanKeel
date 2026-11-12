'use strict';
// scripts/render.js `--act <file>` (entry-4): the steps a page is driven
// through before it is shot — click, drag, type, wait, shot, expect, key — read from a
// JSON array and checked here, so a bad file is refused before a browser is
// looked for. One key names each step's kind; the error names the step.
const KINDS = ['click', 'drag', 'type', 'wait', 'shot', 'expect', 'key'];
// The keys a `key` step can press, each with the Windows virtual key code
// Input.dispatchKeyEvent needs before the browser acts on it (a dialog's cancel on Escape).
const KEYS = { Escape: 27, Enter: 13, Tab: 9, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 };
const SHOT = /^[0-9A-Za-z._-]+$/;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function parseSteps(text) {
    let list;
    try {
        list = JSON.parse(String(text));
    } catch (e) {
        throw new Error('is not JSON: ' + e.message);
    }
    if (!Array.isArray(list) || !list.length) throw new Error('is a non-empty JSON array of steps');
    return list.map((s, i) => {
        const at = 'step ' + (i + 1) + ': ';
        if (!s || typeof s !== 'object' || Array.isArray(s)) throw new Error(at + 'is not an object');
        const named = KINDS.filter((k) => has(s, k));
        if (!named.length) throw new Error(at + 'names none of ' + KINDS.join(', '));
        if (named.length > 1) throw new Error(at + 'names more than one of ' + KINDS.join(', ') + ': ' + named.join(', '));
        const kind = named[0];
        const v = s[kind];
        if (kind === 'wait') {
            if (!Number.isInteger(v) || v < 0 || v > 30000) throw new Error(at + 'wait is 0 to 30000 milliseconds');
            return { kind, ms: v };
        }
        if (kind === 'shot') {
            if (typeof v !== 'string' || !SHOT.test(v) || v === 'render') throw new Error(at + 'shot is a file name of letters, digits, . _ -, not render');
            return { kind, name: v };
        }
        if (kind === 'expect') {
            if (typeof v !== 'string' || !v.trim()) throw new Error(at + 'expect is a CSS selector');
            if (has(s, 'text') && typeof s.text !== 'string') throw new Error(at + 'expect text is a string');
            if (has(s, 'count') && (!Number.isInteger(s.count) || s.count < 0)) throw new Error(at + 'expect count is a whole number, 0 or more');
            if (has(s, 'absent') && typeof s.absent !== 'boolean') throw new Error(at + 'expect absent is true or false');
            if (has(s, 'within') && (!Number.isInteger(s.within) || s.within < 0 || s.within > 30000)) throw new Error(at + 'expect within is 0 to 30000 milliseconds');
            if (s.absent && (has(s, 'text') || has(s, 'count'))) throw new Error(at + 'expect absent cannot be combined with text or count');
            return { kind, sel: v, text: has(s, 'text') ? s.text : null, absent: s.absent === true, count: has(s, 'count') ? s.count : null, within: has(s, 'within') ? s.within : 2000 };
        }
        if (kind === 'key') {
            if (typeof v !== 'string' || !has(KEYS, v)) throw new Error(at + 'key is one of ' + Object.keys(KEYS).join(', '));
            return { kind, key: v };
        }
        if (typeof v !== 'string' || !v.trim()) throw new Error(at + kind + ' is a CSS selector');
        if (kind === 'drag') {
            if (!Array.isArray(s.by) || s.by.length !== 2 || !s.by.every(Number.isFinite)) throw new Error(at + 'drag needs by: [dx, dy] in pixels');
            return { kind, sel: v, dx: s.by[0], dy: s.by[1] };
        }
        if (kind === 'type') {
            if (typeof s.text !== 'string') throw new Error(at + 'type needs text');
            return { kind, sel: v, text: s.text };
        }
        return { kind, sel: v };
    });
}

// The expression render.js evaluates in the page: how many elements match and
// the text they hold together.
function expectProbe(step) {
    return '(() => { const n = [...document.querySelectorAll(' + JSON.stringify(step.sel) + ')]; return { count: n.length, text: n.map((e) => e.textContent).join("\\n") }; })()';
}

// null when the page agrees with the step, else why not.
function expectMet(step, got) {
    if (step.absent) return got.count === 0 ? null : 'expected no element matching ' + step.sel + ', found ' + got.count;
    if (step.count !== null) {
        if (got.count !== step.count) return 'expected ' + step.count + ' elements matching ' + step.sel + ', found ' + got.count;
    } else if (got.count === 0) {
        return 'no element matches ' + step.sel;
    }
    if (step.text !== null && !got.text.includes(step.text)) return 'text does not contain ' + JSON.stringify(step.text) + ': ' + JSON.stringify(got.text.trim());
    return null;
}

module.exports = { parseSteps, expectProbe, expectMet, KEYS };
