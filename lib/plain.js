'use strict';

// The two checks of docs/90-agent/reference/plain-language.md, the rules for
// Chinese a person reads: a sentence wider than MAX_SENTENCE_WIDTH columns,
// and a bare code — a commit or session hex with no word saying which, `Task
// N`, or a TODO id — standing where a name should be. `proseProblem` is the
// gate's half (lib/handoff.js `ruleProblem`), `proseFindings` docs-check's.
// Pure but for `todoIds`, which reads the TODO folder.

const { width } = require('./handoff.js');

const MAX_SENTENCE_WIDTH = 160;
// Decision pages a person reads are held to the plain rules and a fixed shape
// only from the day that rule landed: an older page is checked once someone
// edits it and moves its last_verified forward.
const DECISION_RULE_FROM = '2026-10-10';
const OPENERS = /^(一句話|In one sentence)/;
const SHAPE = [['## 決定', '## 為什麼', '## 放棄了什麼'], ['## Decision', '## Why', '## Given up']];
const DONE_HEADING = '## 完成紀錄';
const SPLIT = /[。！？；|]|[.!?;](?=\s|$)/;
const HEX = /[0-9a-f]{7,40}/g;
const TASK = /\b[Tt]ask\s+\d+\b/g;
const NAMED = /(session|commit)\s*$/i;

