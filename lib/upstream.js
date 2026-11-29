'use strict';
// lib/upstream.js: what a handoff is checked against (TODO handoff-5; spec
// docs/99-archive/2026-11-24-handoff-upstream-design.md §1-§3). A TODO is
// only an index: `sources` follows it to the judgements it links and to its
// 使用者原話 section. `negations` lists the prohibitions in those that a
// product never mentions — the one kind of loss a script can see. `brief` is
// the prompt for a cold reader who sees paths and nothing of the writer's
// conclusions, and `tally` counts that reader's reply and checks its cites.
const fs = require('node:fs');
const path = require('node:path');
const todo = require('./todo.js');
const { PATHISH } = require('./refs.js');

// 別 only as an imperative — 特別、分別、個別… are not a prohibition, nor are
// 別人、別家、別處、別的, which name someone or somewhere else — and 要不要／
// 能不能 ask a question rather than forbid one (todo-acceptance §5).
const NEGATION = /(?<!要)不要|不用|不准|不得|(?<!能)不能|不可|(?<![特個分區類性識差告級辨派])別(?![人家處的])|禁止|不採用|走不通|never|do not|don't/i;
const QUOTE = /^\s*>/;
const CUT = /[、，。；：]/;
const WORDS = /使用者原話(?:（[^）]*）)?：/;
// upstream-1: lines a whole judgement carries that rule nothing. An ask-human
// option and its pro/con/reason/q (a judgement's ask human: block), and a TODO row
// as `todo.js list` prints it (`<state> <id> <title> / …`).
const OPTION = /^\s*(?:[-*]\s+)?(?:option|pro|con|reason|q):\s/;
const LISTED = /^\s*(?:ready|decision|blocked|watch|done)\s+[a-z][\w-]*-\d+\s/;

// Whether every negation on the line sits inside 「…」: someone's words quoted,
// counted by depth so a nested 「「…」」 is still inside.
function onlyQuoted(line) {
    const re = new RegExp(NEGATION.source, 'gi');
    let any = false;
    for (const m of line.matchAll(re)) {
        any = true;
        const before = line.slice(0, m.index);
        const depth = (before.match(/「/g) || []).length - (before.match(/」/g) || []).length;
        if (depth <= 0) return false;
    }
    return any;
}
const LINK = /\]\(([^)\s#]*judgements\/[^)\s#]+\.md)(?:#[^)]*)?\)/g;
const REPLY = /^\s*(?:[-*]\s+)?(MISSING|CHANGED):\s*`?([^\s`]+?)`?(?=\s|$)/;

function linesOf(text) {
    const lines = String(text == null ? '' : text).split(/\r?\n/);
    if (lines.length && lines[lines.length - 1] === '') lines.pop();
    return lines;
}

// Past a frontmatter block, so a description is never read as the body.
function bodyStart(lines) {
    if (lines[0] !== '---') return 0;
    const end = lines.indexOf('---', 1);
    return end === -1 ? 0 : end + 1;
}

function read(file) {
    try {
        return fs.readFileSync(file, 'utf8');
    } catch (e) {
        if (e.code === 'ENOENT') return null;
        throw e;
    }
}

// The n of a judgement's `# <n> — <title>` H1, or null.
function judgementNumber(text) {
    const m = /^# (\d+) — /m.exec(String(text || ''));
    return m ? Number(m[1]) : null;
}

// A 使用者原話 section runs from the line that opens it to the last line
// before the next blank one; 1-based and inclusive.
function wordsOf(lines) {
    const out = [];
    for (let i = bodyStart(lines); i < lines.length; i++) {
        if (!WORDS.test(lines[i])) continue;
        let j = i;
        while (j + 1 < lines.length && lines[j + 1].trim() !== '') j++;
        out.push({ from: i + 1, to: j + 1 });
        i = j;
    }
    return out;
}

function sources(root, todoIds) {
    const out = { index: [], judgements: [], words: [] };
    const folder = todo.folderOf(root);
    if (!folder) return out;
    for (const id of todoIds || []) {
        if (typeof id !== 'string' || !todo.ID.test(id)) continue;
        const file = folder + '/' + id + '.md';
        const text = read(path.join(root, file));
        if (text === null) continue;
        out.index.push({ id, file });
        for (const w of wordsOf(linesOf(text))) out.words.push({ file, from: w.from, to: w.to });
        for (const m of text.matchAll(LINK)) {
            const rel = path.posix.normalize(path.posix.join(path.posix.dirname(file), m[1]));
            if (rel.startsWith('..') || out.judgements.some((j) => j.file === rel)) continue;
            const body = read(path.join(root, rel));
            if (body === null) continue;
            out.judgements.push({ file: rel, number: judgementNumber(body) });
        }
    }
    return out;
}

const trim = (s) => String(s || '').replace(/^[\s*`_#>-]+|[\s*`_>]+$/g, '');

// The words a product would have to repeat: the first 「…」 on the line, else
// the fragment after the negation word (before it when nothing follows),
// either cut at the first 、，。；：.
function keywordOf(line) {
    const quoted = /「([^」]+)」/.exec(line);
    let k;
    if (quoted) k = quoted[1];
    else {
        const neg = NEGATION.exec(line);
        k = trim(line.slice(neg.index + neg[0].length).split(CUT)[0])
            || trim(line.slice(0, neg.index).split(CUT).pop());
    }
    return trim(k.split(CUT)[0]) || trim(line).slice(0, 20);
}

