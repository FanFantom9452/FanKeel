---
status: design-intent
last_verified: 2026-11-15
---

# 卡頓取證 E 組：指令列、skill 與說明頁 Implementation Plan

**Goal:** 把 A、B、C 三組的 `snap`、`watch`、`report` 接成一支 `scripts/stall.js`，寫出模型叫得到的 `/fankeel-stall` skill，補上 land skill 的 **Processes.** 段，並給人一頁 `docs/01-guide/stall.md`。
**Architecture:** `scripts/stall.js` 照 `scripts/browsers.js` 的形狀：`parseArgsOrExit` 解析、`main(argv, deps)` 回傳結束碼、`require.main` 守衛；三個 lib 模組各在第一次呼叫時才 `require`，測試用 `deps` 整組換掉。報告檔由 `report()` 自己寫，指令列只印它回的 `file`。報告為空時的退路（印 `no snapshots in the last <since>`、再印 `watch status`，只有 status 第一行是 `watch: not installed` 時才加 `install:` 一行）只在指令列做，報告組因此不依賴排程組。skill 是一份短步驟檔，測試釘住它沒有 `disable-model-invocation`、步驟的順序和「只提議」的那一句。
**Tech Stack:** Node >= 22.13（`package.json` 的 `engines`），只用 `node:` 內建模組，沒有任何相依套件；測試用 `node:test` 與 `node:assert/strict`。
**Spec:** [2026-11-15-stall-watch-design.md](2026-11-15-stall-watch-design.md)
**Planned at:** b1d84cc

索引：[2026-11-15-stall-watch-index.md](2026-11-15-stall-watch-index.md)。本組是表上的 E，等 A、B、C、D 四組都完成才開始；用到的名字全部出自索引的 `## 共用介面`。

## Global Constraints

- Node 版本下限 `>=22.13`（`package.json:7-9`）；不加任何相依套件（`package.json` 沒有 `dependencies`；`CONTRIBUTING.md:41` 「no new dependency」）。
- 新的 `.js` 檔開頭 `'use strict';`，四格縮排，單引號，和 `scripts/browsers.js:1-52` 一樣。
- 指令列一律用 `lib/cli.js:11` 的 `parseArgsOrExit(prog, argv, options)`：不認得的旗標印 `<prog>: unknown argument <flag>` 並以 2 結束。`main(argv)` 回傳結束碼，檔尾 `if (require.main === module) ...`（`scripts/browsers.js:52`）。
- `tests/source.test.js:144`：任何匯出的名字都要有另一個被追蹤的檔（測試也算）`require` 它。`scripts/stall.js` 只匯出 `main`，由 `tests/stall-cli.test.js` 匯入。
- 測試要暫存目錄只能用 `tests/tmp.js` 的 `tmp(prefix)`；`tests/tmp.test.js:54` 會擋任何其他直接呼叫 `mkdtemp` 的測試檔。
- `skills-check`：SKILL.md 裡和 `scripts/stall.js` 同一行出現的旗標，必須出現在 `scripts/stall.js` 的 `OPTIONS` 裡，寫成 `name: { type: 'string' }` 或 `'dry-run': { type: 'boolean' }` 這種形狀（`lib/skills.js:47` 的 `OPTION`）；SKILL.md 不可含 `One path, never a search` 這句（`scripts/skills-check.js:103`）。
- skill 的 frontmatter：`name` 等於目錄名、kebab-case（`tests/skills.test.js:70-71`）；`description` 長度大於 60、小於 500 字元，而且含 `Use for` 或 `Use when`（`tests/skills.test.js:78-80`）。`version` 寫 `0.225.0`（`package.json:3`）。
- `tests/skill-size.test.js:17-34`：每個 skill 一個位元組上限，數字是量到的大小往上取到 100 的倍數；新 skill 要加一條，長大要在同一個改動裡調高並寫明原因。`fankeel-land` 現在 27,997 B、上限 28,000（`tests/skill-size.test.js:21`）。
- `tests/inventory.test.js:13-30` 的 `SKILLS` 是手寫、排好序的 `skills/` 目錄清單，新目錄要加進去。
- `docs/01-guide/` 是 `reference`、`audience: human`（`.fankeel/docs.json:41-43`）。一句話最寬 160 欄、一個中文字算兩欄（`lib/plain.js:12`）；不可出現 7 到 40 位的十六進位字串或 `Task <n>` 這種代號（`lib/plain.js:21-22`）；句子不可用「值得注意的是」這類套話開頭（`lib/plain.js:187`）。反引號裡的路徑，若第一段是本 repo 有的目錄，就必須存在（`scripts/docs-check.js:356`）。
- 給人看的文字用繁體中文；程式碼、測試名稱、commit 用英文；skill 本文照其他 skill 用英文（例：`skills/fankeel-phone/SKILL.md`）。
- 派出去的 implementer 只跑自己那個測試指令，不跑整套。

## Risks

