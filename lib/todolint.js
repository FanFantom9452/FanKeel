'use strict';

// TODO 條目的三段 — 要做的、驗收、不算完成 — 的讀法、驗收指令的執行與 new 時的 lint。
// Design: docs/90-agent/plans/2026-11-28-todo-acceptance-design.md §1–§2.
//
// 擋文字遊戲靠程式執行，不靠詞表：每條 run:/measure: 拆成 argv 直接 spawn，
// 白名單外的開頭、shell 字元、`..` 與絕對路徑一律拒絕；count-* 在這裡用 JS 算，
// Windows 上也不呼叫 wc／grep。

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const HEADS = { todo: '## 要做的', accept: '## 驗收', forbid: '## 不算完成' };
const ORDER = ['todo', 'accept', 'forbid'];

// Paths a `## 要做的` item may name that do not count as the work: bookkeeping files.
const UNCOUNTED = [/^package\.json$/, /^CHANGELOG\.md$/, /^\.claude-plugin\//, /^docs\/90-agent\/todo(\/|$)/, /^docs\/90-agent\/records(\/|$)/];

const NEW_MARK = '（新檔）';
const COUNTERS = ['count-bytes', 'count-lines', 'count-matches'];
const SHELL = [';', '&', '|', '`', '$(', '>', '<'];
const TIMEOUT = 300000;
// A drive (C:, C:\) or a rooted path (/, \), and a `..` segment: both reach outside root.
const ABSOLUTE = /^(?:[a-zA-Z]:|[\\/])/;
const UP = /(?:^|[\\/])\.\.(?:[\\/]|$)/;
const WHITELIST = 'node --test <tests/ 下的檔>、node scripts/<檔>、node <plugin>/scripts/<檔>、npx vitest run <檔>、count-bytes <路徑>、count-lines <路徑>、count-matches <字串> <路徑>';

function stripFront(text) {
    const s = String(text || '').replace(/\r\n?/g, '\n');
    const m = /^---\n[\s\S]*?\n---\n/.exec(s);
    return m ? s.slice(m[0].length) : s;
}

// Each of the three headings: null when absent, else the `- ` items under it up to the next heading.
function blocks(text) {
    const out = { todo: null, accept: null, forbid: null };
    let cur = null;
    for (const raw of stripFront(text).split('\n')) {
        const line = raw.replace(/[ \t]+$/, '');
        if (/^#{1,6} /.test(line)) {
            cur = ORDER.find((k) => line === HEADS[k]) || null;
            if (cur && !out[cur]) out[cur] = [];
            continue;
        }
        if (cur && line.startsWith('- ')) out[cur].push(line.slice(2).trim());
    }
    return out;
}

// One surrounding pair of backticks is formatting, not a shell character.
function unwrap(s) {
    return String(s).trim().replace(/^`([^`]*)`$/, '$1');
}

function tokens(cmd) {
    const out = [];
    const re = /"([^"]*)"|(\S+)/g;
    let m;
    while ((m = re.exec(cmd))) out.push(m[1] !== undefined ? m[1] : m[2]);
    return out;
}

function firstPath(raw) {
    const m = /^`([^`]+)`|^(\S+)/.exec(raw);
    if (!m) return '';
    return (m[1] || m[2]).replace(/[（：，、。].*$/, '').replace(/\\/g, '/').replace(/^\.\//, '');
}

function todoItem(raw) {
    const p = firstPath(raw);
    return { path: p, isNew: raw.includes(NEW_MARK), counts: !!p && !UNCOUNTED.some((re) => re.test(p)) };
}

function splitMeasure(rest) {
    const m = /^(.*?)\s+(<=|>=|==|<|>)(?:\s+(\S+))?\s*$/.exec(rest);
    if (!m) return { cmd: rest, op: null, num: null };
    const num = m[3] !== undefined && /^-?\d+(?:\.\d+)?$/.test(m[3]) ? Number(m[3]) : null;
    return { cmd: m[1], op: m[2], num };
}

function splitAccept(raw) {
    const m = /^(run|measure|user):\s*(.*)$/.exec(raw);
    if (!m) return null;
    const kind = m[1];
    const rest = m[2].trim();
    const a = { kind, raw, cmd: null, op: null, num: null, path: null, quote: null };
    if (kind === 'user') {
        const q = /「([^」]+)」/.exec(rest);
        a.quote = q ? q[1].trim() : null;
        const head = unwrap(rest.split('「')[0]).split(/\s+/)[0];
        a.path = head && /[/.]/.test(head) ? head : null;
        return a;
    }
    if (kind === 'measure') {
        const s = splitMeasure(rest);
        a.cmd = unwrap(s.cmd);
        a.op = s.op;
        a.num = s.num;
    } else {
        a.cmd = unwrap(rest);
    }
    return a;
}

function publicAccept(a) {
    return { kind: a.kind, raw: a.raw, argv: a.cmd === null ? null : tokens(a.cmd), op: a.op, num: a.num, path: a.path, quote: a.quote };
}

function forbidItem(raw) {
    const m = /^(touch|limit|skip):\s*(.*)$/.exec(raw);
    if (!m) return null;
    return { kind: m[1], path: firstPath(m[2].trim()) };
}

function sections(text) {
    const b = blocks(text);
    return {
        todo: (b.todo || []).map(todoItem),
        accept: (b.accept || []).map(splitAccept).filter(Boolean).map(publicAccept),
        forbid: (b.forbid || []).map(forbidItem).filter((f) => f && f.path),
    };
}

// sha256 of the three headings and their `- ` items, LF and right-trimmed:
// a line appended after them, or a frontmatter field, leaves it unchanged.
function acceptHash(text) {
    const b = blocks(text);
    const body = ORDER.map((k) => [HEADS[k], ...(b[k] || []).map((i) => '- ' + i)].join('\n')).join('\n');
    return crypto.createHash('sha256').update(body, 'utf8').digest('hex');
}

// Why an argv is not one this file will run; empty when it is on the whitelist.
function whitelist(argv) {
    const [a, b, ...rest] = argv;
    if (a === 'node' && b === '--test') {
        const files = rest.filter((t) => !t.startsWith('--'));
        if (!files.length) return ['`node --test` 一定要帶 tests/ 下的檔名，不准跑全套'];
        const out = [];
        for (const f of files) if (!/^tests\/[^*?]+\.[cm]?js$/.test(f)) out.push('`node --test` 只跑 tests/ 下點名的檔，收到 ' + f);
        for (const t of rest.filter((x) => x.startsWith('--'))) if (!/^--test-name-pattern=/.test(t)) out.push('`node --test` 不收旗標 ' + t);
        return out;
    }
    if (a === 'node' && /^(?:<plugin>\/)?scripts\/[^/*?]+\.js$/.test(b || '')) return [];
    if (a === 'npx' && b === 'vitest' && rest[0] === 'run') {
        return rest.slice(1).some((f) => !f.startsWith('-')) ? [] : ['`npx vitest run` 一定要帶檔名'];
    }
    if (a === 'count-bytes' || a === 'count-lines') return argv.length === 2 ? [] : ['`' + a + '` 只收一個路徑'];
    if (a === 'count-matches') return argv.length === 3 ? [] : ['`count-matches` 收一個字串和一個路徑'];
    return ['開頭 `' + argv.slice(0, 2).join(' ') + '` 不在白名單（只准 ' + WHITELIST + '）'];
}

function checkCommand(cmd) {
    const problems = [];
    const bare = String(cmd || '').split('<plugin>').join('');
    const sh = SHELL.filter((c) => bare.includes(c));
    if (sh.length) problems.push('指令含 shell 字元 ' + sh.map((c) => '`' + c + '`').join(' ') + '：不經 shell 執行，拆成 argv 直接 spawn');
    if (bare.includes('..')) problems.push('指令含 `..`');
    const argv = tokens(cmd || '');
    if (!argv.length) return { argv, problems: [...problems, '沒有指令'] };
    for (const t of argv) if (ABSOLUTE.test(t)) problems.push('指令含絕對路徑 ' + t);
    problems.push(...whitelist(argv));
    return { argv, problems };
}

function counted(argv, root) {
    const [cmd, a, b] = argv;
    let buf;
    try { buf = fs.readFileSync(path.join(root, cmd === 'count-matches' ? b : a)); } catch (e) { return null; }
    if (cmd === 'count-bytes') return buf.length;
    const s = buf.toString('utf8');
    if (cmd === 'count-lines') return s === '' ? 0 : s.replace(/\r?\n$/, '').split(/\r?\n/).length;
    return a === '' ? 0 : s.split(a).length - 1;
}

function lastNumber(s) {
    const all = String(s || '').match(/-?\d+(?:\.\d+)?/g);
    return all ? Number(all[all.length - 1]) : null;
}

function holds(n, op, num) {
    if (op === '<=') return n <= num;
    if (op === '>=') return n >= num;
    if (op === '<') return n < num;
    if (op === '>') return n > num;
    if (op === '==') return n === num;
    return false;
}

function realArgv(argv, root, plugin) {
    const sub = argv.map((t) => t.split('<plugin>').join(String(plugin || '').replace(/\\/g, '/')));
    if (sub[0] === 'node') return [process.execPath, ...sub.slice(1)];
    // npx is npx.cmd on Windows, which Node will not spawn without a shell.
    if (sub[0] === 'npx' && sub[1] === 'vitest') return [process.execPath, path.join(root, 'node_modules', 'vitest', 'vitest.mjs'), ...sub.slice(2)];
    return sub;
}

// One run: or measure: item, run where `root` is. `ok` is exit 0 for run:,
// the printed number meeting the comparison for measure:.
function runCheck(item, { root, plugin, timeout = TIMEOUT } = {}) {
    const given = item.argv || [];
    if (!given.length || given.some((t) => ABSOLUTE.test(t) || UP.test(t)) || whitelist(given).length) return { ok: false, exit: null, number: null, argv: given };
    const dir = root || process.cwd();
    const argv = realArgv(given, dir, plugin);
    let exit = null;
    let number = null;
    if (COUNTERS.includes(argv[0])) {
        number = counted(argv, dir);
        exit = number === null ? 1 : 0;
    } else {
        const env = { ...process.env };
        // A parent node --test sets this, and the child's exit and output stop meaning what they say.
        delete env.NODE_TEST_CONTEXT;
        const r = spawnSync(argv[0], argv.slice(1), { cwd: dir, env, encoding: 'utf8', windowsHide: true, timeout, maxBuffer: 64 * 1024 * 1024 });
        exit = r.error || r.status === null ? null : r.status;
        // A timeout, maxBuffer overflow or signal leaves partial stdout: its last number is not the result.
        number = exit === null ? null : lastNumber(r.stdout);
    }
    const ok = item.kind === 'measure'
        ? number !== null && item.op != null && item.num != null && holds(number, item.op, item.num)
        : exit === 0;
    return { ok, exit, number, argv };
}

module.exports = { sections, runCheck, acceptHash };
