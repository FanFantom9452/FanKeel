---
status: design-intent
last_verified: 2026-11-15
---

# 卡頓取證 A 組：快照 Implementation Plan

**Goal:** `lib/stall.js` 的 `snap(opts)` 一次取樣整台機器，寫一行快照紀錄到 `localDir('stall')/<YYYY-MM-DD>.jsonl`，並維持 48 小時、20 MB 的保留上限。
**Architecture:** 所有作業系統呼叫都經過 `probe` 物件的成員（`exec`、`sample`、`git`、`net`、`remote`、`nodeProcs`……），預設成員打真的系統，測試換成假的程序列表與時間；`snap` 只負責把各成員的結果組成 `## 共用介面` 的「快照紀錄」、算 `alert`、寫檔與修剪。程序取樣、git、網路、遠端桌面四件事同時跑，所以平靜時一筆只花一個 2 秒窗口加上啟動成本。
**Tech Stack:** Node >=22.13（`package.json` engines），只用內建模組（`node:fs`、`node:os`、`node:net`、`node:path`、`node:child_process`），測試用 `node:test`。
**Spec:** [2026-11-15-stall-watch-design.md](2026-11-15-stall-watch-design.md)
**Planned at:** b1d84cc

## Global Constraints

- `package.json`：`"engines": { "node": ">=22.13" }`，沒有 `dependencies` —— 不加任何套件。
- 測試指令 `node --test tests/stall-snap.test.js`；全套是 `npm test`（`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`），實作者只跑自己的測試檔。
- `tests/source.test.js:144`：每個 export 的名字都要有別的追蹤檔（測試也算）import。`lib/stall.js` 只 export `snap`，由 `tests/stall-snap.test.js` 與 E 組的 `scripts/stall.js` 使用。
- 暫存目錄一律用 `tests/tmp.js` 的 `tmp(prefix)`；在 `require('../lib/stall.js')` 之前把 `process.env.CLAUDE_CONFIG_DIR` 設成一個 tmp 目錄（`lib/localdir.js` 經 `lib/profile.js` 讀設定目錄）。
- 風格照 `lib/browsers.js`：`'use strict'`、CommonJS、4 個空白縮排、檔頭註解指向設計文件。
- 測試不碰真的系統：每個會呼叫作業系統的 probe 成員都換成假的；只有 `agentDirs`（讀 tmp 目錄）與 macOS／Linux 的 `remote`（只看程序列表）用預設實作。
- 形狀以 `docs/90-agent/plans/2026-11-15-stall-watch-index.md` 的 `## 共用介面` 為準：快照檔位置、快照紀錄的欄位順序與型別（含 `uptimeS: <number>|null`、`tempWorktrees: <n>|null`）、`snap({ dir, repo, now?, probe? }) → Promise<{ rec, file }>`。
- 程式碼與識別字用英文，計畫內文用繁體中文。

## Risks

- Linux 的 `ps` `time` 欄只到整秒，2 秒窗口裡單一程序的 CPU % 會以「50 ÷ 核心數」為級距跳動 — Task 1 — 接受：全機 `cpu` 用 `os.cpus()` 不受影響，Task 1 的測試釘住兩種時間格式的解析（`00:01:05`、`1-02:03:04`、macOS 的 `1:05.25`）。
- 取樣很快就失敗時（例如 `ps` 不存在），第二次 `os.cpus()` 只比第一次晚幾毫秒，`cpu` 成了雜訊很大的瞬間值，可能誤標 `alert` — Task 1 — `snap` 在第一次讀 CPU 時就起一個獨立的 `p.wait(WINDOW_MS)`，第二次讀一定等這個窗口與取樣都結束；測試讓 `sample` 立刻丟錯，以假 `wait`／`cpus` 的呼叫順序證明第二次讀在窗口之後。
- Windows 的 pid 0（System Idle Process）的 KernelModeTime 就是閒置時間，不排除就永遠排第一 — Task 1 — `busiest()` 跳過 `pid <= 0`，win32 測試放一個 pid 0 驗它不出現。
- 看門狗每 10 分鐘跑一次 `git status`，會順手寫 `.git/index.lock`，撞上同時在跑的 session 的 git 指令 — Task 1 — 一律加 `--no-optional-locks`。
- `lib/reap.js:34` 的非 Windows 版本用 `ps -eo …etimes=…`，macOS 的 ps 沒有 `etimes`，在 macOS 會整個失敗 — Task 2 — fankeel 分類改從 `sample` 已經列出的第二份程序列表裡挑 node 程序，再用 `reap.carrying()` 比對路徑；只有取樣失敗時才退回 `reap.processes()`。這也省掉 Windows 上多開一次 PowerShell 的約 1 秒。
- `fankeel.tempWorktrees` 依賴 `git worktree list`，git 卡住時（正是要抓的狀況）不該連程序分類一起丟掉 — Task 2 — 只把 `tempWorktrees` 記成 `null`（`## 共用介面` 的快照紀錄已定成 `<n>|null`）並加 `fankeel.tempWorktrees: …` 錯誤，`procs` 與 `agentWorktrees` 照記。
- Chromoting 的事件訊息把值寫成 `connection='relay'`（帶單引號；2026-11-15 在這台機器以 `Get-WinEvent -FilterHashtable @{ ProviderName = 'chromoting' }` 讀到）— Task 2 — `WIN_REMOTE` 的比對式允許一個可有可無的引號（PowerShell 單引號字串裡寫成 `''?`）；第 6 步的實拍在 Chromoting 連著時應得到 `connection` 非 `null`。
- RustDesk 閒置時也連著它的中繼伺服器，`rustdesk: true` 可能只代表「開著且上線」 — Task 2 — 接受：§4 明說只記有沒有連線、不判斷品質；macOS／Linux 只看程序在不在。
- 平靜時 5 秒的預算在 Windows 最緊（PowerShell 啟動約 0.5 秒）— Task 2 — 兩份程序列表在同一個 PowerShell 裡取，遠端桌面的 PowerShell 與取樣同時起跑；Task 2 第 6 步在這台機器實拍一筆並計時。

## Task 1: 快照紀錄、取樣與保留

**Files:**
- Modify: `lib/stall.js` — 新檔：`snap()`、三平台程序取樣、全機 CPU、記憶體、git、網路、寫檔、48 小時與 20 MB 修剪
- Read: `lib/localdir.js` — `localDir('stall')` 是預設的快照目錄
- Read: `lib/browsers.js` — 取樣加 jsonl 寫入的先例（`write()`、`FILE` 正規式）
- Read: `tests/tmp.js` — `tmp(prefix)` 暫存目錄
- Test: `tests/stall-snap.test.js`

