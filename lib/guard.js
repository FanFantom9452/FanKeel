'use strict';

// The hard half of collision handling. The injected warning tells you another
// session is in this file; this refuses the edit.
//
// It exists because the argument that killed the survey stage's discipline text
// applies here too: an instruction to check before editing is agreed with and
// then skipped, which is precisely how two terminals end up overwriting each
// other. A warning that only ever warns is that instruction wearing a hook.
//
// It asks by default since 2026-08-30, and refuses only when asked to. A claim
// is recorded after the edit that earned it, so the first edit into a file is
// never claimed at the moment a neighbour looks — which is a reason the guard
// misses collisions, not a reason to miss all of them. What it does buy is the
// distance between the two modes: an `ask` nobody chose costs a keypress, so it
// can be the default, and a `deny` nobody chose would cost the work, so it
// cannot. Opt *out* per task, per session, with the same one field.

const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { baseAgent } = require('./agentfile.js');
const { execFileSync } = require('node:child_process');
const { posix } = require('./tracked.js');

const { entriesOverlap, overlapPaths } = require('./overlap.js');
const { claimsOf, seenOf, preanswerOf } = require('./registry.js');
const { isLive } = require('./live.js');
const { dirFor } = require('./handoff.js');
const { compile: compileRules } = require('./preanswer-rules.js');

// Resolved from this file rather than left to the reader, for the reason
// `lib/render.js` gives about its own scripts: a command printed into a session
// has to run exactly as printed, from whatever directory that session is in.
const TASK_SCRIPT = path.join(__dirname, '..', 'scripts', 'task.js');
const WAIT_SCRIPT = path.join(__dirname, '..', 'scripts', 'wait.js');

// `ask` puts the collision in front of the user at the moment of the edit and
// lets them decide; `deny` refuses outright; `off` and a bare `false` are the
// two ways to say neither. Anything else, the field missing included, asks.
//
// It defaulted to off until 2026-08-30, and the reason on the record was that a
// block is only as good as the `scope` field somebody declared. Nothing declares
// a scope any more — `hooks/touch.js` and `lib/dirty.js` observe the paths
// instead — so that reason went out with the field it named.
//
// What was left was the fear of locking somebody out of their own repository,
// and that is an argument about `deny` rather than about `ask`. An `ask` nobody
// chose costs one keypress, and the text under it names the holding task and
// prints the command that puts the claim down. The gaps in `lib/dirty.js` are
// not an argument either way: every one of them makes the guard *miss* a
// collision, and missing one is exactly what the old default did on purpose.
//
// Which way an unrecognised word falls is the whole decision in miniature.
// Somebody who wrote one this does not know did not ask to be unguarded, so it
// lands on the reading they can undo.
function guardMode(data) {
    const raw = data && data.guard;
    if (raw === false || raw === 'off') return null;
    if (raw === 'deny') return 'deny';
    return 'ask';
}

// Repository-relative, forward slashes, or null for anything outside the project
// root. A file elsewhere on the machine is not this registry's business, and no
// claim could have named it anyway.
function relPath(root, file) {
    if (typeof root !== 'string' || typeof file !== 'string' || !root || !file) return null;
    let rel;
    try {
        rel = path.relative(root, path.resolve(root, file));
    } catch (e) {
        return null;
    }
    if (!rel || rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) return null;
    return posix(rel);
}

const covers = (claims, rel) =>
    Array.isArray(claims) && claims.some((c) => entriesOverlap(c, rel));

// Edit and Write carry `file_path`; NotebookEdit carries `notebook_path`. A tool
// with neither is not a write this can reason about.
function targetOf(payload) {
    const input = (payload && payload.tool_input) || {};
    for (const key of ['file_path', 'notebook_path']) {
        if (typeof input[key] === 'string' && input[key]) return input[key];
    }
    return null;
}

const startedAt = (data) => {
    const t = Date.parse((data && data.started) || '');
    return Number.isNaN(t) ? null : t;
};

// Whose claim on this file is older. Only asked when both sides hold the file,
// and it is what stops two sessions that both touched it from blocking each
// other into a stalemate: the first claim holds, the second yields.
//
// A claim with no readable start time cannot win one of these. Mine having none
// loses by the same rule, so the tie-break never depends on which side is asking.
function claimedFirst(theirs, mine) {
    const t = startedAt(theirs);
    if (t === null) return false;
    const m = startedAt(mine);
    if (m === null) return true;
    return t < m;
}

// The live sessions that hold this file against me, newest claim last.
//
// Dead sessions are deliberately not among them, and `liveState` is what says
// which those are: a process that exited holds nothing, and a terminal killed
// yesterday would otherwise hold a file shut until somebody found the JSON and
// edited it by hand. Liveness that could not be measured answers true for
// everyone, and that direction was chosen while the default was a warning. It
// survives the default becoming `ask` because an unmeasurable registry now
// costs a prompt that names its holder and passes on one keypress. `deny` is
// where it would cost something real, and `deny` is the one nobody gets by
// default.
//
// Left that way on 2026-08-31, after asking whether `deny` should flip it. It
// should not. `deny` is opt-in, and `reasonFor` ends every refusal it produces
// with the `guard off` command, so a lockout from a registry this cannot read
// describes itself and is one command from over. Flipping it would turn the one
// mode somebody chose because a missed collision is unacceptable into the one
// mode that misses every collision the moment a directory stops being readable.
// The current direction is pinned by the test named `when liveness cannot be
// measured, every active claim blocks` in tests/guard.test.js.
function blockers(mine, others, rel, liveState) {
    if (!rel) return [];
    const alive = (Array.isArray(others) ? others : []).filter((o) => o
        && isLive(liveState, o.sessionId, o.data && o.data.configDir));
    const pool = [{ data: mine }].concat(alive);
    const mineHolds = covers(effectiveClaims(mine, pool), rel);
    const out = [];
    for (const other of alive) {
        const data = other.data;
        if (treeOf(data) !== treeOf(mine)) continue;
        // Only a hook-seen write blocks. A `seen` path is git's, and git names
        // no writer: a neighbour's pass picks up our own untracked file before
        // our next prompt records it, and on 2026-09-27 that denied our edit.
        // `seen` still counts toward the warning, through `effectiveClaims`.
        if (!covers(claimsOf(data), rel)) continue;
        if (mineHolds && !claimedFirst(data, mine)) continue;
        out.push(other);
    }
    return out;
}

// Everything `blockers` hands back is live by measurement — its process is still
// running. `clear` does not measure that; it gates on how long ago the entry was
// last seen — the `isStale` check in `cmdClear` — and the two no longer answer
// together. So the command carries `--force`, which is the one form that works
// whichever of them the holder happens to be.
//
// `adopt` is not offered as a way out. A guarded session owns an active task by
// definition, and that is exactly the caller `cmdAdopt` refuses.
function reasonFor(rel, holders, sessionId) {
    const lines = [
        'fankeel: ' + rel + ' is claimed by ' +
        (holders.length === 1 ? 'another live session' : holders.length + ' other live sessions') + '.',
        '',
    ];
    for (const h of holders) {
        const data = (h && h.data) || {};
        const task = (typeof data.task === 'string' && data.task.trim()) || 'untitled';
        const stage = (typeof data.stage === 'string' && data.stage.trim()) || '?';
        lines.push('  - ' + task + ' @ ' + stage);
        lines.push('    node ' + TASK_SCRIPT + ' clear ' + h.sessionId + ' --force --session ' + sessionId);
    }
    lines.push('');
    lines.push('To wait for it without a person: run the line below with Bash');
    lines.push('run_in_background and end your turn. It exits once the file is free, and');
    lines.push('that exit wakes you. A stage agent runs it in the foreground instead, and');
    lines.push('runs it again when it prints `still held`.');
    lines.push('  node ' + WAIT_SCRIPT + ' --path ' + rel + ' --session ' + sessionId);
    lines.push('');
    lines.push('Or ask that session to move off the file. The clear command under each');
    lines.push('task puts the claim down without taking the task over, for the case');
    lines.push('where you can see the terminal is gone and the registry cannot.');
    lines.push('');
    lines.push('`--force` is printed rather than left to you: what blocks here is a running');
    lines.push('process, but `clear` asks how long ago the entry was last seen. A holder that');
    lines.push('spoke recently is refused without it, and one that has been quiet all day is');
    lines.push('not — live either way. Forcing deletes nothing, and the entry stays');
    lines.push('adoptable, though not by this session, which owns an active task of its own');
    lines.push('and would be refused.');
    lines.push('');
    lines.push('To go back to warnings only:');
    lines.push('  node ' + TASK_SCRIPT + ' guard off --session ' + sessionId);
    return lines.join('\n');
}

// null means say nothing, which is what every path that is not a live collision
// returns. A PreToolUse hook that answers "allow" on every unrelated edit is a
// hook that overrides the user's own permission rules for tools it knows nothing
// about.
function decide({ mine, sessionId, others, root, file, liveState }) {
    const mode = guardMode(mine);
    if (!mode) return null;
    const rel = logicalFile(root, file);
    if (!rel) return null;
    const holders = blockers(mine, others, rel, liveState);
    if (!holders.length) return null;
    return { decision: mode, reason: reasonFor(rel, holders, sessionId) };
}

// The worktree `task.js start` opened for a task, or null. `path` is
// relative to the registry root, forward slashes.
function worktreeOf(data) {
    const wt = data && data.worktree;
    if (!wt || typeof wt.path !== 'string' || !wt.path.trim()) return null;
    return { path: wt.path.trim(), branch: typeof wt.branch === 'string' ? wt.branch : '' };
}

// Which checkout a record works in: '' for the main tree, else its worktree.
function treeOf(data) {
    const wt = worktreeOf(data);
    return wt ? wt.path : '';
}

// The paths that count against a neighbour: every `claims` entry, and each
// `seen` entry that no live session in the same tree holds in its own
// `claims` or `seen`. Git names no writer and a shared tree shows every
// session every dirty file, so a path two sessions both merely saw is
// nobody's, and one a neighbour edited through a hook is that neighbour's.
// `liveOthers` holds `{ data }` entries; `data` itself is skipped by identity.
function effectiveClaims(data, liveOthers) {
    const heard = [];
    for (const o of Array.isArray(liveOthers) ? liveOthers : []) {
        const d = o && o.data;
        if (!d || d === data || treeOf(d) !== treeOf(data)) continue;
        heard.push(...claimsOf(d), ...seenOf(d));
    }
    const out = claimsOf(data).slice();
    for (const p of seenOf(data)) {
        if (!covers(out, p) && !covers(heard, p)) out.push(p);
    }
    return out;
}

// What `mine` and one live neighbour share, split by tree: `clash` in one
// checkout, `merge` across two, which meet only when land merges. `alive` is
// every live neighbour, `other` among them.
function sharedWith(mine, other, alive) {
    const pool = [{ data: mine }].concat(Array.isArray(alive) ? alive : []);
    const theirs = other && other.data;
    const paths = overlapPaths(effectiveClaims(mine, pool), effectiveClaims(theirs, pool));
    const same = treeOf(mine) === treeOf(theirs);
    return { clash: same ? paths : [], merge: same ? [] : paths };
}

// The path a file has in the project, whichever checkout it was edited in:
// `.fankeel/worktrees/<id8>/lib/x.js` is `lib/x.js`, so two sessions in two
// worktrees name one file the same way. A project prefix in front stays.
const WORKTREE_SEGMENT = /(^|\/)\.fankeel\/worktrees\/[0-9a-fA-F]{8}\//;

// Agent isolation's own worktrees, opened at
// `<repo>/.claude/worktrees/agent-<hex>/` — the `留下的 worktree` row of
// docs/90-agent/reports/2026-09-28-worktree-probe.md's 結論. Same treatment
// as `.fankeel/worktrees/<id8>/` above.
const AGENT_WORKTREE_SEGMENT = /(^|\/)\.claude\/worktrees\/agent-[0-9a-fA-F]+\//;

// 2.5s keeps a hook under its five. Tests on a loaded machine raise it with
// FANKEEL_GIT_TIMEOUT, read per call so a test can set it after require.
function gitTimeout() {
    const n = Number(process.env.FANKEEL_GIT_TIMEOUT);
    return Number.isInteger(n) && n > 0 ? n : 2500;
}

