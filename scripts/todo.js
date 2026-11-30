#!/usr/bin/env node
'use strict';

// The one writer of TODO entry files, a thin wrapper over lib/todo.js.
//
//   node todo.js list    [--root <dir>]
//   node todo.js new     --root <absolute dir> --label <w> --title <t> --description <d> --state <s> --body <text>
//                        a relative --root, or a file landing outside it, is refused (todo-11)
//                        [--link <path>] [--group <title> --timing <cond> --stamp YYYY-MM-DD] [--id <id>]
//                        [--from <judgement>]...  each judgement's 不要／不採用 lines must be named or cited
//   node todo.js done    <id> --sha <sha> --session <id> [--ran <output file>] [--user "<原話>"] [--disposition done|measured-no-change|abandoned] [--reason <text>] [--record <text> --commits <sha,sha>]
//                        an entry whose ## 驗收 has run:/measure: needs --ran, one with user: needs --user (R6)
//   node todo.js amend   <id> [--timing <cond>] [--group <title>] [--stamp YYYY-MM-DD] [--append <text>] | amend <id> --state ready|decision
//   node todo.js rewrite <id> --body <file> --why <一句話> [--title <對象｜狀態>] [--description <現在：… 缺什麼：… 不補會怎樣：…>] [--from <judgement>]... [--state ready|decision|watch|blocked --group --timing]
//   node todo.js lint    --all | lint <id>
//   node todo.js reopen  <id> --why "<失敗行>" --test <tests/x.test.js|station-ui/src/x.test.tsx>   done → ready, locked on that test (R7)
//   node todo.js migrate [--root <dir>]

const { parseArgs } = require('node:util');

const fs = require('node:fs');
const path = require('node:path');
const { checkFile, PATHISH, resolveRef } = require('./docs-check.js');
const todo = require('../lib/todo.js');
const { resolveRoot } = require('../lib/registry.js');
const { lint, acceptHash, sections } = require('../lib/todolint.js');

// todo-acceptance §2: `<plugin>` in a run: line is this plugin's root, the
// directory above scripts/.
const PLUGIN = path.join(__dirname, '..');

// A refusal with one violation a line, indented, under the head that says
// what was not done.
function refusal(head, lines) {
    return ['fankeel todo: ' + head].concat(lines.map((v) => '  ' + v)).join('\n');
}

