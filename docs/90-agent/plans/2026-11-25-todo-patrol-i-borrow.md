---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 — group I borrow Implementation Plan

**Goal:** the stall snapshot and report name orphan and root-scanning processes whatever their cpu, compaction keeps user corrections first once it is measured to need it, and every eval run hands back an unscored `<feedback>` block.
**Architecture:** three independent tasks, one per TODO entry. Task 1 adds `suspectsOf()`, `rankSuspects()` and a `suspects` field to lib/stall.js's record, over the sample's own all-image listing, falling back to group G's `processes('*')` when the sample fails; lib/stall-report.js prints a `## 可疑的長命程序` section before `## 程序` from every record in range; skills/fankeel-stall/SKILL.md reads it first. Task 2 measures the compaction summary with scripts/conversation.js before touching hooks/compact.ts, and changes it only if a correction was dropped. Task 3 adds the feedback ask, its reader and its storage to lib/eval.js, sends it from scripts/eval.js, and documents it in evals.md.
**Tech Stack:** Node >= 22.13 (package.json `engines`), `node:test`, no dependencies; hooks/compact.ts is loaded by Node's type stripping in tests/compact.test.js:12.
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md)
**Planned at:** aceb1ea65

## Global Constraints

- No dependencies may be added: package.json has none and lib/eval.js:23-24 says "A real YAML parser is a dependency, and the plugin has none."
- lib/, scripts/ and tests/ JavaScript: `'use strict';` first line, four-space indent, CommonJS `require`. hooks/compact.ts: two-space indent, TypeScript erasable syntax only (Node strips types, tests/compact.test.js:10-12).
- Only what another file reads is exported: tests/source.test.js:144 fails an exported name nothing imports (lib/reap.js:106-107). Every new export below is imported by lib/stall-report.js or its task's test file.
- tests/stall-snap.test.js:18 pins the record's keys; Task 1 inserts `'suspects'` after `'top'` there and nowhere else. tests/stall-parent.test.js:61 pins a `top` row's keys `['pid', 'ppid', 'name', 'cpu', 'mem', 'started', 'cmd', 'parent']` — Task 1 leaves `top` rows as they are.
- tests/skill-size.test.js:34 caps skills/fankeel-stall/SKILL.md at 2300 bytes (group D owns that test; it is not edited here). Today the file is 2218 bytes; Task 1's text makes it 2260.
- tests/eval-baseline.test.js:38-40 deepEquals `summarise()` for runs with no `raw`; tests/eval-gate-handoff.test.js:60 pins `c.prompt.body.trim() === '/fankeel'` — Task 3 changes neither `parseCase()` nor the row of a run with no transcript.
- tests/compact.test.js:293 pins the last instruction line `- the plugin scripts live under F:/plugin/scripts`; MAIN_AT stays 350000 (tests/compact.test.js:59).
- `MAX_DROP` stays 1 (lib/eval.js:164) and no grader's pass rule changes: eval-4's 完成條件 is 「分數算法不變」.
- An implementer runs only its own test files; the build loop runs `node scripts/suite.js --fast` before committing the group and commits it.
- Each task closes its TODO entry through `record.js write` at land, never by editing the entry file (index line 58).
- Comments say why, not what; a comment citing a TODO or judgement names it by path.

## Risks

- `processes('*')` is group G's (index `## 共用介面`); until G lands, `reap.processes('*')` filters on an image literally named `*` and returns `[]` — Task 1 — Task 1 checks `grep -n "'\*'" lib/reap.js` shows G's branch before starting; its tests fake `allProcs` (tests/stall-snap.test.js's `fake()` gains `allProcs: () => []`, so no snap test lists the real machine's processes), so they pass either way.
- The 2026-11-24 snapshot file is pruned at 2026-11-27T00:00Z (`KEEP_MS` 48 h after its UTC day, lib/stall.js:20 and :243) — Task 1 — a copy is already at `.fankeel/build/task-20261125T124742/scratch/stall-2026-11-24.jsonl` (42949 bytes, 10 records); step 10 reruns the report on that copy, and the test carries the three find.exe rows verbatim, so neither needs the original.
- On win32 a whole-image listing holds many long-lived processes whose launcher has exited (explorer.exe after userinit, apps started by an installer), so `orphan` alone may fill the ten slots below the root scans — Task 1 — accepted for now: root scans rank first, so the 完成條件 holds, and an orphan-only entry's 處置 says 「不是你正在用的程式就結束它」 rather than 「不影響工作」. If the first real report after land lists only such noise, that is a new TODO, not a change here.
- At plan time 99 compaction summaries in this project's transcripts all carried the built-in summary sections and 78 of them also carried fankeel's `--session` line, which reads as `instructions` being appended to the built-in prompt, not replacing it — Task 2 — Task 2 still measures one real correction before deciding; the likely outcome is measured-no-change.
- runOnce cannot be called in a test without spending money (tests/eval.test.js:171-175), so the scripts/eval.js:220 change is pinned by reading its source — Task 3 — the paid run in eval-4's 完成條件 is what proves it end to end, and it is the user's call at verify.
- On Linux and macOS an orphan is re-parented to pid 1, so `parent` is never null there and `orphan` fires only on win32 — Task 1 — accepted: the case that failed was win32; root scans and cpu time still fire everywhere.

## Task 1: stall snapshot and report list suspect long-lived processes

Brief: docs/90-agent/todo/stall-3.md (read to its last line; its 完成條件 binds), design §4 stall-3, index `## 共用介面` row `processes('*')`.

**Files:**
- Modify: `lib/stall.js` — `rootScan()`, `rankSuspects()`, `suspectsOf()`, `suspectsFrom()`, the `allProcs` probe, `suspects` on the record, the exports
- Modify: `lib/stall-report.js` — `suspectsIn()`, `suspectLines()`, the `## 可疑的長命程序` section before `## 程序`
- Modify: `skills/fankeel-stall/SKILL.md` — steps 1, 3 and 4 (stall-3.md:20-21)
- Test: `tests/stall-snap.test.js` — `'suspects'` in KEYS (line 18), `allProcs` in `fake()` (line 53)
- Read: `lib/reap.js` — `processes(list, fail)` with `'*'` (group G), the fallback listing
- Test: `tests/stall-report.test.js`