// A code span is a reference, not prose, and a link's target is not read.
function prose(line) {
    return String(line || '').replace(/`[^`]*`/g, ' ').replace(/\]\([^)]*\)/g, ']');
}

function longSentences(text, max) {
    const cap = Number.isFinite(max) ? max : MAX_SENTENCE_WIDTH;
    const out = [];
    String(text || '').split(/\r?\n/).forEach((line, i) => {
        for (const s of prose(line).split(SPLIT)) {
            const w = width(s.trim());
            if (w > cap) out.push({ line: i + 1, width: w, text: s.trim() });
        }
    });
    return out;
}

function bareCodes(text, ids) {
    const out = [];
    const known = (Array.isArray(ids) ? ids : []).filter((id) => /^[a-z0-9]+(?:-[a-z0-9]+)*-\d+$/.test(id));
    String(text || '').split(/\r?\n/).forEach((line, i) => {
        const p = prose(line);
        for (const m of p.matchAll(HEX)) {
            const before = p.slice(0, m.index);
            const after = p.slice(m.index + m[0].length);
            if (/[0-9A-Za-z_]$/.test(before) || /^[0-9A-Za-z_]/.test(after)) continue;
            if (!/\d/.test(m[0]) || !/[a-f]/.test(m[0]) || NAMED.test(before)) continue;
            out.push({ line: i + 1, code: m[0] });
        }
        for (const m of p.matchAll(TASK)) out.push({ line: i + 1, code: m[0] });
        for (const id of known) {
            if (new RegExp('(^|[^a-z0-9-])' + id + '(?![a-z0-9-])').test(p)) out.push({ line: i + 1, code: id });
        }
    });
    return out;
}

// An option code (「D 加 C」「（B）」「選項 B」, or a field that is only "B")
// means nothing to a person who never saw the judge's letters. Letters in
// ordinary words ("A/B 測試", "Plan A", "H.264") are not option codes.
const OPTION_CODE = [
    /(?:選項|方案|選)\s*([A-H])(?![A-Za-z0-9_])/g,
    /[（(]\s*([A-H])\s*[)）]/g,
    /(?<![A-Za-z0-9_])([A-H])\s*(?:加|與|和|、)\s*[A-H](?![A-Za-z0-9_])/g,
    /^\s*([A-H])\s*$/g,
];

function optionCodes(text) {
    const out = [];
    String(text || '').split(/\r?\n/).forEach((line, i) => {
        const hits = [];
        for (const re of OPTION_CODE) for (const m of prose(line).matchAll(re)) hits.push({ at: m.index, code: m[1] });
        hits.sort((a, b) => a.at - b.at).forEach((h) => out.push({ line: i + 1, code: h.code }));
    });
    return out;
}

// What a person reading a judgement page needs to know about each fankeel word.
const TERMS = {
    guard: '擋在動手前面的檢查，不合規定的操作會被退回。',
    scratch: '做事時暫時用的檔案，做完就能丟。',
    land: '把做好的改動正式併進主線。',
    transcript: '一場對話逐句記下來的紀錄檔。',
    worktree: '同一個專案的另一份獨立工作目錄，改動不會碰到原本那份。',
    brief: '交給 agent 的任務說明。',
    reader: '只讀檔案、不改任何東西的 agent。',
    survey: '動手前先查清楚現況的那一站。',
    gate: '一站做完後停下來等你決定的關卡。',
};

function proseProblem(gate, ids) {
    const fields = [];
    (gate && Array.isArray(gate.questions) ? gate.questions : []).forEach((q, i) => {
        fields.push(['questions[' + i + '].question', q && q.question]);
        (q && Array.isArray(q.options) ? q.options : []).forEach((o, j) => {
            fields.push(['questions[' + i + '].options[' + j + '].label', o && o.label]);
            fields.push(['questions[' + i + '].options[' + j + '].description', o && o.description]);
        });
    });
    fields.push(['next', gate && gate.next]);
    for (const [at, text] of fields) {
        const long = longSentences(text)[0];
        if (long) {
            return { at, detail: 'a sentence is ' + long.width + ' columns wide, ' + MAX_SENTENCE_WIDTH + ' at most (a CJK character counts two): split it — "' + long.text.slice(0, 40) + '"' };
        }
        const bare = bareCodes(text, ids)[0];
        if (bare) {
            return { at, detail: '"' + bare.code + '" stands where its name should be: say what it is — the TODO entry\'s title, the task\'s name, or session/commit before a hex id' };
        }
    }
    return null;
}

// One sentence first, then the three headings of one language.
function shapeFindings(rel, body) {
    const lines = body.split('\n');
    const first = lines.findIndex((l) => l.trim() && !l.startsWith('#'));
    const out = [];
    if (first < 0 || !OPENERS.test(lines[first].trim())) {
        out.push({ file: rel, line: first < 0 ? 1 : first + 1, tag: 'decision-shape', what: 'a decision page opens with 一句話 (or In one sentence): its one-sentence conclusion' });
    }
    const heads = new Set(lines.map((l) => l.trim()));
    if (!SHAPE.some((set) => set.every((h) => heads.has(h)))) {
        out.push({ file: rel, line: 1, tag: 'decision-shape', what: 'a decision page carries ' + SHAPE.map((s) => s.join(' / ')).join(' or ') });
    }
    return out;
}

// A human-audience reference page whole, a human decision page dated on or
// after DECISION_RULE_FROM, and a todo entry from its record heading down;
// frontmatter and fenced blocks are blanked, keeping line numbers.
function proseFindings(rel, text, role, audience) {
    if (typeof text !== 'string') return [];
    const decision = role === 'decision' && audience === 'human';
    if (decision) {
        const all = text.split(/\r?\n/);
        const end = all[0] === '---' ? all.indexOf('---', 1) : -1;
        const at = end < 0 ? -1 : all.slice(0, end).findIndex((l) => /^last_verified:/.test(l));
        if (at < 0) return [];
        const raw = all[at].replace(/^last_verified:\s*/, '').trim().replace(/^(["'])(.*)\1$/, '$2');
        const d = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw);
        if (!d) {
            return [{ file: rel, line: at + 1, tag: 'decision-shape', what: 'last_verified "' + raw + '" is not a date, so the decision-page rules cannot tell whether they apply' }];
        }
        if (d[1] + '-' + d[2].padStart(2, '0') + '-' + d[3].padStart(2, '0') < DECISION_RULE_FROM) return [];
    }
    const human = (role === 'reference' || decision) && audience === 'human';
    if (!human && role !== 'todo') return [];
    const lines = text.split(/\r?\n/);
    let front = lines[0] === '---';
    let fence = false;
    let open = human;
    const kept = lines.map((l, i) => {
        if (front) {
            if (i > 0 && l === '---') front = false;
            return '';
        }
        if (!open) {
            if (l.trim() === DONE_HEADING) open = true;
            return '';
        }
        if (/^\s*(```|~~~)/.test(l)) {
            fence = !fence;
            return '';
        }
        return fence ? '' : l;
    });
    if (!open) return [];
    const body = kept.join('\n');
    return longSentences(body).map((s) => ({
        file: rel, line: s.line, tag: 'long-sentence',
        what: 'a sentence ' + s.width + ' columns wide, ' + MAX_SENTENCE_WIDTH + ' at most: split it',
    })).concat(bareCodes(body, []).map((b) => ({
        file: rel, line: b.line, tag: 'bare-code',
        what: '"' + b.code + '" stands where its name should be',
    }))).concat(stockOpeners(body).map((n) => ({
        file: rel, line: n, tag: 'stock-opener',
        what: 'a sentence opens with a stock phrase: say the point itself',
    }))).concat(decision ? shapeFindings(rel, body) : []);
}