- 索引只釘了 `installHint` 的形狀（`node <plugin>/scripts/stall.js watch install`），沒釘 `<plugin>` 後面接 `/` 還是平台的分隔符號 — Task 1 — 端到端測試直接呼叫 `require('../lib/stall-watch.js').installHint(process.platform)` 比對它的回傳值，不手寫路徑；動手前先讀 `lib/stall-watch.js` 確認 `watch`、`installHint` 兩個名字都已匯出。
- 端到端的 `report`（沒有快照）會在這台 Windows 真的跑一次 `watch status`，也就是 `schtasks /Query`；這台若已裝過看門狗，status 第一行是 `watch: installed (...)`，就不會有 `install:` 行 — Task 1 — 測試依第二行分兩支斷言；先手動跑 `node scripts/stall.js report` 看要多久，超過 10 秒就在該測試名稱加 `@slow`（`package.json` 的 `test:fast` 用 `--test-skip-pattern=@slow`）。
- Linux 的乾跑在沒有 `systemctl` 的機器會走 crontab 那支 — Task 1 — 斷言寫成 `/systemctl --user enable --now|crontab/`，兩支都接受。
- `skills-check` 會找 SKILL.md 點名的 `scripts/stall.js`，Task 1 還沒進來時它會報 `missing-script` — Task 2 — 先確認 `scripts/stall.js` 已在樹上再跑；Task 2 的 `Read:` 列了它，`ledger.js ready` 因此會等 Task 1。
- 新 skill 量起來約 2,148 B，上限給 2,200 — Task 2 — 照抄本計畫的文字，寫完跑 `node scripts/input-check.js --skills` 再量一次；超過就把上限改成量到的數字往上取到 100。
- land skill 改段落後是 28,070 B — Task 2 — 上限調成 28,100；同樣寫完再量。

## Task 1: `scripts/stall.js` 指令列與它的測試

把三個 lib 模組接成一支指令，印出索引 `## 共用介面` 的「`stall.js` 指令列」那一列寫的每一行。

**Files:**
- Modify: `scripts/stall.js` — 新檔：`snap`、`report`、`watch` 三個子指令的路由與輸出
- Read: `scripts/browsers.js` — 指令列的範本：`sinceMs`、`main`、`require.main`
- Read: `lib/cli.js` — `parseArgsOrExit`
- Read: `lib/localdir.js` — `localDir('stall')`
- Read: `lib/stall.js` — A 組的 `snap(opts)`
- Read: `lib/stall-watch.js` — B 組的 `watch(action, opts)`、`installHint(platform)` 與 `watch` 的輸出行
- Read: `lib/stall-report.js` — C 組的 `report(opts)`，它自己寫報告檔
- Read: `tests/tmp.js` — 暫存目錄
- Read: `tests/browsers-cli.test.js` — 用暫存 `CLAUDE_CONFIG_DIR` 跑子程序的寫法
- Test: `tests/stall-cli.test.js`

**Interfaces:**
- Consumes: `require('./lib/stall.js').snap({ dir, repo, now?, probe? }) → Promise<{ rec, file }>`（A）；`require('./lib/stall-watch.js').watch('install'|'uninstall'|'status', { dryRun?, platform?, repo?, dir? }) → { code: 0|1|2, text }` 與 `installHint(platform) → 'node <plugin>/scripts/stall.js watch install'`（B）；`require('./lib/stall-report.js').report({ dir, sinceMs, now? }) → { empty: true } | { file, text }`，有紀錄時 `report` 自己寫好 `file`（C）。`status` 的輸出行：第一行 `watch: installed (<schtasks|launchd|systemd|crontab>)` 或 `watch: not installed`，第二行 `last snapshot: <ISO>` 或 `last snapshot: none`，可能有第三行 `stale: no snapshot for <n>m`；乾跑每條指令 `run: <指令>`、每個檔 `write: <路徑>` 接內容，最後一行 `(dry run — nothing changed)`。
- Produces: `node scripts/stall.js snap [--repo <dir>]` 印 `snap <ISO> cpu <n>% <alert|ok> — <file>`（`cpu` 是 `null` 時印 `?`），結束碼 0，失敗印 `error: <訊息>` 到 stderr、結束碼 1；`node scripts/stall.js report [--since 2h]` 印 `report()` 回的 `file` 一行，不自己寫檔；沒有快照時印 `no snapshots in the last <since>`（`<since>` 是給的字串，沒給是 `2h`），再印 `watch('status')` 的 `text`，status 第一行是 `watch: not installed` 時再加 `install: <installHint>`，結束碼 0；`--since` 不合格式結束碼 2；`node scripts/stall.js watch install|uninstall|status [--dry-run]` 印 `watch()` 的 `text`、以它的 `code` 結束；其他輸入印 usage、結束碼 2。匯出 `main(argv: string[], deps?: { out, err, dir, snap, watch, installHint, report }) → Promise<number>`。

**Dispatch:** implementer, opus, high — architectural class: its floor is opus at high effort; it joins three modules it never sees built, so each interface line in 共用介面 has to be checked against the real exports before the test pins it.