**Interfaces:**
- Consumes: `localDir(...sub) → string`（`lib/localdir.js`）
- Produces: `snap({ dir, repo, now?, probe? }) → Promise<{ rec, file }>`；`rec` 的鍵依序是 `at, platform, repo, uptimeS, cpu, mem, top, fankeel, gitMs, gitTimeout, netMs, remote, alert, errors`（本任務 `fankeel`、`remote` 先是 `null`，Task 2 填上）；probe 成員 `platform`、`now()`、`wait(ms)`（`snap` 用它撐住全機 CPU 的 2 秒窗口，`ps` 取樣也用它隔開兩次）、`cpus()`、`mem() → { free, total }`、`uptime()`、`exec(cmd, args, timeoutMs) → Promise<{ code, stdout, stderr, timedOut, error }>`、`sample(p) → Promise<{ first, second, ms }>`（每列 `{ pid, ppid, name, cpuS, mem, started, cmd }`）、`git(p, repo) → Promise<{ ms } | { timeout: true }>`、`net(p) → Promise<ms>`；值為 `undefined` 的 probe 成員不覆蓋預設

**Dispatch:** implementer, opus, high — architectural class: its floor is opus at high effort; the three-platform sampling has to be reasoned about.

1. Write the failing test. Create `tests/stall-snap.test.js`:

```js
'use strict';
// lib/stall.js snap(): docs/90-agent/plans/2026-11-15-stall-watch-design.md
// §1, §3 and §4. Every probe member that would touch the machine is faked,
// so nothing here lists processes, runs git or opens a socket.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-stall-cfg-');
const stall = require('../lib/stall.js');

const AT = Date.parse('2026-11-15T12:00:00Z');
const MIB = 1048576;
const KEYS = ['at', 'platform', 'repo', 'uptimeS', 'cpu', 'mem', 'top', 'fankeel', 'gitMs', 'gitTimeout', 'netMs', 'remote', 'alert', 'errors'];
const tick = (busy, idle) => ({ model: 'fake', speed: 1, times: { user: busy, nice: 0, sys: 0, idle, irq: 0 } });
const row = (pid, cpuS, cmd) => ({ pid, ppid: 1, name: path.basename(cmd.split(' ')[0]), cpuS, mem: pid * MIB, started: AT - 60000, cmd });
const failed = { code: 1, stdout: '', stderr: '', timedOut: false, error: null };
const ok = (stdout) => ({ code: 0, stdout, stderr: '', timedOut: false, error: null });

// Thirty processes: pid n spends n * 0.04 cpu-seconds of the 2 s window, which
// is n % of two cpus. pid 0 is Windows' System Idle Process and must never rank.
function rows(extra) {
    const first = [row(0, 0, 'idle')];
    const second = [row(0, 3, 'idle')];
    for (let n = 1; n <= 30; n++) {
        first.push(row(n, 10, 'proc' + n));
        second.push(row(n, 10 + n * 0.04, 'proc' + n));
    }
    return { first, second: second.concat(extra || []), ms: 2000 };
}

// Two cpus at 30 % between the two os.cpus() reads; 10 of 16 GiB in use.
function fake(over) {
    let calls = 0;
    return {
        platform: 'linux',
        now: () => AT,
        wait: async () => {},
        cpus: () => (calls++ === 0 ? [tick(1000, 9000), tick(1000, 9000)] : [tick(1300, 9700), tick(1300, 9700)]),
        mem: () => ({ free: 6 * 1024 * MIB, total: 16 * 1024 * MIB }),
        uptime: () => 3600.4,
        exec: async () => failed,
        sample: async () => rows(),
        git: async () => ({ ms: 120 }),
        net: async () => 35,
        ...over,
    };
}
const lines = (file) => fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

test('one snap appends one JSON line holding every field', async () => {
    const dir = tmp('fankeel-stall-');
    const { rec, file } = await stall.snap({ dir, repo: dir, now: AT, probe: fake() });
    assert.equal(file, path.join(dir, '2026-11-15.jsonl'));
    const got = lines(file);
    assert.equal(got.length, 1);
    assert.deepEqual(Object.keys(got[0]), KEYS);
    assert.deepEqual(got[0], rec);
    assert.equal(rec.at, AT);
    assert.equal(rec.platform, 'linux');
    assert.equal(rec.repo, path.resolve(dir));
    assert.equal(rec.uptimeS, 3600);
    assert.equal(rec.cpu, 30);
    assert.deepEqual(rec.mem, { free: 6 * 1024 * MIB, total: 16 * 1024 * MIB, pct: 62.5 });
    assert.deepEqual(rec.top[0], { pid: 30, ppid: 1, name: 'proc30', cpu: 30, mem: 30 * MIB, started: AT - 60000, cmd: 'proc30' });
    assert.deepEqual(rec.top.map((x) => x.pid), [30, 29, 28, 27, 26, 25, 24, 23, 22, 21]);
    assert.equal(rec.gitMs, 120);
    assert.equal(rec.gitTimeout, false);
    assert.equal(rec.netMs, 35);
    assert.equal(rec.alert, false);
    assert.deepEqual(rec.errors, []);
    await stall.snap({ dir, repo: dir, now: AT + 600e3, probe: fake() });
    assert.equal(lines(file).length, 2, 'the same UTC day appends to the same file');
});

test('a git timeout, a busy machine or a slow network marks alert and keeps 25', async () => {
    const dir = tmp('fankeel-stall-');
    const long = { ...row(31, 0.4, 'long'), cmd: 'long ' + 'x'.repeat(300) };
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: fake({ git: async () => ({ timeout: true }), sample: async () => rows([long]) }) });
    assert.equal(rec.gitMs, null);
    assert.equal(rec.gitTimeout, true);
    assert.equal(rec.alert, true);
    assert.equal(rec.top.length, 25);
    assert.ok(rec.errors.includes('gitMs: timeout 30000 ms'), rec.errors.join('; '));
    assert.equal(rec.top.find((x) => x.pid === 31).cmd.length, 200);
    let n = 0;
    const busy = fake({ cpus: () => (n++ === 0 ? [tick(0, 1000)] : [tick(900, 1100)]) });
    assert.equal((await stall.snap({ dir, repo: dir, now: AT, probe: busy })).rec.alert, true, 'cpu 90 alerts');
    assert.equal((await stall.snap({ dir, repo: dir, now: AT, probe: fake({ net: async () => 2500 }) })).rec.alert, true, 'netMs 2500 alerts');
});

test('a file whose day ended 48 h before the record is deleted; younger ones and reports stay', async () => {
    const dir = tmp('fankeel-stall-');
    for (const f of ['2026-11-12.jsonl', '2026-11-13.jsonl', 'report-20261112T000000Z.md']) fs.writeFileSync(path.join(dir, f), '{}\n');
    await stall.snap({ dir, repo: dir, now: AT, probe: fake() });
    assert.deepEqual(fs.readdirSync(dir).sort(), ['2026-11-13.jsonl', '2026-11-15.jsonl', 'report-20261112T000000Z.md']);
});

test('past 20 MB the oldest files go first, and never the one just written', async () => {
    const dir = tmp('fankeel-stall-');
    fs.writeFileSync(path.join(dir, '2026-11-13.jsonl'), Buffer.alloc(12 * MIB, '\n'));
    fs.writeFileSync(path.join(dir, '2026-11-14.jsonl'), Buffer.alloc(6 * MIB, '\n'));
    fs.writeFileSync(path.join(dir, '2026-11-15.jsonl'), Buffer.alloc(6 * MIB, '\n'));
    await stall.snap({ dir, repo: dir, now: AT, probe: fake() });
    assert.deepEqual(fs.readdirSync(dir).sort(), ['2026-11-14.jsonl', '2026-11-15.jsonl']);
});

test('a probe that fails nulls its own field and the record is still written', async () => {
    const dir = tmp('fankeel-stall-');
    const probe = fake({
        mem: () => { throw new Error('boom'); },
        sample: async () => { throw new Error('ps exited 1'); },
        net: async () => { throw new Error('timeout 5000 ms'); },
    });
    const { rec, file } = await stall.snap({ dir, repo: dir, now: AT, probe });
    assert.equal(rec.mem, null);
    assert.deepEqual(rec.top, []);
    assert.equal(rec.netMs, null);
    assert.equal(rec.cpu, 30, 'the machine-wide figure does not need the process listing');
    for (const e of ['mem: boom', 'top: ps exited 1', 'netMs: timeout 5000 ms']) assert.ok(rec.errors.includes(e), e);
    assert.equal(lines(file).length, 1);
});

test('a sample that fails at once still reads the cpus a whole window apart', async () => {
    const dir = tmp('fankeel-stall-');
    const order = [];
    let n = 0;
    const probe = fake({
        sample: async () => { throw new Error('spawn ps ENOENT'); },
        // The window only ends a macrotask later, after the rejected sample has settled.
        wait: async (ms) => { order.push('wait ' + ms); await new Promise((r) => setImmediate(r)); order.push('waited ' + ms); },
        cpus: () => { order.push('cpus'); return n++ === 0 ? [tick(1000, 9000)] : [tick(1300, 9700)]; },
    });
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe });
    assert.deepEqual(order, ['cpus', 'wait 2000', 'waited 2000', 'cpus']);
    assert.equal(rec.cpu, 30);
    assert.deepEqual(rec.top, []);
    assert.ok(rec.errors.includes('top: spawn ps ENOENT'), rec.errors.join('; '));
});

test('darwin and linux read ps twice, 2 s apart, and parse both time formats', async () => {
    const cases = {
        darwin: [['  41     1   0:10.00   2048   05:00 /usr/local/bin/node /x/a.js'],
            ['  41     1   0:10.40   2048   05:02 /usr/local/bin/node /x/a.js'], 10, 302, 1],
        linux: [['    2     0 00:00:00     0 2-00:00:00 [kthreadd]', '    7     1 00:01:05 20480 1-02:03:04 /usr/bin/node /x/b.js'],
            ['    2     0 00:00:00     0 2-00:00:02 [kthreadd]', '    7     1 00:01:07 20480 1-02:03:06 /usr/bin/node /x/b.js'], 50, 93786, 2],
    };
    for (const [platform, [one, two, cpu, ageS, count]] of Object.entries(cases)) {
        const dir = tmp('fankeel-stall-');
        let t = AT;
        const calls = [];
        const exec = async (cmd, args) => {
            if (cmd !== 'ps') return failed;
            calls.push(args);
            return ok((calls.length === 1 ? one : two).join('\n') + '\n');
        };
        const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: fake({ platform, sample: undefined, now: () => (t += 2000), exec }) });
        const want = ['-A', '-o', 'pid=,ppid=,time=,rss=,etime=,args='];
        assert.deepEqual(calls, [want, want], platform);
        assert.equal(rec.top.length, count, platform);
        assert.equal(rec.top[0].name, 'node', platform);
        assert.equal(rec.top[0].cpu, cpu, platform);
        assert.equal(rec.top[0].started, AT + 4000 - ageS * 1000, platform);
    }
});

test('win32 reads both listings from one PowerShell and never ranks pid 0', async () => {
    const dir = tmp('fankeel-stall-');
    const out = {
        a: [{ pid: 0, cpu: 0, started: null }, { pid: 4, cpu: 1e8, started: AT - 9e6 }],
        b: [{ pid: 0, ppid: 0, name: 'System Idle Process', cpu: 4e7, mem: 8192, started: null, cmd: null },
            { pid: 4, ppid: 0, name: 'node.exe', cpu: 1e8 + 2e7, mem: 64 * MIB, started: AT - 9e6, cmd: 'node.exe C:\\x\\a.js' }],
        ms: 2000,
    };
    const seen = [];
    const exec = async (cmd, args) => {
        seen.push([cmd, args[3]]);
        return String(args[3]).includes('Win32_Process') ? ok(JSON.stringify(out)) : failed;
    };
    const { rec } = await stall.snap({ dir, repo: dir, now: AT, probe: fake({ platform: 'win32', sample: undefined, exec }) });
    assert.equal(seen[0][0], 'powershell.exe');
    assert.match(seen[0][1], /Start-Sleep -Milliseconds 2000/);
    assert.deepEqual(rec.top.map((x) => [x.pid, x.name, x.cpu, x.cmd]), [[4, 'node.exe', 50, 'node.exe C:\\x\\a.js']]);
});
```