// The judgement files a body names by path, as `lint` takes them for
// `froms` where nobody typed --from: `lint --all` and `amend --state` ask an
// entry already filed, whose --from was never recorded.
const JUDGEMENT_PATH = /[A-Za-z0-9_./-]*judgements\/[A-Za-z0-9_.-]+\.md/g;
function judgementPaths(root, body) {
    const out = [];
    for (const m of String(body || '').matchAll(JUDGEMENT_PATH)) {
        const rel = m[0].replace(/^\.\//, '');
        if (!out.includes(rel) && fs.existsSync(path.join(root, rel))) out.push(rel);
    }
    return out;
}

// The hash of the body as the file now holds it — parse trims it, and
// todo-check and close read it the same way.
function hashOnDisk(file) {
    return acceptHash(todo.parse(fs.readFileSync(file, 'utf8')).body);
}

// An open entry as rewrite and amend --state take it: the file, its text
// before the change (to put back), and its fields; or why it cannot change.
function openEntry(root, id) {
    if (!todo.ID.test(String(id || ''))) return { refused: 'fankeel todo: "' + id + '" is not a lowercase kebab id' };
    const folder = todo.folderOf(root);
    if (!folder) return { refused: 'fankeel todo: no todo folder under ' + root };
    const file = folder + '/' + id + '.md';
    const full = path.join(root, file);
    if (!fs.existsSync(full)) return { refused: 'fankeel todo: no entry ' + id + ' in ' + folder };
    const before = fs.readFileSync(full, 'utf8');
    const entry = todo.parse(before);
    if (entry.state === 'done') return { refused: 'fankeel todo: ' + id + ' is already done; only an open entry changes' };
    return { file, path: full, before, entry };
}

// Refuse a blocked or watch state with no group or no on:/after:/upstream:/if: timing.
const TIMED_KIND = { blocked: /^(on|after|upstream):\s*\S/i, watch: /^if:\s*\S/i };
function timingRefusal(state, group, timing) {
    if (!TIMED_KIND[state]) return null;
    if (group && TIMED_KIND[state].test(timing)) return null;
    return 'fankeel todo: --state ' + state + ' needs --group <title> and --timing '
        + (state === 'blocked' ? 'on: after: upstream:' : 'if:') + ' — what it waits for';
}

// todo-acceptance §3: an --append that reads as a heading or an item of the
// three sections is the back door rewrite closes.
const SECTION_TEXT = /##\s*(?:要做的|驗收|不算完成)|(?:^|\s)(?:run|measure|user|touch|limit|skip):\s|(?:^|\n)\s*- /;

// Why `new` refuses a description, or null when gapOf accepts it: the marker
// missing, repeated or out of place, so the message says which one to fix.
function gapRefusal(description) {
    if (todo.gapOf(description)) return null;
    const t = String(description || '').replace(/\s+/g, ' ').trim();
    const head = 'fankeel todo: --description needs 現在：… 缺什麼：… 不補會怎樣：…, each once and in that order';
    const count = (m) => t.split(m).length - 1;
    const missing = todo.GAP_MARKERS.filter((m) => count(m) === 0);
    if (missing.length) return head + ' — missing ' + missing.join(' ');
    const twice = todo.GAP_MARKERS.filter((m) => count(m) > 1);
    if (twice.length) return head + ' — more than once: ' + twice.join(' ');
    const order = todo.GAP_MARKERS.slice().sort((a, b) => t.indexOf(a) - t.indexOf(b));
    if (order.join(' ') !== todo.GAP_MARKERS.join(' ')) return head + ' — out of order: ' + order.join(' ');
    if (!t.startsWith(todo.GAP_MARKERS[0])) return head + ' — text before ' + todo.GAP_MARKERS[0];
    return head + ' — a part is empty';
}

// todo-9: tests/source.test.js:228-264 fails the whole suite on a repository
// path written bare in a frontmatter value nothing reads, and description and
// title are two of those. The same words, the same PATHISH, the same "only if
// it resolves", asked before the file exists instead of after a seven-minute
// run. Words break at whitespace, commas and CJK text or punctuation; a code
// span is removed whole first and is docs-check's to read.
const BREAK = /[\s,　-〿＀-￯一-鿿]+/;
function barePaths(root, value) {
    const from = path.posix.join(todo.folderOf(root) || '.', 'new.md');
    const out = [];
    for (const word of String(value || '').replace(/`[^`]*`/g, ' ').split(BREAK)) {
        if (word.includes('`')) continue;
        const ref = word.replace(/^["']+|["'.]+$/g, '').replace(/:\d+(?:-\d+)?$/, '');
        if (!ref || !PATHISH.test(ref)) continue;
        if (resolveRef(root, from, ref) === null) continue;
        if (!out.includes(ref)) out.push(ref);
    }
    return out;
}

// handoff-upstream §4: a judgement the entry is opened from, as negations
// (lib/upstream.js) takes it — the path relative to root in posix, the text,
// and the number of its H1 `# <n> — …` (null when it has none).
function judgementOf(root, abs) {
    const text = fs.readFileSync(abs, 'utf8');
    const m = /^#\s+(\d+)\s+—/m.exec(text);
    return { file: path.relative(root, abs).split(path.sep).join('/'), text, number: m ? Number(m[1]) : null };
}

// todo-11: a todo-writer sent from a worktree session filed into the main
// checkout twice. A relative --root is joined onto findStateRoot(cwd)
// (lib/registry.js resolveRoot) and an agent's cwd is reset to the main
// checkout, so `new` takes only an absolute one; and the file it wrote must
// sit under that root once links are resolved — a junctioned folder under
// the root can carry it into another tree.
function realOf(p) {
    try {
        return fs.realpathSync.native(p);
    } catch (e) {
        return path.resolve(p);
    }
}

function insideRoot(root, file) {
    const rel = path.relative(realOf(root), realOf(file));
    return rel !== '' && rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel);
}

// R6 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §2): closing as
// done an entry whose ## 驗收 has run: or measure: takes this run's output
// (--ran <file>), one with user: the user's own words (--user). A sha alone
// is refused before close runs anything; null when nothing is owed.
function evidenceRefusal(root, id, disposition, ran, user) {
    if (disposition !== 'done' || !todo.ID.test(String(id || ''))) return null;
    const folder = todo.folderOf(root);
    const full = folder ? path.join(root, folder, id + '.md') : '';
    if (!full || !fs.existsSync(full)) return null;
    const entry = todo.parse(fs.readFileSync(full, 'utf8'));
    if (entry.state === 'done') return null;
    const kinds = sections(entry.body).accept.map((a) => a.kind);
    const needRan = kinds.includes('run') || kinds.includes('measure');
    const needUser = kinds.includes('user');
    if (!needRan && !needUser) return null;
    const said = String(user || '').trim();
    if (!ran && !said) return 'todo done: ' + id + ' 只有 sha，要 --ran 或 --user';
    if (needRan && !ran) return 'todo done: ' + id + ' 驗收有 run:／measure:，要 --ran <這次的輸出檔>';
    if (needUser && !said) return 'todo done: ' + id + ' 驗收有 user:，要 --user "<使用者原話>"';
    if (ran) {
        let text;
        try {
            text = fs.readFileSync(path.resolve(ran), 'utf8');
        } catch (e) {
            return 'todo done: ' + id + ' --ran ' + ran + ' 讀不到';
        }
        if (!text.trim()) return 'todo done: ' + id + ' --ran ' + ran + ' 是空的';
    }
    return null;
}

// What a close carried, under ## 驗收證據 after the three sections, which end
// at the next heading (lib/todolint.js blocks), so accept: does not move: the
// last EVIDENCE_TAIL lines of the --ran output in a text fence, and the user's
// words. It goes before a ## 完成紀錄 if one is there, so recordOf
// (lib/todo.js) keeps reading only the record. scripts/sha-only.js reads the
// heading as "has evidence". False when there was nothing to attach.
const EVIDENCE_HEADING = '## 驗收證據';
const EVIDENCE_TAIL = 40;
const RECORD_HEADING = '## 完成紀錄';
function attachEvidence(root, id, { at, ranFile, ranText, user } = {}) {
    const folder = todo.folderOf(root);
    if (!folder) throw new Error('no todo folder under ' + root);
    const full = path.join(root, folder, id + '.md');
    const e = todo.parse(fs.readFileSync(full, 'utf8'));
    const day = at || todo.isoDay(Date.now());
    const parts = [];
    const text = ranText !== undefined ? String(ranText) : (ranFile ? fs.readFileSync(path.resolve(ranFile), 'utf8') : '');
    if (text.trim()) {
        const lines = text.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n');
        const name = ranFile ? path.basename(ranFile) : 'output';
        const cut = lines.length > EVIDENCE_TAIL ? '，末 ' + EVIDENCE_TAIL + ' 行' : '';
        parts.push(day + ' 實跑輸出（' + name + '，' + lines.length + ' 行' + cut + '）：\n\n```text\n'
            + lines.slice(-EVIDENCE_TAIL).join('\n').replace(/```/g, "'''") + '\n```');
    }
    const said = String(user || '').replace(/\s+/g, ' ').trim();
    if (said) parts.push(day + ' 使用者原話：「' + said + '」');
    if (!parts.length) return false;
    const block = (e.body.includes(EVIDENCE_HEADING) ? '' : EVIDENCE_HEADING + '\n\n') + parts.join('\n\n');
    const at2 = e.body.indexOf(RECORD_HEADING);
    e.body = at2 === -1
        ? e.body + '\n\n' + block
        : e.body.slice(0, at2).replace(/\s+$/, '') + '\n\n' + block + '\n\n' + e.body.slice(at2);
    fs.writeFileSync(full, todo.serialize(e));
    return true;
}

// R7 (handoff-sweep §2): a done entry whose named test fails on a re-run goes
// back to ready, locked on that test — the failing line in its body, the
// three sections built from the test file, accept: from them; a description
// or title the open-entry rules refuse is replaced, the test backticked so
// no bare path lands in frontmatter. The entry lint (run: red now) and
// docs-check run as for new; a refusal leaves the file as it was.
const REOPEN_TEST = /^(?:tests\/[A-Za-z0-9_./-]+\.test\.js|station-ui\/src\/[A-Za-z0-9_./-]+\.test\.tsx?)$/;
const HAS_SECTIONS = /^## (?:要做的|驗收|不算完成)[ \t]*$/m;
const columns = (s) => Array.from(String(s)).reduce((n, ch) => n + (/[ᄀ-￿]/.test(ch) ? 2 : 1), 0);
function clip(s, max) {
    let out = '';
    for (const ch of Array.from(String(s))) {
        if (columns(out + ch) > max) break;
        out += ch;
    }
    return out;
}
function reopen(root, id, { why, test, at } = {}) {
    const no = (t) => ({ ok: false, text: 'todo reopen: ' + id + ' ' + t });
    if (!todo.ID.test(String(id || ''))) return no('不是 kebab id');
    const said = String(why || '').replace(/\s+/g, ' ').replace(/^#+\s*/, '').trim();
    if (!said) return no('要 --why "<失敗行>"');
    if (!REOPEN_TEST.test(String(test || '')) || !fs.existsSync(path.join(root, test))) {
        return no('要 --test tests/<檔>.test.js 或 station-ui/src/<檔>.test.tsx，且檔案在');
    }
    const folder = todo.folderOf(root);
    const file = folder ? folder + '/' + id + '.md' : '';
    const full = file ? path.join(root, file) : '';
    if (!full || !fs.existsSync(full)) return no('沒有這條');
    const before = fs.readFileSync(full, 'utf8');
    const e = todo.parse(before);
    if (e.state !== 'done') return no('不是 done，不用重開');
    if (HAS_SECTIONS.test(e.body)) return no('已有 ## 要做的／## 驗收／## 不算完成，不自動重開');
    const was = e.done || {};
    const day = at || todo.isoDay(Date.now());
    const cmd = test.startsWith('tests/') ? 'node --test ' + test : 'npx vitest run ' + test;
    const body = e.body + '\n\n' + day + ' 重開：' + test + ' 重跑不過——' + said
        + '（原本 ' + (was.at || '?') + ' 以 ' + (was.sha || '?') + ' 關閉，沒有附實跑輸出）\n\n'
        + ['## 要做的', '', '- ' + test + ' 重跑不過，修到過', '', '## 驗收', '', '- run: ' + cmd, '',
            '## 不算完成', '', '- skip: ' + test].join('\n');
    const next = Object.assign({}, e, { state: 'ready', done: null, group: '', timing: '', stamp: '', body, accept: acceptHash(body) });
    if (!todo.gapOf(next.description)) {
        next.description = '現在：這條在 ' + (was.at || '之前') + ' 標了完成，但 `' + test + '` 這次重跑不過。'
            + '缺什麼：關閉時沒有附實跑輸出，壞掉沒人看到。不補會怎樣：條目寫著做完，功能其實是壞的，後來的人照錯的狀態往下做。';
    }
    if (!todo.barTitle(next.title)) {
        const tail = '｜重跑不過';
        next.title = clip(String(next.title || id).replace(/｜/g, ' ').trim(), todo.MAX_TITLE_WIDTH - columns(tail)) + tail;
    }
    const lintSaid = lint(body, { state: 'ready', froms: judgementPaths(root, body), root, plugin: PLUGIN });
    if (lintSaid.length) return { ok: false, text: refusal('not reopened ' + id + ' — as a ready entry the body fails the entry lint (lib/todolint.js):', lintSaid) };
    fs.writeFileSync(full, todo.serialize(next));
    const found = checkFile(root, file, 'todo');
    if (found.length) {
        fs.writeFileSync(full, before);
        return { ok: false, text: ['todo reopen: ' + id + ' not reopened — the entry names what the tree does not have:']
            .concat(found.map((f) => '  ' + f.tag + ': ' + f.what)).join('\n') };
    }
    return { ok: true, file };
}

// The title and description checks `new` and `rewrite` share; a flag not
// given (rewrite keeps the old value) is not checked.
function headRefusal(root, title, description, hasTitle, hasDescription) {
    if (hasDescription) {
        const gapSaid = gapRefusal(description);
        if (gapSaid) return gapSaid;
    }
    if (hasTitle && !todo.barTitle(title)) {
        return 'fankeel todo: --title is 對象｜狀態 — one full-width ｜ with text on both sides, not "' + title + '"';
    }
    for (const [flag, value, given] of [['title', title, hasTitle], ['description', description, hasDescription]]) {
        const bare = given ? barePaths(root, value) : [];
        if (bare.length) {
            return 'fankeel todo: --' + flag + ' names ' + bare.join(', ') + ' bare — a frontmatter'
                + ' value nothing reads, which tests/source.test.js fails the suite on. Wrap it in backticks,'
                + ' or put it in --link or --body.';
        }
    }
    return '';
}

const USAGE = [
    'usage: todo.js list | new --label --title --description --state --body [--root <absolute dir>] [--link --group --timing --stamp --id --from <judgement>...]',
    '       | done <id> --sha <sha> --session <id> [--ran <file>] [--user "<原話>"] [--disposition done|measured-no-change|abandoned] [--reason <text>] [--record <text> --commits <sha,sha>] | migrate    [--root <dir>]',
    '       | amend <id> [--timing <cond>] [--group <title>] [--stamp YYYY-MM-DD] [--append <text>] | amend <id> --state ready|decision',
    '       | rewrite <id> --body <file> --why <一句話> [--title <對象｜狀態>] [--description <現在：… 缺什麼：… 不補會怎樣：…>] [--from <judgement>]... [--state ready|decision|watch|blocked --group --timing] | lint --all | lint <id> | reopen <id> --why <失敗行> --test <file>',
].join('\n');

const FLAGS = ['root', 'label', 'title', 'description', 'state', 'body', 'link', 'group', 'timing', 'stamp', 'id',
    'sha', 'session', 'disposition', 'at', 'record', 'commits', 'append', 'reason', 'why', 'ran', 'user', 'test'];

function main(argv, now) {
    const at = now === undefined ? Date.now() : now;
    const options = {};
    for (const f of FLAGS) options[f] = { type: 'string' };
    options.from = { type: 'string', multiple: true };
    options.all = { type: 'boolean' };
    const { values, positionals } = parseArgs({ args: argv, strict: false, allowPositionals: true, options });
    const str = (k) => (typeof values[k] === 'string' ? values[k] : '');
    const root = resolveRoot(str('root') || undefined);
    const [cmd, arg] = positionals;
    try {
        if (cmd === 'list') {
            const loaded = todo.load(root, at);
            if (!loaded || loaded.mode !== 'folder') {
                return { text: 'fankeel todo: no todo folder under ' + root + ' — list reads entry files only', ok: false };
            }
            const open = loaded.all.filter((e) => e.state !== 'done');
            const lines = open.map((e) => e.state + ' ' + e.id + ' — ' + e.title);
            lines.push(open.length + ' open');
            return { text: lines.join('\n'), ok: true };
        }
        if (cmd === 'new') {
            const given = str('root');
            if (given && !path.isAbsolute(given)) {
                return { text: 'fankeel todo: --root ' + given + ' is relative — new takes the absolute root the brief'
                    + ' names; a relative one is joined onto the state root above the cwd (resolveRoot,'
                    + ' lib/registry.js), which from a worktree session can be the main checkout', ok: false };
            }
            const state = str('state') || 'decision';
            const body = str('body');
            if (!body.trim()) {
                return { text: 'fankeel todo: --body <text> is required — three sections: ## 要做的,'
                    + ' ## 驗收 (items led by run:, measure: or user:) and ## 不算完成', ok: false };
            }
            // todo-acceptance §2: the three sections, their items, the run:
            // and measure: lines run once, and the judgement rule — every
            // judgement the body names has its path and a --from. Before the
            // description, so the body is what a writer fixes first.
            const froms = [].concat(values.from || []).filter((f) => typeof f === 'string' && f)
                .map((f) => f.replace(/\\/g, '/').replace(/^\.\//, ''));
            // handoff-upstream §4: read every --from before writing, so a
            // judgement that is not there refuses with nothing on disk.
            const upstream = [];
            for (const f of froms) {
                const abs = path.resolve(root, f);
                if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
                    return { text: 'fankeel todo: --from ' + f + ' not found — the judgement this entry is opened from', ok: false };
                }
                upstream.push(judgementOf(root, abs));
            }
            const said = lint(body, { state, froms, root, plugin: PLUGIN });
            if (said.length) {
                return { text: refusal('not filed — the body fails the entry lint (lib/todolint.js):', said), ok: false };
            }
            // todo-gap §2: every state, after the body — the description is
            // 現在：… 缺什麼：… 不補會怎樣：…, the title 對象｜狀態.
            const headSaid = headRefusal(root, str('title'), str('description'), true, true);
            if (headSaid) return { text: headSaid, ok: false };
            const made = todo.add(root, {
                id: str('id'), label: str('label'), title: str('title'), description: str('description'), state,
                link: str('link'), group: str('group'), timing: str('timing'), body, accept: acceptHash(body.trim()),
                stamp: str('stamp') || (state === 'blocked' || state === 'watch' ? todo.isoDay(at) : ''),
            });
            if (!insideRoot(root, made.path)) {
                const landed = realOf(made.path);
                fs.unlinkSync(made.path);
                return { text: 'fankeel todo: not filed — ' + made.file + ' landed at ' + landed + ', outside --root '
                    + root + ' — a link under the root leads out of it; file from the tree the entry belongs to', ok: false };
            }
            // docs-check-1: an open entry is checked as a reference page is the
            // moment it is filed — a path that is gone, a symbol nothing
            // declares, a cited line that no longer holds its quote — and
            // refused, with its file removed, rather than read later with
            // confidence. A file still to be written is named without backticks.
            const found = checkFile(root, made.file, 'todo');
            if (found.length) {
                fs.unlinkSync(made.path);
                return { text: ['fankeel todo: not filed — the entry names what the tree does not have:']
                    .concat(found.map((f) => '  ' + f.tag + ': ' + f.what)).join('\n'), ok: false };
            }
            // handoff-upstream §4: what the judgement forbids has to reach the
            // entry, by its keyword or by a cite of its line; one that does not
            // is refused the way checkFile refuses, file removed.
            if (upstream.length) {
                const { negations } = require('../lib/upstream.js');
                const missed = negations(upstream, fs.readFileSync(made.path, 'utf8'));
                if (missed.length) {
                    fs.unlinkSync(made.path);
                    return { text: ['fankeel todo: not filed — the entry leaves out what the judgement forbids:']
                        .concat(missed.map((m) => 'MISSING: ' + m.file + ':' + m.line + ' 「' + m.keyword + '」')).join('\n'), ok: false };
                }
            }
            return { text: 'fankeel todo: ' + made.file, ok: true };
        }
        if (cmd === 'done') {
            if (!arg) return { text: USAGE, ok: false };
            const owed = evidenceRefusal(root, arg, str('disposition') || 'done', str('ran'), str('user'));
            if (owed) return { text: owed, ok: false };
            let shut;
            try {
                shut = todo.close(root, arg, { sha: str('sha'), session: str('session'),
                    disposition: str('disposition'), reason: str('reason'),
                    transcriptOf: require('../lib/detail.js').harnessTranscriptOf, turnsOf: require('../lib/conversation.js').turnsOf,
                    at: str('at') || todo.isoDay(at), record: str('record'),
                    commits: (str('commits') || '').split(',').map((s) => s.trim()).filter(Boolean) });
            } catch (e) {
                // todo-acceptance §4: close marks the throw that carries its failed
                // checks, one a line; every one is printed, and land stops on it.
                // Any other throw (no entry, already done) is its own message.
                if (!(e && e.checks)) throw e;
                const lines = String((e && e.message) || e).split('\n').filter((l) => l.trim());
                return { text: refusal('not closed ' + arg + ' — every check that did not pass:', lines), ok: false };
            }
            if (shut.done) attachEvidence(root, arg, { at: str('at') || todo.isoDay(at), ranFile: str('ran'), user: str('user') });
            return { text: 'fankeel todo: closed ' + shut.file, ok: true };
        }
        if (cmd === 'reopen') {
            if (!arg) return { text: USAGE, ok: false };
            const back = reopen(root, arg, { why: str('why'), test: str('test'), at: str('at') || todo.isoDay(at) });
            return back.ok ? { text: 'fankeel todo: reopened ' + back.file, ok: true } : { text: back.text, ok: false };
        }
        if (cmd === 'amend') {
            if (!arg) return { text: USAGE, ok: false };
            if (!todo.ID.test(arg)) return { text: 'fankeel todo: "' + arg + '" is not a lowercase kebab id', ok: false };
            const toState = str('state');
            if (toState) {
                if (['timing', 'group', 'stamp', 'append'].some((k) => str(k))) {
                    return { text: 'fankeel todo: --state goes alone; amend the timing, group, stamp or append in a second call', ok: false };
                }
                if (!['ready', 'decision'].includes(toState)) {
                    return { text: 'fankeel todo: --state takes ready or decision — not "' + toState + '"; to wait again, todo.js rewrite'
                        + ' <id> --body <file> --why <一句話> --state blocked|watch --group <title> --timing <cond>', ok: false };
                }
                const open = openEntry(root, arg);
                if (open.refused) return { text: open.refused, ok: false };
                if (open.entry.accept !== acceptHash(open.entry.body)) {
                    return { text: 'fankeel todo: not amended — ' + arg + ': accept: is ' + (open.entry.accept ? 'not the hash of its three sections' : 'missing')
                        + '; lock it first with todo.js rewrite <id> --body <file> --why <一句話> --state ' + toState, ok: false };
                }
                const said = lint(open.entry.body, { state: toState, froms: judgementPaths(root, open.entry.body), root, plugin: PLUGIN });
                if (said.length) {
                    return { text: refusal('not amended — as a ' + toState + ' entry the body fails the entry lint (lib/todolint.js):', said), ok: false };
                }
                fs.writeFileSync(open.path, todo.serialize(Object.assign({}, open.entry, { state: toState, group: '', timing: '', stamp: '' })));
                return { text: 'amended: ' + open.file, ok: true };
            }
            if (str('append') && SECTION_TEXT.test(str('append'))) {
                return { text: 'fankeel todo: not amended — --append "' + str('append') + '" reads as a line of ## 要做的／## 驗收／## 不算完成;'
                    + ' those change only through todo.js rewrite <id> --body <file> --why <一句話>', ok: false };
            }
            // The docs-check new applies, asked of what this amendment brings
            // in: a finding the entry already had is not this command's to
            // refuse, or an entry with one stale cite could never be amended.
            const folder = todo.folderOf(root);
            const rel = folder ? folder + '/' + arg + '.md' : '';
            const key = (f) => f.tag + '\n' + f.what;
            const had = rel && fs.existsSync(path.join(root, rel)) ? new Set(checkFile(root, rel, 'todo').map(key)) : new Set();
            const made = todo.amend(root, arg, { timing: str('timing'), group: str('group'), stamp: str('stamp'),
                append: str('append'), at: todo.isoDay(at) });
            // serialize carries accept: through; a change that moves the hash
            // wrote into the three sections.
            const kept = todo.parse(made.before).accept;
            if (kept && hashOnDisk(made.path) !== kept) {
                fs.writeFileSync(made.path, made.before);
                return { text: 'fankeel todo: not amended — the change lands inside ## 要做的／## 驗收／## 不算完成 and accept:'
                    + ' would no longer match; change those with todo.js rewrite', ok: false };
            }
            const found = checkFile(root, made.file, 'todo').filter((f) => !had.has(key(f)));
            if (found.length) {
                fs.writeFileSync(made.path, made.before);
                return { text: ['fankeel todo: not amended — the change names what the tree does not have:']
                    .concat(found.map((f) => '  ' + f.tag + ': ' + f.what)).join('\n'), ok: false };
            }
            return { text: 'amended: ' + made.file, ok: true };
        }
        if (cmd === 'rewrite') {
            if (!arg) return { text: USAGE, ok: false };
            const why = str('why').replace(/\s+/g, ' ').trim();
            if (!why) return { text: 'fankeel todo: rewrite needs --why <一句話> — the reason the acceptance changes, kept in the body', ok: false };
            const src = str('body') ? path.resolve(str('body')) : '';
            if (!src || !fs.existsSync(src) || !fs.statSync(src).isFile()) {
                return { text: 'fankeel todo: rewrite needs --body <file> — the whole new body, read from that file', ok: false };
            }
            const open = openEntry(root, arg);
            if (open.refused) return { text: open.refused, ok: false };
            const hasTitle = !!str('title');
            const hasDescription = !!str('description');
            const headSaid = headRefusal(root, str('title'), str('description'), hasTitle, hasDescription);
            if (headSaid) return { text: headSaid, ok: false };
            const state = str('state') || open.entry.state;
            if (!['ready', 'decision', 'blocked', 'watch'].includes(state)) {
                return { text: 'fankeel todo: --state is ready, decision, blocked or watch — not "' + state + '"', ok: false };
            }
            const timed = state === 'blocked' || state === 'watch';
            const group = timed ? (str('group') || (state === open.entry.state ? open.entry.group : '')) : '';
            const timing = timed ? (str('timing') || (state === open.entry.state ? open.entry.timing : '')).replace(/\.$/, '') : '';
            const timingSaid = timingRefusal(state, group, timing);
            if (timingSaid) return { text: timingSaid, ok: false };
            const froms = [].concat(values.from || []).filter((f) => typeof f === 'string' && f)
                .map((f) => f.replace(/\\/g, '/').replace(/^\.\//, ''));
            const upstream = [];
            for (const f of froms) {
                const abs = path.resolve(root, f);
                if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
                    return { text: 'fankeel todo: --from ' + f + ' not found — the judgement this entry is opened from', ok: false };
                }
                upstream.push(judgementOf(root, abs));
            }
            const fresh = fs.readFileSync(src, 'utf8').trim();
            const body = fresh + '\n\n驗收改過：' + todo.isoDay(at) + ' ' + why;
            const said = lint(body, { state, froms, root, plugin: PLUGIN });
            if (said.length) return { text: refusal('not rewritten — the body fails the entry lint (lib/todolint.js):', said), ok: false };
            const stamp = timed ? (state === open.entry.state && open.entry.stamp ? open.entry.stamp : todo.isoDay(at)) : '';
            const heads = {};
            if (hasTitle) heads.title = str('title');
            if (hasDescription) heads.description = str('description');
            fs.writeFileSync(open.path, todo.serialize(Object.assign({}, open.entry, heads, { state, group, timing, stamp, body, accept: acceptHash(body) })));
            const found = checkFile(root, open.file, 'todo');
            if (found.length) {
                fs.writeFileSync(open.path, open.before);
                return { text: refusal('not rewritten — the body names what the tree does not have:', found.map((f) => f.tag + ': ' + f.what)), ok: false };
            }
            if (upstream.length) {
                const { negations } = require('../lib/upstream.js');
                const missed = negations(upstream, fs.readFileSync(open.path, 'utf8'));
                if (missed.length) {
                    fs.writeFileSync(open.path, open.before);
                    return { text: ['fankeel todo: not rewritten — the entry leaves out what the judgement forbids:']
                        .concat(missed.map((m) => 'MISSING: ' + m.file + ':' + m.line + ' 「' + m.keyword + '」')).join('\n'), ok: false };
                }
            }
            return { text: 'fankeel todo: rewrote ' + open.file, ok: true };
        }
        if (cmd === 'lint') {
            if (values.all !== true && !arg) return { text: USAGE, ok: false };
            const loaded = todo.load(root, at);
            if (!loaded || loaded.mode !== 'folder') return { text: 'fankeel todo lint: no todo folder under ' + root, ok: false };
            // Open entries only: a done one is history and keeps the format it closed with.
            const open = loaded.all.filter((e) => e.state !== 'done' && (values.all === true || e.id === arg));
            if (!open.length && values.all !== true) return { text: 'fankeel todo lint: no open entry ' + arg, ok: false };
            const lines = [];
            let failing = 0;
            for (const e of open) {
                const said = lint(e.body, { state: e.state, froms: judgementPaths(root, e.body), root, plugin: PLUGIN });
                const kept = e.accept;
                if (!kept) said.push('no accept: line — file it with todo.js new, or todo.js rewrite <id> --body <file> --why <一句話>');
                else if (kept !== acceptHash(e.body)) {
                    said.push('accept: does not match ## 要做的／## 驗收／## 不算完成 — they were edited by hand; change them with todo.js rewrite');
                }
                if (said.length) failing++;
                for (const v of said) lines.push(e.id + ': ' + v);
            }
            return { text: ['fankeel todo lint: ' + open.length + ' entries, ' + failing + ' failing'].concat(lines).join('\n'), ok: failing === 0 };
        }
        if (cmd === 'migrate') {
            const r = todo.migrate(root, at);
            const lines = ['fankeel todo migrate: ' + r.open + ' open, ' + r.done + ' done, ' + r.left.length
                + ' not migrated, TODO.md removed' + (r.left.length ? ' — under no known heading; re-add each with todo.js new:' : '')];
            for (const l of r.left) lines.push('  TODO.md:' + l.line + '  ' + l.text);
            for (const w of r.warned) lines.push('  could not date ' + w.sha + ': ' + w.why + ' — used today');
            return { text: lines.join('\n'), ok: true };
        }
    } catch (e) {
        return { text: 'fankeel todo: ' + e.message, ok: false };
    }
    return { text: USAGE, ok: false };
}

if (require.main === module) {
    const { text, ok } = main(process.argv.slice(2));
    process.stdout.write(text + '\n');
    process.exit(ok ? 0 : 1);
}

module.exports = { main, attachEvidence, EVIDENCE_HEADING, reopen };
