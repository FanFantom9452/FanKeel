'use strict';

// TODO 條目的三段 — 要做的、驗收、不算完成 — 的讀法、驗收指令的執行與 new 時的 lint。
// Design: docs/99-archive/2026-11-28-todo-acceptance-design.md §1–§2.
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
// The token whole and each part after an `=`: --config=C:/x.mjs names a path too.
const anyPart = (t, re) => String(t).split('=').some((p) => re.test(p));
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
    for (const t of argv) if (anyPart(t, ABSOLUTE)) problems.push('指令含絕對路徑 ' + t);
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

const VITEST = 'node_modules/vitest/vitest.mjs';

// The nearest node_modules/vitest/vitest.mjs walking up from the first test
// file's directory to root (station-ui installs its own); `rel` is what a
// refusal names, the root-level path when none is found.
function findVitest(argv, root) {
    const first = argv.slice(3).find((t) => !t.startsWith('-'));
    let rel = first ? path.posix.dirname(first.replace(/\\/g, '/')) : '.';
    for (;;) {
        const cand = path.posix.join(rel, VITEST);
        if (fs.existsSync(path.join(root, cand))) return { rel: cand, pkg: path.join(root, rel) };
        if (rel === '.' || rel === '/' || rel === '') return { rel: VITEST, pkg: null };
        rel = path.posix.dirname(rel);
    }
}

function realArgv(argv, root, plugin) {
    const sub = argv.map((t) => t.split('<plugin>').join(String(plugin || '').replace(/\\/g, '/')));
    if (sub[0] === 'node') return [process.execPath, ...sub.slice(1)];
    // npx is npx.cmd on Windows, which Node will not spawn without a shell.
    if (sub[0] === 'npx' && sub[1] === 'vitest') {
        // runCheck spawns vitest from its own package (station-ui/), where a
        // filter still carrying the repository-root prefix matches no file.
        const vt = findVitest(sub, root);
        const rel = vt.pkg ? path.relative(root, vt.pkg).replace(/\\/g, '/') : '';
        const pre = rel ? rel + '/' : '';
        const strip = (t) => (pre && t.startsWith(pre) ? t.slice(pre.length) : t);
        return [process.execPath, path.join(root, vt.rel), ...sub.slice(2).map(strip)];
    }
    return sub;
}

// One run: or measure: item, run where `root` is. `ok` is exit 0 for run:,
// the printed number meeting the comparison for measure:.
function runCheck(item, { root, plugin, timeout = TIMEOUT } = {}) {
    const given = item.argv || [];
    if (!given.length || given.some((t) => anyPart(t, ABSOLUTE) || anyPart(t, UP)) || whitelist(given).length) return { ok: false, exit: null, number: null, argv: given };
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
        const vt = given[0] === 'npx' ? findVitest(given, dir).pkg : null;
        const r = spawnSync(argv[0], argv.slice(1), { cwd: vt || dir, env, encoding: 'utf8', windowsHide: true, timeout, maxBuffer: 64 * 1024 * 1024 });
        exit = r.error || r.status === null ? null : r.status;
        // A timeout, maxBuffer overflow or signal leaves partial stdout: its last number is not the result.
        number = exit === null ? null : lastNumber(r.stdout);
    }
    const ok = item.kind === 'measure'
        ? number !== null && item.op != null && item.num != null && holds(number, item.op, item.num)
        : exit === 0;
    return { ok, exit, number, argv };
}

// The file arguments a whitelisted argv names, as paths on disk; null where <plugin> has no value.
function namedFiles(argv, root, plugin) {
    const [a, b, ...rest] = argv;
    let files = [];
    if (a === 'node' && b === '--test') files = rest.filter((t) => !t.startsWith('--'));
    else if (a === 'node') files = [b];
    else if (a === 'npx') files = [findVitest(argv, root).rel, ...rest.slice(1).filter((t) => !t.startsWith('-'))];
    else if (a === 'count-matches') files = [argv[2]];
    else files = [b];
    return files.map((f) => ({
        name: f,
        abs: !f.startsWith('<plugin>/') ? path.join(root, f) : plugin ? path.join(plugin, f.slice('<plugin>/'.length)) : null,
    }));
}

