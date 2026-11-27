'use strict';

const path = require('node:path');

// design §6 (task-20261118T051205): the 2026-11-18 design skipped skill step
// 1 — who opens the screen, and in what situation — derived `## Use` from the
// pages that already existed, and drew two layouts before the user pointed at
// the PM's situation. The 11-13 Factory v2 judgement's pick B had landed only
// the block list; nothing stopped a mockup drawn without the situation. This
// is the stop: hooks/guard.js refuses a fankeel:fankeel-mockup dispatch while
// design.md fails it. Pure: the caller reads the file.

const HEADING = /^##\s+Situation(?![A-Za-z])/;
const END = /^#{1,2}\s/;
const ASK = ' Before the mockup, ask the user who opens this screen and in what situation, and which questions the first screen must answer, most urgent first (AskUserQuestion, one at a time). Write them into design.md under `## Situation`: who, the situation, the questions numbered Q1, Q2…, and as its last line `confirmed: <the answer the user confirmed>`. Then dispatch the mockup.';

// design §2 (task-20261119T094337): the LAST `## Situation` is the one in
// force — after gate B's 都不對 the session confirms the situation again under
// a new heading, and the entry-gate lines under it are the current answer.
function situationLines(designText) {
    const lines = String(designText || '').split(/\r?\n/);
    let at = -1;
    lines.forEach((l, i) => { if (HEADING.test(l.trim())) at = i; });
    if (at === -1) return null;
    const rest = lines.slice(at + 1);
    const end = rest.findIndex((l) => END.test(l.trim()));
    return end === -1 ? rest : rest.slice(0, end);
}

// The first sentence of situationProblem, shared with frontendProblem below.
function situationGap(designText) {
    const lines = situationLines(designText);
    if (!lines) return 'design.md has no `## Situation` section, so nobody has said who opens this screen.';
    if (!lines.some((l) => l.trim().startsWith('confirmed:'))) return 'design.md\'s `## Situation` has no `confirmed:` line, so the user has not confirmed it.';
    return null;
}

function situationProblem(designText) {
    const gap = situationGap(designText);
    return gap ? 'fankeel: ' + gap + ASK : null;
}

function situationQuestions(designText) {
    const lines = situationLines(designText) || [];
    return lines.map((l) => l.trim()).filter((l) => /^Q\d+\b/.test(l));
}

// design §2 and §5 (task-20261119T094337): gate A's answer is one line,
// `mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<width>> — 使用者：「…」`,
// and gate B's is `direction: …`, both in the last `## Situation`. The middle
// dot is U+00B7; U+30FB is accepted as the same mark. `none` may omit the phone.
const MOCKUP = /^mockup:\s*(none|one|sketches\s+(\d+)\s+(layout|detail))(?:\s*[·・]\s*phone\s+(no|\d+)(?![A-Za-z0-9]))?/;
const SKETCH = /^direction sketch:/;
const PHONE_FRAME = /also draw a phone frame/i;
const GATE_A = ' Before the mockup, ask gate A — one AskUserQuestion, three questions, the recommended option first:'
    + ' header `畫面草圖` (先看四個方向 / 直接畫一張 / 這次不畫), header `手機版` (只畫桌面 / 加畫手機版),'
    + ' header `草圖粗細` (只看排版 / 多一個主要操作畫面). Write the answer on the line after `confirmed:` in the last `## Situation`:'
    + ' `mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<width>> — 使用者：「<the option or their words>」`. Then dispatch.';

function mockupOf(line) {
    const m = MOCKUP.exec(line);
    if (!m) return null;
    const kind = m[1].startsWith('sketches') ? 'sketches' : m[1];
    if (!m[4] && kind !== 'none') return null;
    return {
        kind,
        count: kind === 'sketches' ? Number(m[2]) : null,
        grain: kind === 'sketches' ? m[3] : null,
        phone: !m[4] || m[4] === 'no' ? 'no' : Number(m[4]),
    };
}