1. Write the failing test.

   In `tests/stall-cli.test.js`, the whole file:

   ```js
   'use strict';
   // scripts/stall.js: the routing and the printed lines of the stall-watch
   // index's 共用介面 (docs/90-agent/plans/2026-11-15-stall-watch-index.md).
   // In-process with every module replaced, for the lines themselves; spawned
   // against the real lib/stall-watch.js and lib/stall-report.js, with a scratch
   // Claude config dir and an empty home, for the empty-report fallback and the
   // three platforms' dry runs.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const { spawnSync } = require('node:child_process');
   const tmp = require('./tmp.js');
   const { main } = require('../scripts/stall.js');

   const CLI = path.join(__dirname, '..', 'scripts', 'stall.js');
   const AT = Date.UTC(2026, 10, 15, 3, 4, 5);
   const DIR = path.resolve('fake-stall-dir');

   // main() with the modules replaced; what it printed, and its exit code.
   async function call(argv, deps) {
       const out = [];
       const err = [];
       const code = await main(argv, Object.assign({ out: (s) => out.push(s), err: (s) => err.push(s), dir: DIR }, deps));
       return { code, out: out.join(''), err: err.join('') };
   }

   // A scratch Claude config dir and an empty home: nothing the CLI reads or
   // writes belongs to this machine's user.
   function scratch() {
       const base = tmp('fankeel-stall-cli-');
       const home = path.join(base, 'home');
       fs.mkdirSync(home);
       return { base, cfg: path.join(base, 'cfg'), home };
   }

   function run(s, args, extra) {
       const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: s.cfg, HOME: s.home, USERPROFILE: s.home });
       delete env.FANKEEL_STALL_PLATFORM;
       return spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', cwd: s.base, env: Object.assign(env, extra || {}) });
   }

   // Runs fn with FANKEEL_STALL_PLATFORM set to value, then puts it back.
   async function withPlatform(value, fn) {
       const before = process.env.FANKEEL_STALL_PLATFORM;
       process.env.FANKEEL_STALL_PLATFORM = value;
       try {
           return await fn();
       } finally {
           if (before === undefined) delete process.env.FANKEEL_STALL_PLATFORM;
           else process.env.FANKEEL_STALL_PLATFORM = before;
       }
   }

   test('snap prints one line: ISO time, cpu, alert or ok, then the file', async () => {
       const seen = [];
       const hot = await call(['snap', '--repo', 'some/repo'], {
           snap: async (opts) => { seen.push(opts); return { rec: { at: AT, cpu: 91.5, alert: true }, file: '/s/2026-11-15.jsonl' }; },
       });
       assert.equal(hot.code, 0, hot.err);
       assert.equal(hot.out, 'snap 2026-11-15T03:04:05.000Z cpu 91.5% alert — /s/2026-11-15.jsonl\n');
       assert.deepEqual(seen[0], { dir: DIR, repo: path.resolve('some/repo') });
       const calm = await call(['snap'], { snap: async () => ({ rec: { at: AT, cpu: null, alert: false }, file: 'f.jsonl' }) });
       assert.equal(calm.out, 'snap 2026-11-15T03:04:05.000Z cpu ?% ok — f.jsonl\n');
   });

   test('snap that rejects prints error: and exits 1', async () => {
       const r = await call(['snap'], { snap: async () => { throw new Error('no ps'); } });
       assert.equal(r.code, 1);
       assert.equal(r.err, 'error: no ps\n');
       assert.equal(r.out, '');
   });

   test('report prints the path report() wrote; --since reaches report() in ms, 2h when absent', async () => {
       const file = path.join(DIR, 'report-20261115T030405Z.md');
       const seen = [];
       const report = (opts) => { seen.push(opts); return { file, text: '# report\n' }; };
       const r = await call(['report', '--since', '90m'], { report });
       assert.equal(r.code, 0, r.err);
       assert.equal(r.out, file + '\n');
       assert.deepEqual(seen[0], { dir: DIR, sinceMs: 90 * 60e3 });
       await call(['report'], { report });
       assert.equal(seen[1].sinceMs, 2 * 3600e3);
       const bad = await call(['report', '--since', 'soon'], { report });
       assert.equal(bad.code, 2);
       assert.match(bad.err, /--since is <n>m, <n>h or <n>d/);
       assert.equal(seen.length, 2);
   });

   test('report with no snapshot and no watchdog: no snapshots line, watch status, then install: for FANKEEL_STALL_PLATFORM', async () => {
       const asked = [];
       const r = await withPlatform('darwin', () => call(['report'], {
           report: () => ({ empty: true }),
           watch: (action, opts) => { asked.push([action, opts]); return { code: 1, text: 'watch: not installed\nlast snapshot: none' }; },
           installHint: (platform) => { asked.push(['hint', platform]); return 'node /p/scripts/stall.js watch install'; },
       }));
       assert.equal(r.code, 0, r.err);
       assert.equal(r.out, 'no snapshots in the last 2h\nwatch: not installed\nlast snapshot: none\ninstall: node /p/scripts/stall.js watch install\n');
       assert.deepEqual(asked, [['status', { dir: DIR }], ['hint', 'darwin']]);
   });

   test('report with no snapshot and an installed but stale watchdog prints no install: line', async () => {
       const status = 'watch: installed (schtasks)\nlast snapshot: 2026-11-15T01:00:00.000Z\nstale: no snapshot for 124m\n';
       const r = await withPlatform('win32', () => call(['report', '--since', '90m'], {
           report: () => ({ empty: true }),
           watch: () => ({ code: 1, text: status }),
           installHint: () => { throw new Error('installHint called for an installed watchdog'); },
       }));
       assert.equal(r.code, 0, r.err);
       assert.equal(r.out, 'no snapshots in the last 90m\n' + status);
       assert.doesNotMatch(r.out, /^install:/m);
   });

   test('watch passes the action, --dry-run, the repo and the dir through, and exits with its code', async () => {
       const seen = [];
       const watch = (action, opts) => { seen.push([action, opts]); return { code: 1, text: 'run: x\n(dry run — nothing changed)\n' }; };
       const r = await call(['watch', 'install', '--dry-run'], { watch });
       assert.equal(r.code, 1);
       assert.equal(r.out, 'run: x\n(dry run — nothing changed)\n');
       assert.deepEqual(seen[0], ['install', { dryRun: true, repo: process.cwd(), dir: DIR }]);
       await call(['watch', 'status'], { watch });
       assert.equal(seen[1][1].dryRun, false);
       for (const argv of [['watch', 'restart'], ['watch'], [], ['nap']]) {
           const u = await call(argv, { watch });
           assert.equal(u.code, 2, JSON.stringify(argv));
           assert.match(u.err, /^usage: stall\.js snap/);
       }
       assert.equal(seen.length, 2);
   });

   test('end to end: report with no snapshot prints the no snapshots line, the real watch status, and install: only when not installed', () => {
       const s = scratch();
       const r = run(s, ['report']);
       assert.equal(r.status, 0, r.stderr);
       const lines = r.stdout.trimEnd().split('\n');
       assert.equal(lines[0], 'no snapshots in the last 2h');
       assert.match(lines[1], /^watch: (installed \((schtasks|launchd|systemd|crontab)\)|not installed)$/);
       assert.equal(lines[2], 'last snapshot: none');
       if (lines[1] === 'watch: not installed') {
           const hint = require('../lib/stall-watch.js').installHint(process.platform);
           assert.match(hint, /stall\.js watch install$/);
           assert.equal(lines[lines.length - 1], 'install: ' + hint);
       } else {
           assert.ok(!lines.some((l) => l.startsWith('install:')), r.stdout);
       }
   });

   const PLATFORMS = {
       win32: (out) => {
           assert.ok(out.includes('schtasks /Create'), out);
           assert.ok(out.includes('/TN fankeel-stall'), out);
       },
       darwin: (out) => {
           assert.match(out, /^write: .*dev\.fankeel\.stall\.plist$/m);
           assert.ok(out.includes('StartInterval'), out);
           assert.ok(out.includes('launchctl bootstrap gui/'), out);
       },
       linux: (out) => {
           assert.match(out, /systemctl --user enable --now|crontab/);
       },
   };

   for (const [platform, check] of Object.entries(PLATFORMS)) {
       test('end to end: watch install --dry-run under FANKEEL_STALL_PLATFORM=' + platform + ' prints and changes nothing', () => {
           const s = scratch();
           const r = run(s, ['watch', 'install', '--dry-run'], { FANKEEL_STALL_PLATFORM: platform });
           assert.equal(r.status, 0, r.stderr);
           const lines = r.stdout.trimEnd().split('\n');
           assert.equal(lines[lines.length - 1], '(dry run — nothing changed)');
           assert.match(r.stdout, /^run: /m);
           assert.ok(r.stdout.includes('stall.js snap --repo'), r.stdout);
           check(r.stdout);
           assert.deepEqual(fs.readdirSync(s.home), [], 'the dry run wrote under home');
       });
   }
   ```