**Interfaces:**
- Consumes: `processes(list, fail)` from group G — `list` `'*'` returns every image as `{ pid, ppid, name, cmd, started }[]`
- Produces: `suspectsOf(rows, { now, uptimeS }) → { pid, ppid, name, started, cmd, parent, cpuS, why, com }[]` exported from lib/stall.js — `rows` already carry `parent` (`{ name, cmd } | null`); `why` is a subset of `['root-scan', 'orphan', 'cpu-time']` in that order; at most 10 rows, ordered by `rankSuspects`
- Produces: `rankSuspects(list) → list` exported from lib/stall.js — root scans that are orphans first, then root scans, then orphans, then cpu time, oldest first within each, at most 10; read by lib/stall-report.js
- Produces: the record field `suspects` (that array, or `null` with a `suspects: <why>` entry in `errors`), written right after `top`
- Produces: the report section `## 可疑的長命程序`, printed before `## 程序`, one numbered entry per suspect: `N. <name>（pid <pid>，開始時間 <iso>，<父程序 name | parent 不在>；<why in words>）`, then the command line (or 讀不到命令列（可能要系統管理員權限）), the COM class when there is one, and one 處置 line

**Dispatch:** implementer, opus — architectural floor

1. Write the failing tests. In `tests/stall-report.test.js`, replace lines 4-6 of the header comment:

```js
// built field by field from the 快照紀錄 row of
// docs/99-archive/2026-11-15-stall-watch-index.md and written where the
// 快照檔位置 row says. stall-3's suspects come from lib/stall.js suspectsOf(),
// the one function the report and the snapshot share.
```

In `tests/stall-report.test.js`, after line 14 (`const { report } = require('../lib/stall-report.js');`), add:

```js
const { suspectsOf, snap } = require('../lib/stall.js');
```

2. Append the tests at the end of the same file.

In `tests/stall-report.test.js`, at the end of the file, add:

```js
// stall-3 (docs/90-agent/todo/stall-3.md): the 2026-11-24T18:41:55.916Z record
// of ~/.claude/fankeel/stall/2026-11-24.jsonl, its rows copied verbatim. Three
// orphan `find /` at 1.5 % each ranked 7th to 9th by cpu and no report named them.
const AT_1124 = 1795545715916;
const ROWS_1124 = [
    { pid: 29340, ppid: 10796, name: 'Zed.exe', cpu: 9, mem: 343678976, started: 1794856998340, cmd: '"C:\\Users\\user\\AppData\\Local\\Programs\\Zed\\Zed.exe" ', parent: { name: 'explorer.exe', cmd: 'C:\\WINDOWS\\Explorer.EXE' } },
    { pid: 52244, ppid: 39072, name: 'find.exe', cpu: 1.5, mem: 24760320, started: 1795542511197, cmd: '"C:\\Program Files\\Git\\usr\\bin\\find.exe" / -name render.js -path *scripts* -not -path */node_modules/*', parent: null },
    { pid: 9200, ppid: 43748, name: 'find.exe', cpu: 1.5, mem: 24625152, started: 1795544972788, cmd: '"C:\\Program Files\\Git\\usr\\bin\\find.exe" / -name ledger.js -path *fankeel*', parent: null },
    { pid: 52488, ppid: 44220, name: 'find.exe', cpu: 1.5, mem: 12574720, started: 1795538144005, cmd: '"C:\\Program Files\\Git\\usr\\bin\\find.exe" / -path *agent-a88ef92c47cfd102e* -name judge-page-images.test.js', parent: null },
    { pid: 10508, ppid: 3868, name: 'dllhost.exe', cpu: 1.4, mem: 14258176, started: 1794703114371, cmd: 'C:\\WINDOWS\\system32\\DllHost.exe /Processid:{DFB65C4C-B34F-435D-AFE9-A86218684AA8}', parent: { name: 'svchost.exe', cmd: '' } },
];

test('stall-3: the three orphan find / of 2026-11-24 are the suspects, oldest first, whatever their cpu', () => {
    const got = suspectsOf(ROWS_1124, { now: AT_1124, uptimeS: 842633 });
    assert.deepEqual(got.map((s) => s.pid), [52488, 52244, 9200]);
    for (const s of got) {
        assert.deepEqual(s.why, ['root-scan', 'orphan']);
        assert.equal(s.parent, null);
        assert.equal(s.cpuS, null, 'a top row carries no cpu seconds');
    }
    assert.equal(got[0].cmd, ROWS_1124[3].cmd);
    assert.equal(got[0].started, 1795538144005);
});

test('stall-3: a short-lived or parented find . is no suspect; grep -r / is, grep / is not', () => {
    const now = Date.parse('2026-11-25T12:00:00Z');
    const MINUTE = 60000;
    const alive = { name: 'bash.exe', cmd: 'bash -c x' };
    const p = (pid, name, cmd, ageMin, parent, extra) => ({ pid, ppid: 7000 + pid, name, started: now - ageMin * MINUTE, cmd, parent, ...extra });
    const rows = [
        p(1, 'find.exe', 'find . -name x', 1, null),
        p(2, 'find.exe', 'find . -name x', 600, alive),
        p(3, 'find.exe', '"C:\\Program Files\\Git\\usr\\bin\\find.exe" /c/ -name y', 5, alive),
        p(4, 'grep', 'grep -rn TODO /', 30, alive),
        p(5, 'grep', 'grep TODO /', 30, alive),
        p(6, 'find.exe', 'find / -name z', 30, null),
        p(7, 'explorer.exe', 'C:\\WINDOWS\\Explorer.EXE', 6000, null),
        p(8, 'dllhost.exe', 'C:\\WINDOWS\\system32\\DllHost.exe /Processid:{DFB65C4C-B34F-435D-AFE9-A86218684AA8}', 14000, alive, { cpuS: 760000 }),
        p(9, 'node.exe', 'node x.js', 9, null),
    ];
    const got = suspectsOf(rows, { now, uptimeS: 838215 });
    assert.deepEqual(got.map((s) => [s.pid, s.why]), [
        [6, ['root-scan', 'orphan']],
        [4, ['root-scan']],
        [3, ['root-scan']],
        [7, ['orphan']],
        [8, ['cpu-time']],
    ]);
    assert.equal(got.find((s) => s.pid === 8).com, '{DFB65C4C-B34F-435D-AFE9-A86218684AA8}');
    assert.equal(got.find((s) => s.pid === 8).cpuS, 760000);
    assert.equal(got.find((s) => s.pid === 6).com, null);
});

// The probe fake of tests/stall-snap.test.js, cut to what snap() needs here.
function probe(over) {
    let calls = 0;
    const tick = (busy, idle) => ({ model: 'fake', speed: 1, times: { user: busy, nice: 0, sys: 0, idle, irq: 0 } });
    return {
        platform: 'linux',
        now: () => NOW,
        wait: async () => {},
        cpus: () => (calls++ === 0 ? [tick(1000, 9000)] : [tick(1300, 9700)]),
        mem: () => ({ free: 6e9, total: 16e9 }),
        uptime: () => 86400,
        exec: async () => ({ code: 1, stdout: '', stderr: '', timedOut: false, error: null }),
        git: async () => ({ ms: 120 }),
        net: async () => 35,
        nodeProcs: () => [],
        roots: () => [],
        worktrees: async () => [],
        tmpdirs: () => [],
        allProcs: () => { throw new Error('allProcs must not run when the sample worked'); },
        ...over,
    };
}

const ORPHAN_FIND = { pid: 41, ppid: 999, name: 'find', cpuS: 3, mem: 1, started: NOW - HOUR, cmd: 'find / -name x' };
const SHORT_FIND = { pid: 42, ppid: 999, name: 'find', cpuS: 1, mem: 1, started: NOW - 30000, cmd: 'find . -name x' };

test('stall-3: snap records suspects from the sample\'s whole second listing, right after top', async () => {
    const dir = tmp('fankeel-stall-report-');
    const shell = { pid: 7, ppid: 0, name: 'bash', cpuS: 0, mem: 1, started: NOW - 2 * HOUR, cmd: 'bash' };
    const sample = async () => ({ first: [], second: [shell, ORPHAN_FIND, SHORT_FIND], ms: 2000 });
    const { rec } = await snap({ dir, repo: dir, now: NOW, probe: probe({ sample }) });
    const keys = Object.keys(rec);
    assert.equal(keys[keys.indexOf('top') + 1], 'suspects');
    assert.deepEqual(rec.suspects.map((s) => [s.pid, s.why, s.parent]), [[41, ['root-scan', 'orphan'], null]]);
    assert.equal(rec.suspects[0].cpuS, 3);
});

test('stall-3: a failed sample still names its suspects from processes(\'*\')', async () => {
    const dir = tmp('fankeel-stall-report-');
    const sample = async () => { throw new Error('no ps'); };
    const allProcs = (p, fail) => [ORPHAN_FIND, SHORT_FIND].map(({ cpuS, mem, ...x }) => x);
    const { rec } = await snap({ dir, repo: dir, now: NOW, probe: probe({ sample, allProcs }) });
    assert.deepEqual(rec.top, []);
    assert.ok(rec.errors.includes('top: no ps'), rec.errors.join(' | '));
    assert.deepEqual(rec.suspects.map((s) => [s.pid, s.cpuS]), [[41, null]]);

    const broken = await snap({ dir, repo: dir, now: NOW, probe: probe({ sample, allProcs: (p, fail) => { fail('powershell exited 1'); return []; } }) });
    assert.equal(broken.rec.suspects, null);
    assert.ok(broken.rec.errors.includes('suspects: powershell exited 1'), broken.rec.errors.join(' | '));
});

test('stall-3: the report lists the 2026-11-24 orphan find / first, from a record the cited one is not', () => {
    const dir = tmp('fankeel-stall-report-');
    // The 17:27:57Z alert record is the one cited, and its top is empty.
    write(dir, [rec(AT_1124 - 74 * MIN, 2.1, { alert: true, uptimeS: 838215 }), rec(AT_1124, 29.2, { top: ROWS_1124, uptimeS: 842633 })]);
    const text = report({ dir, sinceMs: 2 * HOUR, now: AT_1124 + 18 * MIN }).text;
    assert.ok(text.indexOf('\n## 可疑的長命程序\n') > 0 && text.indexOf('\n## 可疑的長命程序\n') < text.indexOf('\n## 程序\n'), 'the section comes before ## 程序');
    const part = section(text, '可疑的長命程序');
    const ranked = part.split('\n').filter((l) => /^\d+\. /.test(l));
    assert.equal(ranked.length, 3, part);
    assert.equal(ranked[0], '1. find.exe（pid 52488，開始時間 2026-11-24T16:35:44.005Z，parent 不在；從根目錄掃、父程序已不在）');
    assert.match(ranked[1], /^2\. find\.exe（pid 52244，.*parent 不在/);
    assert.match(ranked[2], /^3\. find\.exe（pid 9200，.*parent 不在/);
    assert.ok(part.includes('`' + ROWS_1124[3].cmd + '`'), part);
    assert.equal(part.split('\n').filter((l) => l === '   處置：結束它，不影響工作。').length, 3);
});

test('stall-3: a record\'s own suspects are used as written, an empty cmd and a COM class are said', () => {
    const dir = tmp('fankeel-stall-report-');
    const host = { pid: 10508, ppid: 3868, name: 'dllhost.exe', started: NOW - 240 * HOUR, cmd: '', parent: { name: 'svchost.exe', cmd: '' }, cpuS: 760000, why: ['cpu-time'], com: null };
    const com = { ...host, pid: 10509, cmd: 'DllHost.exe /Processid:{DFB65C4C-B34F-435D-AFE9-A86218684AA8}', com: '{DFB65C4C-B34F-435D-AFE9-A86218684AA8}' };
    write(dir, [rec(NOW - 30 * MIN, 20, { suspects: [host] }), rec(NOW - 10 * MIN, 20, { suspects: [host, com] })]);
    const part = section(report({ dir, sinceMs: 2 * HOUR, now: NOW }).text, '可疑的長命程序');
    assert.equal(part.split('\n').filter((l) => /^\d+\. /.test(l)).length, 2, 'one pid seen in two records is listed once');
    assert.match(part, /^1\. dllhost\.exe（pid 10508，開始時間 \S+，父程序 svchost\.exe；累積 CPU 超過開機時數一半）$/m);
    assert.match(part, /^ {3}讀不到命令列（可能要系統管理員權限）$/m);
    assert.match(part, /^ {3}COM 類別 \{DFB65C4C-B34F-435D-AFE9-A86218684AA8\}$/m);
    assert.match(part, /^ {3}處置：重開機會結束它；動手前先確認它在做什麼。$/m);

    const calm = tmp('fankeel-stall-report-');
    write(calm, [rec(NOW - 10 * MIN, 20, { top: [P(10, 'msedge.exe', 10)] })]);
    assert.match(section(report({ dir: calm, sinceMs: 2 * HOUR, now: NOW }).text, '可疑的長命程序'), /^範圍內沒有可疑的長命程序。$/m);
});
```