2. Run it and watch it fail:

```
node --test tests/stall-snap.test.js
```

Expected: every test fails with `Cannot find module '../lib/stall.js'`（設計寫的是指令列那支 stall.js 不存在而紅；指令列屬 E 組，這組的紅是 `lib/stall.js`）。

3. Write the implementation. Create `lib/stall.js`:

```js
'use strict';
// The stall watchdog's snapshot: docs/90-agent/plans/2026-11-15-stall-watch-design.md
// §1, §3 and §4. One snap() samples the machine twice, 2 s apart, measures git
// and the network while it waits, and appends one JSON line under
// localDir('stall'). Every OS call goes through a probe member, so a test hands
// in fake process lists and a fake clock. A probe that fails costs its own
// field — null plus an `errors` entry — and never the record.
const fs = require('node:fs');
const os = require('node:os');
const net = require('node:net');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { localDir } = require('./localdir.js');

const WINDOW_MS = 2000;
const GIT_TIMEOUT_MS = 30000;
const NET_TIMEOUT_MS = 5000;
const KEEP_MS = 48 * 3600e3;
const CAP_BYTES = 20 * 1048576;
const DAY = 86400e3;
const TOP = 10;
const TOP_ALERT = 25;
const FILE = /^(\d{4}-\d{2}-\d{2})\.jsonl$/;
const PS_COLUMNS = 'pid=,ppid=,time=,rss=,etime=,args=';

const round1 = (n) => Math.round(n * 10) / 10;
const why = (e) => String((e && e.message) || e || 'unknown').split('\n')[0].slice(0, 200);

// { code, stdout, stderr, timedOut, error }; it never rejects.
function run(cmd, args, timeoutMs) {
    return new Promise((resolve) => {
        execFile(cmd, args, { encoding: 'utf8', windowsHide: true, timeout: timeoutMs, maxBuffer: 64 * 1048576 }, (err, stdout, stderr) => {
            const timedOut = !!(err && err.killed);
            resolve({
                code: !err ? 0 : typeof err.code === 'number' ? err.code : null,
                stdout: stdout || '',
                stderr: stderr || '',
                timedOut,
                error: err && !timedOut && typeof err.code !== 'number' ? err : null,
            });
        });
    });
}

// Why a run() did not exit 0, as one short phrase.
const failure = (name, r) => name + ' ' + (r.timedOut ? 'timed out' : r.error ? why(r.error)
    : 'exited ' + r.code + (r.stderr.trim() ? ' ' + why(r.stderr.trim()) : ''));

// '[[dd-]hh:]mm:ss[.cc]' to seconds: Linux prints 00:01:05 and 1-02:03:04, macOS 1:05.25.
function seconds(s) {
    const m = /^(?:(\d+)-)?([\d:.]+)$/.exec(String(s).trim());
    if (!m) return NaN;
    let out = 0;
    for (const part of m[2].split(':')) out = out * 60 + Number(part);
    return (m[1] ? Number(m[1]) * 86400 : 0) + out;
}

// One `ps -A -o pid=,ppid=,time=,rss=,etime=,args=` listing, read at `at` (ms).
function parsePs(text, at) {
    const out = [];
    for (const line of String(text).split('\n')) {
        const m = /^(\d+)\s+(\d+)\s+(\S+)\s+(\d+)\s+(\S+)(?:\s+(.*))?$/.exec(line.trim());
        if (!m) continue;
        const cmd = m[6] || '';
        const age = seconds(m[5]);
        out.push({
            pid: Number(m[1]), ppid: Number(m[2]), name: path.basename(cmd.split(/\s/)[0] || ''),
            cpuS: seconds(m[3]), mem: Number(m[4]) * 1024,
            started: Number.isFinite(age) ? at - age * 1000 : null, cmd,
        });
    }
    return out;
}

// Both listings in one PowerShell, so its start-up is paid once. KernelModeTime
// plus UserModeTime is the counter Get-Process reports as CPU, in 100 ns units;
// ms runs from the middle of the first query to the middle of the second.
const WIN_SAMPLE = [
    '[Console]::OutputEncoding = [Text.Encoding]::UTF8',
    "$q = { Get-CimInstance Win32_Process | ForEach-Object { [pscustomobject]@{ pid = $_.ProcessId; ppid = $_.ParentProcessId; name = $_.Name; cpu = [int64]($_.KernelModeTime + $_.UserModeTime); mem = [int64]$_.WorkingSetSize; started = $(if ($_.CreationDate) { [int64]($_.CreationDate.ToUniversalTime() - [datetime]'1970-01-01').TotalMilliseconds } else { $null }); cmd = $_.CommandLine } } }",
    '$sw = [Diagnostics.Stopwatch]::StartNew()',
    '$a = @(& $q | Select-Object pid, cpu, started)',
    '$t1 = $sw.ElapsedMilliseconds',
    'Start-Sleep -Milliseconds ' + WINDOW_MS,
    '$t2 = $sw.ElapsedMilliseconds',
    '$b = @(& $q)',
    '$t3 = $sw.ElapsedMilliseconds',
    '[pscustomobject]@{ a = $a; b = $b; ms = ($t2 + $t3 - $t1) / 2 } | ConvertTo-Json -Compress -Depth 4',
].join('; ');

async function sampleWin(p) {
    const r = await p.exec('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', WIN_SAMPLE], 20000);
    if (r.code !== 0) throw new Error(failure('powershell', r));
    let got;
    try { got = JSON.parse(r.stdout); } catch (e) { throw new Error('powershell printed no JSON'); }
    const rows = (list) => [].concat(list || []).filter(Boolean).map((x) => ({ ...x, cpuS: Number(x.cpu) / 1e7 }));
    return { first: rows(got.a), second: rows(got.b), ms: Number(got.ms) };
}

async function samplePs(p) {
    const once = async (at) => {
        const r = await p.exec('ps', ['-A', '-o', PS_COLUMNS], 10000);
        if (r.code !== 0) throw new Error(failure('ps', r));
        return parsePs(r.stdout, at);
    };
    const t0 = p.now();
    const first = await once(t0);
    await p.wait(WINDOW_MS);
    const t1 = p.now();
    const second = await once(t1);
    return { first, second, ms: t1 - t0 };
}

// Every process in the second listing with the share of all cpus it spent
// since the first, highest first. A pid whose start time moved 2 s or more is
// a reused pid and counts from zero, as does one that started in between.
function busiest(sample, ncpu) {
    const secs = sample.ms > 0 ? sample.ms / 1000 : WINDOW_MS / 1000;
    const before = new Map(sample.first.map((x) => [x.pid, x]));
    const out = [];
    for (const x of sample.second) {
        if (!(x.pid > 0)) continue; // pid 0 is Windows' System Idle Process: idle time, not load
        const o = before.get(x.pid);
        const same = o && (o.started == null || x.started == null || Math.abs(o.started - x.started) < 2000);
        const d = Number(x.cpuS) - (same ? Number(o.cpuS) : 0);
        const spent = Number.isFinite(d) && d > 0 ? d : 0;
        out.push({
            pid: x.pid, ppid: x.ppid, name: x.name, cpu: round1((spent / (secs * ncpu)) * 100),
            mem: Number(x.mem) || 0, started: Number.isFinite(x.started) ? x.started : null,
            cmd: String(x.cmd || '').slice(0, 200),
        });
    }
    return out.sort((a, b) => b.cpu - a.cpu || b.mem - a.mem);
}

// Machine-wide busy share between two os.cpus() reads, one decimal.
function cpuPct(a, b) {
    const sum = (c) => Object.values(c.times).reduce((s, n) => s + n, 0);
    let total = 0;
    let idle = 0;
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
        total += sum(b[i]) - sum(a[i]);
        idle += b[i].times.idle - a[i].times.idle;
    }
    if (!(total > 0)) throw new Error('no cpu ticks between the two reads');
    return round1(((total - idle) / total) * 100);
}

// --no-optional-locks: a watchdog's git status must not take .git/index.lock
// from under a session's own git command.
async function gitDefault(p, repo) {
    const t0 = p.now();
    const r = await p.exec('git', ['--no-optional-locks', '-C', repo, 'status', '--porcelain'], GIT_TIMEOUT_MS);
    if (r.timedOut) return { timeout: true };
    if (r.code !== 0) throw new Error(failure('git', r));
    return { ms: p.now() - t0 };
}

function netDefault() {
    return new Promise((resolve, reject) => {
        const t0 = Date.now();
        const s = net.connect({ host: '1.1.1.1', port: 443 });
        const done = (err) => {
            const ms = Date.now() - t0;
            s.destroy();
            if (err) reject(err); else resolve(ms);
        };
        s.setTimeout(NET_TIMEOUT_MS);
        s.once('connect', () => done(null));
        s.once('timeout', () => done(new Error('timeout ' + NET_TIMEOUT_MS + ' ms')));
        s.once('error', done);
    });
}

// The UTC day a record's file is named for: 共用介面 快照檔位置.
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const gone = (f) => { try { fs.unlinkSync(f); } catch (e) { /* another snap took it first */ } };
const sizeOf = (f) => { try { return fs.statSync(f).size; } catch (e) { return 0; } };

function store(dir, rec) {
    fs.mkdirSync(dir, { recursive: true });
    const name = dayOf(rec.at) + '.jsonl';
    const file = path.join(dir, name);
    fs.appendFileSync(file, JSON.stringify(rec) + '\n');
    try { prune(dir, rec.at, name); } catch (e) { /* the record is written; the next snap prunes */ }
    return file;
}

// A file whose whole day ended 48 h before `at` goes; then, oldest first, files
// go until the directory's jsonl fits in 20 MB. `keep`, just written, stays.
function prune(dir, at, keep) {
    const older = [];
    for (const f of fs.readdirSync(dir).sort()) {
        const m = FILE.exec(f);
        if (!m || f === keep) continue;
        const where = path.join(dir, f);
        if (Date.parse(m[1] + 'T00:00:00Z') + DAY <= at - KEEP_MS) gone(where);
        else older.push(where);
    }
    let total = sizeOf(path.join(dir, keep)) + older.reduce((s, f) => s + sizeOf(f), 0);
    for (const f of older) {
        if (total <= CAP_BYTES) break;
        total -= sizeOf(f);
        gone(f);
    }
}

function defaults() {
    return {
        platform: process.platform,
        now: () => Date.now(),
        wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
        cpus: () => os.cpus(),
        mem: () => ({ free: os.freemem(), total: os.totalmem() }),
        uptime: () => os.uptime(),
        exec: run,
        sample: (p) => (p.platform === 'win32' ? sampleWin(p) : samplePs(p)),
        git: gitDefault,
        net: netDefault,
    };
}

// One record, appended under opts.dir (localDir('stall') when omitted), in the
// shape of 共用介面 快照紀錄. Resolves { rec, file }.
async function snap(opts) {
    const o = opts || {};
    const p = defaults();
    for (const [k, v] of Object.entries(o.probe || {})) if (v !== undefined) p[k] = v;
    const errors = [];
    const guard = async (field, fn) => {
        try { return await fn(); } catch (e) { errors.push(field + ': ' + why(e)); return null; }
    };
    const dir = o.dir || localDir('stall');
    const repo = path.resolve(o.repo || process.cwd());
    const at = Number.isFinite(o.now) ? o.now : p.now();
    let c0 = null;
    let c0err = null;
    try { c0 = p.cpus(); } catch (e) { c0err = e; }
    // The machine-wide window has its own timer: a sample that rejects at once
    // (no ps, no PowerShell) must not shrink the cpu reading to a few ms of noise.
    const windowP = (async () => {
        try { await p.wait(WINDOW_MS); } catch (e) { /* the sample still bounds the window */ }
    })();
    // git and the network are measured while the processes are sampled, so a
    // calm record costs one 2 s window rather than three.
    const sampleP = guard('top', () => p.sample(p));
    const gitP = guard('gitMs', () => p.git(p, repo));
    const netP = guard('netMs', () => p.net(p));
    const sample = await sampleP;
    await windowP;
    const cpu = await guard('cpu', () => { if (c0err) throw c0err; return cpuPct(c0, p.cpus()); });
    const ncpu = Math.max(1, (c0 && c0.length) || os.cpus().length);
    const ranked = sample ? busiest(sample, ncpu) : [];
    const g = await gitP;
    const gitTimeout = !!(g && g.timeout);
    if (gitTimeout) errors.push('gitMs: timeout ' + GIT_TIMEOUT_MS + ' ms');
    const gitMs = g && !g.timeout && Number.isFinite(g.ms) ? Math.round(g.ms) : null;
    const netMs = await netP;
    const mem = await guard('mem', () => {
        const m = p.mem();
        if (!(m.total > 0)) throw new Error('total memory unknown');
        return { free: m.free, total: m.total, pct: round1(((m.total - m.free) / m.total) * 100) };
    });
    const uptimeS = await guard('uptimeS', () => Math.round(p.uptime()));
    const alert = (cpu !== null && cpu >= 85) || gitTimeout || (netMs !== null && netMs > 2000);
    const rec = {
        at,
        platform: p.platform,
        repo,
        uptimeS,
        cpu,
        mem,
        top: ranked.slice(0, alert ? TOP_ALERT : TOP),
        fankeel: null,
        gitMs,
        gitTimeout,
        netMs,
        remote: null,
        alert,
        errors,
    };
    return { rec, file: store(dir, rec) };
}

module.exports = { snap };
```