2. Run it and watch it fail.

   ```
   node --test tests/stall-cli.test.js
   ```

   預期：`Cannot find module '../scripts/stall.js'`，整個檔紅。

3. Write the minimal implementation.

   In `scripts/stall.js`, the whole file:

   ```js
   'use strict';
   // The stall watchdog's command line
   // (docs/90-agent/plans/2026-11-15-stall-watch-design.md §1, §2, §5):
   //   snap [--repo <dir>]                         one snapshot under localDir('stall')
   //   report [--since 2h]                         the path of the report report() wrote;
   //                                               with no snapshot, watch status, and the
   //                                               install command when it is not installed
   //   watch install|uninstall|status [--dry-run]  the user-level scheduler
   // What `watch install` schedules runs `snap --repo <dir>` every 10 minutes.
   const path = require('node:path');
   const { parseArgsOrExit } = require('../lib/cli.js');
   const { localDir } = require('../lib/localdir.js');

   const OPTIONS = {
       since: { type: 'string' },
       repo: { type: 'string' },
       'dry-run': { type: 'boolean' },
   };
   const UNIT = { m: 60e3, h: 3600e3, d: 86400e3 };
   const DEFAULT_SINCE = '2h';
   const ACTIONS = ['install', 'uninstall', 'status'];
   const NOT_INSTALLED = 'watch: not installed';
   const USAGE = 'usage: stall.js snap [--repo <dir>] | report [--since 2h] | watch install|uninstall|status [--dry-run]\n';

   // `<n>m`, `<n>h` or `<n>d` in milliseconds; null for anything else.
   function sinceMs(s) {
       const m = /^(\d+)([mhd])$/.exec(String(s).trim());
       return m ? Number(m[1]) * UNIT[m[2]] : null;
   }

   // Each module is required on its first call, so `watch` never loads the
   // sampler and `snap` never loads the scheduler.
   const REAL = {
       snap: (opts) => require('../lib/stall.js').snap(opts),
       watch: (action, opts) => require('../lib/stall-watch.js').watch(action, opts),
       installHint: (platform) => require('../lib/stall-watch.js').installHint(platform),
       report: (opts) => require('../lib/stall-report.js').report(opts),
   };

   // lib/stall-watch.js's own order after an explicit option: the env override,
   // then this machine.
   function platform() {
       return process.env.FANKEEL_STALL_PLATFORM || process.platform;
   }

   // `snap <ISO> cpu <n>% <alert|ok> — <file>`; a cpu the sampler could not read
   // (`cpu: null`) prints as `?`.
   function snapLine(rec, file) {
       const cpu = typeof rec.cpu === 'number' ? String(rec.cpu) : '?';
       return 'snap ' + new Date(rec.at).toISOString() + ' cpu ' + cpu + '% ' + (rec.alert ? 'alert' : 'ok') + ' — ' + file + '\n';
   }

   const withNewline = (text) => (text.endsWith('\n') ? text : text + '\n');
   const failure = (e) => 'error: ' + (e && e.message || e) + '\n';

   // No snapshot in range: say so, print watch status as it is, and add the
   // install command only when status says the watchdog is not installed — an
   // installed but stale one is not told to reinstall.
   function emptyReport(d, dir, since) {
       const status = withNewline(d.watch('status', { dir }).text);
       let text = 'no snapshots in the last ' + since + '\n' + status;
       if (status.split('\n')[0] === NOT_INSTALLED) text += 'install: ' + d.installHint(platform()) + '\n';
       return text;
   }

   // deps: the outputs, the snapshot dir and the four module calls above, any of
   // them replaced by a test.
   async function main(argv, deps) {
       const d = Object.assign({
           out: (s) => process.stdout.write(s),
           err: (s) => process.stderr.write(s),
           dir: null,
       }, REAL, deps);
       const dir = d.dir || localDir('stall');
       const { values, positionals } = parseArgsOrExit('stall', argv, OPTIONS);
       const repo = path.resolve(values.repo || process.cwd());
       const [cmd, action] = positionals;
       if (cmd === 'snap') {
           let got;
           try { got = await d.snap({ dir, repo }); } catch (e) { d.err(failure(e)); return 1; }
           d.out(snapLine(got.rec, got.file));
           return 0;
       }
       if (cmd === 'report') {
           const since = values.since === undefined ? DEFAULT_SINCE : String(values.since).trim();
           const span = sinceMs(since);
           if (span === null) {
               d.err('stall: --since is <n>m, <n>h or <n>d, such as 2h\n');
               return 2;
           }
           let r;
           try { r = d.report({ dir, sinceMs: span }); } catch (e) { d.err(failure(e)); return 1; }
           d.out(r.empty ? emptyReport(d, dir, since) : r.file + '\n');
           return 0;
       }
       if (cmd === 'watch' && ACTIONS.includes(action)) {
           const w = d.watch(action, { dryRun: values['dry-run'] === true, repo, dir });
           d.out(withNewline(w.text));
           return w.code;
       }
       d.err(USAGE);
       return 2;
   }

   if (require.main === module) main(process.argv.slice(2)).then((code) => { process.exitCode = code; });

   module.exports = { main };
   ```