3. Pin the new key in the snap tests and keep them off the real process list.

In `tests/stall-snap.test.js`, replace line 18 with:

```js
const KEYS = ['at', 'platform', 'repo', 'uptimeS', 'cpu', 'mem', 'top', 'suspects', 'fankeel', 'gitMs', 'gitTimeout', 'netMs', 'remote', 'alert', 'errors'];
```

In `tests/stall-snap.test.js`, in `fake()`, after `tmpdirs: () => [],` (line 53), add:

```js
        allProcs: () => [],
```

4. Run them and watch them fail:

```
node --test tests/stall-report.test.js tests/stall-snap.test.js
```

Expected: the six `stall-3:` tests fail (`TypeError: suspectsOf is not a function`, `snap` returning no `suspects`, no `## 可疑的長命程序` section) and `one snap appends one JSON line holding every field` fails on KEYS; every other test passes.

5. Write the ranking. In `lib/stall.js`, after `busiest()` (ends at line 169), add:

```js
// stall-3 (docs/90-agent/todo/stall-3.md): what a cpu ranking passes over. On
// 2026-11-24 three orphan `find /` at 1.5 % each slowed the whole machine
// through disk and Defender, not cpu, and the report never named them. A row
// is kept, whatever its cpu now, when it scans from a root, when its parent is
// gone and it has lived ORPHAN_MS, or when its cpu seconds pass half the uptime.
const ORPHAN_MS = 10 * 60000;
const SUSPECTS = 10;
const SCANNERS = new Set(['find', 'grep', 'rg']);
// One word that is a root: '/', git bash's '/c' or '/c/', 'C:', 'C:\', 'C:/', '~'.
const ROOT_WORD = /^["']?(\/|\/[A-Za-z]\/?|[A-Za-z]:[\\/]?|~[\\/]?)["']?$/;
// dllhost.exe names the COM class it hosts; without admin rights cmd is ''.
const COM = /\/Processid:(\{[0-9A-Fa-f-]{36}\})/i;

// The image comes from `name`: a quoted "C:\Program Files\…\find.exe" splits
// on its space. grep scans a tree only with -r, -R or --recursive.
function rootScan(x) {
    const exe = String(x.name || '').toLowerCase().replace(/\.exe$/, '');
    if (!SCANNERS.has(exe)) return false;
    const words = String(x.cmd || '').trim().split(/\s+/).slice(1);
    if (exe === 'grep' && !words.some((w) => w === '--recursive' || /^-[A-Za-z]*[rR]/.test(w))) return false;
    return words.some((w) => ROOT_WORD.test(w));
}

// Root scans that are orphans first, then root scans, then orphans, then cpu
// time, oldest first within each, at most SUSPECTS. lib/stall-report.js ranks
// the suspects of several records merged with this same order.
function rankSuspects(list) {
    const rank = (s) => (s.why.includes('root-scan') ? 0 : 2) + (s.why.includes('orphan') ? 0 : 1);
    const age = (s) => (s.started === null ? Infinity : s.started);
    return list.slice().sort((a, b) => rank(a) - rank(b) || age(a) - age(b)).slice(0, SUSPECTS);
}

// rows carry `parent` already (parentOf), because a record's top rows are not
// a whole listing and a parent missing from them is not a parent gone.
function suspectsOf(rows, opts) {
    const { now, uptimeS } = opts || {};
    const out = [];
    for (const x of rows || []) {
        if (!(x.pid > 0)) continue;
        const started = Number.isFinite(x.started) ? x.started : null;
        const why = [];
        if (rootScan(x)) why.push('root-scan');
        if (x.ppid > 0 && x.ppid !== x.pid && x.parent === null && started !== null && Number.isFinite(now) && now - started >= ORPHAN_MS) why.push('orphan');
        if (Number.isFinite(x.cpuS) && uptimeS > 0 && x.cpuS > uptimeS / 2) why.push('cpu-time');
        if (!why.length) continue;
        const com = COM.exec(String(x.cmd || ''));
        out.push({
            pid: x.pid, ppid: x.ppid, name: String(x.name || ''), started,
            cmd: String(x.cmd || '').slice(0, PARENT_CMD), parent: x.parent || null,
            cpuS: Number.isFinite(x.cpuS) ? Math.round(x.cpuS) : null, why, com: com ? com[1] : null,
        });
    }
    return rankSuspects(out);
}

// The listing suspectsOf() reads: the sample's own second listing, every image;
// when the sample failed, lib/reap.js processes('*') (group G), so a record
// whose top is empty still names its suspects. That listing has no cpu seconds.
async function suspectsFrom(p, sample, at, uptimeS) {
    let failed = null;
    const rows = sample ? sample.second : await p.allProcs(p, (w) => { failed = w; });
    if (failed) throw new Error(failed);
    const byPid = new Map(rows.map((x) => [x.pid, x]));
    return suspectsOf(rows.map((x) => ({ ...x, parent: parentOf(byPid, x) })), { now: at, uptimeS });
}
```

6. Wire the probe, the record field and the exports.

In `lib/stall.js`, in `defaults()`, after `nodeProcs: nodeProcsDefault,` (line 415), add:

```js
        allProcs: (p, fail) => reap.processes('*', fail),
```

In `lib/stall.js`, in `snap()`, after `const uptimeS = await guard('uptimeS', () => Math.round(p.uptime()));` (line 467), add:

```js
    const suspects = await guard('suspects', () => suspectsFrom(p, sample, at, uptimeS));
```

In `lib/stall.js`, in the `rec` literal, replace `top: ranked.slice(0, alert ? TOP_ALERT : TOP),` (line 478) with:

```js
        top: ranked.slice(0, alert ? TOP_ALERT : TOP),
        suspects,
```

In `lib/stall.js`, replace `module.exports = { snap };` (line 490) with:

```js
// suspectsOf and rankSuspects are lib/stall-report.js's too: it ranks the top
// rows of a record written before stall-3, which has no suspects field, and
// merges the suspects of every record in range.
module.exports = { snap, suspectsOf, rankSuspects };
```

7. Print the section in the report.

In `lib/stall-report.js`, replace line 7 (`// It proposes; nothing here runs, kills or changes anything.`) with:

```js
// It proposes; nothing here runs, kills or changes anything. Its 可疑的長命程序
// section (stall-3) ranks with lib/stall.js's suspectsOf and rankSuspects, the
// same functions the snapshot's suspects field is written with.
```

In `lib/stall-report.js`, after `const { localDir } = require('./localdir.js');` (line 10), add:

```js
const { suspectsOf, rankSuspects } = require('./stall.js');
```

In `lib/stall-report.js`, before the comment `// Everything after the header, in the design's order: …` (line 200), add:

```js
const WHY = { 'root-scan': '從根目錄掃', orphan: '父程序已不在', 'cpu-time': '累積 CPU 超過開機時數一半' };

// stall-3 (docs/90-agent/todo/stall-3.md): the suspects of every record in
// range, not only the cited one. In 2026-11-24.jsonl the cited alert record
// (17:27:57Z) has an empty top and the three orphan `find /` sit only in the
// 18:41:55Z record. A record written before stall-3 has no suspects field, so
// its top rows are ranked; a pid seen twice keeps its newest record's row.
function suspectsIn(inRange) {
    const byKey = new Map();
    for (const r of inRange) {
        const list = Array.isArray(r.suspects) ? r.suspects : suspectsOf(r.top, { now: r.at, uptimeS: r.uptimeS });
        for (const s of list) byKey.set(s.pid + ':' + s.started, s);
    }
    return rankSuspects([...byKey.values()]);
}

// Printed before ## 程序: a root scan or an orphan costs disk and antivirus
// time a cpu ranking never shows. Each entry ends with the one thing to do.
function suspectLines(suspects) {
    const out = ['## 可疑的長命程序', '', '不論 CPU 高低：從根目錄掃的、父程序已不在的、累積 CPU 秒數超過開機時數一半的，範圍內每筆快照合起來，最可疑的在前。', ''];
    if (!suspects.length) out.push('範圍內沒有可疑的長命程序。');
    suspects.forEach((s, i) => {
        out.push((i + 1) + '. ' + s.name + '（pid ' + s.pid + '，開始時間 ' + (s.started === null ? '不明' : iso(s.started))
            + '，' + (s.parent ? '父程序 ' + s.parent.name : 'parent 不在') + '；' + s.why.map((w) => WHY[w]).join('、') + '）');
        out.push('   ' + (s.cmd ? '`' + s.cmd.replace(/`/g, "'") + '`' : '讀不到命令列（可能要系統管理員權限）'));
        if (s.com) out.push('   COM 類別 ' + s.com);
        out.push('   處置：' + (s.why.includes('root-scan') ? '結束它，不影響工作。'
            : s.why.includes('orphan') ? '叫它的程式已經不在；不是你正在用的程式就結束它。'
                : '重開機會結束它；動手前先確認它在做什麼。'));
    });
    out.push('');
    return out;
}
```

In `lib/stall-report.js`, replace the first two lines of `sections()` (lines 203-204, `function sections(rec, base) {` and `    const out = [];`) with:

```js
function sections(rec, base, suspects) {
    const out = suspectLines(suspects);
```

In `lib/stall-report.js`, in `report()`, replace `.concat(sections(cited.rec, base))` (line 297) with `.concat(sections(cited.rec, base, suspectsIn(inRange)))`.

8. Run them and watch them pass:

```
node --test tests/stall-report.test.js tests/stall-snap.test.js tests/stall-parent.test.js
```

Expected: every test passes (43 at plan time).

9. Make the skill read the section first. In `skills/fankeel-stall/SKILL.md`, set `last_verified: 2026-11-15` (line 6) to `last_verified: 2026-11-25`, and replace steps 1-4 (lines 15-33, from step 1's first line through step 4's last line, `report's 建議.`) with:

```md
1. Run `node <plugin>/scripts/stall.js watch status`. When its first line is
   `watch: not installed`, or a line starts `stale:`, the first line of your
   answer says so and gives the command that installs it for this platform,
   `node <plugin>/scripts/stall.js watch install` — no administrator needed.
   Without it there is no calm baseline: the report shows what is high now,
   not what rose.
2. Run `node <plugin>/scripts/stall.js snap`, then
   `node <plugin>/scripts/stall.js report --since 2h`, which prints the
   report's path.
3. Dispatch one `fankeel:fankeel-reader` with `model: "sonnet"`. Its prompt:
   the report's path, the `<YYYY-MM-DD>.jsonl` snapshot files beside it, and
   the question *which three processes or causes most likely made this
   machine stall, orphans and root scans first, each with the report or
   snapshot line that shows it*. It returns three culprits, one evidence
   line each. Say how many and on which model in the answer: one reader,
   sonnet.
4. Send the report file with `SendUserFile`; where that tool is not offered,
   give its path instead. In the chat write only the watchdog line from
   step 1 when there is one, the report's 可疑的長命程序 first, the three
   culprits, one line each, and its 建議.
```

Then run `node --test tests/skill-size.test.js`. Expected: it passes; the file is 2260 bytes against the 2300 cap.

10. Rerun the report on the 2026-11-24 file (stall-3's 完成條件). The CLI has no `--now`, so go through the library, on a directory holding only the copy:

```
mkdir -p .fankeel/build/task-20261125T124742/scratch/stall-copy && cp .fankeel/build/task-20261125T124742/scratch/stall-2026-11-24.jsonl .fankeel/build/task-20261125T124742/scratch/stall-copy/2026-11-24.jsonl
node -e "const t = require('./lib/stall-report.js').report({ dir: '.fankeel/build/task-20261125T124742/scratch/stall-copy', now: Date.parse('2026-11-24T19:00:00Z'), sinceMs: 2 * 3600e3 }).text; console.log(t.slice(t.indexOf('## 可疑'), t.indexOf('## 程序')))"
```

Expected (checked at plan time on a trial copy of this plan's code):

```text
1. find.exe（pid 52488，開始時間 2026-11-24T16:35:44.005Z，parent 不在；從根目錄掃、父程序已不在）
   `"C:\Program Files\Git\usr\bin\find.exe" / -path *agent-a88ef92c47cfd102e* -name judge-page-images.test.js`
   處置：結束它，不影響工作。
2. find.exe（pid 52244，開始時間 2026-11-24T17:48:31.197Z，parent 不在；從根目錄掃、父程序已不在）
3. find.exe（pid 9200，開始時間 2026-11-24T18:29:32.788Z，parent 不在；從根目錄掃、父程序已不在）
```

The report it writes (`report-20261124T190000Z.md`) stays in the scratch copy directory; its path goes in the return as the 完成條件's evidence.

11. Leave the commit to the build loop. Return the pids `suspectsOf` gives for the 11-24 rows, the report path and first entry from step 10, and the byte count from step 9.

## Task 2: measure what compaction keeps, then order the preserve list only if it drops corrections

Brief: docs/90-agent/todo/compact-9.md (read to its last line; its 完成條件 and 改變做法的條件 bind), design §6 compact-9, docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md:106 (order corrections > errors > in progress > done), :113 (append or replace is unverified) and :67 (would flip if the summary already keeps corrections).

**Files:**
- Modify: `hooks/compact.ts` — `instructionsFor()` gains the order line and two preserve lines, only if step 2 finds a correction dropped
- Read: `scripts/conversation.js` — `--session <id> --out <file>` exports one transcript with each compaction and its summary marked
- Test: `tests/compact.test.js`

**Interfaces:**
- Consumes: none
- Produces: `instructionsFor(id, entry, pluginRoot)` keeps its signature; if changed, its second line is the order line quoted in step 4

**Dispatch:** implementer, opus — architectural floor

1. Measure, change nothing. Find transcripts where fankeel compacted (its `--session` line is in the summary) and a user turn before the boundary corrects Claude:

```
cd /c/Users/user/.claude/projects/F--ymlab-fankeel && node -e "
const fs=require('fs');
for(const f of fs.readdirSync('.').filter(f=>f.endsWith('.jsonl'))){
  const L=fs.readFileSync(f,'utf8').split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean);
  const at=L.findIndex(o=>o.isCompactSummary);
  if(at<0)continue;
  const text=(o)=>{const c=o.message&&o.message.content;return typeof c==='string'?c:Array.isArray(c)?c.map(b=>b.type==='text'?b.text:'').join(''):''};
  if(!/--session [0-9a-f-]{8}/.test(text(L[at])))continue;
  const fixes=L.slice(0,at).filter(o=>o.type==='user'&&!o.isMeta&&/不是|不要|別|錯了|改成|不對|我說的是|no,|don't|instead/i.test(text(o))).map(o=>text(o).slice(0,120).replace(/\n/g,' '));
  if(fixes.length)console.log(f,fixes.length,JSON.stringify(fixes.slice(0,3)));
}" | head -20
```

2. Pick two of those sessions and export each:

```
node scripts/conversation.js --session <id> --out .fankeel/build/task-20261125T124742/scratch/compact-<id8>.md
```

For each, take three user corrections made before the first compaction marker and look for each one in that compaction's summary, by its words or by what it overruled. Write the result to `.fankeel/build/task-20261125T124742/scratch/compact-9-measure.md` in this shape — this is the 實測紀錄 the land record cites:

```text
compact-9 measure — <date>
instructions: appended | replaced — evidence: the summary <does|does not> carry the built-in sections (e.g. "All user messages") beside fankeel's "session <id>" line
session <id8>, compaction at turn <n>:
- correction "<quoted, ≤ 80 chars>" — kept: <the summary's words> | dropped
(three lines per session)
verdict: kept 6/6 → measured-no-change | dropped <k>/6 → change
```

If every correction is kept, stop here: hooks/compact.ts and tests/compact.test.js stay as they are, the entry closes at land with disposition `measured-no-change`, and the judgement's flip applies (retro-3 ranks first). Return the verdict line and the measure file path. Steps 3–6 run only when at least one correction was dropped.

3. Write the failing test.

In `tests/compact.test.js`, after the test `'the summary is told to keep the design.md and context.md paths'` (ends line 294), add:

```js
// compact-9 (docs/90-agent/todo/compact-9.md, judgement
// 2026-11-25-claude-cookbook-borrow.md:106): measured dropping a user's
// correction, so the summary is told what outranks what.
test('the summary keeps corrections first, then errors, then work in progress, then work done', async () => {
    const { instructionsFor } = await load();
    const lines = instructionsFor(ID, live, 'F:/plugin').split('\n');
    assert.equal(lines[1], 'When room runs short, keep in this order: the user\'s corrections > errors and failed approaches > work in progress > work already done.');
    const at = (re) => lines.findIndex((l) => re.test(l));
    const corrections = at(/^- every correction the user made, in their own words, with what it overruled$/);
    const errors = at(/^- every approach that failed and every error hit, with why, so neither is tried again$/);
    const progress = at(/^- the plan file path, the build group in progress/);
    assert.ok(corrections > 1 && corrections < errors && errors < progress, lines.join(' | '));
    assert.equal(lines[lines.length - 1], '- the plugin scripts live under F:/plugin/scripts');
});
```

4. Run it and watch it fail:

```
node --test tests/compact.test.js
```

Expected: the new test fails on `lines[1]` (today it is the `- session …` line); every other test passes.

5. Write the implementation.

In `hooks/compact.ts`, in `instructionsFor()`, replace the first two array lines (lines 48-49) with:

```ts
    'fankeel: this session is running a fankeel task. The summary must keep, word for word:',
    'When room runs short, keep in this order: the user\'s corrections > errors and failed approaches > work in progress > work already done.',
    '- every correction the user made, in their own words, with what it overruled',
    '- every approach that failed and every error hit, with why, so neither is tried again',
    `- session ${id} (every task.js call needs --session ${id})`,
```

6. Run it and watch it pass:

```
node --test tests/compact.test.js tests/compact-ask.test.js
```

Expected: every test passes. Leave the commit to the build loop. Return the verdict line, the measure file path, and that the 完成條件's last clause — the next compacted session's summary carries that session's correction — is checked after land with step 1's command on a session compacted after the change.

## Task 3: every eval run hands back an unscored `<feedback>` block

Brief: docs/90-agent/todo/eval-4.md (read to its last line; its 完成條件 binds), design §6 eval-4, docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md:109 (the `<feedback>` ask; lib/eval.js:134-141 grades pass or fail only).

**Files:**
- Modify: `lib/eval.js` — `FEEDBACK_ASK`, `inputOf()`, `feedbackOf()`, feedback cut out before grading, `feedback` on the summary row
- Modify: `docs/90-agent/reference/evals.md` — a `## Feedback, not scored` section and the summary row's new field
- Modify: `scripts/eval.js` — `runOnce()` sends `ev.inputOf(c)` on stdin instead of `c.prompt.body.trim()` (line 220); it already keeps the transcript as `out.raw` (line 229)
- Test: `tests/eval.test.js`

**Interfaces:**
- Consumes: none
- Produces: `FEEDBACK_ASK: string`, `inputOf(c) → string` (the case prompt body, trimmed, a blank line, then `FEEDBACK_ASK`), `feedbackOf(lines: string[]) → string` (the last `<feedback>` block's text, trimmed, `''` when none) — all exported from lib/eval.js; `summarise(c, runs)` rows gain `feedback: string[]`, one per run, present when any run carries `raw`

**Dispatch:** implementer, opus — architectural floor

1. Write the failing tests.

In `tests/eval.test.js`, after the test `'an unknown grader type is a failure that says so'` (ends line 104), add:

```js
// eval-4 (docs/90-agent/todo/eval-4.md): the agent that has just used the
// scripts says which command or flag it had to guess. Stored, never graded.
test('inputOf sends the case prompt, a blank line, then the feedback ask', () => {
    assert.equal(ev.inputOf({ prompt: { body: '/fankeel fix the typo\n' } }), '/fankeel fix the typo\n\n' + ev.FEEDBACK_ASK);
    assert.match(ev.FEEDBACK_ASK, /<feedback>/);
});

test('feedbackOf reads the last <feedback> block, and no grader sees it', () => {
    const lines = [text('Route is build → verify.'), START_SHORT, result('Done.\n<feedback>--route: guessed the comma form</feedback>')];
    assert.equal(ev.feedbackOf(lines), '--route: guessed the comma form');
    assert.equal(ev.feedbackOf([text('<feedback>first</feedback>'), result('ok <feedback>second</feedback>')]), 'second');
    assert.equal(ev.feedbackOf([result('Done.')]), '');
    assert.equal(ev.lastMessage(lines), 'Done.');
    assert.equal(ev.lastMessage([text('the answer'), text('<feedback>none</feedback>')]), 'the answer');
    const quiet = { ...SAYS, meta: { ...SAYS.meta, pattern: 'guessed', match: 'not_contains' } };
    assert.equal(ev.grade(quiet, { calls: [], last: ev.lastMessage(lines) }).pass, true);
    const onTrace = { ...SAYS, meta: { ...SAYS.meta, target: 'trace', pattern: 'guessed' } };
    assert.equal(ev.grade(onTrace, { calls: [], last: '', texts: ev.assistantText([text('ok <feedback>guessed</feedback>')]) }).pass, false);
    assert.equal(ev.assistantText([text('a  ')]), 'a  ', 'text with no block is passed through untouched');
});

test('summarise keeps each run\'s feedback beside an unchanged score', () => {
    const c = { name: 'x', graders: [{ name: 'a' }] };
    const g = (pass) => ({ name: 'a', type: 'regex', pass, detail: '' });
    const runs = [
        { graders: [g(true)], error: null, cost: null, denials: 0, raw: [result('ok <feedback>--since: unit unclear</feedback>')] },
        { graders: [g(false)], error: null, cost: null, denials: 0, raw: [result('ok')] },
        { graders: [], error: 'scaffold failed', cost: null, denials: 0 },
    ];
    const row = ev.summarise(c, runs);
    assert.deepEqual(row.feedback, ['--since: unit unclear', '', '']);
    assert.equal(row.passed, 1);
    assert.deepEqual(row.failed, { a: 1 });
    assert.equal('feedback' in ev.summarise(c, runs.map(({ raw, ...r }) => r)), false, 'no transcript, no feedback field');
});

// eval-4: runOnce is never called here (it spends money; see the destructure
// of scripts/eval.js below), so its stdin is checked in its source — the bare
// case prompt would never carry FEEDBACK_ASK to `claude -p`.
test('runOnce sends inputOf(c) on stdin, not the bare case prompt', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'eval.js'), 'utf8');
    assert.match(src, /^ +input: ev\.inputOf\(c\),$/m);
    assert.equal(src.includes('input: c.prompt.body.trim()'), false);
});
```

2. Run it and watch it fail:

```
node --test tests/eval.test.js
```

Expected: the four new tests fail (`ev.inputOf is not a function`, `ev.feedbackOf is not a function`, `row.feedback` undefined, and the source check on scripts/eval.js); the rest pass.

3. Write the ask and the reader.

In `lib/eval.js`, after `const FRONTMATTER = …;` (line 15), add:

```js
// eval-4 (docs/90-agent/todo/eval-4.md; judgement
// 2026-11-25-claude-cookbook-borrow.md:109): the agent that has just used
// fankeel's scripts is asked which command or flag it had to guess. Kept per
// run, never graded: every grader reads the text with the block cut out.
const FEEDBACK_ASK = 'When you have finished, end your last message with one <feedback>…</feedback> block naming each fankeel command, flag or instruction you had to guess at, and why; write <feedback>none</feedback> if there was none.';
const FEEDBACK = /<feedback>([\s\S]*?)<\/feedback>/gi;

// Text with no block is returned as it is, so a run that ignores the ask is
// graded on exactly the text it was graded on before the ask existed.
function unfed(s) {
    const t = String(s);
    return /<feedback>/i.test(t) ? t.replace(FEEDBACK, '').trimEnd() : t;
}
```

In `lib/eval.js`, after `parseCase()` (ends line 49), add:

```js
// What one run is sent on stdin: the case prompt, then the feedback ask.
function inputOf(c) {
    return c.prompt.body.trim() + '\n\n' + FEEDBACK_ASK;
}
```

4. Cut the block out before grading.

In `lib/eval.js`, replace `lastMessage()` (lines 75-85) with:

```js
function lastMessage(lines) {
    const msgs = parseLines(lines);
    const res = msgs.find((m) => m.type === 'result');
    if (res && typeof res.result === 'string' && (unfed(res.result) || !/<feedback>/i.test(res.result))) return unfed(res.result);
    let last = '';
    for (const msg of msgs) {
        if (msg.type !== 'assistant') continue;
        for (const b of blocksOf(msg)) {
            if (b.type !== 'text' || typeof b.text !== 'string') continue;
            const t = unfed(b.text);
            if (t || !/<feedback>/i.test(b.text)) last = t;
        }
    }
    return last;
}

// The last <feedback> block anywhere in the run, the result message last.
function feedbackOf(lines) {
    const msgs = parseLines(lines);
    const texts = [];
    for (const msg of msgs) {
        if (msg.type !== 'assistant') continue;
        for (const b of blocksOf(msg)) if (b.type === 'text' && typeof b.text === 'string') texts.push(b.text);
    }
    const res = msgs.find((m) => m.type === 'result');
    if (res && typeof res.result === 'string') texts.push(res.result);
    let found = '';
    for (const t of texts) for (const m of t.matchAll(FEEDBACK)) found = m[1].trim();
    return found;
}
```

In `lib/eval.js`, in `assistantText()`, replace the line `for (const b of blocksOf(msg)) if (b.type === 'text' && typeof b.text === 'string') out.push(b.text);` (line 116) with:

```js
        for (const b of blocksOf(msg)) if (b.type === 'text' && typeof b.text === 'string') out.push(unfed(b.text));
```

5. Store it on the summary row and export.

In `lib/eval.js`, in `summarise()`, replace the `return { … failed, };` literal (lines 176-184) with:

```js
    const row = {
        case: c.name,
        runs: runs.length,
        passed: runs.filter(runPassed).length,
        errors: runs.filter((r) => r.error).length,
        denials: runs.reduce((n, r) => n + (r.denials || 0), 0),
        costUsd: Number(cost.toFixed(4)),
        failed,
    };
    // scripts/eval.js runOnce keeps a run's transcript as `raw`; a run whose
    // scaffold failed never reached claude and has none to read.
    if (runs.some((r) => Array.isArray(r.raw))) row.feedback = runs.map((r) => (Array.isArray(r.raw) ? feedbackOf(r.raw) : ''));
    return row;
```

In `lib/eval.js`, replace the `module.exports` line (line 257) with:

```js
module.exports = { parseCase, inputOf, FEEDBACK_ASK, feedbackOf, listValue, toolCalls, lastMessage, costOf, assistantText, grade, denialsOf, runPassed, MAX_DROP, summarise, listCases, summaryDoc, compareSummaries };
```

6. Send the ask. In `scripts/eval.js`, in `runOnce()`, replace `input: c.prompt.body.trim(),` (line 220) with:

```js
            input: ev.inputOf(c),
```

`parseCase()` stays as it is: tests/eval-gate-handoff.test.js:60 pins `c.prompt.body.trim() === '/fankeel'`.

7. Document it.

In `docs/90-agent/reference/evals.md`, set the frontmatter `last_verified: 2026-11-07` (line 3) to `last_verified: 2026-11-25`, and in `## Baseline and compare` replace "row per case: `case`, `runs`, `passed`, `errors`, `denials`, `costUsd`, `failed`." (lines 97-98) with "row per case: `case`, `runs`, `passed`, `errors`, `denials`, `costUsd`, `failed`, and `feedback` whenever a run reached claude." Then, before `## Not run in CI` (line 109), add:

```md
## Feedback, not scored

Every run is sent the case prompt, a blank line, then `FEEDBACK_ASK`
(`lib/eval.js`, `inputOf`): end the last message with one
`<feedback>…</feedback>` block naming each fankeel command, flag or
instruction the agent had to guess at, or `none`. Graders never see it:
`lastMessage` and `assistantText` cut the block out first, and text with no
block is graded exactly as before, so the score and `MAX_DROP` are unchanged.
`feedbackOf` reads the last block of a run; `--summary` keeps one string per
run in the case row's `feedback`, `''` where the run gave none. Nothing
counts it: read it beside the score after a run, to find what an agent had to
guess while the script was still in front of it rather than in a later retro
(docs/90-agent/todo/eval-4.md).
```

8. Run it and watch it pass:

```
node --test tests/eval.test.js tests/eval-baseline.test.js tests/eval-gate-handoff.test.js tests/eval-replay-guard-fixture.test.js tests/eval-replay-nothing-fixture.test.js tests/eval-cli-baseline.test.js tests/eval-cleanup.test.js
```

Expected: every test passes. Leave the commit to the build loop. Return that eval-4's 完成條件 — one paid run whose summary has `feedback` on every case, then `node scripts/eval.js --all --model sonnet --runs 3 --max-budget-usd 1 --summary candidate.json` and `node scripts/eval.js compare docs/90-agent/reports/eval-baseline.json candidate.json` printing `compare: same-or-better` — spends money, so it is the user's call at verify.

## Coverage

| promise | task |
|---|---|
| stall-3: lib/stall.js ranks parentless and root-scanning `find /` processes first, on the same all-image listing. | Task 1 steps 5-6 |
| stall-3: the report puts 可疑的長命程序 before the cpu ranking, each with PID, 開始時間, 命令列, 父程序 and one 處置; rerun on 2026-11-24.jsonl its first suspect is the orphan find.exe with 「parent 不在」. | Task 1 steps 7 and 10 |
| stall-3: the skill's step 3 reader question looks at orphans and root scans first, step 4 says that section first, step 1 says no watchdog means no baseline. | Task 1 step 9 |
| stall-3: a test pins orphan plus root scan in the suspects and a short-lived `find .` out. | Task 1 step 2 |
| compact-9: measure first with conversation.js; if the summary drops them, hooks/compact.ts:48-57 adds three preserve lines in the order corrections > errors > in progress > done, with a test (claude-cookbook-borrow.md:106). | Task 2 |
| eval-4: lib/eval.js asks each case for `<feedback>` and stores it unscored; scripts/eval.js sends the ask on every run. | Task 3 steps 3-6 |
| Each plan task's brief names its TODO file and every judgement line this spec cites for it, and the implementer reads them first | Tasks 1, 2, 3 (each opens with a Brief line) |
| Every other row: the test its line names in the plan, failing before its change. | Task 1 step 4, Task 2 step 4, Task 3 step 2 |