4. Run it and watch it pass:

```
node --test tests/stall-snap.test.js
```

Expected: 8 tests pass.

5. Commit `feat: lib/stall.js snapshot record, sampling and retention`.

## Task 2: fankeel 自己留下的東西與遠端桌面

**Files:**
- Modify: `lib/stall.js` — 加 `fankeel` 欄（node 程序依腳本分類、`agent-*` 與暫存 worktree 個數）與 `remote` 欄（Windows 讀 Chromoting 事件、3478 埠、RustDesk、RDP；macOS／Linux 看程序）
- Read: `lib/reap.js` — `carrying(procs, paths)` 比對指令列路徑、`processes(names, fail)` 作為取樣失敗時的退路
- Read: `lib/registry.js` — `configDirOf(env)`、`readRoots(configDir)` 的鍵是 registry 根目錄
- Read: `scripts/residue.js` — 約第 505 行 `.claude/worktrees/agent-*` 的找法
- Test: `tests/stall-snap.test.js`

**Interfaces:**
- Consumes: Task 1 的 `snap`、`guard`、`defaults()`、`failure()`、`sampleP`、`GIT_TIMEOUT_MS` 與取樣列 `{ pid, name, cmd, started }`；`reap.carrying(procs, paths) → procs`、`reap.processes(names, fail) → procs`；`registry.configDirOf(env) → string|null`、`registry.readRoots(configDir) → { <root>: <ISO> }`
- Produces: `rec.fankeel = { procs: { station, 'tune serve', fixture, await, suite, other }（各 { count, oldest }）, agentWorktrees: <n>, tempWorktrees: <n>|null } | null`；`rec.remote = { chromoting: { running: <bool>, connection: 'relay'|'direct'|'stun'|null, port3478: <bool>|null }, rustdesk: <bool>, rdp: <bool> } | null`；probe 成員 `nodeProcs(p, rows|null, fail) → procs`、`roots() → string[]`、`worktrees(p, repo) → Promise<string[]>`（第一個是主 worktree）、`agentDirs(main) → n`、`tmpdirs() → string[]`、`remote(p, rowsPromise) → Promise<remote>`