const JUDGEMENT = /docs\/90-agent\/judgements\/[^\s`)」）]+\.md/g;

function where(sec, i) {
    return HEADS[sec] + ' 第 ' + (i + 1) + ' 項';
}

// 「依某某判決」without a path, and a judgement path with no --from: the two
// ways an entry cited a ruling while the --from check never ran (2026-11-28).
function judgementProblems(text, froms) {
    const out = [];
    const norm = (p) => String(p).replace(/\\/g, '/').replace(/^.*?(docs\/90-agent\/judgements\/)/, '$1');
    const given = new Set((froms || []).map(norm));
    const named = new Set();
    stripFront(text).split('\n').forEach((line, i) => {
        const paths = line.replace(/\\/g, '/').match(JUDGEMENT) || [];
        for (const p of paths) named.add(p);
        if (line.includes('判決') && !paths.length) {
            out.push('body 第 ' + (i + 1) + ' 行提到判決卻沒有 docs/90-agent/judgements/ 下的路徑：「' + line.trim().slice(0, 40) + '」');
        }
    });
    for (const p of named) if (!given.has(p)) out.push('引了判決 ' + p + ' 卻沒有對應的 --from');
    return out;
}

// What an entry's three sections got wrong, one line each; empty is clean.
// Shaped like lib/plantasks.js lint(). A ready entry's run:/measure: are run
// once here and must be red now: one already green proves nothing, and one
// red only because its file is missing, it never finished or printed no
// number is red for being broken, not for the work.
function lint(text, { state, froms = [], root, plugin, timeout } = {}) {
    const dir = root || process.cwd();
    const out = [];
    const b = blocks(text);
    for (const k of ORDER) {
        if (!b[k]) out.push('缺標題 ' + HEADS[k]);
        else if (!b[k].length) out.push(HEADS[k] + ' 下沒有 `- ` 項目');
    }

    const todo = (b.todo || []).map(todoItem);
    todo.forEach((t, i) => {
        if (!t.path) return out.push(where('todo', i) + '：開頭不是 repository 路徑');
        if (UP.test(t.path) || ABSOLUTE.test(t.path)) {
            return out.push(where('todo', i) + '：' + t.path + ' 要是 repository 內的相對路徑');
        }
        const abs = path.join(dir, t.path);
        if (fs.existsSync(abs)) return undefined;
        if (!t.isNew) return out.push(where('todo', i) + '：' + t.path + ' 不存在；新檔要寫「（新檔）」');
        if (!fs.existsSync(path.dirname(abs))) return out.push(where('todo', i) + '：' + t.path + ' 的上層目錄不存在');
        return undefined;
    });
    if (todo.length && !todo.some((t) => t.counts)) {
        out.push(HEADS.todo + ' 沒有一個算數的路徑（package.json、CHANGELOG.md、.claude-plugin/、docs/90-agent/todo/、docs/90-agent/records/ 不算）');
    }

    const accept = [];
    (b.accept || []).forEach((raw, i) => {
        const a = splitAccept(raw);
        if (!a) return out.push(where('accept', i) + '：開頭要是 run:、measure: 或 user:，收到「' + raw.slice(0, 40) + '」');
        a.i = i;
        accept.push(a);
        if (a.kind === 'user') {
            if (!a.path) out.push(where('accept', i) + '：user: 缺頁面或檔案路徑');
            if (!a.quote) out.push(where('accept', i) + '：user: 缺「」引號裡使用者要說的話');
            return undefined;
        }
        if (a.kind === 'measure' && !a.op) return out.push(where('accept', i) + '：measure: 缺比較符號（<=、>=、<、>、== 之一）');
        if (a.kind === 'measure' && a.num === null) return out.push(where('accept', i) + '：measure: 比較符號後缺數字');
        const c = checkCommand(a.cmd);
        for (const p of c.problems) out.push(where('accept', i) + '：' + p);
        a.runnable = !c.problems.length;
        return undefined;
    });
    if (state === 'decision' && !accept.some((a) => a.kind === 'user')) out.push(HEADS.accept + '：decision 條目至少要一條 user:');

    (b.forbid || []).forEach((raw, i) => {
        const f = forbidItem(raw);
        if (!f) out.push(where('forbid', i) + '：開頭要是 touch:、limit: 或 skip:，不收散文項目');
        else if (!f.path) out.push(where('forbid', i) + '：' + f.kind + ': 缺路徑');
    });

    out.push(...judgementProblems(text, froms));

    if (state === 'ready') {
        for (const a of accept.filter((x) => x.runnable)) {
            const pa = publicAccept(a);
            // A directory passes existsSync and then fails with EISDIR: red for being broken too.
            // A test file may be missing only when 要做的 lists the same path as （新檔）; done still needs it green and red on the base.
            const fresh = new Set(todo.filter((t) => t.isNew && t.path).map((t) => t.path.replace(/\\/g, '/')));
            const broken = namedFiles(pa.argv, dir, plugin).map((f) => {
                const st = f.abs ? fs.statSync(f.abs, { throwIfNoEntry: false }) : undefined;
                if (!st && /\.test\.[cm]?[jt]sx?$/.test(f.name) && fresh.has(f.name)) return null;
                return st && st.isFile() ? null : f.name + (st ? ' 不是檔案' : ' 不存在');
            }).filter(Boolean);
            if (broken.length) {
                for (const why of broken) out.push(where('accept', a.i) + '：' + why + '，這條驗收紅是因為壞掉，不是因為還沒做');
                continue;
            }
            const r = runCheck(pa, { root: dir, plugin, timeout });
            if (r.exit === null) {
                out.push(where('accept', a.i) + '：' + a.kind + ': 沒有跑完（' + r.argv.join(' ') + ' 被逾時或訊號中止），紅不算數');
                continue;
            }
            if (a.kind === 'measure' && r.number === null) {
                out.push(where('accept', a.i) + '：measure: 沒有印出數字（' + r.argv.join(' ') + '），不滿足不算數');
                continue;
            }
            if (a.kind === 'run' && r.exit === 0) {
                out.push(where('accept', a.i) + '：run: 現在已經綠（' + r.argv.join(' ') + ' exit 0），ready 條目的 run: 必須現在紅');
            }
            if (a.kind === 'measure' && r.ok) {
                out.push(where('accept', a.i) + '：measure: 現在已經滿足（印出 ' + r.number + ' ' + a.op + ' ' + a.num + '），ready 條目的 measure: 必須現在還不滿足');
            }
        }
    }
    return out;
}

module.exports = { sections, lint, runCheck, acceptHash };