// `file` mapped to the project it belongs to, whichever checkout it sits in:
// the main tree, a `.fankeel/worktrees/<id8>/` opened by `task.js start`, an
// Agent-isolation worktree at `.claude/worktrees/agent-<hex>/` inside this
// root, or a linked worktree git opened *outside* this root but whose common
// git dir (and so whose main tree) is this root. The first three cases never
// run git — `relPath` alone resolves them, and the two patterns above strip
// whichever worktree segment is present. The fourth is answered by asking
// git, the way `lib/dirty.js` does: `execFileSync`, stderr thrown away, a
// short timeout. A file git cannot place, or whose main tree is some other
// repository, is null — not this registry's business.
function logicalFile(root, file) {
    const direct = relPath(root, file);
    if (direct) return direct.replace(WORKTREE_SEGMENT, '$1').replace(AGENT_WORKTREE_SEGMENT, '$1');
    if (typeof file !== 'string' || !file) return null;
    let dir;
    try {
        dir = fs.statSync(file).isDirectory() ? file : path.dirname(file);
    } catch (e) {
        dir = path.dirname(file);
    }
    const opts = { windowsHide: true, cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: gitTimeout() };
    let common, top;
    try {
        common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], opts).trim();
        top = execFileSync('git', ['rev-parse', '--show-toplevel'], opts).trim();
    } catch (e) {
        return null;
    }
    if (!common || !top) return null;
    const mainRoot = path.dirname(common);
    if (path.resolve(mainRoot) !== path.resolve(String(root))) return null;
    return relPath(top, file);
}

// `Bash|PowerShell` matcher 用的身分表。這七個型別的工具清單本來就拿掉了
// Edit/Write，但一句 shell redirect 不走那兩個工具——`files_ref.txt` 就是這樣
// 留下來的：一個交代「什麼都不寫」的 fankeel-reader，在 09-11 的 survey
// workflow 裡用 `>` 寫了它。`fankeel-verifier` 不在這張表裡，寫自己的證據檔
// 是它的工作。`fankeel-render-reviewer` 同屬這張表：它只跑 `scripts/render.js`，
// 那支腳本自己寫它的輸出目錄，不需要 redirect。
const READ_ONLY_AGENTS = new Set(['fankeel-reader', 'fankeel-reviewer', 'fankeel-judge', 'fankeel-render-reviewer', 'fankeel-slimmer', 'fankeel-init-scout', 'fankeel-retro']);

// `agent_type` 到底是裸名還是帶 `fankeel:` 前綴，
// docs/90-agent/reports/2026-09-11-hook-payload-probe.md 量過，這裡兩種都收。
function readOnlyAgentType(agentType) {
    return READ_ONLY_AGENTS.has(baseAgent(agentType));
}

// 拒絕清單而不是允許清單——一張允許清單會連 `npm test`、`node scripts/...`
// 這些 reader 本來就該跑的指令一起擋下。只對這七個型別的 Bash/PowerShell
// 呼叫跑，不是對全機每一個 session，這正是
// docs/90-agent/judgements/2026-09-10-shell-whitelist.md 否決的那個提案（對每個
// session 的每一句 Bash 都跑）與這次的差異：成本只落在七個型別身上。
// 除了 /dev/null、$null 以外的 redirect。前面是 `=`、`-`、`>` 的不算
// （`=>`、`->`、`>>` 的第二個 `>`），後面接 `&` 的不算（`2>&1`），
// 後面緊接 `>` 的也不算——少了它，`>> /dev/null` 會退回只吃一個 `>`，
// 再把第二個 `>` 當成目標。引號裡的內容先抹掉，所以 `grep "a > b"` 不算。
const REDIRECT = /(?<![=>-])>>?(?![&>])\s*(?!\/dev\/null\b|\$null\b)\S/;

// A `node -e`/`--eval` script is a shell command like any other, so its own fs
// writes are invisible to every pattern above — none of them look inside a
// quoted argument for a call rather than a command name. Scoped to the shape
// a real invocation takes: `node`, then `-e` or `--eval` somewhere before the
// write call. A read-only `node -e` — `readFileSync`, `require` — matches
// none of these and stays allowed, same as before.
const NODE_EVAL_WRITE = /\bnode\b[^\n]*(?:-e\b|--eval\b)[^\n]*\b(?:fs\.)?(?:writeFile|appendFile|createWriteStream|rename|unlink|rm|mkdir|copyFile)(?:Sync)?\s*\(/;

// Same reasoning, for `python -c`: `open(...)` given a write mode, `write_text`
// (pathlib's), `os.remove`, or any use of `shutil` at all — that module has no
// read-only entry point worth telling apart from the rest of it. The mode
// quote must follow a comma, so a bare `open('x')` read is never mistaken for
// a write because its filename happens to spell one of the mode letters.
const PYTHON_WRITE = /\bpython3?\b[^\n]*-c\b[^\n]*(?:\bopen\s*\([^)]*,\s*['"][wax]['"]|\.write_text\s*\(|\bos\.remove\b|\bshutil\b)/;

// The command words are read on the whole line, quotes and all, as before
// guard-2, except on a fankeel note-style call, whose quoted text is a note no
// shell runs: `node <path>scripts/task.js note`, `ledger.js complete|ruling|fix`,
// `todo.js new|done` or `context.js add`, the path bare or in one pair of quotes,
// alone or chained by `&&` to more of them or to quote-free calls of those four
// scripts. Outside its quotes such a line holds only plain argument characters —
// no `;`, `|`, `&`, `<`, `>`, `$`, `#`, backtick, backslash in an argument or
// newline — no double-quoted span holds `$(` or a backtick (a single-quoted one
// may: the shell runs neither there), and nowhere an escaped quote (QUOTED pairs them as a
// shell does, but a line that needs one is not a plain note call). Only there are the quotes taken out. Rounds 1-2 of
// guard-2 listed the shapes that run quoted text instead, and review found a
// new one each round, so the default is the raw line: a quoted git commit
// outside a recognised call (`grep -n "tee"` included) is still judged a
// write. The two eval patterns above always read the whole line.
const COMMAND_WORDS = [
    /\btee\b(?!(?:\s+-a)?\s+\/dev\/(?:stderr|stdout|null)\b(?!\s+\S))/,
    /\b(?:rm|mv|cp)\b/,
    // Stops at the segment's end, but a quoted `;` (`sed 's/;/x/' -i f`) does not end it.
    /\bsed\b(?:'[^'\n]*'|"[^"\n]*"|[^\n;&|'"])*(?:\s-i\b|--in-place\b)/,
    /\bgit\s+(?:add|commit|checkout|switch|restore|reset|stash(?!\s+(?:list|show)\b)|clean|apply|am|merge(?!-base\b)|rebase|cherry-pick|revert|pull)\b/,
    /\b(?:Set-Content|Add-Content|Out-File|New-Item|Remove-Item|Copy-Item|Move-Item|Rename-Item)\b/i,
];
// Quotes as a shell pairs them: `\x` outside single quotes is one unit, so an
// escaped quote opens nothing; no escapes inside single quotes, but ANSI-C `$'…'` has them.
const QUOTED = /\\[^]|\$'(?:\\[^]|[^'\\])*'|'[^']*'|"(?:\\[^]|[^"\\])*"/g;
// Mask every quoted span to `to`, leaving an escape pair as written.
// Fail closed: a quote hides text only in plain '…' / "…" with no substitution; PowerShell's backtick escape,
// ANSI-C `$'…'`, or a `$(`/backtick inside "…" (nested quotes mis-pair) leaves the whole line read as written.
const maskQuoted = (s, to) => {
    if (/`["']/.test(s)) return s;
    if ((s.match(QUOTED) || []).some((m) => m[0] === '$' || (m[0] === '"' && /\$\(|`/.test(m)))) return s;
    return s.replace(QUOTED, (m) => (m[0] === '\\' ? m : to));
};
// `task.js stuck` is a note too (2026-11-16-handover-profile-priority.md §4 row 1): STUCK_EXIT teaches
// `stuck "<step>" --run "<the command>"`, and the refused command it quotes is the record, not a run.
const NOTE_VERBS = { task: ['note', 'stuck'], ledger: ['complete', 'ruling', 'fix'], todo: ['new', 'done'], context: ['add'] };
const FANKEEL_CALL = /^node[ \t]+[\w.:\/\\-]*?\bscripts[\/\\](task|ledger|todo|context)\.js((?:[ \t]+[\w.,:\/=+\0-]+)*)[ \t]*$/;

// One `&&` link, its quoted spans already masked to \0.
function fankeelCall(link) {
    const m = FANKEEL_CALL.exec(link.trim());
    if (!m) return false;
    const args = m[2].trim().split(/[ \t]+/);
    let i = 0;
    while (i < args.length && args[i].startsWith('--')) i += args[i].includes('=') ? 1 : 2;
    return NOTE_VERBS[m[1]].includes(args[i]) || !link.includes('\0');
}