4. Run it and watch it pass.

   ```
   node --test tests/stall-cli.test.js
   ```

   預期：十個測試全綠。若 `end to end: report with no snapshot` 超過 10 秒，把它的名稱改成以 ` @slow` 結尾再跑一次。

5. Commit.

   ```
   git add scripts/stall.js tests/stall-cli.test.js
   git commit -m "feat: scripts/stall.js — snap, report and watch on one command line"
   ```

## Task 2: `/fankeel-stall` skill、清單與上限、land 的 **Processes.** 段

**Files:**
- Modify: `skills/fankeel-stall/SKILL.md` — 新檔：模型可叫的卡頓查證步驟
- Modify: `skills/fankeel-land/SKILL.md:420-423` — **Processes.** 段補上 `tune.js serve` 那一類與只帶外掛路徑的 `left` 行
- Read: `skills/fankeel-phone/SKILL.md` — frontmatter 與 `<plugin>` 那一句的範本
- Read: `scripts/stall.js` — skill 點名的旗標必須在它的 `OPTIONS` 裡
- Read: `scripts/land.js` — D 組的 `closed`／`left` 新行，段落照它的實際輸出寫
- Read: `scripts/input-check.js` — `--skills` 量位元組
- Test: `tests/stall-skill.test.js`
- Test: `tests/inventory.test.js` — `SKILLS`（第 13-30 行）加 `'fankeel-stall'`
- Test: `tests/skill-size.test.js` — `CAPS`（第 17-34 行）加 `fankeel-stall` 的上限、調高 `fankeel-land`

**Interfaces:**
- Consumes: Task 1 的 `stall.js` 指令列（`watch status` 的第一行 `watch: not installed`、`stale: no snapshot for <n>m`；`snap`；`report --since 2h` 印報告路徑）；D 組 land 的新行：`land.js clean` 關掉指令列帶本任務 build 目錄又符合 `/tune\.js"?\s+serve\b/` 的 node 程序，印 `closed <pid> <cmd>`；只帶外掛根目錄的 node 程序印 `left <pid> <age> <cmd>`，station 加 ` (shared station)`。
- Produces: skill `fankeel-stall`（`/fankeel-stall`，沒有 `disable-model-invocation`）。

**Dispatch:** implementer, opus, high — architectural class: its floor is opus at high effort; the skill is a routing surface read on every request, and its wording has to keep the model from acting on a suggestion the user has not answered.