**Dispatch:** implementer, opus, high — architectural class: its floor is opus at high effort; the three-platform sampling has to be reasoned about.

1. Write the failing tests. In `tests/stall-snap.test.js`, in `fake()`, after the line `        net: async () => 35,` add:

```js
        nodeProcs: () => [],
        roots: () => [],
        worktrees: async () => [],
        tmpdirs: () => [],
```

Then append to `tests/stall-snap.test.js`:

```js
test('fankeel counts its own node processes by script, and its worktrees', async () => {
    const PLUGIN = path.join(__dirname, '..');
    const base = tmp('fankeel-stall-tree-');
    const MAIN = path.join(base, 'repo');
    const TEMP = path.join(base, 'temp');
    const ROOT = path.join(base, 'proj');
    for (const d of ['agent-a1', 'agent-b2', 'desk']) fs.mkdirSync(path.join(MAIN, '.claude', 'worktrees', d), { recursive: true });
    fs.writeFileSync(path.join(MAIN, '.claude', 'worktrees', 'agent-c3.txt'), '');
    const node = (pid, cmd, ageMin) => ({ pid, ppid: 1, name: 'node.exe', cpuS: 0, mem: MIB, started: AT - ageMin * 60000, cmd });
    const extra = [
        node(101, `node "${PLUGIN}/scripts/station.js" serve`, 180),
        node(102, `node ${PLUGIN}/scripts/station.js serve --port 7801`, 60),
        node(103, `node ${PLUGIN}/scripts/tune.js serve --root ${ROOT}`, 30),
        node(104, `node ${ROOT}/tests/fixtures/focus-station.js`, 20),
        node(105, `node ${PLUGIN}/scripts/await.js --pid 3`, 10),
        node(106, `node ${PLUGIN}/scripts/suite.js --fast`, 5),
        node(107, `node ${PLUGIN}/scripts/ledger.js ready`, 2),
        node(108, `node ${PLUGIN}-dist/scripts/station.js serve`, 400),
        node(109, 'node C:/elsewhere/app.js', 400),
        node(process.pid, `node ${PLUGIN}/scripts/stall.js snap`, 0),
        { ...node(110, `${PLUGIN}/scripts/hook.sh`, 1), name: 'bash' },
    ];
    const trees = [MAIN, path.join(TEMP, 'fankeel-ab-pin-x1'), path.join(TEMP, 'fankeel-base-y2'),
        path.join(MAIN, '.claude', 'worktrees', 'agent-a1'), path.join(base, 'tempish', 'z')];
    const dir = tmp('fankeel-stall-');
    const probe = fake({ nodeProcs: undefined, sample: async () => rows(extra), roots: () => [ROOT], worktrees: async () => trees, tmpdirs: () => [TEMP] });
    const { rec } = await stall.snap({ dir, repo: MAIN, now: AT, probe });
    const min = (m) => AT - m * 60000;
    assert.deepEqual(rec.fankeel, {
        procs: {
            station: { count: 2, oldest: min(180) },
            'tune serve': { count: 1, oldest: min(30) },
            fixture: { count: 1, oldest: min(20) },
            await: { count: 1, oldest: min(10) },
            suite: { count: 1, oldest: min(5) },
            other: { count: 1, oldest: min(2) },
        },
        agentWorktrees: 2,
        tempWorktrees: 2,
    });
    assert.deepEqual(rec.errors, []);
});

test('a failed worktree listing costs tempWorktrees only; a failed process listing costs fankeel', async () => {
    const dir = tmp('fankeel-stall-');
    const noTrees = fake({ worktrees: async () => { throw new Error('git worktree list exited 128'); } });
    const a = (await stall.snap({ dir, repo: dir, now: AT, probe: noTrees })).rec;
    assert.equal(a.fankeel.tempWorktrees, null);
    assert.equal(a.fankeel.agentWorktrees, 0);
    assert.equal(a.fankeel.procs.station.count, 0);
    assert.ok(a.errors.includes('fankeel.tempWorktrees: git worktree list exited 128'), a.errors.join('; '));
    const noProcs = fake({ nodeProcs: (p, rows, fail) => { fail('powershell exited 1'); return []; } });
    const b = (await stall.snap({ dir, repo: dir, now: AT, probe: noProcs })).rec;
    assert.equal(b.fankeel, null);
    assert.ok(b.errors.includes('fankeel: powershell exited 1'), b.errors.join('; '));
});
```