// Whether the product points at upstream line `ref.line`: `<n>:<line>`,
// `<path>:<line>` with the same file name, or a range of either that starts
// at that line. A wide range that merely spans it is not counted — the ask-4
// draft cited 108:127-144 and still dropped 108:138.
function cited(product, ref) {
    if (ref.number != null) {
        for (const m of product.matchAll(/(?<![\w./-])(\d+):(\d+)(?:[-–]\d+)?/g)) {
            if (Number(m[1]) === ref.number && Number(m[2]) === ref.line) return true;
        }
    }
    const base = path.posix.basename(ref.file);
    for (const m of product.matchAll(/([\w./-]+\.md):(\d+)(?:[-–]\d+)?/g)) {
        if (path.posix.basename(m[1]) === base && Number(m[2]) === ref.line) return true;
    }
    return false;
}

// The 1-based inclusive span of an upstream entry: its `from`–`to` when the
// caller passed `<file>:<from>-<to>`, else the whole file.
function spanOf(u, lines) {
    const lo = Number.isInteger(u.from) && u.from >= 1 ? u.from : 1;
    const hi = Number.isInteger(u.to) ? Math.min(u.to, lines.length) : lines.length;
    return [lo, hi];
}

// The 0-based lines a whole upstream quotes rather than rules: its 使用者原話
// sections, its `>` lines, a line whose every negation is inside 「…」, its
// ask-human option lines and the TODO rows it pastes (upstream-1). Table rows
// stay — judgements write 不採用 in them. A span (`sources` prints a TODO's
// 使用者原話 that way) is those words themselves, so it skips nothing.
function quotedLines(u, lines) {
    const out = new Set();
    if (u.from != null) return out;
    for (const w of wordsOf(lines)) {
        for (let n = w.from; n <= w.to; n++) out.add(n - 1);
    }
    lines.forEach((line, i) => {
        if (QUOTE.test(line) || OPTION.test(line) || LISTED.test(line) || onlyQuoted(line)) out.add(i);
    });
    return out;
}

function negations(upstream, productText) {
    const product = String(productText || '');
    const out = [];
    for (const u of upstream || []) {
        const file = String(u.file).replace(/\\/g, '/');
        const number = u.number == null ? null : Number(u.number);
        const lines = linesOf(u.text);
        const [lo, hi] = spanOf(u, lines);
        const quoted = quotedLines(u, lines);
        for (let i = Math.max(bodyStart(lines), lo - 1); i < hi; i++) {
            if (quoted.has(i) || !NEGATION.test(lines[i])) continue;
            const keyword = keywordOf(lines[i]);
            if (product.includes(keyword) || cited(product, { file, line: i + 1, number })) continue;
            out.push({ file, line: i + 1, keyword });
        }
    }
    return out;
}

// A reply's cite holds when it names one of the upstream files by path (or a
// path ending in it) and every line it names is inside that file — inside its
// `<from>-<to>` span when one was given.
function holds(token, files) {
    const m = PATHISH.exec(token.replace(/[,，。;；:：)）]+$/, ''));
    if (!m || !m[2]) return false;
    const p = path.posix.normalize(m[1]);
    const hit = files.find((f) => f.file === p || f.file.endsWith('/' + p) || p.endsWith('/' + f.file));
    if (!hit) return false;
    const from = Number(m[2]);
    const to = m[3] ? Number(m[3]) : from;
    return from >= hit.lo && to >= from && to <= hit.hi;
}

function tally(replyText, upstream) {
    const files = (upstream || []).map((u) => {
        const [lo, hi] = spanOf(u, linesOf(u.text));
        return { file: String(u.file).replace(/\\/g, '/'), lo, hi };
    });
    let missing = 0;
    let changed = 0;
    const badCite = [];
    for (const line of linesOf(replyText)) {
        const m = REPLY.exec(line);
        if (!m) continue;
        if (m[1] === 'MISSING') missing++;
        else changed++;
        if (!holds(m[2], files)) badCite.push(line);
    }
    return { missing, changed, badCite };
}

// The cold reader's prompt: paths only, none of the writer's conclusions.
function brief(upstreamFiles, productFile) {
    return [
        '# 冷讀對照',
        '',
        '你沒看過寫這份產出的人怎麼想，也不要猜。只讀下面列的檔，每份整份讀完。',
        '',
        '上游原文（判決與使用者原話）：',
        ...upstreamFiles.map((f) => '- ' + f),
        '',
        '產出：',
        '- ' + productFile,
        '',
        '逐條讀上游：每一條規定、條件、數字、禁止事項、選項（一串選項裡的每一個都是一條，一個選項的文字也要各自找到）、預設值與退路、改變行為的理由，都各算一條。小細節也算：一個確切的標籤、一句「不要」「不採用」、一個數字、一個步驟的先後。逐條到產出裡找它。',
        '',
        '每一條上游都要回一行，一條不能略過，也不能合併成一行；沒有逐條的行就不算回覆，沒有「全都沒問題」這種一行答案。三種行：',
        '',
        '- 產出照樣寫到：`OK: <上游 path:行> — <產出 path:行>`',
        '- 產出沒寫到：`MISSING: <上游 path:行> — <缺什麼>`',
        '- 產出寫了但走樣：`CHANGED: <上游 path:行> → <產出 path:行> — <怎麼走樣>`；上游裡被後來的判決取代的舊句，產出照舊句抄成現行也算 CHANGED。',
        '',
        'OK 的產出行號要指到寫那一條的那一行；只引一大段範圍、沒有哪一行真的寫到它，不算寫到，回 MISSING。',
        '',
        'path 照上面列的路徑原樣寫，行號是該檔的行號。不寫摘要、不寫理由段落、不寫其他種類的行。',
        '',
    ].join('\n');
}

module.exports = { sources, negations, tally, brief, judgementNumber };