1. Write the failing test.

   In `tests/stall-skill.test.js`, the whole file:

   ```js
   'use strict';
   // skills/fankeel-stall/SKILL.md (docs/90-agent/plans/2026-11-15-stall-watch-design.md §6):
   // the model can reach it — Remote Control may deliver /fankeel-stall as plain
   // text — and it proposes rather than acts. Also the land skill's
   // **Processes.** paragraph naming what land.js clean now closes and lists (§7).
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');

   const ROOT = path.join(__dirname, '..');
   const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
   const SKILL = read('skills/fankeel-stall/SKILL.md');
   const FRONT = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(SKILL);
   const BODY = FRONT ? SKILL.slice(FRONT[0].length).replace(/\s+/g, ' ') : '';

   test('fankeel-stall has frontmatter and no disable-model-invocation', () => {
       assert.ok(FRONT, 'no frontmatter');
       assert.doesNotMatch(SKILL, /disable-model-invocation/);
       assert.match(FRONT[1], /^name: fankeel-stall$/m);
       assert.match(FRONT[1], /^status: current$/m);
       assert.match(FRONT[1], /^last_verified: 2026-11-15$/m);
       assert.match(FRONT[1], /^source_of_truth: scripts\/stall\.js/m);
   });

   test('its description routes /fankeel-stall and the spoken asks', () => {
       const description = /^description: (.*)$/m.exec(FRONT[1])[1];
       for (const phrase of ['/fankeel-stall', '幫我查卡頓', '電腦好卡', 'Use for']) {
           assert.ok(description.includes(phrase), 'description lacks ' + phrase);
       }
   });

   test('the steps run in order: watch status, snap, report, one sonnet reader, SendUserFile', () => {
       const order = [
           'scripts/stall.js watch status',
           'scripts/stall.js snap',
           'scripts/stall.js report --since 2h',
           '`fankeel:fankeel-reader` with `model: "sonnet"`',
           '`SendUserFile`',
       ];
       let at = -1;
       for (const step of order) {
           const i = BODY.indexOf(step);
           assert.ok(i > at, step + ' is missing or out of order');
           at = i;
       }
       assert.equal(BODY.split('fankeel:fankeel-reader').length - 1, 1, 'one reader, named once');
   });

   test('a missing or stale watchdog is the first line of the answer, with the install command', () => {
       assert.match(BODY, /`watch: not installed`, or a line starts `stale:`, the first line of your answer says so/);
       assert.match(BODY, /`node <plugin>\/scripts\/stall\.js watch install`/);
   });

   test('nothing is ended, paused or changed without the user\'s yes, and one at a time', () => {
       assert.match(BODY, /happens only after the user says yes to that one action in this conversation, and one at a time/);
       assert.match(BODY, /A suggestion the user has not answered stays a suggestion\./);
   });

   test('the land skill names the tune.js serve kind and the plugin-only left line', () => {
       const para = /\*\*Processes\.\*\*[\s\S]*?\n\n/.exec(read('skills/fankeel-land/SKILL.md'))[0].replace(/\s+/g, ' ');
       assert.match(para, /and every `tune\.js serve` naming its build directory, `closed <pid> <command>` each/);
       assert.match(para, /naming the repository or only the plugin as `left <pid> <age> <command>`/);
       assert.match(para, /\(`\(shared station\)` on a station\)/);
   });
   ```

2. Run it and watch it fail.

   ```
   node --test tests/stall-skill.test.js
   ```

   預期：`ENOENT ... skills/fankeel-stall/SKILL.md`，整個檔紅。

3. Write the skill.

   In `skills/fankeel-stall/SKILL.md`, the whole file (about 2,148 B as written here):

   ```md
   ---
   name: fankeel-stall
   description: Find what is making this computer stall — take a snapshot now, compare it with the watchdog's last two hours, name the three likeliest culprits and send the report to the phone. Use for /fankeel-stall, "幫我查卡頓", "電腦好卡", or when the user says the machine, the terminal or Remote Control has gone slow.
   version: 0.225.0
   status: current
   last_verified: 2026-11-15
   source_of_truth: scripts/stall.js, lib/stall.js, lib/stall-watch.js, lib/stall-report.js
   ---

   # fankeel-stall

   `<plugin>` is two directories up from this file. This skill proposes; it
   changes nothing on the machine by itself.

   1. Run `node <plugin>/scripts/stall.js watch status`. When its first line is
      `watch: not installed`, or a line starts `stale:`, the first line of your
      answer says so and gives the command that installs it for this platform,
      `node <plugin>/scripts/stall.js watch install` — no administrator needed.
      Without the watchdog there is no calm baseline, so the report compares
      less.
   2. Run `node <plugin>/scripts/stall.js snap` — one snapshot of this moment —
      then `node <plugin>/scripts/stall.js report --since 2h`, which prints the
      report's path.
   3. Dispatch one `fankeel:fankeel-reader` with `model: "sonnet"`. Its prompt:
      the report's path, the `<YYYY-MM-DD>.jsonl` snapshot files beside it, and
      the question *which three processes or causes most likely made this
      machine stall, each with the report or snapshot line that shows it*. It
      returns three culprits, one evidence line each.
   4. Send the report file with `SendUserFile`; where that tool is not offered,
      give its path instead. In the chat write only the watchdog line from
      step 1 when there is one, the three culprits, one line each, and the
      report's 建議.
   5. Ending a process, pausing a sync or changing a setting happens only after
      the user says yes to that one action in this conversation, and one at a
      time: name the process or setting and what it will affect, wait for the
      yes, do it, then run `snap` again and give its line. A suggestion the user
      has not answered stays a suggestion.
   ```

4. Write the land paragraph.

   In `skills/fankeel-land/SKILL.md`, replace lines 420-423 — from `**Processes.** After` through `(`(shared station)` on a station) without closing them: they may be another` — with:

   ```md
   **Processes.** After `task.js land`, `land.js clean` first refiles changed closing records, then closes every node process whose command
   line names this task's worktree or scratch directory, and every `tune.js serve`
   naming its build directory, `closed <pid> <command>` each, and lists the others
   naming the repository or only the plugin as `left <pid> <age> <command>`
   (`(shared station)` on a station) without closing them: they may be another
   ```

   第 424 行起（`session's. \`left … (could not close)\` is a kill that failed; ...`）不動。動手前先跑一次 `node scripts/land.js clean` 的測試輸出或讀 `scripts/land.js` 的 `procLines`，確認 D 組印的字和這段一致；不一致就照程式改這段，並同步改上面測試的兩個 regex。

5. Add the skill to the inventory.

   In `tests/inventory.test.js`, in `SKILLS`, between `'fankeel-retro-all',` and `'fankeel-station',` (`'fankeel-stall'` sorts before `'fankeel-station'`: `l` < `t`), add:

   ```js
       'fankeel-stall',
   ```