// 請注意 is left out: a warning sentence may rightly use it.
const STOCK_OPENER = /(?:^\s*|[。！？.!?]\s*)(?:[-*+]\s+|\d+[.)]\s+)?(?:值得注意的是|值得一提的是|需要注意的是|notably|it is worth noting|importantly)/i;
function stockOpeners(body) {
    const out = [];
    body.split('\n').forEach((l, i) => {
        if (STOCK_OPENER.test(l.replace(/`[^`]*`/g, ''))) out.push(i + 1);
    });
    return out;
}

// The TODO ids a gate checks for, and why there are none when reading the
// entries failed: a gate that silently stopped catching bare ids read the
// same as one with nothing to catch (plain-1). A project with no TODO at all
// is no ids and no warning.
function todoIds(root) {
    try {
        const loaded = require('./todo.js').load(root);
        return { ids: loaded && Array.isArray(loaded.all) ? loaded.all.map((e) => e.id).filter(Boolean) : [], warning: null };
    } catch (e) {
        return { ids: [], warning: 'the TODO entries could not be read (' + (e && e.message ? e.message : String(e)) + '), so a bare TODO id is not checked' };
    }
}

// The four parts a person reads before every gate, the `plain` object in the
// `json gate` block: key, Chinese label, English label. The clause rules are
// what a script can see of "Why is AI generated language so hard to
// understand": a clause too wide or with three 的 keeps subject and verb
// apart, and two word lists catch a living verb on a thing and an abstract
// verb standing for a sentence. Keeping 因為 and 所以 no script can check.
const PLAIN_PARTS = [['done', '做了什麼', 'Done'], ['result', '結果', 'Result'], ['decide', '要你決定', 'You decide'], ['risk', '還沒驗過或有風險', 'Not checked or risky']];
const PLAIN_SHAPE = '`"plain": {"done": "...", "result": "...", "decide": "...", "risk": "..."}`';
const PLAIN_RULE = 'Every gate: write `plain` in its `json gate` block, one line each opening 做了什麼：/結果：/要你決定：/還沒驗過或有風險：; hooks/gate.js shows it. Subject beside verb; no living verbs on things; keep 因為/所以; no abstract verb for a sentence.';
const MAX_CLAUSE_WIDTH = 60;
const MAX_DE = 2;
const CLAUSE = /[，、；：。！？,;:!?（）()「」]/;
const HAN = /[一-鿿]/;
const LIVING = /吃(?:掉|了|自己)|吞(?:掉|噬)|啃(?:掉|食)|低語|咆哮|渴望|期待你|等著你|甦醒/;
const HOLLOW = /賦能|閉環|收斂|沉澱|打通|抓手|落地|拉通|兜底|梳理/;

function clauseProblem(text) {
    const p = prose(text);
    const living = LIVING.exec(p);
    if (living) return '"' + living[0] + '" gives a thing a living being\'s action: name who did what';
    const hollow = HOLLOW.exec(p);
    if (hollow) return '"' + hollow[0] + '" stands for a whole sentence: say plainly what was done';
    for (const c of p.split(CLAUSE)) {
        if (!HAN.test(c)) continue;
        const w = width(c.trim());
        if (w > MAX_CLAUSE_WIDTH) return 'a clause is ' + w + ' columns wide, ' + MAX_CLAUSE_WIDTH + ' at most: put the verb beside its subject and split the rest — "' + c.trim().slice(0, 30) + '"';
        const de = c.split('的').length - 1;
        if (de > MAX_DE) return 'a clause has ' + de + ' 的, ' + MAX_DE + ' at most: a long modifier keeps the subject from its verb — "' + c.trim().slice(0, 30) + '"';
    }
    return null;
}

function plainProblem(plain, ids) {
    if (!plain || typeof plain !== 'object' || Array.isArray(plain)) return { at: 'plain', detail: 'the gate block has no `plain`: add ' + PLAIN_SHAPE + ', one line each, for a person who has not read the report' };
    for (const [key, zh] of PLAIN_PARTS) {
        const at = 'plain.' + key;
        const text = plain[key];
        if (typeof text !== 'string' || !text.trim()) return { at, detail: at + ' (' + zh + ') is missing or empty' };
        if (/[\r\n]/.test(text)) return { at, detail: at + ' has a line break: one line each' };
        const long = longSentences(text)[0];
        if (long) return { at, detail: 'a sentence is ' + long.width + ' columns wide, ' + MAX_SENTENCE_WIDTH + ' at most: split it — "' + long.text.slice(0, 40) + '"' };
        const bare = bareCodes(text, ids)[0];
        if (bare) return { at, detail: '"' + bare.code + '" stands where its name should be: say what it is' };
        const clause = clauseProblem(text);
        if (clause) return { at, detail: clause };
    }
    return null;
}

function plainLines(plain) {
    const zh = HAN.test(String(plain && plain.done));
    return PLAIN_PARTS.map(([key, cn, en]) => (zh ? cn + '：' : en + ': ') + plain[key]).join('\n');
}

// Whether every part is in `said`; spacing and markdown emphasis do not count.
function plainPrinted(said, plain) {
    const flat = (s) => String(s).replace(/[\s*_]/g, '');
    const all = flat(said);
    return PLAIN_PARTS.every(([key]) => all.includes(flat(plain[key])));
}

// design 2026-11-13 gate-first-try §1: hooks/gate.js puts the four lines under
// the gate's first question, a blank line between. A question that already
// carries them, or a plain short of a part, goes back as it came.
function withPlain(question, plain) {
    if (typeof question !== 'string') return question;
    if (!plain || typeof plain !== 'object') return question;
    if (!PLAIN_PARTS.every(([key]) => typeof plain[key] === 'string' && plain[key] !== '')) return question;
    if (plainPrinted(question, plain)) return question;
    return question + '\n\n' + plainLines(plain);
}

// The question withPlain was handed: from the first blank line to the end
// when the line after it opens the first plain part, in either language.
function stripPlain(text) {
    if (typeof text !== 'string') return '';
    const at = text.indexOf('\n\n');
    if (at < 0) return text;
    return /^(?:做了什麼：|Done: )/.test(text.slice(at + 2)) ? text.slice(0, at) : text;
}

// An answer to `question` from AskUserQuestion's `answers`, whose keys are the
// question as the user saw it — with the four lines or without (the tool_use
// may hold the other form).
function answerKeyed(answers, question) {
    if (!answers || typeof answers !== 'object') return undefined;
    if (Object.prototype.hasOwnProperty.call(answers, question)) return answers[question];
    const stem = stripPlain(question);
    const key = Object.keys(answers).find((k) => stripPlain(k) === stem);
    return key === undefined ? undefined : answers[key];
}

module.exports = { PLAIN_RULE, PLAIN_SHAPE, plainProblem, plainLines, plainPrinted, withPlain, stripPlain, answerKeyed, MAX_SENTENCE_WIDTH, DECISION_RULE_FROM, DONE_HEADING, longSentences, bareCodes, optionCodes, TERMS, proseProblem, proseFindings, todoIds };