Then append the remote-desktop test to `tests/stall-snap.test.js`:

```js
test('remote: Chromoting, RustDesk and RDP on each platform', async () => {
    const dir = tmp('fankeel-stall-');
    const snapOn = async (platform, extra, exec) => (await stall.snap({
        dir, repo: dir, now: AT, probe: fake({ platform, sample: async () => rows(extra), exec }),
    })).rec;
    const linux = await snapOn('linux', [
        row(201, 0, '/usr/bin/python3 /opt/google/chrome-remote-desktop/chrome-remote-desktop --start'),
        row(202, 0, '/usr/bin/rustdesk --service'),
        row(203, 0, '/usr/sbin/xrdp --nodaemon'),
    ]);
    assert.deepEqual(linux.remote, { chromoting: { running: true, connection: null, port3478: null }, rustdesk: true, rdp: true });
    const mac = await snapOn('darwin', [
        row(301, 0, '/Library/PrivilegedHelperTools/ChromeRemoteDesktopHost.app/Contents/MacOS/remoting_me2me_host'),
        row(302, 0, '/usr/sbin/xrdp'),
    ]);
    assert.deepEqual(mac.remote, { chromoting: { running: true, connection: null, port3478: null }, rustdesk: false, rdp: false });
    const scripts = [];
    const winOut = (o) => async (cmd, args) => { scripts.push([cmd, args[3]]); return ok(JSON.stringify(o)); };
    const host = { pid: 401, ppid: 1, name: 'remoting_host.exe', cpuS: 0, mem: MIB, started: AT - 60000,
        cmd: '"C:\\Program Files (x86)\\Google\\Chrome Remote Desktop\\CurrentVersion\\remoting_host.exe" --type=host' };
    const win = await snapOn('win32', [host], winOut({ connection: 'relay', port3478: true, rustdesk: false, rdp: true }));
    assert.deepEqual(win.remote, { chromoting: { running: true, connection: 'relay', port3478: true }, rustdesk: false, rdp: true });
    assert.equal(scripts[0][0], 'powershell.exe');
    assert.match(scripts[0][1], /ProviderName = 'chromoting'/);
    assert.match(scripts[0][1], /-RemotePort 3478/);
    assert.match(scripts[0][1], /-LocalPort 3389/);
    const idle = await snapOn('win32', [], winOut({ connection: 'relay', port3478: null, rustdesk: true, rdp: false }));
    assert.deepEqual(idle.remote, { chromoting: { running: false, connection: null, port3478: null }, rustdesk: true, rdp: false },
        'a stale relay event does not count while no host runs');
    const broke = await snapOn('win32', [host], async () => failed);
    assert.equal(broke.remote, null);
    assert.ok(broke.errors.includes('remote: powershell exited 1'), broke.errors.join('; '));
});
```