6. Set the two caps.

   In `tests/skill-size.test.js`, replace the `'fankeel-land': 28000,` line with:

   ```js
       'fankeel-land': 28100,// raised by the base-red paragraph (land-14), then the background full suite (neighbour-wait, 2026-11-10), then the land.archivePlan cited sentence (11-10), then the **Processes.** paragraph for land.js clean (11-11 land-close-residue) and its printed lines (audit), then the worktree land order (11-13 todo-patrol-three), then the TODO title format line (11-13 todo-gap), then the tune.js serve kind and the plugin-only left line in **Processes.** (11-15 stall-watch)
   ```

   In `tests/skill-size.test.js`, after the `'fankeel-station': 1600,` line, add:

   ```js
       'fankeel-stall': 2200, // new skill, measured about 2148 B (11-15 stall-watch)
   ```

7. Run it and watch it pass.

   ```
   node scripts/input-check.js --skills
   node --test tests/inventory.test.js tests/skill-size.test.js tests/stall-skill.test.js
   node F:/ymlab/fankeel-dist/scripts/skills-check.js --root F:/ymlab/fankeel/.fankeel/worktrees/c4ec5cd5
   ```

   預期：`input-check` 列出 `skills/fankeel-stall/SKILL.md` 約 2,148 B、`skills/fankeel-land/SKILL.md` 約 28,070 B；三個測試檔全綠；`skills-check` 結束碼 0，沒有 `missing-script` 或 `unknown-flag`。若量到的大小超過上限，把上限改成量到的數字往上取到 100 的倍數；量到的數字和註解不同時，把註解裡的位元組數改成量到的。

8. Commit.

   ```
   git add skills/fankeel-stall/SKILL.md skills/fankeel-land/SKILL.md tests/inventory.test.js tests/skill-size.test.js tests/stall-skill.test.js
   git commit -m "feat: /fankeel-stall skill; land Processes names tune.js serve and the plugin-only left line"
   ```

## Task 3: 說明頁 `docs/01-guide/stall.md` 與索引列

**Files:**
- Modify: `docs/01-guide/stall.md` — 新檔：三個平台怎麼裝看門狗、怎麼從手機叫 `/fankeel-stall`、報告怎麼讀
- Modify: `docs/README.md:17-27` — 01-guide 表加一列
- Read: `docs/01-guide/tailscale-setup.md` — 01-guide 頁的 frontmatter 與語氣範本
- Read: `lib/plain.js` — 一句最寬 160 欄、不可有裸代號
- Read: `lib/stall-report.js` — C 組報告的實際段落標題與順序
- Read: `docs/90-agent/plans/2026-11-15-stall-watch-index.md` — `stall.js` 指令列與 `watch` 輸出行的精確字樣

**Interfaces:**
- Consumes: 索引 `## 共用介面` 的「`stall.js` 指令列」與「`watch` 的輸出行」（Task 1 實作）；skill `fankeel-stall`（Task 2）。
- Produces: none

**Dispatch:** in-session — the build stage sends this page to fankeel:fankeel-writer (the rule for docs/01-guide/), not to an implementer; the writer also adds the docs/README.md row.