function entryLines(designText) {
    const lines = (situationLines(designText) || []).map((l) => l.trim());
    const mockup = lines.filter((l) => l.startsWith('mockup:')).pop();
    const direction = lines.filter((l) => l.startsWith('direction:')).pop();
    const said = direction ? direction.slice('direction:'.length).trim() : '';
    return { mockup: mockup ? mockupOf(mockup) : null, direction: said || null };
}

// design §2 (task-20261124T130719) and the 2026-11-24 workflow-users-first
// judgement: the 11-19 design wrote 12 rows for a first screen that carried
// 10 MB every 3 s, because nothing asked how much data the screen holds.
// `volume:` sits above `confirmed:` in the last `## Situation`; past
// THRESHOLD, design.md also carries a `## Loading` section.
const SIZE = '(\\d[\\d,]*(?:\\.\\d+)?)\\s*(B|KB|MB)(?![A-Za-z])';
const VOLUME = new RegExp('^volume:\\s*now\\s+(\\d[\\d,]*)\\s*[·・]\\s*year\\s+(\\d[\\d,]*)\\s*[·・]\\s*payload\\s+' + SIZE + '\\s*—\\s*\\S');
const LOADING = /^##\s+Loading(?![A-Za-z])/;
const UNIT = { B: 1, KB: 1024, MB: 1024 * 1024 };
const THRESHOLD = { rows: 200, bytes: 500 * 1024 };
const VOLUME_RULE = ' Above `confirmed:` in the last `## Situation`, write `volume: now <rows> · year <rows> · payload <n> <B|KB|MB> — <how each number was measured>`'
    + ' and `budget: <首屏預算的一句話>`. Take the numbers from the `## Scale` table of docs/02-architecture/users.md;'
    + ' for a screen it does not list, measure them (count the rows, fetch the first screen\'s data and take its bytes), and ask the user only for a number nothing can measure.'
    + ' Over 200 rows (now or in a year) or 500 KB, design.md also needs a `## Loading` section: how the data is split, what the first screen fetches, and the API shape. Then dispatch.';

function volumeOf(designText) {
    const lines = (situationLines(designText) || []).map((l) => l.trim());
    const line = lines.filter((l) => l.startsWith('volume:')).pop();
    const m = line ? VOLUME.exec(line) : null;
    if (!m) return null;
    const num = (s) => Number(s.replace(/,/g, ''));
    return { now: num(m[1]), year: num(m[2]), bytes: Math.round(num(m[3]) * UNIT[m[4]]) };
}

function overThreshold(volume) {
    return Math.max(volume.now, volume.year) > THRESHOLD.rows || volume.bytes > THRESHOLD.bytes;
}

function hasLoading(designText) {
    return String(designText || '').split(/\r?\n/).some((l) => LOADING.test(l.trim()));
}

function volumeProblem(designText) {
    const volume = volumeOf(designText);
    if (!volume) {
        return 'fankeel: design.md\'s last `## Situation` has no well-formed `volume:` line, so nobody has said how much data this screen holds.' + VOLUME_RULE;
    }
    if (overThreshold(volume) && !hasLoading(designText)) {
        return 'fankeel: design.md says `volume: now ' + volume.now + ' · year ' + volume.year + ' · payload ' + volume.bytes + ' B` — over 200 rows or 500 KB — and has no `## Loading` section, so nothing says how this screen loads its data.' + VOLUME_RULE;
    }
    return null;
}