// A quoted script path (`node "F:/x/scripts/todo.js" new …`) is the same call
// as an unquoted one; only a double-quoted span can run `$(` or a backtick.
function noteLine(command) {
    const call = command.replace(/^(\s*node(?:\.exe)?[ \t]+)(["'])([^"'\n]*\bscripts[\/\\]\w+\.js)\2/, '$1$3');
    if (/\\['"]|\0/.test(call)) return false;
    if ((call.match(QUOTED) || []).some((s) => s[0] === '"' && /\$\(|`/.test(s))) return false;
    const masked = call.replace(QUOTED, (m) => (m[0] === '\\' ? m : '\0'));
    return masked.split('&&').every(fankeelCall);
}

// guard-3: only `node … scripts/context.js <verb>` runs the script, so only that
// is a write — `cat`, `grep` and `node --check|-c` merely open the file. A verb
// of `add` is the one note-style call a read-only agent may make.
const CONTEXT_RUN = /\bnode(?:\.exe)?([^\n;&|]*?)[ \t]+\S*\bscripts[\/\\]context\.js\b(?![ \t]+add\b)/g;
// A quoted script path is masked away with every other quoted string, so
// `node "…/context.js" clear` would read as no run: unquote that path, only
// where node takes it as its script — `grep "node scripts/context.js"` runs nothing.
const QUOTED_CONTEXT = /(\bnode(?:\.exe)?(?:[ \t]+-\S+(?:[ \t]+(?:"[^"\n]*"|'[^'\n]*'|[^\s"'-]\S*))?)*[ \t]+)(["'])([^"'\n]*\bscripts[\/\\]context\.js)\2/g;
function runsContextJs(bare) {
    for (const m of bare.matchAll(CONTEXT_RUN)) {
        if (!/(?:^|[ \t])(?:-c|--check)(?=[ \t]|$)/.test(m[1])) return true;
    }
    return false;
}

// What an interpreter reading a heredoc body would write with.
const BODY_WRITE = /\b(?:writeFile|appendFile|createWriteStream|rename|unlink|rmSync|rmdir|mkdir|copyFile|cpSync|write_text|write_bytes|rmtree|os\.remove)(?:Sync)?\s*\(|\bopen\s*\([^)]*,\s*['"][wax]|child_process|subprocess|os\.system|shutil/;
// A heredoc body is text, not a command line: it is cut out of the line and
// read as what reads it — a shell's body as a command, an interpreter's for
// BODY_WRITE, anything else (cat, tee) not at all; the opening line keeps
// its own redirect. A body whose `$(…)` or backtick the shell runs also stays
// on the line, and is still read as what reads it.
function splitHeredocs(command) {
    const bodies = [];
    const line = command.replace(HEREDOC, (all, lead, open, q, tag, rest) => {
        const text = all.slice(all.indexOf('\n') + 1, all.lastIndexOf('\n'));
        const shell = HEREDOC_SHELL.test(lead + ' ' + rest) || PIPED_SHELL.test(lead + ' ' + rest);
        if (shell || HEREDOC_INTERP.test(lead)) bodies.push({ shell, text });
        if (bodyRuns(q, text)) return all;
        return lead + open + rest;
    });
    return { line, bodies };
}
// `node -e "…"` / `python -c "…"`: the code is checked by NODE_EVAL_WRITE and
// PYTHON_WRITE, so its `>` and words are not a shell's — unless it spawns one,
// or it is double-quoted and the outer shell runs its `$(…)` or backtick first.
const EVAL_ARG = /(\b(?:node|python[\d.]*|py)(?:\.exe)?\b[^\n"']*?\s(?:-[ec]|--eval)\s+)("(?:\\[^]|[^"\\])*"|'[^']*')/gi;
const evalFree = (s) => s.replace(EVAL_ARG, (all, lead, code) =>
    (/child_process|subprocess|os\.system|shutil/.test(code) || (code[0] === '"' && /\$\(|`/.test(code)) ? all : lead + "''"));

function writesFiles(command) {
    if (typeof command !== 'string' || !command.trim()) return false;
    const { line, bodies } = splitHeredocs(command);
    if (bodies.some((b) => (b.shell ? writesFiles(b.text) : BODY_WRITE.test(b.text)))) return true;
    const code = evalFree(line);
    const bare = maskQuoted(code, "''");
    const words = noteLine(line) ? bare : code;
    return REDIRECT.test(bare) || COMMAND_WORDS.some((re) => re.test(words))
        || NODE_EVAL_WRITE.test(line) || PYTHON_WRITE.test(line)
        || runsContextJs(maskQuoted(code.replace(QUOTED_CONTEXT, '$1$3'), "''"));
}

// Task 10's exemption: a command whose every write lands under `dir` (a
// task's own scratch). Fail closed: a write this cannot place is outside.
const PLACED_WRITERS = /^(?:tee|mkdir|touch|rm|cp|mv)$/;
// A cd-family word anywhere outside quotes, not only at a segment start:
// `builtin cd`, `then cd`, `$(cd …)`, `% { cd …}`, `cd..`, `cd\x` all move.
// A path part (`D/cd/x`, `D\cd`, `D/cd.txt`) is not one, nor an argument of a
// command that only prints or searches text (`echo cd`, `grep -w sl`). A `\`
// with no path before it is bash's alias-skipping `\cd`, which still moves.
// A word blacklist: deliberate obfuscation (`$'\x63d'`, `c\d`, `$x$y`) is not
// caught, acceptable because this guard targets accidents, not an adversary.
const CD_NAMES = String.raw`(?:cd|chdir|pushd|popd|sl|Set-Location|Push-Location|Pop-Location)(?:\.exe)?`;
const CD_WORD = new RegExp(String.raw`(?<![\w.$/-])(?<![\w.-]\\)${CD_NAMES}(?![\w-])(?!\.\w)`, 'gi');
const CD_ONLY = new RegExp(`^${CD_NAMES}$`, 'i');
const TEXT_ONLY = /^(?:echo|printf|grep|rg|findstr|Write-Output|Write-Host)$/i;
function changesDir(line) {
    // The shell joins `c"d"` into cd and runs a quoted `"cd"` as cd: such a span is read unquoted.
    const joined = line.replace(QUOTED, (m, at) => {
        if (m[0] === '\\') return m;
        const body = m.replace(/^\$?(['"])([^]*)\1$/, '$2');
        const glued = /[\w-]/.test(line[at - 1] || '') || /[\w-]/.test(line[at + m.length] || '');
        return glued || CD_ONLY.test(body) ? body : m;
    });
    const bare = maskQuoted(joined, ' ');
    // The command the word is an argument of: the first word since the last separator.
    return [...bare.matchAll(CD_WORD)].some((m) => !TEXT_ONLY.test(bare.slice(0, m.index).split(/[;&|(){}\n`]/).pop().trim().split(/\s+/)[0]));
}
// 2026-11-18 (judgement ask-refusal-casing-normalize, follow-up): the shapes
// readers open with — `mkdir -p <p>;` or `&&`, `cd <p> &&`, `NAME=<p>;` — each
// a literal path. One of them is peeled off the front and the rest judged as
// standing there, so the cd's target and every `$NAME` must resolve inside
// `dir`; whatever is left still meets every rule below, a second cd included.
const PEEL_WORD = '("[^"\\n$`]*"|\'[^\'\\n]*\'|[^\\s;&|"\'$`]+)';
const PEEL_MKDIR = new RegExp('^\\s*mkdir\\s+-p\\s+' + PEEL_WORD + '\\s*(?:;|&&)\\s*');
const PEEL_CD = new RegExp('^\\s*cd\\s+' + PEEL_WORD + '\\s*&&\\s*');
const PEEL_VAR = new RegExp('^\\s*([A-Za-z_]\\w*)=' + PEEL_WORD + '\\s*(?:;|&&)\\s*');

function peelLead(command, dir, cwd, inside) {
    const unq = (w) => w.replace(/^["']|["']$/g, '');
    let m = PEEL_MKDIR.exec(command);
    if (m) return inside(m[1]) ? { rest: command.slice(m[0].length), cwd } : null;
    m = PEEL_CD.exec(command);
    if (m) return inside(m[1]) ? { rest: command.slice(m[0].length), cwd: normPath(path.resolve(cwd || dir, unq(m[1]))) } : null;
    m = PEEL_VAR.exec(command);
    if (m) {
        const name = m[1];
        let rest = command.slice(m[0].length);
        if (!inside(m[2]) || new RegExp('(^|[^\\w$])' + name + '=').test(rest)) return null;
        const value = normPath(path.resolve(cwd || dir, unq(m[2])));
        rest = rest.replace(new RegExp('\\$\\{' + name + '\\}|\\$' + name + '(?!\\w)', 'g'), value);
        return { rest, cwd };
    }
    return null;
}

function writesOnlyUnder(command, dir, cwd) {
    if (typeof command !== 'string' || !command.trim() || !dir) return false;
    const top = normPath(dir).replace(/\/$/, '');
    if (PEEL_MKDIR.test(command) || PEEL_CD.test(command) || PEEL_VAR.test(command)) {
        const lead = (p) => {
            const raw = p.replace(/^["']|["']$/g, '');
            if (!raw || /[$`*?%]|^~/.test(raw) || !noClimb(raw)) return false;
            const n = normPath(path.resolve(cwd || dir, raw));
            return n === top || n.startsWith(top + '/');
        };
        const peeled = peelLead(command, dir, cwd, lead);
        if (peeled) return writesOnlyUnder(peeled.rest, dir, peeled.cwd);
    }
    const inside = (p) => {
        const raw = p.replace(/^["']|["']$/g, '');
        if (!raw || /[$`*?%]|^~/.test(raw) || !noClimb(raw)) return false;
        const n = normPath(path.resolve(cwd || dir, raw));
        return n === top || n.startsWith(top + '/');
    };
    // A body cut into lines would read as segments writesFiles does not take for code.
    const { line, bodies } = splitHeredocs(command);
    if (bodies.some((b) => (b.shell ? !writesOnlyUnder(b.text, dir, cwd) : BODY_WRITE.test(b.text)))) return false;
    // Targets are placed against `cwd`; after a `cd` they are not there.
    if (changesDir(line)) return false;
    return shellSegments(line).every((seg) => {
        const s = seg.trim();
        if (!s || !writesFiles(s)) return true;
        const masked = s.replace(QUOTED, (m) => ' '.repeat(m.length));
        const targets = [];
        let rest = s;
        for (const m of masked.matchAll(/(?<![=>\d-])>>?(?![&>])/g)) {
            // Skip the space on `s`: on `masked` a blanked quoted target is space too.
            const after = m.index + m[0].length;
            const at = after + /^\s*/.exec(s.slice(after))[0].length;
            const word = /^("[^"\n]*"|'[^'\n]*'|[^\s;&|]+)/.exec(s.slice(at));
            if (!word) return false;
            if (!/^\/dev\/null$|^\$null$/i.test(word[1])) targets.push(word[1]);
            rest = rest.replace(s.slice(m.index, at) + word[1], ' ');
        }
        rest = rest.replace(/\d?>&\d|\d?>\s*(?:\/dev\/null|NUL)\b/gi, ' ');
        const toks = rest.trim().match(/"[^"]*"|'[^']*'|\S+/g) || [];
        const verb = (toks[0] || '').replace(/^.*[\\/]/, '').replace(/\.exe$/i, '');
        if (PLACED_WRITERS.test(verb)) {
            // `cp -t <dir> a b` names its target first, not last.
            if (/^(?:cp|mv)$/.test(verb) && toks.some((t) => /^(?:-[A-Za-z]*t|--target-directory)/.test(t))) return false;
            const args = toks.slice(1).filter((t) => !t.startsWith('-'));
            // mv deletes its sources, so each is a write; cp only writes its last.
            targets.push(...(verb === 'cp' ? args.slice(-1) : args));
        } else if (writesFiles(rest)) {
            return false;
        }
        return targets.length > 0 && targets.every(inside);
    });
}

// docs/03-decisions/2026-11-03-preanswered-gate.md: while this task's gates
// are pre-answered (`task.js preanswer`) nobody may be watching, so four kinds
// of shell command do not run: they stop at a permission prompt, or after the
// plan gate's handover or `task.js away` are denied and queued for the
// 收工清單 (hooks/guard.js). Read on
// the raw command — a quoted `powershell -Command "New-Object -ComObject …"`
// is the 2026-10-21 case itself — except deletion, whose short words turn up
// inside commit messages and notes, so its quotes are masked first (QUOTED) —
// unless a shell wrapper (SHELL_WRAPPER) carries the quoted text as a command (a wrapper flag anywhere after the shell
// name counts, so a delete word elsewhere on a wrapped line asks too).
// A false ask costs one keypress when the user is back; a miss is the night
// that opened Word 119 times. The fourth stop of the decision — a means the
// spec and plan do not name — is no pattern: lib/stages.js preanswerRule
// carries it.
// What git takes before its subcommand: any `-x` / `--long[=v]` token, and the
// argument of the options that take one separately, so none hides the subcommand.
const GIT_OPTS = String.raw`(?:\s+(?:-[Cc]\s+\S+|--(?:git-dir|work-tree|namespace)\s+\S+|--?\S+))*`;
// launch's .exe allow list (guard-13): only names no flag or subcommand of which runs a program the caller names; tests/guard-launch-exe.test.js pins every one left out.
const HARD_STOPS = {
    push: { raw: false, re: new RegExp(String.raw`\bgit(?:\.exe)?${GIT_OPTS}\s+push\b`, 'i'), also: new RegExp(String.raw`\bgit(?:\.exe)?(?:["']${GIT_OPTS}\s+["']?|${GIT_OPTS}\s+["'])push\b`, 'i'), says: 'git push' },
    delete: { raw: false, re: new RegExp(String.raw`(?<![\w-])(?:rm|rmdir|del|Remove-Item)\b|\bgit${GIT_OPTS}\s+(?:reset\b[^\n;|&]*--hard\b|branch\s+(?:-[a-zA-Z]*[dD]\b|--delete\b)|clean\b|checkout\b[^\n;|&]*\s(?:--|\.)(?=\s|$)|restore\b(?![^\n;|&]*--staged\b)|stash\s+(?:drop|clear)\b|worktree\s+remove\b[^\n;|&]*\s(?:-f|--force)\b)|\bland\.js\b[^\n]*\bclean\b`, 'i'), says: 'deleting files or branches, or dropping uncommitted work' },
    merge: { raw: true, re: new RegExp(String.raw`\bgit${GIT_OPTS}\s+merge(?![\w-])|\bland\.js\b[^\n]*\bmerge\b|\bgh\s+pr\s+merge\b`, 'i'), says: 'land\'s merge' },
    launch: { raw: true, re: /\bStart-Process\b|\bInvoke-Item\b|-ComObject\b|\bGetTypeFromProgID\b|\bwin32com\b|\bcomtypes\b|\b(?:wscript|cscript|mshta|explorer)(?:\.exe)?\b|(?:^|[;&|(]\s*|\bcmd(?:\.exe)?\s+\/[ck]\s+)start(?![\w-]|\s*[=(])|\bxdg-open\b|\bopen\s+-a\b|(?:^|[;&|(\n]\s*)["']?(?:[\w.:\\\/ -]*[\\\/])?(?!(?:node|git|gh|npm|npx|python[\d.]*|py|pwsh|powershell|cmd|claude|curl|ssh|bash|sh|where|taskkill|tasklist|findstr|robocopy|xcopy|ipconfig|ping|whoami|hostname|tar|ruff|black|isort|mypy|flake8|pyright|rustfmt|gofmt|tsc|jq|wget|7z|ffmpeg|ffprobe)\.exe\b)[\w.-]+\.exe\b/i, says: 'launching a program (COM, Office, a GUI app)' },
    // Not in a task's saved `stops` list nor in PREANSWER_STOPS: preanswerHit adds it to every pre-answered task, and no
    // `allow` line can name it (lib/preanswer-rules.js), so rules the user wrote cannot be loosened by the agent they bind.
    rules: { raw: true, re: { test: (c) => rulesEdit(c) }, says: 'changing preanswer.rules, land.integration or land.push, the settings that excuse the other stops' },
};

const SHELL_WRAPPER = /\b(?:(?:ba|z)?sh|powershell|pwsh|cmd)(?:\.exe)?\b[^\n]*?(?:\s-(?:\w*c|command)\b|\s\/[ck]\b)/i;

// A command that names profile.json is a write unless every segment naming it is a plain read.
const PROFILE_FILE = /profile\.json/i;
const PROFILE_READERS = /^(?:cat|type|get-content|gc|head|tail|less|more|grep|egrep|fgrep|rg|select-string|jq|ls|dir|test-path|wc|stat|git (?:diff|log|show|status))$/i;
const PROFILE_SET = /\bprofile\b[^\n]*?\b(?:un)?set\b/i;
// land.integration answers land's merge and land.js clean (landAllows), land.push the push: a pre-answered
// task setting either would be excusing its own stop (2026-11-16-handover-profile-priority.md §2 改動 2).
const PROFILE_KEY = /\b(?:preanswer\s*\.\s*["']*rules|land\s*\.\s*["']*(?:integration|push))\b/i;
function readOnlyProfile(segment) {
    const seg = segment.trim();
    if (/^node\s+\S*task\.js\s+profile\s+show\b/.test(seg)) return true;
    // guard-15: a quoted path is masked like message text, so only an unquoted `-F <file>` / redirect naming profile.json still asks.
    if (/^git(?:\.exe)?\s+commit\b/i.test(seg) && !PROFILE_FILE.test(maskQuoted(seg, "''"))) return true;
    const words = seg.split(/\s+/).map((w) => w.replace(/^["'(]+|["')]+$/g, ''));
    const word = words[0].replace(/^.*[\\/]/, '').replace(/\.exe$/i, '');
    // guard-15: git's read subcommands are readers too. The subcommand has to follow `git` directly, so
    // `git -C x diff` still asks; `--output` is git diff's own write, so it asks like a redirect.
    const verb = /^git$/i.test(word) ? 'git ' + (words[1] || '') : word;
    const rest = seg.replace(/\d?>&\d|\d?>\s*(?:\/dev\/null|NUL)\b/gi, '');
    return PROFILE_READERS.test(verb) && !/>|\btee\b|\$\(|`|\s(?:-i\b|--in-place|--output\b)/i.test(rest);
}
// Segments cut where a shell cuts them: SEGMENT, outside quotes only.
function shellSegments(text) {
    const masked = text.replace(QUOTED, (m) => ' '.repeat(m.length));
    const re = new RegExp(SEGMENT.source, 'g');
    const out = [];
    let from = 0;
    let m;
    while ((m = re.exec(masked))) { out.push(text.slice(from, m.index)); from = m.index + m[0].length; }
    out.push(text.slice(from));
    return out;
}

// No `$`, backtick, `<>` or `()` in the value: `X=$(… > profile.json)` is a command, not a plain assignment.
const ASSIGN = /^([A-Za-z_]\w*)=(["']?)([^\s"'$`<>()]*)\2$/;
function rulesEdit(command) {
    const plain = maskHeredocs(command);
    const bare = maskQuoted(plain, "''");
    const wrapped = SHELL_WRAPPER.test(bare) || PIPED_SHELL.test(bare) || EVAL_WRAPPER.test(bare);
    // A quote opened before `profile` is a note about the verb, not the verb; a wrapper's quote is its command.
    if (PROFILE_KEY.test(command) && PROFILE_SET.test(wrapped ? command : bare)) return true;
    const segs = shellSegments(plain).map((s) => s.trim()).filter(Boolean);
    // A variable bound to a profile path on this line reads as that path wherever it is used.
    const bound = {};
    for (const s of segs) {
        const a = ASSIGN.exec(s);
        if (a && PROFILE_FILE.test(a[3])) bound[a[1]] = a[3];
    }
    // The assignment itself is no write only while every other use of the name is a shell `$name`:
    // a bare `p` (`fs.writeFileSync(p,x)`, `export P`) is read by something this cannot follow.
    const onlyExpanded = (n, own) => !new RegExp('\\b' + n + '\\b').test(segs.filter((t) => t !== own).join('\n')
        .replace(new RegExp('\\$\\{?' + n + '\\b\\}?', 'g'), ''));
    return segs.some((s) => {
        const a = ASSIGN.exec(s);
        if (a && (!PROFILE_FILE.test(a[3]) || onlyExpanded(a[1], s))) return false;
        const seen = s.replace(/\$\{?([A-Za-z_]\w*)\}?/g, (all, n) => bound[n] || all);
        return PROFILE_FILE.test(seen) && !readOnlyProfile(seen);
    });
}

// hooks/mod.ts recognises a hard stop's ask by these opening words (its own
// STOP_PREFIX, a literal there: the engine module cannot require this file)
// and marks it a person's to answer; tests/mod-decider.test.js reads them here.
const STOP_PREFIX = 'fankeel: this task\'s gates are pre-answered';

// docs/03-decisions/2026-11-06-away-queue.md: a heredoc's body is text the
// command writes, not a command — 28 of 632 delete hits in 30 sessions were
// words inside one. Its opening line stays; a body a shell reads stays whole.
const HEREDOC = /^([^\n]*?)((?<!<)<<-?[ \t]*(['"]?)([A-Za-z_]\w*)\3)([^\n]*)\n[\s\S]*?\n[ \t]*\4[ \t]*(?=\n|$)/gm;
// Under an unquoted tag the shell runs a body's `$(…)` and backticks before
// whatever reads it, so that body stays on the line as a command.
const bodyRuns = (quote, body) => !quote && /\$\(|`/.test(body);
// Fail closed: the body stays whole when the opening line holds a shell, eval, source, xargs, ssh, or a script
// interpreter that reads stdin (`node -`, `python3 <<`, -e/-c, or a pipe into one); a script path argument does not.
const SH = String.raw`(?:(?:ba|z|k|c|tc|da)?sh|fish|busybox|powershell|pwsh|cmd|eval|source|xargs|ssh)`;
const INTERP = String.raw`(?:node|nodejs|python[\d.]*|py|perl|ruby|php|deno|bun|lua|tclsh|Rscript)`;
const HEREDOC_SHELL = new RegExp(String.raw`\b${SH}(?:\.exe)?\b`, 'i');
const HEREDOC_INTERP = new RegExp(String.raw`\b${INTERP}(?:\.exe)?(?:\s+(?:run|-\S*))*\s*$|\b${INTERP}(?:\.exe)?\b[^\n]*\s(?:-[ecp]|--eval|--print)\b`, 'i');
// guard-9: `python -c "…"`, `node -e "…"` and `ssh host "…"` hand their quoted
// text to something that runs it, so the quotes hide nothing (as SHELL_WRAPPER's).
const EVAL_WRAPPER = new RegExp(String.raw`\b${INTERP}(?:\.exe)?\b[^\n]*\s(?:-[ec]|--eval)\b|\bssh(?:\.exe)?\b[^\n]*''`, 'i');
// exe[c], not exec: tests/windows-hide.test.js scans for the word exec and would read this regex as a child_process call.
const PIPED_SHELL = new RegExp(String.raw`\|\s*(?:(?:[\w./\\-]*[\/\\])?(?:sudo|env|command|exe[c]|nohup)(?:\s+\S+)*?\s+)?(?:[\w./\\-]*[\/\\])?(?:${SH}|${INTERP})(?:\.exe)?\b|\b(?:${SH}|${INTERP})(?:\.exe)?\b[^\n|;&]*<<<`, 'i');
function maskHeredocs(command) {
    return command.replace(HEREDOC, (all, lead, open, q, tag, rest) =>
        (bodyRuns(q, all.slice(all.indexOf('\n') + 1)) || HEREDOC_SHELL.test(lead + ' ' + rest) || HEREDOC_INTERP.test(lead)
            || PIPED_SHELL.test(lead + ' ' + rest) ? all : lead + open + rest + '\n' + tag));
}

// docs/03-decisions/2026-11-06-away-queue.md: two places a deletion costs
// nothing. An agent's own worktree is thrown away whole — 464 of the 632 delete
// hits were an implementer resetting one — so a deletion there runs when the
// command names nothing outside it: no `..`, no variable, no absolute path but
// the worktree's own, fankeel's scratch or a build file read. Anywhere else an
// rm runs when every path it names is scratch: written in plain characters
// only, and either `.fankeel/build|tmp/` (case-exact, anchored), `/tmp/` or
// `$TMP/`. Anything else hits delete, except the one closed shape `mktempFree` accepts (guard-8).
const SEGMENT = /&&|\|\||[;|\n]/;
// A path is free only as written: these characters and nothing else, so a
// character nobody listed (expansion, escape, glob, separator) is a hit, not a hole.
const PLAIN = /^[A-Za-z0-9._\/-]+$/;
const DRIVE = /^[A-Za-z]:(?=\/)/;
const SCRATCH = /^(?:\.fankeel\/(?:build|tmp)\/|\/tmp\/)/;
const SCRATCH_VAR = /^\$(?:TMP|TEMP|TMPDIR|\{TMP\}|\{TEMP\}|\{TMPDIR\})\//;
const noClimb = (p) => !p.split('/').includes('..');
// What follows a scratch root must name something: `/tmp/`, `/tmp/.`, `/tmp//` are the root itself.
const named = (rest) => rest.split('/').some((s) => s && s !== '.');
const TREE_ROOT = /^(.*?\/(?:\.claude\/worktrees\/agent-[0-9a-f]+|\.fankeel\/worktrees\/[0-9a-f]{8}))\//;
const ABS_TOKEN = /(?:^|[\s'"=(:])((?:[a-zA-Z]:[\\/]|[\/~\\])[^\s'";|&)]*)/g;
const RM_WORD = /^(?:rm|rmdir|del|Remove-Item)$/i;
const LEAD_CD = /^(?:cd|Set-Location|pushd)\s+(['"]?)([^\s'"]+)\1\s*&&/i;
// A leading backslash (`\cd`) still runs the builtin in bash.
const DIRCHANGE = /(?:^|[\s;&|(){`'"\\])(?:cd|pushd|popd|Set-Location|Push-Location|Pop-Location|sl|chdir)(?=$|[\s;&|)}`'"])/i;

function normPath(p) {
    return String(p).replace(/^['"]|['"]$/g, '').replace(/\\/g, '/').replace(/^\/([a-zA-Z])\//, '$1:/').toLowerCase();
}

function treeRoot(p) {
    const m = TREE_ROOT.exec(normPath(p) + '/');
    return m ? m[1] : null;
}

const SHARED_DELETE = new RegExp(String.raw`\bgit${GIT_OPTS}\s+(?:branch\s+(?:-[a-zA-Z]*[dD]\b|--delete\b)|stash\s+(?:drop|clear)\b|worktree\s+remove\b)|\bland\.js\b[^\n]*\bclean\b`, 'i');

// The checkout whose .fankeel/build and .fankeel/tmp are scratch: the cwd, and
// the main tree an agent worktree hangs off. Case-insensitive (drive, tree), nothing else.
function scratchRoots(cwd, tree) {
    const roots = [normPath(cwd || '')];
    if (tree) roots.push(tree.replace(/\/(?:\.claude\/worktrees\/agent-[0-9a-f]+|\.fankeel\/worktrees\/[0-9a-f]{8})$/, ''));
    return roots.filter(Boolean);
}

// speed-8: a temp file left in the system temp despite the brief's scratch line
// (lib/render.js scratchLine). Free only when its first name under os.tmpdir()
// is this task's directory name, `task-<started>` (lib/handoff.js dirFor), alone
// or followed by `-`, `.` or `_`: another task's or a person's temp file still stops.
function tempScratch(data) {
    const dir = dirFor('/', data);
    if (!dir) return null;
    return { dir: normPath(os.tmpdir()), prefix: dir.slice(dir.lastIndexOf('/') + 1).toLowerCase() };
}

function tempOwn(abs, temp) {
    if (!temp || !abs.startsWith(temp.dir + '/')) return false;
    const first = abs.slice(temp.dir.length + 1).split('/')[0];
    return first === temp.prefix || (first.startsWith(temp.prefix) && /[-._]/.test(first.charAt(temp.prefix.length)));
}

// A drive path in one pair of quotes, `"C:\Users\…\a.js"`: inside quotes a lone
// backslash stays literal in bash and PowerShell, so it reads as the slashed
// path. A doubled or trailing backslash, `$` or a backtick leaves the word as it was.
const QUOTED_DRIVE = /^(["'])([A-Za-z]:[\\/][^"'$`]*)\1$/;
function unquoteDrive(w) {
    const m = QUOTED_DRIVE.exec(w);
    if (!m || m[2].includes('\\\\') || m[2].endsWith('\\')) return w;
    return m[2].replace(/\\/g, '/');
}

function scratchPath(w, roots, temp) {
    w = unquoteDrive(w);
    if (!PLAIN.test(w.replace(DRIVE, '')) || !noClimb(w)) return false;
    const lead = SCRATCH.exec(w);
    if (lead) return named(w.slice(lead[0].length));
    const abs = w.replace(/^\/([a-zA-Z])\//, '$1:/');
    if (tempOwn(abs.toLowerCase(), temp)) return true;
    return roots.some((r) => {
        const rel = abs.toLowerCase().startsWith(r + '/') && /^\.fankeel\/(?:build|tmp)\//.exec(abs.slice(r.length + 1));
        return !!rel && named(abs.slice(r.length + 1 + rel[0].length));
    });
}

// bash builds `..` from quotes, braces, globs and backslashes; refuse, don't narrow.
const BUILDS_DOTDOT = /[{}\[\]?]|\.[*'"\\]|[*'"\\]\./;

function insideOnly(command, tree, roots) {
    if (BUILDS_DOTDOT.test(command) || /[,%]/.test(command)) return false;
    if (/(?:^|[\s\/\\'"])\.\.(?=$|[\s\/\\'";|&)])/.test(command) || /[$`]/.test(command)) return false;
    if (/(?:^|[\s'"=(:])[A-Za-z]:(?![\/\\])/.test(command)) return false;
    return [...command.matchAll(ABS_TOKEN)].every((m) => {
        const w = m[1];
        if (!PLAIN.test(w.replace(DRIVE, ''))) return false;
        const p = normPath(w);
        return p === tree || p.startsWith(tree + '/') || scratchPath(w, roots);
    });
}

const KNOWN_FLAG = /^(?:-[rRfdvi]+|--(?:recursive|force|verbose|dir)|-(?:recurse|force|verbose|path|literalpath))$/i;

// The paths an rm-like segment names, or null when it is not one or carries an unknown option.
function rmPaths(segment) {
    const words = segment.trim().split(/\s+/);
    if (!RM_WORD.test(words[0] || '')) return null;
    const paths = [];
    let ended = false;
    for (const w of words.slice(1)) {
        const named = !ended && /^-(?:path|literalpath):(.*)$/i.exec(w);
        if (ended) {
            // after `--` a leading dash is a file name, not a flag: refuse it
            if (w.startsWith('-')) return null;
            paths.push(w);
        } else if (named) paths.push(named[1]);
        else if (w === '--') ended = true;
        else if (KNOWN_FLAG.test(w)) continue;
        else if (w.startsWith('-')) return null;
        else paths.push(w);
    }
    return paths;
}

// In a worktree an rm still needs known options and paths written plain.
function plainRm(segment) {
    if (!RM_WORD.test(segment.split(/\s+/)[0])) return true;
    const paths = rmPaths(segment);
    return !!paths && paths.every((p) => PLAIN.test(p.replace(DRIVE, '')));
}

function scratchOnly(segment, roots, temp) {
    const paths = rmPaths(segment);
    return !!paths && paths.length > 0 && paths.every((w) => {
        const v = w.replace(SCRATCH_VAR, '');
        return v !== w ? PLAIN.test(v) && noClimb(v) && named(v) : scratchPath(w, roots, temp);
    });
}

// guard-8: the one `$VAR` rm that runs — a variable this very line made with
// mktemp, joined to what follows by `&&` only (a failed mktemp stops the
// chain; with `;` an empty $S turns `rm -rf $S/etc` into /etc). The grammar is
// closed: any character, word or shape it does not list returns false and the
// line is judged as before, so a new way to rewrite the variable is a miss, not a hole.
const MKTEMP_LINK = /^([A-Za-z_][A-Za-z0-9_]*)=\$\(mktemp(?: -d)?(?: ([A-Za-z0-9_.\/-]+))?\)$/;
const NOT_PLAIN_CALL = /^(?:read|printf|mapfile|readarray|getopts|declare|typeset|local|export|unset|eval|source|set|cd|pushd|popd|exec|env|command|builtin|trap|alias|let|test|if|then|else|for|while|until|case|do)$/i;

function mktempFree(command, roots, temp) {
    const links = command.trim().split('&&').map((l) => l.trim());
    if (links.length < 2 || links.some((l) => !l) || /[;|\n\r`\\<>'#&]/.test(links.join(' '))) return false;
    const head = MKTEMP_LINK.exec(links[0]);
    if (!head || (head[2] && !noClimb(head[2]))) return false;
    const own = new RegExp(String.raw`^(?:\$${head[1]}|"\$${head[1]}"|"?\$${head[1]}/([A-Za-z0-9._\/-]*)"?)$`);
    const ownPath = (w) => {
        const m = own.exec(w);
        return !!m && (m[1] === undefined || (noClimb(m[1]) && (w[0] === '"') === w.endsWith('"')));
    };
    return links.slice(1).every((l) => {
        const words = l.split(/\s+/);
        if (RM_WORD.test(words[0])) {
            const paths = rmPaths(l);
            return !!paths && paths.length > 0 && paths.every((w) => ownPath(w) || scratchOnly('rm ' + w, roots, temp));
        }
        return /^[A-Za-z][\w.-]*$/.test(words[0]) && !NOT_PLAIN_CALL.test(words[0]) && !HARD_STOPS.delete.re.test(l)
            && !HEREDOC_SHELL.test(l) && !HEREDOC_INTERP.test(l)
            && words.slice(1).every((w) => /^[A-Za-z0-9_.\/:@+-]+$/.test(w) || ownPath(w));
    });
}

// `S=<absolute task scratch> && [cd <plain path> &&] rm … "$S/…"` on one line:
// the variable's value is in the text, so every target is checked. Null when
// the line has no such shape, so freeDelete goes on as before. An `S` set in
// an earlier call is not in the text and still stops.
const SCRATCH_VAR_LINE = /^\s*([A-Za-z_]\w*)=(["']?)([^\s"'$`;&|]+)\2\s*&&\s*(?:cd\s+[A-Za-z0-9._\/-]+\s*&&\s*)?((?:rm|del|Remove-Item)\b[^;&|\n]*)$/i;
function scratchVarFree(command) {
    const m = SCRATCH_VAR_LINE.exec(command);
    if (!m) return null;
    const dir = normPath(m[3]);
    if (!PLAIN.test(m[3].replace(DRIVE, '')) || !noClimb(m[3]) || !/\/\.fankeel\/build\/task-[\w-]+\/scratch(?:\/|$)/.test(dir + '/')) return false;
    const args = m[4].trim().split(/\s+/).slice(1).filter((a) => !a.startsWith('-'));
    const own = new RegExp('^["\']?\\$\\{?' + m[1] + '\\}?/([A-Za-z0-9._\\/-]+)["\']?$');
    return args.length > 0 && args.every((a) => { const p = own.exec(a); return Boolean(p) && noClimb(p[1]); });
}

function freeDelete(command, cwd, data) {
    // bash joins a backslash-newline into the line before it.
    command = command.replace(/\\\r?\n/g, ' ');
    const bound = scratchVarFree(command);
    if (bound !== null) return bound;
    const segments = command.split(SEGMENT).map((s) => s.trim()).filter(Boolean);
    const tree = treeRoot(cwd || '');
    const temp = tempScratch(data);
    if (mktempFree(command, scratchRoots(cwd, tree), temp)) return true;
    // `cd` with no argument, `cd -`, popd: where the next rm lands is not in the text, so a
    // directory change is allowed only as one leading `cd <plain path inside the worktree> &&`.
    const lead = tree && LEAD_CD.exec(command.trim());
    let rest = command;
    if (lead) {
        const p = normPath(lead[2]);
        if (!PLAIN.test(lead[2].replace(DRIVE, '')) || !noClimb(lead[2]) || !(p === tree || p.startsWith(tree + '/'))) return false;
        rest = command.trim().slice(lead[0].length);
    }
    if (DIRCHANGE.test(rest)) return false;
    const roots = scratchRoots(cwd, tree);
    const clear = (s) => !HARD_STOPS.delete.re.test(maskQuoted(s, "''")) || scratchOnly(s, roots, temp);
    if (tree && insideOnly(command, tree, roots)
        && segments.every((s) => (!SHARED_DELETE.test(s) || scratchOnly(s, roots, temp)) && plainRm(s))) return true;
    return segments.every(clear);
}

// The short HEAD where a queued command was refused, for the script that shows
// it to the user later (lib/queued.js); null where git cannot say.
function headAt(cwd) {
    try {
        return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd, encoding: 'utf8', timeout: gitTimeout(), windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
    } catch (e) {
        return null;
    }
}

// docs/03-decisions/2026-11-06-away-queue.md: the reason a refused hard stop
// carries while the user is away (HANDOVER_PREFIX: after the handover);
// tests/guard-split.test.js reads it here.
const QUEUE_PREFIX = 'fankeel: queued while you are away';
// docs/99-archive/2026-11-11-plan-handover-design.md §3: after the plan
// gate's handover the stop is queued whether or not the user is here.
const HANDOVER_PREFIX = 'fankeel: queued after the plan-gate handover';

// A user's `allow` excuses only the segments the built-in pattern caught:
// every such segment must match one of the kind's allows, so a rule for one
// program cannot carry a second, chained one past the stop. Segments are cut
// the way freeDelete cuts them (SEGMENT); a quoted `;` splits too, which can
// only make an allow miss and the stop stand.
function allowCovers(stop, text, allows) {
    if (!allows.length) return false;
    const hitting = text.split(SEGMENT).map((s) => s.trim())
        .filter((s) => s && (stop.re.test(s) || (stop.also && stop.also.test(s))));
    return hitting.length > 0 && hitting.every((s) => allows.some((re) => re.test(s)));
}

// docs/99-archive/2026-11-16-away-stuck-design.md §3: the deletions the user
// approved at the handover gate (preanswer.deletes, stored by registry.handover).
// Each path is one allow for a whole segment — one delete program, its flags,
// that path and nothing after it — so `src` never covers `src/old.js` (nor the
// reverse), a second path in the same rm is not carried along, and a glob or a
// recursive delete of a parent matches no entry and stays queued. Read only
// while awayInForce; .fankeel/ and .git/ are never listed, since deleting the
// session record would delete the pre-answer itself.
// Only the program name is read case-blind, and the directory a leading `cd` lands in (normPath lowercases it, which matches how Windows reads paths): the rest of the path is compared as written, so `src/OLD.js` is not `src/old.js`.
const anyCase = (w) => w.replace(/[a-z]/gi, (c) => '[' + c.toLowerCase() + c.toUpperCase() + ']');
const DELETE_PROGRAM = '(?:' + ['git rm', 'rm', 'rmdir', 'del', 'Remove-Item']
    .map((w) => w.split(' ').map(anyCase).join(String.raw`\s+`)).join('|') + ')';
const NEVER_LISTED = /^\.(?:fankeel|git)(?:\/|$)/i;
// `under`, from listedAllows: the lowercased `dir/` the line's leading cds
// landed in below where the shell runs. A listed path that starts with it,
// case-blind, is read from there with that part cut off; any other excuses
// nothing on this line. The checks above run on the path as listed, so
// `.fankeel/` and `.git/` stay out whatever the landing.
function deleteAllows(data, under) {
    const pre = preanswerOf(data);
    if (!pre || !Array.isArray(pre.deletes) || !awayInForce(data)) return [];
    const out = [];
    for (const raw of pre.deletes) {
        if (typeof raw !== 'string') continue;
        const p = raw.trim().replace(/\\/g, '/').replace(/^(?:\.\/)+/, '');
        if (!PLAIN.test(p) || p.startsWith('/') || !noClimb(p) || !named(p) || NEVER_LISTED.test(p)) continue;
        if (under && !p.toLowerCase().startsWith(under)) continue;
        const rel = under ? p.slice(under.length) : p;
        if (!named(rel)) continue;
        const body = rel.split('/').filter(Boolean)
            .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            .join(String.raw`[\\/]+`);
        out.push(new RegExp(String.raw`^\s*` + DELETE_PROGRAM + String.raw`(?:\s+-{1,2}[A-Za-z]+)*\s+(['"]?)(?:\.[\\/])?`
            + body + String.raw`[\\/]?\1\s*$`));
    }
    return out;
}

// `target` (normPath form) taken from `dir`: an absolute target as it is, a
// relative one joined on, `.` dropped and `..` taken back; null when `..`
// climbs above the root.
function resolveDir(dir, target) {
    const abs = /^(?:[a-z]:)?\//.test(target) ? target : dir + '/' + target;
    const head = /^(?:[a-z]:)?/.exec(abs)[0];
    const out = [];
    for (const s of abs.slice(head.length).split('/')) {
        if (!s || s === '.') continue;
        if (s !== '..') out.push(s);
        else if (!out.length) return null;
        else out.pop();
    }
    return head + '/' + out.join('/');
}

// guard-delete-1: `cd <plain> && cd <plain> && … rm <listed>` — where the
// leading cds land is in the text, so the list can be read from there.
// The directory, in normPath form, the leading `cd … &&` links (LEAD_CD) of
// `command` land in from `cwd`; null when the line does not open with one, a
// target is not plain or is `-`, or a directory change follows them.
function landing(command, cwd) {
    let dir = cwd ? resolveDir('', normPath(cwd)) : null;
    let rest = command.trim();
    let m = LEAD_CD.exec(rest);
    if (!dir || !m) return null;
    for (; m; m = LEAD_CD.exec(rest)) {
        if (m[2] === '-' || !PLAIN.test(m[2].replace(DRIVE, ''))) return null;
        dir = resolveDir(dir, normPath(m[2]));
        if (!dir) return null;
        rest = rest.slice(m[0].length).trimStart();
    }
    return DIRCHANGE.test(rest) ? null : dir;
}

// The approved deletions that can cover this line. A listed path is relative
// to where the shell runs (`cwd`); after a cd it names another file, unless
// the cds lead the line and land back in `cwd` or under it.
function listedAllows(command, cwd, data) {
    if (!DIRCHANGE.test(command)) return deleteAllows(data);
    const dir = landing(command, cwd);
    const base = cwd ? resolveDir('', normPath(cwd)) : null;
    if (!dir || !base) return [];
    if (dir === base) return deleteAllows(data);
    const below = base.endsWith('/') ? base : base + '/';
    return dir.startsWith(below) ? deleteAllows(data, dir.slice(below.length) + '/') : [];
}

// docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §2 改動 1 and
// 2026-11-16-handover-cleanup-lookback.md §3 改動 1: the profile answers the
// land stops it has a key for (docs/03-decisions: the user's word > profile >
// the handover's pre-answer > the hook's default). With land.integration
// `merge` and the task at land, land.js merge (which takes the land lock and
// aborts a conflict itself) and merging main into this branch run; a plain
// `git merge <branch>` into main, `gh pr merge` and any chained command do not.
// While away or after the handover, the task's own `land.js clean --session <its id>` runs
// too, once `task.js land` recorded a merge and the task has a worktree;
// land.js clean proves the rest itself. `extra` is
// `{ values: <profile values> | null, sessionId: <hook payload id> | null }`.
// land.push true answers land's bare `git push` (profile-6), whatever land.integration says.
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LAND_MERGE = /^node(?:\.exe)?\s+\S*land\.js\s+merge(?:\s+[\w.:\/\\=-]+)*\s*$/;
const MERGE_FLAG = String.raw`(?:\s+--?[\w-]+(?:=[\w.\/-]+)?)*`;
const GIT_MERGE_MAIN = new RegExp(String.raw`^git(?:\.exe)?(?:\s+-C\s+\S+)?\s+merge` + MERGE_FLAG
    + String.raw`\s+(?:main|master)` + MERGE_FLAG + String.raw`\s*$`);
// profile-6, ruled 2026-11-18 (profile over the hook's default): with land.push
// true, land's own push runs after the handover — only a bare `git push`, which
// sends this branch to its upstream; a remote, a branch or any flag stays queued.
const GIT_PUSH_UPSTREAM = /^git(?:\.exe)?\s+push\s*$/;
function landAllows(kind, data, extra) {
    const values = extra && extra.values;
    if (!values || !data || data.stage !== 'land') return [];
    if (kind === 'push') return values['land.push'] === true || values['land.push'] === 'true' ? [GIT_PUSH_UPSTREAM] : [];
    if (values['land.integration'] !== 'merge') return [];
    if (kind === 'merge') return [LAND_MERGE, GIT_MERGE_MAIN];
    if (kind !== 'delete') return [];
    const id = extra.sessionId;
    if (typeof id !== 'string' || !id.trim() || !awayInForce(data)) return [];
    if (!data.land || data.land.integration !== 'merge' || worktreeOf(data) === null) return [];
    return [new RegExp(String.raw`^node\s+\S*land\.js\s+clean\s+--session\s+` + escapeRe(id.trim()) + String.raw`\s*$`)];
}

// The hard-stop kind `command` hits while this task is pre-answered, or null.
// `cwd` is where the shell runs (the hook payload's), for the free deletes.
// `rules` is the profile's `preanswer.rules` (lib/preanswer-rules.js). A `stop`
// rule is read on the raw command, heredoc bodies and quotes included, and
// beats every allow; a rule for a kind this task does not stop on is ignored.
// `extra` is landAllows' `{ values, sessionId }`; without it no profile key excuses anything.
function preanswerHit(data, command, cwd, rules, extra) {
    const pre = preanswerOf(data);
    if (!pre || typeof command !== 'string' || !command.trim()) return null;
    const plain = maskHeredocs(command);
    const bare = maskQuoted(plain, "''");
    const wrapped = SHELL_WRAPPER.test(bare) || PIPED_SHELL.test(bare) || EVAL_WRAPPER.test(bare);
    const own = compileRules(rules);
    const listed = Array.isArray(pre.stops) && pre.stops.length ? pre.stops : Object.keys(HARD_STOPS);
    const stops = listed.includes('rules') ? listed : listed.concat('rules');
    return stops.find((s) => {
        const stop = HARD_STOPS[s];
        if (!stop) return false;
        if (s === 'rules') return stop.re.test(command);
        if (own.stop[s].some((re) => re.test(command))) return true;
        const text = (stop.raw && !noteLine(plain)) || wrapped ? command : bare;
        if (!stop.re.test(text) && !(stop.also && stop.also.test(command))) return false;
        if (s === 'delete' && !wrapped && freeDelete(plain, cwd, data)) return false;
        // A listed path is relative to where the shell runs; listedAllows
        // follows the leading cds (guard-delete-1). landAllows' clean names no
        // path, so a cd does not take it away.
        const allows = s === 'delete'
            ? own.allow.delete.concat(listedAllows(plain, cwd, data), landAllows('delete', data, extra))
            : own.allow[s].concat(s === 'merge' || s === 'push' ? landAllows(s, data, extra) : []);
        return !allowCovers(stop, text, allows);
    }) || null;
}

function preanswerStop(data, command, cwd, rules, extra) {
    const hit = preanswerHit(data, command, cwd, rules, extra);
    return hit ? stopReason(data, hit, extra) : null;
}

// docs/99-archive/2026-11-16-away-stuck-design.md §5: when nothing left can
// run without the refused step, the model records it (`task.js stuck`) and ends
// the turn rather than stopping silently. These words are the interface the
// index 2026-11-16-away-stuck-index.md fixes; hooks/stop.js and the docs quote them.
const STUCK_EXIT = 'If every remaining step needs this one, run `node <plugin>/scripts/task.js stuck "<this step>" '
    + '--run "<the command>" --session <id>` and end the turn.';

// 2026-11-16-handover-profile-priority.md §4 row 2: after the handover the deny says which layer stopped
// the command — the profile (`land.integration`, `land.push`), the stage, the hook's own allow list, or the
// handover with no profile key for it — and what lifts it. The handover ends only with the task; the user
// writing in this chat does not end it (docs/03-decisions/2026-11-11-plan-handover.md:22).
const NOT_LIFTED = ' The handover lifts only when this task ends; a word from the user in this chat does not lift it.';
function stopLayer(data, hit, extra) {
    const values = (extra && extra.values) || {};
    const integration = values['land.integration'];
    if (hit === 'merge') {
        if (integration !== 'merge') {
            if (extra && extra.values === null) {
                return 'Stopped by the profile: it could not be read, so land.integration is unknown and no merge runs on its own after the handover.' + NOT_LIFTED;
            }
            return 'Stopped by the profile: land.integration is ' + (integration ? '`' + integration + '`' : 'not set')
                + ', so no merge runs on its own after the handover.' + NOT_LIFTED;
        }
        if (!data || data.stage !== 'land') {
            return 'Stopped by the stage: land.integration `merge` lets the merge through only at land, and this task is at '
                + ((data && data.stage) || 'no stage') + '.';
        }
        return 'Stopped by the hook: land.integration `merge` lets through only `node <plugin>/scripts/land.js merge --session <id>` '
            + 'and `git merge main` into this branch, one command at a time; merge into main with land.js merge, not git merge.';
    }
    if (hit === 'push') {
        const push = values['land.push'];
        if (push === false || push === 'false') return 'Stopped by the profile: land.push is false, so this project never pushes; do not retry it.';
        if (push === true || push === 'true') {
            return 'Stopped by the handover: land.push is true, so at land only a bare `git push` (this branch to its upstream, '
                + 'each segment a bare `git push`) runs after the handover; a named remote, a branch or a flag waits for the user.' + NOT_LIFTED;
        }
        return 'Stopped by the handover: land.push is not set, so no push runs after the handover; '
            + 'with land.push true, land\'s bare `git push` would.' + NOT_LIFTED;
    }
    if (hit === 'delete') {
        return 'Stopped by the handover: only the deletions approved at the handover gate (preanswer.deletes) run, and this '
            + 'task\'s own `node <plugin>/scripts/land.js clean --session <id>` once land.integration is `merge` and `task.js land` '
            + 'recorded the merge.' + NOT_LIFTED;
    }
    if (hit === 'rules') return 'Stopped by the hook: preanswer.rules, land.integration and land.push are the user\'s to change, not the task\'s they bind.';
    return 'Stopped by the handover: no profile key answers `' + hit + '`.' + NOT_LIFTED;
}

// The words a hard stop of kind `hit` answers with: queued while the user is away or after the handover, an ask otherwise.
function stopReason(data, hit, extra) {
    if (Number.isFinite(data && data.leavingAt)) {
        return QUEUE_PREFIX + ' — `' + hit + '` (' + HARD_STOPS[hit].says + ') did not run; it is on the list the user '
            + 'is shown when they are back. Skip this step, carry on with the work that does not need it, and name it '
            + 'under 還剩什麼 in your handoff. ' + STUCK_EXIT;
    }
    if (data && typeof data.handoverAt === 'string' && data.handoverAt) {
        return HANDOVER_PREFIX + ' — `' + hit + '` (' + HARD_STOPS[hit].says + ') did not run; it is on the 收工清單 '
            + 'written before land\'s gate. ' + stopLayer(data, hit, extra) + ' Skip this step, carry on with the work that '
            + 'does not need it, and name it under 還剩什麼 in your handoff. ' + STUCK_EXIT;
    }
    return STOP_PREFIX + ' (task.js preanswer), so `' + hit + '` waits for a person — '
        + HARD_STOPS[hit].says + '. Approve it if you are here; if not, it waits until you are.';
}

// away-12: the user is away on purpose — the plan gate's handover, or
// `task.js away` — and this task carries its pre-answers. Then nothing may
// wait on a person: a question takes its (Recommended) option or is refused
// (hooks/gate.js), and a collision ask is denied and queued like a hard stop
// (hooks/guard.js). leavingAt with no pre-answer (要離開 alone) is not it:
// hooks/gate.js holds that question, as tests/away-hold.test.js pins.
function awayInForce(data) {
    if (!preanswerOf(data)) return false;
    return Number.isFinite(data.leavingAt) || (typeof data.handoverAt === 'string' && data.handoverAt !== '');
}

// A collision verdict from decide(), as it stands while awayInForce: an `ask`
// would wait at a permission prompt nobody answers, so it becomes a deny with
// the queue's words and `queued: true` for registry.setStopped. Anything else
// comes back unchanged.
function awayVerdict(data, verdict) {
    if (!verdict || verdict.decision !== 'ask' || !awayInForce(data)) return verdict;
    const prefix = Number.isFinite(data.leavingAt) ? QUEUE_PREFIX : HANDOVER_PREFIX;
    return {
        decision: 'deny',
        queued: true,
        reason: prefix + ' — `claim` (writing a file a neighbour claims) did not run; it is on the 收工清單. '
            + 'Skip this edit, carry on with the work that does not need it, and name it under 還剩什麼 in your handoff. '
            + verdict.reason,
    };
}

// guard-14: an Edit or Write onto a profile file — the project's .fankeel/profile.json or the machine's
// <configDir>/fankeel/profile.json (lib/profile.js PROJECT_FILE, MACHINE_FILE) — is the shell's `rules`
// stop by another tool. A tool call names no key, so every such write while pre-answered stops, and no
// allow line excuses it, as for the shell.
// guard-16: the same holds for a session record, .fankeel/sessions/<id>.json, which carries
// preanswer.rules itself: rewriting it would change the rules the frozen snapshot was taken from.
const PROFILE_PATH = /(?:^|[\\/])\.?fankeel[\\/](?:profile\.json|sessions[\\/][^\\/]+\.json)$/i;
function preanswerFileStop(data, file) {
    if (!preanswerOf(data) || typeof file !== 'string' || !PROFILE_PATH.test(file.trim())) return null;
    return stopReason(data, 'rules');
}

// guard-17: a recursive grep, rg or find that walks old plugin versions, every
// transcript or every task's build files is refused — one grep.exe there ran
// 58.7 s over 224,756 files (docs/90-agent/judgements/2026-11-17-suite-speed-runtime.md).
// Outside the repository a walk must name a file glob or a depth. Read per
// shell segment, words only, quotes taken off; a target that is an existing
// file is no walk. A grep needs -r, -R or --recursive to walk; rg and find
// always do.
// guard-18: subcommands and unwrapSegment cut `$(…)`, `( … )`, `{ …; }` and a sudo/env/nohup prefix off first, and a cd on the line moves where the paths resolve.
const SEARCHERS = /^(?:grep|egrep|fgrep|rg|find)$/;
// The options of each that take the next word as their value.
const VALUE_OPTS = {
    grep: { letters: 'efmABCdD', long: /^--(?:regexp|file|max-count|include|exclude|exclude-dir|context|before-context|after-context|directories|devices|label)$/ },
    rg: { letters: 'efgtTmABCjMEdr', long: /^--(?:regexp|file|glob|iglob|type|type-not|max-count|context|before-context|after-context|threads|max-columns|max-depth|maxdepth|encoding|max-filesize|replace|ignore-file|pre|sort|sortr|type-add|color|colors|path-separator)$/ },
};
// What narrows a walk enough to run outside the repository.
const SCOPED = {
    grep: /^--include(?:=|$)/,
    rg: /^(?:-[A-Za-z]*[gtd]$|-[gtd]\S|--(?:glob|iglob|type|max-depth|maxdepth)(?:=|$))/,
    find: /^-(?:name|iname|path|ipath|maxdepth)$/,
};

// One segment read as a search: { tool, walks, scoped, patterns, paths }, or null when it is none.
// `patterns` (2026-11-18 search-scope pick 2) is every regex a grep or rg was
// handed: each -e / --regexp value, or the first positional when none was.
function searchOf(segment) {
    const raw = segment.trim().match(/"[^"]*"|'[^']*'|\S+/g) || [];
    const words = raw.map((w) => w.replace(/^(["'])([^]*)\1$/, '$2'));
    const tool = (words[0] || '').replace(/^.*[\\/]/, '').replace(/\.exe$/i, '').toLowerCase();
    if (!SEARCHERS.test(tool)) return null;
    const kind = tool === 'rg' || tool === 'find' ? tool : 'grep';
    // A redirection and its target are not search paths (`grep -rn x dir > out.txt`).
    const rest = [];
    // The test runs on the raw word: a quoted pattern `"<div"` is not a redirection.
    for (let i = 1; i < words.length; i++) {
        if (/^\d*[<>]/.test(raw[i])) { if (/^\d*[<>]+&?$/.test(raw[i])) i++; continue; }
        rest.push(words[i]);
    }
    if (kind === 'find') {
        // -H, -L and -P (symlink handling) come before the paths, not after them.
        let from = 0;
        while (/^-([HLP]+|O\d)$/.test(rest[from] || '')) from++;
        const at = rest.findIndex((w, i) => i >= from && /^[-(!]/.test(w));
        const paths = rest.slice(from, at < 0 ? rest.length : at);
        // guard-20: -maxdepth is the one option that bounds where find walks.
        const d = rest.indexOf('-maxdepth');
        const depth = d >= 0 && /^\d+$/.test(rest[d + 1] || '') ? Number(rest[d + 1]) : null;
        return { tool, walks: true, scoped: rest.some((w) => SCOPED.find.test(w)), depth, patterns: [], paths: paths.length ? paths : ['.'] };
    }
    const opts = VALUE_OPTS[kind];
    const positional = [];
    const patterns = [];
    let walks = kind === 'rg';
    let patternGiven = false;
    let scoped = false;
    for (let i = 0; i < rest.length; i++) {
        const w = rest[i];
        if (w === '--') { positional.push(...rest.slice(i + 1)); break; }
        if (!w.startsWith('-') || w === '-') { positional.push(w); continue; }
        const long = w.startsWith('--');
        if (SCOPED[kind].test(w)) scoped = true;
        if (kind === 'grep' && ((!long && /^-[A-Za-z]*[rR]/.test(w)) || /^--(?:recursive|dereference-recursive|directories=recurse)$/.test(w))) walks = true;
        if (/^-[A-Za-z]*[ef]$|^-e\S|^--(?:regexp|file)(?:=|$)/.test(w)) patternGiven = true;
        const joined = /^-e(.+)$|^--regexp=(.+)$/.exec(w);
        if (joined) patterns.push(joined[1] || joined[2]);
        // guard-18: rg --files (and --type-list) takes no pattern, so its first word is a path.
        if (kind === 'rg' && /^--(?:files|type-list)$/.test(w)) patternGiven = true;
        const takes = long ? !w.includes('=') && opts.long.test(w) : /^-[A-Za-z]+$/.test(w) && opts.letters.includes(w[w.length - 1]);
        if (takes) {
            if (/^-[A-Za-z]*e$|^--regexp$/.test(w) && i + 1 < rest.length) patterns.push(rest[i + 1]);
            if (kind === 'grep' && /^-[A-Za-z]*d$|^--directories$/.test(w) && rest[i + 1] === 'recurse') walks = true;
            i++;
        }
    }
    if (!patternGiven && positional.length) patterns.push(positional[0]);
    const paths = patternGiven ? positional : positional.slice(1);
    return { tool, walks, scoped, depth: null, patterns, paths: paths.length ? paths : ['.'] };
}

// `~`, $HOME and %USERPROFILE% spelled out; a Git Bash `/c/…` read as `c:/…`.
function expandHome(word) {
    const home = os.homedir().replace(/\\/g, '/');
    const w = word.replace(/^(?:~|\$HOME|\$\{HOME\}|\$env:USERPROFILE|%USERPROFILE%)(?=[\\/]|$)/i, home);
    return process.platform === 'win32' ? w.replace(/^\/([a-zA-Z])\//, '$1:/') : w;
}

// `a` is `b` or sits under it; both in normPath form.
const within = (a, b) => a === b || a.startsWith(b.replace(/\/$/, '') + '/');

// What a walk of `t` (normPath form) would read that it must not, or null.
// A walk of an ancestor reads it too: ~/.claude holds both of its walls.
// 2026-11-18 search-scope pick 1: .fankeel/tmp holds every session's scratch
// and .claude/worktrees every agent worktree, about 148,000 files between them;
// `top` (normPath form, or null) is the repository's, so a walk of its .claude
// reaches the worktrees. One worktree inside .claude/worktrees is not walled.
function walledOf(t, top, depth = null) {
    // guard-20: a find held to -maxdepth reaches only that many levels below t,
    // so a wall deeper than that is not read (`find / -maxdepth 2` runs).
    const reaches = (w) => depth === null || w.slice(t.replace(/\/$/, '').length).split('/').filter(Boolean).length <= depth;
    const dirs = [path.join(os.homedir(), '.claude')];
    if (process.env.CLAUDE_CONFIG_DIR) dirs.push(process.env.CLAUDE_CONFIG_DIR);
    for (const d of dirs.map((x) => normPath(path.resolve(x)))) {
        for (const [sub, what] of [['plugins/cache', 'every plugin version ever installed'], ['projects', 'every session transcript']]) {
            const w = d + '/' + sub;
            if (within(t, w) || (within(w, t) && reaches(w))) return what;
        }
    }
    if (/(?:^|\/)\.fankeel(?:\/build(?:\/|$)|$)/.test(t)) return 'every task\'s build files';
    if (/(?:^|\/)\.fankeel\/tmp(?:\/|$)/.test(t)) return 'every session\'s scratch under .fankeel/tmp';
    if (/(?:^|\/)\.claude\/worktrees$/.test(t) || (top && t === top + '/.claude')) return 'every agent worktree under .claude/worktrees';
    return null;
}

// guard-20: where a find starts that walks a whole disk, read as Git Bash reads
// the word: `/` is the MSYS root, which mounts every drive (/c, /f), while
// path.resolve('/') on win32 is only the current drive's root (guard-20.md:20).
// `word` is the path as typed, `abs` its path.resolve, `top` the repository's
// top in normPath form or null. What it is, for the refusal, or null.
const DISK_WORD = /^(?:\/+|\/[a-zA-Z]\/*|[a-zA-Z]:[\\/]*|\/cygdrive\/[a-zA-Z]\/*|\/mnt\/[a-zA-Z]\/*)$/;
const HOME_WORD = /^(?:~|\$HOME|\$\{HOME\}|\$env:USERPROFILE|%USERPROFILE%)[\\/]*$/i;
function diskWalkOf(word, abs, top) {
    if (/^\/+$/.test(word)) return 'the root, which under Git Bash holds every drive';
    if (DISK_WORD.test(word) || path.parse(abs).root === abs) return 'a drive root';
    const t = normPath(abs);
    if (HOME_WORD.test(word) || t === normPath(os.homedir())) return 'your home directory';
    if (top && t !== top && within(top, t)) return 'above this repository';
    return null;
}

// The nearest directory at or above `dir` holding a `.git`, normPath form, or null.
function repoTop(dir) {
    let d = path.resolve(dir);
    for (;;) {
        if (fs.existsSync(path.join(d, '.git'))) return normPath(d);
        const up = path.dirname(d);
        if (up === d) return null;
        d = up;
    }
}

// guard-18: a search hides inside `$(…)`, backticks, `( … )` or `{ …; }`.
// `$(` and a backtick run inside double quotes too, so they are found on the
// text with only single quotes and escapes masked; `(` and `{` open a
// subshell or group only outside every quote. Splitting can only show more
// commands, never fewer.
const SUBST = /\$\(|`/g;
const GROUP = /(?<![\w$])[({]/g;
const SINGLE = /\\[^]|'[^']*'/g;
function subcommands(segment) {
    const blank = (m) => ' '.repeat(m.length);
    const cuts = [];
    for (const [text, re] of [[segment.replace(SINGLE, blank), SUBST], [segment.replace(QUOTED, blank), GROUP]]) {
        for (const m of text.matchAll(re)) cuts.push([m.index, m.index + m[0].length]);
    }
    cuts.sort((a, b) => a[0] - b[0]);
    const out = [];
    let from = 0;
    for (const [at, end] of cuts) {
        if (at < from) continue;
        out.push(segment.slice(from, at));
        from = end;
    }
    out.push(segment.slice(from));
    return out.map((p) => {
        let cut = p.replace(/[)}`\s]+$/, '');
        // A `"$(…)"` leaves its closing quote behind the `)`: an unbalanced quote goes, then the closers again.
        if ((cut.match(/"/g) || []).length % 2) cut = cut.replace(/"\s*$/, '').replace(/[)}`\s]+$/, '');
        return cut;
    });
}

// guard-18: the words that run the next word as the command, and the options
// of each that take a value of their own.
const WRAPPERS = /^(?:sudo|doas|env|command|exec|nohup|time|nice)$/;
const WRAPPER_VALUE = { sudo: /^-[ughpCDrtUT]$/, doas: /^-[uC]$/, env: /^-[uSC]$/, nice: /^-n$/ };
function unwrapSegment(segment) {
    let s = segment.trim();
    for (;;) {
        const m = /^(\S+)\s*/.exec(s);
        if (!m) return s;
        const word = m[1].replace(/^.*[\\/]/, '').replace(/\.exe$/i, '').toLowerCase();
        if (!WRAPPERS.test(word)) return s;
        s = s.slice(m[0].length);
        const takes = WRAPPER_VALUE[word];
        for (let f = /^(\S+)\s*/.exec(s); f; f = /^(\S+)\s*/.exec(s)) {
            if (f[1] === '--') { s = s.slice(f[0].length); break; }
            if (!/^[A-Za-z_]\w*=/.test(f[1]) && !f[1].startsWith('-')) break;
            s = s.slice(f[0].length);
            if (takes && takes.test(f[1])) s = s.replace(/^\S+\s*/, '');
        }
    }
}

// 2026-11-18 search-scope pick 2: a grep or rg pattern whose interval bound is
// over SPAN_CAP is refused wherever it sits, after a pipe too — `.\{0,2600\}`
// cost GNU grep 3.0 about 4.5 s on a 24-byte input. Pick 1: a grep-class walk
// from the repository's top or above reads every ignored tree, --include or not.
const SPAN_CAP = 1000;
const GREPS = /^(?:grep|egrep|fgrep)$/;

// The largest interval bound in a pattern — `\{0,2600\}` basic, `{0,2600}` -E, -P or rg — or 0.
function spanOf(pattern) {
    let most = 0;
    for (const m of String(pattern).matchAll(/\\?\{\s*(\d*)\s*(?:,\s*(\d*)\s*)?\\?\}/g)) {
        most = Math.max(most, Number(m[1] || 0), Number(m[2] || 0));
    }
    return most;
}

// guard-18: a cd earlier on the line moves where the later words resolve.
// A cd inside `( )`, `$( )` or backticks ends with them: the shell that ran it is gone,
// so `here` goes back to what it was where the group opened (`{ }` keeps it, as bash does).
// Not CD_WORD: that name is changesDir's, above.
const SEARCH_CD = /^(?:cd|pushd|chdir|sl|Set-Location)(?:\s+(?:-[LP]\s+)?("[^"]*"|'[^']*'|\S+))?\s*$/i;

// guard-21 (docs/90-agent/todo/guard-21.md, the user's pick 2026-11-26): a walk
// over the repository top, a drive root, a home directory or .claude/worktrees
// runs only under a wall-clock limit. A Bash timeout leaves an MSYS child
// running on win32, and one find / ran 2 h 40 min as an orphan. `timeout <n>`
// leading a segment, or a line holding Start-Job … | Wait-Job -Timeout <n>,
// lifts every walk rule; the pattern-span rule still binds. A find held to
// SHALLOW levels or fewer is no whole-tree walk (`find / -maxdepth 2` runs).
const SHALLOW = 3;
const TIMEOUT_LEAD = /^timeout(?:\.exe)?(?:\s+(?:-[sk]\s+\S+|--?[A-Za-z][\w-]*(?:=\S+)?))*?\s+(\d+(?:\.\d+)?)[smhd]?\s+(?=\S)/i;
const PS_TIMED = /\bStart-Job\b[^]*?\|\s*Wait-Job\b[^|;\n]*?-Timeout\s+(\d+)/i;
const TIMED_HINT = ' Or keep the walk and give it a limit: timeout 120 <the same command> in Bash, '
    + 'Start-Job { <the same command> } | Wait-Job -Timeout 120 in PowerShell (guard-21).';
const RECURSE = /^-rec(?:u(?:r(?:s(?:e)?)?)?)?$/i;

// guard-21: the walks searchOf does not read — du, cmd's dir /s and
// PowerShell's Get-ChildItem -Recurse (gci, dir, ls) — as { tool, paths }, or
// null. A Get-ChildItem held to -Depth SHALLOW or less is none; bash's ls -r
// sorts, it does not recurse, so only -rec… counts.
function walkOf(segment) {
    const raw = segment.trim().match(/"[^"]*"|'[^']*'|\S+/g) || [];
    const words = raw.map((w) => w.replace(/^(["'])([^]*)\1$/, '$2'));
    const tool = (words[0] || '').replace(/^.*[\\/]/, '').replace(/\.exe$/i, '').toLowerCase();
    const rest = [];
    for (let i = 1; i < words.length; i++) {
        if (/^\d*[<>]/.test(raw[i])) { if (/^\d*[<>]+&?$/.test(raw[i])) i++; continue; }
        rest.push(words[i]);
    }
    const found = (paths) => ({ tool, paths: paths.length ? paths : ['.'] });
    if (tool === 'du') return found(rest.filter((w) => !w.startsWith('-')));
    if (tool === 'dir' && rest.some((w) => /^\/s$/i.test(w))) return found(rest.filter((w) => !/^\/[A-Za-z?](?::\S*)?$/.test(w)));
    if (!/^(?:get-childitem|gci|dir|ls)$/.test(tool) || !rest.some((w) => RECURSE.test(w))) return null;
    const paths = [];
    let depth = null;
    for (let i = 0; i < rest.length; i++) {
        const w = rest[i];
        if (/^-(?:path|literalpath|lp)$/i.test(w)) { if (i + 1 < rest.length) paths.push(rest[++i]); continue; }
        if (/^-depth$/i.test(w)) { depth = Number(rest[++i]); continue; }
        if (/^-(?:filter|include|exclude)$/i.test(w)) { i++; continue; }
        if (!w.startsWith('-')) paths.push(w);
    }
    if (Number.isFinite(depth) && depth <= SHALLOW) return null;
    return found(paths);
}

// guard-21: what a walk of `p` covers that needs a time limit, or null:
// diskWalkOf's roots and above, the repository's own top, and
// .claude/worktrees or the repository's .claude holding it. `t` is normPath(abs).
function wideOf(p, abs, t, top) {
    const disk = diskWalkOf(p, abs, top);
    if (disk) return disk;
    if (top && t === top) return 'the top of this repository';
    if (/(?:^|\/)\.claude\/worktrees$/.test(t) || (top && t === top + '/.claude')) return 'every agent worktree under .claude/worktrees';
    return null;
}

function untimed(tool, p, what) {
    return 'fankeel: this ' + tool + ' walks ' + p + ', ' + what + ', with no time limit (guard-21: an orphaned find / ran '
        + '2 h 40 min after its Bash call timed out, and held the machine). Wrap it in timeout <n> — timeout 120 <the same '
        + 'command> — or, in PowerShell, Start-Job { <the same command> } | Wait-Job -Timeout 120; or name the directory nearer the files.';
}

function recursiveSearchReason(command, cwd) {
    if (typeof command !== 'string' || !command.trim()) return null;
    const start = cwd || process.env.CLAUDE_PROJECT_DIR || process.cwd();
    let here = start;
    let top;
    // guard-21: a PowerShell job held to Wait-Job -Timeout times every walk on the line.
    const job = PS_TIMED.exec(command);
    const jobTimed = Boolean(job && Number(job[1]) > 0);
    // Each segment is a run of pieces; the group openers come before them and the closers after.
    const steps = [];
    let ticked = false;
    for (const segment of shellSegments(maskHeredocs(command))) {
        const bare = segment.replace(QUOTED, (m) => ' '.repeat(m.length));
        let open = (bare.match(/\$?\(/g) || []).length;
        let close = (bare.match(/\)/g) || []).length;
        if ((bare.match(/`/g) || []).length % 2) { if (ticked) close++; else open++; ticked = !ticked; }
        steps.push(open, ...subcommands(segment), -close);
    }
    const saved = [];
    for (const piece of steps) {
        if (typeof piece === 'number') {
            if (piece >= 0) for (let i = 0; i < piece; i++) saved.push(here);
            else for (let i = 0; i < -piece && saved.length; i++) here = saved.pop();
            continue;
        }
        let seg = unwrapSegment(piece);
        const cd = SEARCH_CD.exec(seg);
        if (cd) {
            const to = (cd[1] || '~').replace(/^(["'])([^]*)\1$/, '$2');
            if (to !== '-') here = path.resolve(here, expandHome(to));
            continue;
        }
        // guard-21: `timeout <n>` leading the segment; `timeout 0` disables the limit, so it is none.
        const lead = TIMEOUT_LEAD.exec(seg);
        const timed = jobTimed || Boolean(lead && Number(lead[1]) > 0);
        if (lead) seg = unwrapSegment(seg.slice(lead[0].length));
        const s = searchOf(seg);
        if (!s) {
            const w = timed ? null : walkOf(seg);
            if (!w) continue;
            if (top === undefined) top = repoTop(start);
            for (const p of w.paths) {
                const abs = path.resolve(here, expandHome(p));
                try { if (fs.statSync(abs).isFile()) continue; } catch (e) { /* not there: read as a directory */ }
                const what = wideOf(p, abs, normPath(abs), top);
                if (what) return untimed(w.tool, p, what);
            }
            continue;
        }
        const span = Math.max(0, ...s.patterns.map(spanOf));
        if (span > SPAN_CAP) {
            return 'fankeel: this ' + s.tool + ' pattern repeats up to ' + span + ' characters, more than ' + SPAN_CAP
                + ' (judgement 2026-11-18-search-scope: `.\\{0,2600\\}` took 4.5 s on 24 bytes). '
                + 'Match `X.*` and cut the line instead: grep -o "X.*" | cut -c1-' + span + '.';
        }
        if (!s.walks || timed) continue;
        if (top === undefined) top = repoTop(start);
        for (const p of s.paths) {
            const abs = path.resolve(here, expandHome(p));
            try { if (fs.statSync(abs).isFile()) continue; } catch (e) { /* not there: read as a directory */ }
            const t = normPath(abs);
            if (s.tool === 'find' && s.depth === null) {
                const disk = diskWalkOf(p, abs, top);
                if (disk) {
                    return 'fankeel: this find starts at ' + p + ', ' + disk + ', with no -maxdepth. -name and -path only filter '
                        + 'what it prints; it still walks every directory below (guard-20: an orphaned find / -name … ran 2 h 40 min '
                        + 'and held the machine). Use the Glob tool, git ls-files | grep <name>, node scripts/why.js, or the worktree '
                        + 'path you already know; or add -maxdepth <n>.' + TIMED_HINT;
                }
            }
            // Ahead of the walls: a directory above the top can hold ~/.claude too,
            // and the Grep tool is the way out of both.
            if (GREPS.test(s.tool) && top && within(top, t)) {
                return 'fankeel: this ' + s.tool + ' walks ' + p + ', the top of this repository or above it: about 180,000 files '
                    + 'on disk against 6,211 tracked (judgement 2026-11-18-search-scope). Use the Grep tool, which skips ignored '
                    + 'files; or git grep -n, which reads tracked files only; or name the subdirectory you need.' + TIMED_HINT;
            }
            const what = walledOf(t, top, s.tool === 'find' ? s.depth : null);
            if (what) {
                return 'fankeel: this ' + s.tool + ' walks ' + p + ', which holds ' + what + ' (guard-17: one grep there read 224,756 files in 58.7 s). '
                    + 'Search the one file or directory you need, by its full path.' + TIMED_HINT;
            }
            // guard-21: a find held to SHALLOW levels or fewer reads too little to need a limit.
            if (s.tool !== 'find' || s.depth === null || s.depth > SHALLOW) {
                const wide = wideOf(p, abs, t, top);
                if (wide) return untimed(s.tool, p, wide);
            }
            if (s.scoped) continue;
            if (top && !within(t, top)) {
                return 'fankeel: this ' + s.tool + ' walks ' + p + ', outside this repository, with no file glob or depth. '
                    + 'Add one — --include=*.js for grep, -g "*.md" for rg, -name "*.json" or -maxdepth 2 for find — or name the directory nearer the files.';
            }
        }
    }
    return null;
}

// 2026-11-04 judgement A1: agents/fankeel-brain.md tells a brain that git add
// and git commit are refused to it; this is what refuses them. Its commits go
// through `commit <file>` and scripts/commit.js, which runs git inside node,
// out of this hook's sight. Quoted spans are masked first, so a note that
// mentions "git commit" is not a commit.
const BRAIN_GIT = /\bgit(?:\.exe)?(?:[ \t]+(?:-[Cc][ \t]+\S+|--[\w-]+(?:=\S*)?))*[ \t]+(?:add|commit)(?![\w-])/;
// guard-17 rides here: hooks/guard.js asks this for every subagent's shell
// command, so the recursive-search refusal binds every agent type, not only a brain.
function brainGitReason(agentType, command, cwd) {
    if (typeof command !== 'string') return null;
    const wide = recursiveSearchReason(command, cwd);
    if (wide) return wide;
    if (baseAgent(agentType) !== 'fankeel-brain') return null;
    if (!BRAIN_GIT.test(maskQuoted(command, "''"))) return null;
    return 'fankeel: a fankeel-brain does not run git add or git commit. Write a commit file '
        + 'and return `commit <file>`; the controller runs scripts/commit.js.';
}

// A fankeel-brain writes into its own session's task directory and no other.
// 2026-09-29, brief-1: two group brains of one build wrote their prefix files
// into another session's `task-*` directory, and why could not be pinned from
// the source — so the wrong directory is refused instead. `mine` is the record
// of the session the brain was dispatched from: a subagent's hook payload
// carries its parent's `session_id`.
// A session in a Claude Desktop worktree keeps its task directory in that
// worktree (`checkout`, lib/handoff.js), so the prefix is part of the target.
const TASK_DIR = /^((?:\.claude\/worktrees\/[^/]+\/)?\.fankeel\/build\/task-[^/]+)\//;
function brainWriteReason({ agentType, root, file, mine }) {
    if (baseAgent(agentType) !== 'fankeel-brain') return null;
    const rel = relPath(root, file);
    const hit = rel ? TASK_DIR.exec(rel) : null;
    if (!hit) return null;
    const target = hit[1];
    const own = dirFor(root, mine);
    const ownRel = own ? relPath(root, own) : null;
    if (ownRel === target) return null;
    return 'fankeel: a fankeel-brain writes only under its own session\'s task directory. '
        + 'This Write targets ' + target + '/, and this session\'s is '
        + (ownRel ? ownRel + '/' : '(none — its record has no `started`)') + '. '
        + 'Use the paths your brief names; they are under the second one.';
}

module.exports = { brainGitReason, recursiveSearchReason,READ_ONLY_AGENTS, WORKTREE_SEGMENT, AGENT_WORKTREE_SEGMENT, guardMode, relPath, covers, targetOf, claimedFirst, blockers, reasonFor, readOnlyAgentType, writesFiles, STOP_PREFIX, QUEUE_PREFIX, HANDOVER_PREFIX, headAt, preanswerHit, preanswerStop, preanswerFileStop, landAllows, stopReason, PROFILE_KEY, awayInForce, awayVerdict, brainWriteReason, decide, worktreeOf, effectiveClaims, sharedWith, logicalFile, gitTimeout, writesOnlyUnder, shellSegments };