1. Write the page.

   In `docs/01-guide/stall.md`, the whole file:

   ````md
   ---
   status: current
   last_verified: 2026-11-15
   source_of_truth: scripts/stall.js, lib/stall.js, lib/stall-watch.js, lib/stall-report.js, skills/fankeel-stall/SKILL.md
   ---

   # 電腦卡頓時查原因：看門狗與 /fankeel-stall

   這一頁講三件事：怎麼裝看門狗、怎麼從手機叫 `/fankeel-stall`、報告怎麼讀。

   看門狗是一個排程，每 10 分鐘替這台電腦拍一張輕量快照。快照記下全機 CPU、記憶體、最吃 CPU 的程序、fankeel 自己留下的程序，還有 git 與網路的延遲。快照只留 48 小時，放在 Claude 設定目錄的 `fankeel/stall/` 底下。卡頓的時候，`/fankeel-stall` 拿當下那張和平靜時的快照比，找出多出來的東西。

   它只提議，不動手。要結束哪個程序、改哪個設定，都要你在對話裡說好，而且一次一件。

   ## 安裝看門狗

   三個平台都裝在你自己的使用者底下，不需要管理員，也不需要 Claude 開著。fankeel 不會自動幫你裝，要你自己下指令。下面的 `<plugin>` 是 fankeel 外掛的資料夾；`/fankeel-stall` 發現沒裝時，會印出填好路徑的完整指令。

   裝之前可以先加 `--dry-run` 看它要做什麼。這樣只印出要執行的指令和要寫的檔案，不動系統：

   ```
   node <plugin>/scripts/stall.js watch install --dry-run
   ```

   裝好之後隨時可以看狀態：

   ```
   node <plugin>/scripts/stall.js watch status
   ```

   第一行寫有沒有裝、用哪個排程器，第二行是最後一張快照的時間。超過 30 分鐘沒有新快照，會多一行 `stale:`，表示排程停了。

   ### Windows

   ```
   node <plugin>/scripts/stall.js watch install
   ```

   它在「工作排程器」建一個叫 `fankeel-stall` 的工作。這個工作每 10 分鐘跑一次，用你的帳號、在你登入時執行，不會跳出視窗。

   ### macOS

   ```
   node <plugin>/scripts/stall.js watch install
   ```

   它寫一個 `~/Library/LaunchAgents/dev.fankeel.stall.plist`，每 600 秒跑一次，再用 `launchctl` 載入。這台開發機是 Windows，所以 macOS 的內容只用 `--dry-run` 核對過，沒有實機裝過。

   ### Linux

   ```
   node <plugin>/scripts/stall.js watch install
   ```

   有 systemd 的機器，它寫 `~/.config/systemd/user/` 底下的 `fankeel-stall.service` 和 `fankeel-stall.timer`，再用 `systemctl --user` 啟用。沒有 systemd 的機器，它改在你的 crontab 加一行，每 10 分鐘跑一次。這兩種也只用 `--dry-run` 核對過。

   ### 移除

   ```
   node <plugin>/scripts/stall.js watch uninstall
   ```

   它移除排程和排程檔。已經拍好的快照會留著，48 小時後自然清掉。

   ## 從手機叫 /fankeel-stall

   1. 在電腦的 Claude Code 打開 Remote Control，讓手機的 Claude app 接上這個 session。
   2. 電腦卡的時候，在手機上打 `/fankeel-stall`。直接打「幫我查卡頓」或「電腦好卡」也可以。
   3. 它先拍一張當下的快照，再讀最近 2 小時的快照，寫成一份報告。
   4. 報告檔會傳到手機。聊天裡只寫三個最可能的元凶，各一行，加上建議。

   手機打的 `/fankeel-stall` 會被當成指令還是一般文字，官方文件沒有寫。這個 skill 兩種都接得到，所以兩種打法都可以。

   看門狗沒裝或停了的時候，回答的第一行就會說，並附上安裝指令。這時報告只有當下那一張可以看，比較不出平靜時的樣子。

   不用手機也可以在終端機自己跑：

   ```
   node <plugin>/scripts/stall.js snap
   node <plugin>/scripts/stall.js report --since 2h
   ```

   `--since` 接分鐘、小時或天，例如 `90m`、`2h`、`1d`；不寫就是 2 小時。

   ## 報告怎麼讀

   報告是一個 Markdown 檔，和快照放在同一個資料夾，檔名是 `report-` 加上時間。它拿卡頓時標成警示的快照，和最近 24 小時裡最平靜的一張比。一張快照在 CPU 達 85%、git 超過 30 秒沒回應、或網路延遲超過 2 秒時，會標成警示。

   報告由上往下依序是：

   1. **報告頭**：卡頓當下的全機 CPU 和記憶體。這兩個數字就是那張快照記下的值。
   2. **多出來的程序**：CPU 比平靜時多最多的程序排最前面，附上程序編號和指令列。
   3. **fankeel 留下的東西**：監控站、`tune.js serve`、測試用的伺服器這些 fankeel 程序，數量比平靜時多的會列出來。沒收掉的暫存 worktree 也算在這裡。
   4. **git**：當下跑 `git status` 有沒有超過 30 秒。
   5. **網路**：連到外面要多少毫秒。
   6. **遠端桌面**：Chrome 遠端桌面是不是走中繼（relay）。走中繼時畫面會比直連慢。
   7. **建議**：每一條寫清楚要動哪個程序或設定，動了會有什麼影響。

   建議不會自己執行。你要哪一條，在對話裡說好，它一次只做一條，做完再拍一張快照給你看結果。
   ````

   寫之前先讀 `lib/stall-report.js` 印出的段落標題；報告的實際段落順序或名稱和頁面「報告怎麼讀」一節那張編號清單不同時，照程式改清單。

2. Add the index row.

   In `docs/README.md`, after the troubleshooting.md row (line 27), add:

   ```md
   | 電腦卡頓時怎麼查：三個平台怎麼裝看門狗、從手機叫 `/fankeel-stall`、報告怎麼讀 | [stall.md](01-guide/stall.md) |
   ```

3. Run the check and watch it pass.

   ```
   node F:/ymlab/fankeel-dist/scripts/docs-check.js --root F:/ymlab/fankeel/.fankeel/worktrees/c4ec5cd5
   ```

   預期：沒有任何一行點名 `docs/01-guide/stall.md` 或 `docs/README.md`（`long-sentence`、`bare-code`、`gone` 都沒有），結束碼 0。

4. Commit.

   ```
   git add docs/01-guide/stall.md docs/README.md
   git commit -m "docs: 01-guide/stall.md — install the watchdog, call /fankeel-stall, read the report"
   ```

## Coverage

| promise | task |
|---|---|
| 不加 `disable-model-invocation`：Remote Control 從手機打的 `/fankeel-stall` 可能以純文字送到模型 | Task 2 |
| 步驟：先跑 `stall.js snap` 拍當下一張，再跑 `stall.js report --since 2h`；派一個 `fankeel:fankeel-reader`（sonnet） | Task 2 |
| 看門狗沒裝或 `stale` 時，第一行就說出來，並附上該平台的安裝指令。 | Task 2 |
| 任何結束程序、暫停同步、改設定的動作，都要使用者在對話裡明確說好才做，而且一次一個。 | Task 2 |
| `docs/01-guide/stall.md`：給人看的頁面，寫怎麼裝看門狗（三個平台各一段）、怎麼從手機叫 `/fankeel-stall`、報告怎麼讀。 | Task 3 |
| `skills/fankeel-land/SKILL.md` 的 **Processes.** 段補上 `tune.js serve` 那一類。 | Task 2 |
| `skills-check.js` 通過，`fankeel-stall` 沒有 `disable-model-invocation`。 | Task 2 |
| 輸出寫成 `localDir('stall')/report-<time>.md` 並印出路徑；沒有任何快照時印出 `watch status` 的結果與安裝指令。 | Task 1（檔案由 C 組的 `report()` 寫，指令列印路徑；安裝指令只在沒裝時印） |
| `--dry-run` 只印出要執行的指令與要寫的檔案內容，不動系統；測試用它驗三個平台。 | Task 1（端到端經過指令列；乾跑本身是 B 組） |