// design-2 (task-20261127T143827) and the 2026-11-27 mobbin-mobile-design
// judgement: before sketches are drawn, three lines say how comparable products
// solve this screen. The guard checks the shape, not that a page was opened.
const PRECEDENT = /^(precedent|example):\s*([^—]+?)\s+—\s+(https:\/\/\S+)\s+—\s+看得到：\s*(\S.*?)\s+—\s+不同：\s*\S/;
const PRECEDENT_NONE = /^precedents:\s*none\s+—\s+(.+)$/;
const PRECEDENT_BANNED = /多數 app|大多數|研究顯示|most apps|research shows/i;
const PRECEDENT_RULE = ' Dispatch a fankeel:fankeel-researcher first, then below `mockup:` in the last `## Situation` write at least three lines'
    + ' `precedent: <product> — <https url> — 看得到：<what the screen shows> — 不同：<how ours differs>`'
    + ' (`example:` for a one-product practice; at least one `precedent:`, at least two distinct products;'
    + ' no 多數 app / 大多數 / 研究顯示 / most apps / research shows).'
    + ' If none exists, write `precedents: none — <what was searched and why nothing was found, 20 characters or more>`.';

function precedentsProblem(designText) {
    const lines = (situationLines(designText) || []).map((l) => l.trim());
    const none = lines.map((l) => PRECEDENT_NONE.exec(l)).filter(Boolean).pop();
    if (none && none[1].trim().length >= 20) return null;
    const good = lines.filter((l) => !PRECEDENT_BANNED.test(l)).map((l) => PRECEDENT.exec(l)).filter(Boolean);
    const products = new Set(good.map((m) => m[2].toLowerCase()));
    if (good.length >= 3 && good.some((m) => m[1] === 'precedent') && products.size >= 2) return null;
    return 'fankeel: design.md says `mockup: sketches …` and its last `## Situation` has no well-formed precedent lines, so nobody has looked at how comparable products solve this screen.' + PRECEDENT_RULE;
}

function entryProblem(designText, prompt) {
    const { mockup, direction } = entryLines(designText);
    const text = String(prompt || '');
    const first = text.trimStart().split(/\r?\n/)[0];
    if (!mockup) {
        return 'fankeel: design.md\'s last `## Situation` has no well-formed `mockup:` line, so the user has not said whether to draw, how much, or for a phone.' + GATE_A;
    }
    if (mockup.kind === 'none') {
        return 'fankeel: design.md says `mockup: none` — the user chose 這次不畫, so no mockup is dispatched. Write the approach in words; if the user changes their mind, ask `畫面草圖` again and rewrite the line.';
    }
    const volume = volumeProblem(designText);
    if (volume) return volume;
    if (mockup.kind === 'sketches') {
        const precedents = precedentsProblem(designText);
        if (precedents) return precedents;
    }
    if (mockup.kind === 'sketches' && !SKETCH.test(first) && !direction) {
        return 'fankeel: design.md says `mockup: sketches ' + mockup.count + ' ' + mockup.grain + '` and has no `direction:` line yet.'
            + ' Dispatch each sketch with a prompt whose first line is `direction sketch: <letter> <name> — <what it is organised around>`;'
            + ' the full mockup waits for gate B (header `挑方向`) and its line `direction: <letter> <name> — 使用者：「…」（<sketch file>）`.';
    }
    if (mockup.phone === 'no' && PHONE_FRAME.test(text)) {
        return 'fankeel: design.md says `phone no` — the user chose 只畫桌面 — and this prompt asks to "also draw a phone frame". Take that sentence out, or ask `手機版` again and rewrite the `mockup:` line.';
    }
    return null;
}