2. Run it and watch it fail:

```
node --test tests/stall-snap.test.js
```

Expected: the three new tests fail on `rec.fankeel` and `rec.remote` being `null`; the eight from Task 1 still pass.

3. Write the fankeel implementation. In `lib/stall.js`, after `const { localDir } = require('./localdir.js');` add:

```js
const reap = require('./reap.js');
const registry = require('./registry.js');
```

In `lib/stall.js`, after `const PS_COLUMNS = 'pid=,ppid=,time=,rss=,etime=,args=';` add:

```js
const PLUGIN = path.join(__dirname, '..');
// First match wins: a fixture named focus-station.js is a fixture, not a station.
const KINDS = [
    ['tune serve', /tune\.js"?\s+serve\b/],
    ['fixture', /[\\/]tests[\\/]fixtures[\\/]/],
    ['station', /(^|[\\/"\s])station\.js\b/],
    ['await', /(^|[\\/"\s])await\.js\b/],
    ['suite', /(^|[\\/"\s])suite\.js\b/],
];
const KIND_NAMES = ['station', 'tune serve', 'fixture', 'await', 'suite', 'other'];
```

In `lib/stall.js`, directly above the comment line `// One record, appended under opts.dir (localDir('stall') when omitted), in the` add:

```js
function kindOf(cmd) {
    for (const [kind, re] of KINDS) if (re.test(cmd)) return kind;
    return 'other';
}

// Node processes whose command line names the plugin or a registry root
// (lib/reap.js carrying), counted per script with the oldest start time.
function census(procs, paths) {
    const out = {};
    for (const k of KIND_NAMES) out[k] = { count: 0, oldest: null };
    for (const x of reap.carrying(procs, paths)) {
        const c = out[kindOf(x.cmd)];
        c.count++;
        if (Number.isFinite(x.started) && (c.oldest === null || x.started < c.oldest)) c.oldest = x.started;
    }
    return out;
}

// A path as git and the OS may each print it: resolved, forward slashes, no
// trailing slash, case folded on win32.
function norm(p) {
    const r = path.resolve(p).replace(/\\/g, '/').replace(/\/+$/, '');
    return process.platform === 'win32' ? r.toLowerCase() : r;
}

// The node processes of the sample's own second listing: lib/reap.js:34 asks
// ps for `etimes`, which macOS ps does not have. reap.processes() only when the
// sample failed.
function nodeProcsDefault(p, rows, fail) {
    if (rows) return rows.filter((x) => /^node(\.exe)?$/i.test(x.name || ''));
    return reap.processes([p.platform === 'win32' ? 'node.exe' : 'node'], fail);
}

function rootsDefault() {
    const c = registry.configDirOf(process.env);
    return c ? Object.keys(registry.readRoots(c)) : [];
}

// Every `worktree <path>` of the porcelain listing; the first is the main one.
async function worktreesDefault(p, repo) {
    const r = await p.exec('git', ['-C', repo, 'worktree', 'list', '--porcelain'], GIT_TIMEOUT_MS);
    if (r.code !== 0) throw new Error(failure('git worktree list', r));
    return r.stdout.split('\n').filter((l) => l.startsWith('worktree ')).map((l) => l.slice('worktree '.length).trim());
}

// .claude/worktrees/agent-* directories under the main worktree, registered or
// not: the place scripts/residue.js sweeps.
function agentDirsDefault(main) {
    try {
        return fs.readdirSync(path.join(main, '.claude', 'worktrees'), { withFileTypes: true })
            .filter((d) => d.isDirectory() && d.name.startsWith('agent-')).length;
    } catch (e) {
        return 0;
    }
}

// The temp directory as named and as resolved: macOS's /var/folders is
// /private/var/folders to git, and Windows may hand out an 8.3 name.
function tmpdirsDefault() {
    const t = os.tmpdir();
    let real = t;
    try { real = fs.realpathSync.native(t); } catch (e) { /* keep the name */ }
    return [...new Set([t, real])];
}

// treesP is a guarded promise: null when the listing failed, its error already
// recorded, so a hung git costs tempWorktrees and not the process census.
async function fankeelOf(p, repo, rows, treesP) {
    let failed = null;
    const procs = await p.nodeProcs(p, rows, (w) => { failed = w; });
    if (failed) throw new Error(failed);
    const counted = census(procs.filter((x) => x.pid !== process.pid), [PLUGIN, ...p.roots()]);
    const trees = await treesP;
    const bases = trees ? p.tmpdirs().map(norm) : [];
    return {
        procs: counted,
        agentWorktrees: p.agentDirs(trees && trees.length ? trees[0] : repo),
        tempWorktrees: trees ? trees.slice(1).filter((t) => bases.some((b) => norm(t).startsWith(b + '/'))).length : null,
    };
}
```

In `lib/stall.js`, in `defaults()`, after `        net: netDefault,` add:

```js
        nodeProcs: nodeProcsDefault,
        roots: rootsDefault,
        worktrees: worktreesDefault,
        agentDirs: agentDirsDefault,
        tmpdirs: tmpdirsDefault,
```

In `lib/stall.js`, in `snap()`, after `    const netP = guard('netMs', () => p.net(p));` add:

```js
    const treesP = guard('fankeel.tempWorktrees', () => p.worktrees(p, repo));
```

In `lib/stall.js`, in `snap()`, directly above `    const alert = (cpu !== null && cpu >= 85) || gitTimeout || (netMs !== null && netMs > 2000);` add:

```js
    const fankeel = await guard('fankeel', () => fankeelOf(p, repo, sample ? sample.second : null, treesP));
```

and in the `rec` literal replace `        fankeel: null,` with `        fankeel,`.

4. Write the remote-desktop implementation. In `lib/stall.js`, directly above the comment line `// One record, appended under opts.dir (localDir('stall') when omitted), in the` add:

```js
// Chromoting's latest connection= value, whether remoting_network holds a TCP
// connection to port 3478, and whether RustDesk and RDP (TermService, 3389)
// hold an established one. Whether a host runs comes from the sample.
const WIN_REMOTE = [
    '[Console]::OutputEncoding = [Text.Encoding]::UTF8',
    '$c = $null',
    "try { $e = Get-WinEvent -FilterHashtable @{ ProviderName = 'chromoting' } -MaxEvents 40 -ErrorAction Stop | Where-Object { $_.Message -match 'connection=''?(relay|direct|stun)' } | Select-Object -First 1; if ($e -and $e.Message -match 'connection=''?(relay|direct|stun)') { $c = $Matches[1] } } catch { }",
    '$rn = @(Get-Process -Name remoting_network -ErrorAction SilentlyContinue)',
    '$n = $null',
    'if ($rn.Count) { $n = [bool](@(Get-NetTCPConnection -OwningProcess $rn.Id -RemotePort 3478 -ErrorAction SilentlyContinue).Count) }',
    '$rd = @(Get-Process -Name rustdesk -ErrorAction SilentlyContinue)',
    "$r = [bool]($rd.Count -and @(Get-NetTCPConnection -OwningProcess $rd.Id -State Established -ErrorAction SilentlyContinue | Where-Object { $_.RemoteAddress -notmatch '^(127\\.|::1$)' }).Count)",
    '$t = [bool](@(Get-NetTCPConnection -LocalPort 3389 -State Established -ErrorAction SilentlyContinue).Count)',
    '[pscustomobject]@{ connection = $c; port3478 = $n; rustdesk = $r; rdp = $t } | ConvertTo-Json -Compress',
].join('; ');

const HOST = /remoting_(me2me_)?host|chrome-remote-desktop/i;
const has = (rows, re, field) => rows.some((x) => re.test(String(x[field] || '')));

// rowsP resolves to the sample's second listing, or null when it failed. On
// win32 the PowerShell starts before the sample is back, so both share the window.
async function remoteDefault(p, rowsP) {
    const winP = p.platform === 'win32'
        ? p.exec('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', WIN_REMOTE], 20000)
        : null;
    const rows = await rowsP;
    if (!rows) throw new Error('no process listing');
    const running = has(rows, HOST, 'name') || has(rows, HOST, 'cmd');
    if (!winP) {
        return {
            chromoting: { running, connection: null, port3478: null },
            rustdesk: has(rows, /^rustdesk/i, 'name'),
            rdp: p.platform === 'linux' && has(rows, /^xrdp/i, 'name'),
        };
    }
    const r = await winP;
    if (r.code !== 0) throw new Error(failure('powershell', r));
    let got;
    try { got = JSON.parse(r.stdout); } catch (e) { throw new Error('powershell printed no JSON'); }
    const kind = ['relay', 'direct', 'stun'].includes(got.connection) ? got.connection : null;
    return {
        chromoting: { running, connection: running ? kind : null, port3478: running && typeof got.port3478 === 'boolean' ? got.port3478 : null },
        rustdesk: got.rustdesk === true,
        rdp: got.rdp === true,
    };
}
```

In `lib/stall.js`, in `defaults()`, after `        tmpdirs: tmpdirsDefault,` add:

```js
        remote: remoteDefault,
```

In `lib/stall.js`, in `snap()`, after `    const treesP = guard('fankeel.tempWorktrees', () => p.worktrees(p, repo));` add:

```js
    const remoteP = guard('remote', () => p.remote(p, sampleP.then((s) => (s ? s.second : null))));
```

In `lib/stall.js`, in `snap()`, directly above `    const alert = (cpu !== null && cpu >= 85) || gitTimeout || (netMs !== null && netMs > 2000);` add:

```js
    const remote = await remoteP;
```

and in the `rec` literal replace `        remote: null,` with `        remote,`.

5. Run it and watch it pass:

```
node --test tests/stall-snap.test.js
```

Expected: 11 tests pass.

6. Take one real snapshot on this Windows machine into the task scratch directory and time it (calm machine: under 5 s; `errors` should be empty, or name only a probe that cannot work here):

```
node -e "const t=Date.now();require('./lib/stall.js').snap({dir:'F:/ymlab/fankeel/.fankeel/build/task-20261115T015517/scratch/stall'}).then(({rec,file})=>console.log(Date.now()-t,'ms',file,JSON.stringify({cpu:rec.cpu,top:rec.top.slice(0,3),fankeel:rec.fankeel,remote:rec.remote,errors:rec.errors})))"
```

7. Commit `feat: lib/stall.js counts fankeel's own leftovers and the remote-desktop connection`.

## Coverage

| promise | task |
|---|---|
| 一次快照寫一行 JSON 到 `localDir('stall')/<YYYY-MM-DD>.jsonl`（`lib/localdir.js:21`，和 `browsers.js` 的紀錄同一個位置規則）。 | Task 1 — 日期依 `## 共用介面` 取 UTC |
| 欄位：`at`、`platform`、`uptimeS`、`cpu`（全機 CPU %，用 `os.cpus()` 隔 2 秒取兩次相減，三平台同一套）、`mem`（`os.freemem()`／`os.totalmem()`）、`top`…、`fankeel`（見第 3 節）、`gitMs`…、`netMs`…、`remote`（見第 4 節）。 | Task 1（`fankeel`、`remote` Task 2）— 兩次 `os.cpus()` 之間的 2 秒由獨立的 `wait` 撐住，取樣立刻失敗也一樣 |
| 每程序 CPU 差量：Windows 用 `Get-Process` 的 `CPU` 秒數隔 2 秒取兩次；macOS／Linux 用 `ps -A -o pid=,ppid=,time=,rss=,etime=,args=` 取兩次，`time` 換算成秒相減。 | Task 1 — Windows 讀 `Win32_Process` 的 KernelModeTime＋UserModeTime，即 `Get-Process` 的 `CPU` 那個計數，一次 PowerShell 取兩份，才拿得到 ppid 與指令列 |
| `cpu ≥ 85`、`gitTimeout`、或 `netMs > 2000` 時，該筆標 `alert: true`，`top` 改存 25 個。 | Task 1 |
| 每次寫入後刪掉 48 小時以前的檔案；目錄超過 20 MB 時從最舊的刪起。 | Task 1 |
| 一次快照在平靜時 5 秒內跑完；任何一個子項失敗只把該欄記成 `null` 加一個 `errors` 字串，不讓整筆失敗。 | Task 1（失敗）、Task 2 第 6 步（實機計時） |
| `snap` 的 `fankeel` 欄列出指令列帶 fankeel 外掛路徑或任一 registry 根目錄的 node 程序，依腳本分類：`station`、`tune serve`、`fixture`、`await`、`suite`、其他 | Task 2 — 用 `carrying()`；程序列表取自取樣本身，`processes()` 只在取樣失敗時用（見 Risks） |
| 也記 `.claude/worktrees/agent-*` 與 `fankeel-ab-pin`／`fankeel-base` 暫存 worktree 的個數 | Task 2 |
| Windows：讀 Chromoting 事件紀錄最新一筆的 `connection=` 值（`relay`／`direct`／`stun`），以及 `remoting_network` 是否連著 3478 埠。 | Task 2 |
| macOS／Linux：只看有沒有 `remoting_host`／`chrome-remote-desktop` 程序，連線類型記 `null`（這兩個平台沒有同等的事件紀錄）。 | Task 2 — macOS 的程序名是 `remoting_me2me_host`，一併比對 |
| RustDesk、RDP（`TermService` 的連線）只記有沒有連線中，不判斷品質。 | Task 2 |
| `tests/stall-snap.test.js`：用假的程序列表與時間，`snap` 寫出含上述欄位的一行 JSON；48 小時前的檔被刪；git 逾時時該筆 `alert: true`。 | Task 1（Task 2 加測試） |