// design §9 (task-20261127T011637) and the user's 11-27 choice 分大小: an Edit
// or Write of a front-end file inside a task is held to design.md, as the
// mockup dispatch is above. A front-end file is `station-ui/**` or a
// render.json page's `src`, less the `untraced` globs of files that never draw
// a screen (lib/shots.js). A `data-block="…"` attribute — not a
// `[data-block="…"]` selector — in a markup or script file names a block; one
// the file did not have makes the edit a new page or block, which needs a
// confirmed `## Situation` and a block table. Any other edit is a fix, and a
// `fix: <page>#<block> · Q<n> — <what>` line in design.md lets it through.
const BLOCK_ATTR = /(?<!\[)\bdata-block=\{?["'`]([A-Za-z0-9_-]+)["'`]/g;
const MARKUP = /\.(?:tsx|jsx|ts|js|mjs|html)$/;
const BLOCK_HEAD = /^\|\s*(?:區塊|block)/i;
const RULE_ROW = /^\|(?:\s*:?-+:?\s*\|)+\s*$/;
const FIX = /^fix:\s*([A-Za-z0-9_.-]+)#([A-Za-z0-9_-]+)\s*[·・]\s*(Q\d+)(?![A-Za-z0-9])\s*—\s*\S/;
const NO_TABLE = 'design.md has no block table — a markdown table whose first header cell is `區塊` or `block`.';
const NEW_RULE = ' Before front-end code for a new page or block, design.md needs a confirmed `## Situation` (who, the situation, Q1, Q2…, `confirmed:`)'
    + ' and a block table, one row per block naming the Q it answers. Ask the user for what is missing (AskUserQuestion), write it into design.md, then edit.';
const FIX_RULE = ' For a bug fix to an existing block, write `fix: <render.json page>#<data-block> · Q<n> — <what is broken>` in design.md:'
    + ' the block it changes and the Situation question that block answers. For a new page or block, write the confirmed `## Situation` and the block table instead.';

function targetsOf(renderText) {
    let conf;
    try { conf = JSON.parse(String(renderText || '')); } catch (e) { return null; }
    if (!conf || !Array.isArray(conf.pages)) return null;
    const strings = (a) => (Array.isArray(a) ? a.filter((g) => typeof g === 'string' && g) : []);
    return {
        src: conf.pages.filter((p) => p && typeof p.name === 'string').map((p) => [p.name, strings(p.src)]),
        untraced: strings(conf.untraced),
    };
}

function frontendFile(rel, targets) {
    const f = String(rel || '').replace(/\\/g, '/');
    if (!f) return false;
    const hit = (g) => path.posix.matchesGlob(f, g);
    if (targets && targets.untraced.some(hit)) return false;
    if (f.startsWith('station-ui/')) return true;
    return Boolean(targets) && targets.src.some(([, globs]) => globs.some(hit));
}

function blocksIn(text) {
    const out = [];
    for (const m of String(text || '').matchAll(BLOCK_ATTR)) if (!out.includes(m[1])) out.push(m[1]);
    return out;
}

function newBlocks(rel, before, after) {
    if (!MARKUP.test(String(rel || ''))) return [];
    const had = blocksIn(before);
    return blocksIn(after).filter((b) => !had.includes(b));
}

function hasBlockTable(designText) {
    const lines = String(designText || '').split(/\r?\n/).map((l) => l.trim());
    return lines.some((l, i) => BLOCK_HEAD.test(l) && RULE_ROW.test(lines[i + 1] || '') && /^\|/.test(lines[i + 2] || ''));
}

function fixLines(designText) {
    return String(designText || '').split(/\r?\n/)
        .map((l) => FIX.exec(l.trim()))
        .filter(Boolean)
        .map((m) => ({ page: m[1], block: m[2], q: m[3] }));
}

function frontendProblem(designText, edit) {
    const e = edit || {};
    const rel = e.rel || 'this file';
    const where = e.design || 'design.md';
    const added = Array.isArray(e.added) ? e.added : [];
    const gap = situationGap(designText);
    const table = hasBlockTable(designText);
    if (!gap && table) return null;
    if (added.length) {
        const missing = [gap, table ? null : NO_TABLE].filter(Boolean).join(' ');
        return 'fankeel: ' + rel + ' adds ' + added.map((b) => '`' + b + '`').join(', ') + ' — a new page or block — and '
            + where + ' is not ready for one: ' + missing + NEW_RULE;
    }
    if (fixLines(designText).length) return null;
    return 'fankeel: ' + rel + ' is a front-end file, and ' + where
        + ' neither names the block this edit fixes nor has a confirmed `## Situation` with a block table.' + FIX_RULE;
}

module.exports = { situationProblem, situationQuestions, entryLines, entryProblem, precedentsProblem, volumeOf, targetsOf, frontendFile, newBlocks, hasBlockTable, fixLines, frontendProblem };
