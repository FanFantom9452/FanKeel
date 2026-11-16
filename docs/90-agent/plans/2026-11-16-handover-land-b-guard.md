---
status: design-intent
last_verified: 2026-11-16
---

# 交棒任務在 profile 下自己走完 land — B guard Implementation Plan

**Goal:** guard 的硬停判斷照 profile 的 `land.integration: merge`，在 land 放行 `land.js merge`、`git merge main` 與本 session 自己的 `land.js clean`，並護住這兩個 profile 鍵、修好 `task.js stuck` 被自己擋、讓交棒的 deny 說出哪一層擋、什麼能解除。
**Architecture:** `lib/guard.js` 新增 `landAllows(kind, data, extra)`，接在 `preanswerHit` 的 allow 清單（:932）；`preanswerHit`、`preanswerStop`、`stopReason` 共用一個 `extra = { values, sessionId }`，由 `hooks/guard.js:186-190` 在同一段 try 裡讀 profile 後傳進來。`NOTE_VERBS.task` 加 `stuck`，`PROFILE_KEY` 多認 `land.integration`／`land.push`，`stopReason` 的交棒分支在原句與 `STUCK_EXIT` 之間插一句「哪一層擋、什麼解除」。
**Tech Stack:** Node.js `>=22.13`（package.json `engines`），`node:test` + `node:assert/strict`，無任何 npm 依賴。
**Spec:** [../../../.fankeel/build/task-20261116T080406/design.md](../../../.fankeel/build/task-20261116T080406/design.md)
**Planned at:** 5f8b4397f

索引：[2026-11-16-handover-land-index.md](2026-11-16-handover-land-index.md)，本組是 `B guard`，等 A 組做完再動（build order）。

## Global Constraints

- 來源：`node F:/ymlab/fankeel-dist/scripts/map.js` 印 `2695 markdown files, 6 planned, not built, 632 retired, 832 undeclared`，map 是 HEAD `182031326` 的快照；本計畫的行號全部在 `5f8b4397f` 讀過。專案根沒有 CLAUDE.md，慣例取自 `CONTRIBUTING.md` 與既有程式。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 reach 進 `scripts/` 或 `hooks/`（`CONTRIBUTING.md:20`）。
- 每個匯出名都要有 importer；只被測試匯入也算（`CONTRIBUTING.md:24`、`tests/source.test.js:141`）。本組新匯出 `landAllows`、`stopReason`、`PROFILE_KEY`，各由本組的測試 `require`。
- 不加依賴、不在 `hooks/` 加新檔（`CONTRIBUTING.md:41`）。
- 4 格空白縮排、`'use strict';`、單引號、分號，照 `lib/guard.js` 現狀。
- 測試指令：`package.json` 的 `"test": "node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js"`；implementer 只跑自己的測試檔：`node --test --require ./tests/subprocess-timeout.js tests/<file>.test.js`，不跑全套。
- 暫存目錄只用 `require('./tmp.js')`（`tests/guard-preanswer.test.js:13`、`tests/guard-split.test.js:274`）。
- `awayInForce(data)`（`lib/guard.js:971`）行為不得改：A 組呼叫它（索引 `## 共用介面` 第一列）。
- `STUCK_EXIT`（`lib/guard.js:946-947`）一字不改：`tests/guard-preanswer.test.js:238-260` 逐字釘住，交棒與離開的理由都必須以 `'in your handoff. ' + STUCK_SENTENCE` 結尾（:245、:248）。
- `HANDOVER_PREFIX`、`QUEUE_PREFIX`、`STOP_PREFIX` 不改（`tests/guard-preanswer.test.js:143`、`tests/guard-split.test.js:291`）。
- 介面形狀照索引 `## 共用介面` 逐字：`landAllows(kind, data, extra)`，`extra = { values: object|null, sessionId: string|null }`，回 `RegExp[]`；delete 那條是 `^node\s+\S*land\.js\s+clean\s+--session\s+<跳脫後的 sessionId>\s*$`。
- Commit 訊息照 `git log`：`feat: …`／`fix: …`／`test: …`，結尾 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。升版不在本組（索引最後一行）。

## Risks

- hook 測試的 profile 可能讀到這台機器的 profile：`profileFor`（`lib/profile.js:623-626`）讀 `mine.configDir || configDirOf()` 的機器檔，若機器檔寫了 `land.integration`，「沒設」的對照會變綠以外的結果 — Task 1、Task 2 的 hook 測試 — 每個夾具的紀錄都帶 `configDir: tmp('fankeel-cfg-')`（`tests/guard-preanswer.test.js:28` 的 `seed` 已經這樣做；Task 2 的夾具照抄）。
- `hooks/guard.js:186` 今天只在沒有凍結的 `preanswer.rules` 時才讀 profile；改成一律讀時，profile 讀失敗不可連帶丟掉凍結的 rules — Task 1 — Step 3 把凍結的 rules 先取出、profile 讀取另包一層 try，Step 4 跑既有的 `tests/guard-rules-snapshot.test.js` 確認。
- `git merge main` 的放行樣式寫太寬會放過 `git merge fk/…` 或 `git merge main other` — Task 1 — 測試先釘 `git merge fk/abc12345`、`git merge main fk/abc12345`、`git merge -m "x" main`、`gh pr merge 12` 仍是 `'merge'`。
- 交棒 deny 插入新句子時打破 `endsWith(... STUCK_SENTENCE)` — Task 2 — 新句子插在 `written before land's gate.` 與 `Skip this step` 之間，Step 2 先跑 `tests/guard-preanswer.test.js` 的 :241、:256 兩條確認仍綠。
- `NOTE_VERBS.task` 加 `stuck` 會不會讓引號外的指令也被遮 — Task 2 — `noteLine`（`lib/guard.js:395-401`）以 `&&` 切段且引號內有 `$(` 時不算 note；測試釘 `stuck x && git merge fk/abc12345` 與 `stuck "$(git merge …)"` 仍是 `'merge'`。

## Task 1: `landAllows` 與 `extra` 參數：profile 放行 land 的合併與自己的清理

**Files:**
- Modify: `lib/guard.js` — 新增 `escapeRe`、`LAND_MERGE`、`GIT_MERGE_MAIN`、`landAllows`；`preanswerHit`（:914-935）多收 `extra` 並在 :932 接上 `landAllows`；`preanswerStop`（:937-940）與 `stopReason`（:950）多收 `extra`；匯出 `landAllows`、`stopReason`
- Modify: `hooks/guard.js` — :180-190 留下 profile `values`，組 `extra = { values, sessionId: payload.session_id }` 傳給 `preanswerHit`、`preanswerStop`
- Read: `lib/profile.js` — Step 3 的 hook 程式呼叫 `profileFor(root, mine)`（:623），回 `{ values, sources, unreadable }`，取 `.values`
- Read: `lib/registry.js` — Step 3 的 hook 程式呼叫 `preanswerOf(mine)`、`preanswerRules(mine)`；Step 1 的 hook 測試呼叫 `stoppedOf(record)`
- Read: `tests/guard-rules-snapshot.test.js` — Step 4 跑它（凍結 rules 的既有測試），本任務不改
- Test: `tests/guard-preanswer.test.js`

**Interfaces:**
- Consumes: `awayInForce(data) → boolean`（`lib/guard.js:971`，不改）；`worktreeOf(data) → { path, branch } | null`（`lib/guard.js:212`）
- Produces: `landAllows(kind: 'merge'|'delete'|string, data: object, extra: { values: object|null, sessionId: string|null } | undefined) → RegExp[]`；`preanswerHit(data, command, cwd, rules, extra) → string|null`；`preanswerStop(data, command, cwd, rules, extra) → string|null`；`stopReason(data, hit, extra) → string`（本任務只把 `extra` 接進來，文字由 Task 2 改）

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:494)

1. **Write the failing test.** 在 `tests/guard-preanswer.test.js` 檔尾（:261 之後）加下面這段。它沿用檔內的 `MINE`、`PRE`、`HANDED`、`seed`、`shell`、`registry`：

   In `tests/guard-preanswer.test.js`, append after the last test (:256-261):

   ```js
   // docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §2, §5 1, §6 and
   // 2026-11-16-handover-cleanup-lookback.md §3 改動 1, §4: after the handover, the profile's
   // land.integration `merge` lets land's own merge and this session's own land.js clean
   // through at land; every other merge and deletion stays queued.
   const { landAllows } = require('../lib/guard.js');
   const OTHER = 'bbbbbbbb-0000-4000-8000-000000000002';
   const LAND = {
       stage: 'land', handoverAt: HANDED, preanswer: PRE.preanswer,
       worktree: { path: '.fankeel/worktrees/aaaaaaaa', branch: 'fk/aaaaaaaa' },
       land: { integration: 'merge', at: 1 },
   };
   const MERGE = { values: { 'land.integration': 'merge', 'land.push': false }, sessionId: MINE };
   const at = (over) => Object.assign({}, LAND, over);
   const OWN_CLEAN = 'node /p/scripts/land.js clean --session ' + MINE;
   const LAND_MERGE_CMD = 'node /p/scripts/land.js merge --session ' + MINE;

   test('landAllows answers merge and delete only at land under land.integration merge', () => {
       assert.equal(landAllows('merge', LAND, MERGE).length, 2);
       assert.equal(landAllows('delete', LAND, MERGE).length, 1);
       assert.ok(landAllows('delete', LAND, MERGE)[0].test(OWN_CLEAN));
       assert.deepEqual(landAllows('push', LAND, MERGE), []);
       assert.deepEqual(landAllows('launch', LAND, MERGE), []);
       assert.deepEqual(landAllows('merge', LAND, undefined), []);
       assert.deepEqual(landAllows('merge', LAND, { values: null, sessionId: MINE }), []);
       for (const v of ['pr', 'keep', undefined]) {
           assert.deepEqual(landAllows('merge', LAND, { values: { 'land.integration': v }, sessionId: MINE }), [], String(v));
           assert.deepEqual(landAllows('delete', LAND, { values: { 'land.integration': v }, sessionId: MINE }), [], String(v));
       }
       assert.deepEqual(landAllows('merge', at({ stage: 'build' }), MERGE), []);
       assert.deepEqual(landAllows('delete', LAND, { values: MERGE.values, sessionId: null }), []);
       assert.deepEqual(landAllows('delete', at({ handoverAt: undefined }), MERGE), []);
       assert.deepEqual(landAllows('delete', at({ land: undefined }), MERGE), []);
       assert.deepEqual(landAllows('delete', at({ worktree: undefined }), MERGE), []);
   });

   test('after the handover at land, land.integration merge lets land.js merge and git merge main through', () => {
       for (const c of [LAND_MERGE_CMD, 'node F:/ymlab/fankeel-dist/scripts/land.js merge --session x',
           'git merge main --no-edit', 'git merge --no-edit main', 'git merge master',
           'git -C .fankeel/worktrees/aaaaaaaa merge main --no-edit']) {
           assert.equal(preanswerHit(LAND, c, undefined, null, MERGE), null, c);
       }
   });

   test('the merge stays queued off land, without merge in the profile, and for any other merge', () => {
       for (const v of ['pr', 'keep', undefined]) {
           const extra = { values: { 'land.integration': v }, sessionId: MINE };
           assert.equal(preanswerHit(LAND, LAND_MERGE_CMD, undefined, null, extra), 'merge', String(v));
           assert.equal(preanswerHit(LAND, 'git merge main --no-edit', undefined, null, extra), 'merge', String(v));
       }
       assert.equal(preanswerHit(at({ stage: 'build' }), LAND_MERGE_CMD, undefined, null, MERGE), 'merge');
       assert.equal(preanswerHit(LAND, LAND_MERGE_CMD), 'merge');
       for (const c of ['git merge fk/abc12345', 'gh pr merge 12', 'git merge main fk/abc12345', 'git merge -m "x" main',
           'node /p/scripts/land.js merge --session x && git merge other']) {
           assert.equal(preanswerHit(LAND, c, undefined, null, MERGE), 'merge', c);
       }
       assert.equal(preanswerHit(LAND, LAND_MERGE_CMD + ' && git push origin main', undefined, null, MERGE), 'push');
       for (const p of [false, true]) {
           const extra = { values: { 'land.integration': 'merge', 'land.push': p }, sessionId: MINE };
           assert.equal(preanswerHit(LAND, 'git push origin main', undefined, null, extra), 'push', String(p));
       }
       assert.equal(preanswerHit(LAND, LAND_MERGE_CMD, undefined, ['stop merge land\\.js'], MERGE), 'merge');
   });

   test('after the handover at land, this session\'s own land.js clean runs and no other deletion does', () => {
       assert.equal(preanswerHit(LAND, OWN_CLEAN, undefined, null, MERGE), null);
       assert.equal(preanswerHit(LAND, 'node F:/ymlab/fankeel-dist/scripts/land.js clean --session ' + MINE + '  ', undefined, null, MERGE), null);
       assert.equal(preanswerHit(at({ handoverAt: undefined, leavingAt: 1 }), OWN_CLEAN, undefined, null, MERGE), null);
       const still = [
           [LAND, 'node /p/scripts/land.js clean --session ' + OTHER, MERGE],
           [LAND, 'node /p/scripts/land.js clean --session ' + MINE.slice(0, 8), MERGE],
           [LAND, OWN_CLEAN, { values: { 'land.integration': 'pr' }, sessionId: MINE }],
           [LAND, OWN_CLEAN, { values: { 'land.integration': 'keep' }, sessionId: MINE }],
           [LAND, OWN_CLEAN, { values: {}, sessionId: MINE }],
           [LAND, OWN_CLEAN, undefined],
           [at({ land: undefined }), OWN_CLEAN, MERGE],
           [at({ land: { integration: 'pr', at: 1 } }), OWN_CLEAN, MERGE],
           [at({ worktree: undefined }), OWN_CLEAN, MERGE],
           [at({ handoverAt: undefined }), OWN_CLEAN, MERGE],
           [at({ stage: 'verify' }), OWN_CLEAN, MERGE],
           [LAND, OWN_CLEAN + ' --root F:/x', MERGE],
           [LAND, OWN_CLEAN + ' && rm -rf x', MERGE],
           [LAND, 'git branch -d fk/aaaaaaaa', MERGE],
           [LAND, 'git worktree remove --force .fankeel/worktrees/aaaaaaaa', MERGE],
       ];
       for (const [data, c, extra] of still) {
           assert.equal(preanswerHit(data, c, undefined, null, extra), 'delete', c + ' ' + JSON.stringify(extra && extra.values) + ' ' + data.stage);
       }
       assert.equal(preanswerHit(LAND, OWN_CLEAN, undefined, ['stop delete land\\.js'], MERGE), 'delete');
       const listed = Object.assign({}, LAND, { preanswer: Object.assign({}, PRE.preanswer, { deletes: ['src/old.js'] }) });
       assert.equal(preanswerHit(listed, 'rm src/old.js', undefined, null, MERGE), null);
       assert.equal(preanswerHit(listed, 'rm src/other.js', undefined, null, MERGE), 'delete');
   });

   function landRoot(profile) {
       const root = seed(LAND);
       if (profile) fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify(profile));
       return root;
   }
   const landRecord = (root) => JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'sessions', MINE + '.json'), 'utf8'));

   test('through the hook, the profile lets land\'s merge and the own clean through after the handover', () => {
       const root = landRoot({ 'land.integration': 'merge', 'land.push': false });
       for (const c of [LAND_MERGE_CMD, 'git merge main --no-edit', OWN_CLEAN]) {
           const out = shell(root, c).hookSpecificOutput || {};
           assert.notEqual(out.permissionDecision, 'deny', c);
           assert.notEqual(out.permissionDecision, 'ask', c);
       }
       assert.equal(registry.stoppedOf(landRecord(root)).length, 0);
       assert.equal(shell(root, 'git push origin main').hookSpecificOutput.permissionDecision, 'deny');
       assert.equal(shell(root, 'git merge fk/abc12345').hookSpecificOutput.permissionDecision, 'deny');
       assert.equal(shell(root, 'node /p/scripts/land.js clean --session ' + OTHER).hookSpecificOutput.permissionDecision, 'deny');
       assert.equal(registry.stoppedOf(landRecord(root)).length, 3);
   });

   test('through the hook, with land.integration pr, keep or unset the merge and the clean stay queued', () => {
       for (const profile of [{ 'land.integration': 'pr' }, { 'land.integration': 'keep' }, null]) {
           const root = landRoot(profile);
           for (const c of [LAND_MERGE_CMD, 'git merge main --no-edit', OWN_CLEAN]) {
               assert.equal(shell(root, c).hookSpecificOutput.permissionDecision, 'deny', c + ' ' + JSON.stringify(profile));
           }
           assert.equal(registry.stoppedOf(landRecord(root)).slice(-1)[0].queued, true);
       }
   });

   test('a task with no pre-answer is left to the user\'s own rules whatever the profile says', () => {
       const root = seed({ stage: 'land', worktree: LAND.worktree, land: LAND.land });
       fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'land.integration': 'merge' }));
       for (const c of [LAND_MERGE_CMD, 'git merge fk/abc12345', OWN_CLEAN, 'git push origin main']) {
           assert.equal(shell(root, c).hookSpecificOutput, undefined, c);
       }
   });
   ```

2. **Run it and watch it fail.**

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/guard-preanswer.test.js
   ```

   期望：新增的測試失敗——`landAllows` 是 `undefined`（`TypeError: landAllows is not a function`），hook 測試裡 `land.js merge`、`git merge main --no-edit`、自己的 clean 都回 `deny`。舊測試照綠。

3. **Write the minimal implementation.**

   In `lib/guard.js`, insert right after `deleteAllows` ends (:907) and before the `// The hard-stop kind` comment (:909):

   ```js
   // docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §2 改動 1 and
   // 2026-11-16-handover-cleanup-lookback.md §3 改動 1: the profile answers the
   // land stops it has a key for (docs/03-decisions: the user's word > profile >
   // the handover's pre-answer > the hook's default). With land.integration
   // `merge` and the task at land, land.js merge (which takes the land lock and
   // aborts a conflict itself) and merging main into this branch run; a plain
   // `git merge <branch>` into main, `gh pr merge` and any chained command do not.
   // After the handover, the task's own `land.js clean --session <its id>` runs
   // too, once `task.js land` recorded a merge and the task has a worktree;
   // land.js clean proves the rest itself (A 組). `extra` is
   // `{ values: <profile values> | null, sessionId: <hook payload id> | null }`.
   const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
   const LAND_MERGE = /^node(?:\.exe)?\s+\S*land\.js\s+merge(?:\s+[\w.:\/\\=-]+)*\s*$/;
   const MERGE_FLAG = String.raw`(?:\s+--?[\w-]+(?:=[\w.\/-]+)?)*`;
   const GIT_MERGE_MAIN = new RegExp(String.raw`^git(?:\.exe)?(?:\s+-C\s+\S+)?\s+merge` + MERGE_FLAG
       + String.raw`\s+(?:main|master)` + MERGE_FLAG + String.raw`\s*$`);
   function landAllows(kind, data, extra) {
       const values = extra && extra.values;
       if (!values || values['land.integration'] !== 'merge' || !data || data.stage !== 'land') return [];
       if (kind === 'merge') return [LAND_MERGE, GIT_MERGE_MAIN];
       if (kind !== 'delete') return [];
       const id = extra.sessionId;
       if (typeof id !== 'string' || !id.trim() || !awayInForce(data)) return [];
       if (!data.land || data.land.integration !== 'merge' || worktreeOf(data) === null) return [];
       return [new RegExp(String.raw`^node\s+\S*land\.js\s+clean\s+--session\s+` + escapeRe(id.trim()) + String.raw`\s*$`)];
   }
   ```

   In `lib/guard.js`, replace the comment and `preanswerHit` through `preanswerStop` (:909-940) with:

   ```js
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
           // A listed path is relative to where the session runs; after a cd it names another file.
           // landAllows' clean names no path, so a cd does not take it away.
           const allows = s === 'delete'
               ? own.allow.delete.concat(DIRCHANGE.test(plain) ? [] : deleteAllows(data), landAllows('delete', data, extra))
               : own.allow[s].concat(s === 'merge' ? landAllows('merge', data, extra) : []);
           return !allowCovers(stop, text, allows);
       }) || null;
   }

   function preanswerStop(data, command, cwd, rules, extra) {
       const hit = preanswerHit(data, command, cwd, rules, extra);
       return hit ? stopReason(data, hit, extra) : null;
   }
   ```

   In `lib/guard.js`, change the `stopReason` signature line (:950) only — Task 2 reads `extra` there:

   ```js
   function stopReason(data, hit, extra) {
   ```

   In `lib/guard.js`, in the `module.exports` line (:1041), after `preanswerHit, preanswerStop, preanswerFileStop,` add the two names so that segment reads:

   ```js
   preanswerHit, preanswerStop, preanswerFileStop, landAllows, stopReason, awayInForce,
   ```

   In `hooks/guard.js`, replace :180-190 (from `let stop = null;` through the `stop = hit ? …` line) with:

   ```js
           let stop = null;
           let hit = null;
           let rules = null;
           let values = null;
           try {
               // Only a pre-answered task reads the profile here: the hook stays free for every other shell command.
               // Its own try: a profile that cannot be read leaves the built-in hard stops standing, and the
               // frozen preanswer.rules (registry.preanswerRules) stand whether or not it reads.
               if (registry.preanswerOf(mine)) {
                   const frozen = registry.preanswerRules(mine);
                   try { values = profileLib.profileFor(root, mine).values || null; } catch (e) { values = null; }
                   rules = frozen || (values && values['preanswer.rules']) || null;
               }
           } catch (e) { rules = null; values = null; }
           // docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §2: land.integration answers land's
           // merge; cleanup-lookback §3: the session id names whose land.js clean is this task's own.
           const extra = { values, sessionId: typeof payload.session_id === 'string' ? payload.session_id : null };
           try {
               hit = preanswerHit(mine, command, payload.cwd, rules, extra);
               stop = hit ? preanswerStop(mine, command, payload.cwd, rules, extra) : null;
   ```

   （:191 的 `} catch (e) { /* housekeeping … */ }` 與 :229 起的 deny／ask 判斷不動：放行後 `stop` 是 null，既不 deny 也不 ask。）

4. **Run it and watch it pass.**

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/guard-preanswer.test.js
   node --test --require ./tests/subprocess-timeout.js tests/guard-rules-snapshot.test.js
   ```

   兩個檔全綠。第二個是凍結 rules 的既有測試，證明 hook 改讀 profile 沒蓋掉凍結的那份。

5. **Commit.**

   ```sh
   git add lib/guard.js hooks/guard.js tests/guard-preanswer.test.js
   git commit -m "feat: guard lets land's merge and the own clean through under land.integration merge" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Task 2: `stuck` 走 `NOTE_VERBS`、`PROFILE_KEY` 護住 land 鍵、交棒 deny 說哪一層擋

**Files:**
- Modify: `lib/guard.js` — `NOTE_VERBS.task`（:380）加 `'stuck'`；`HARD_STOPS.rules.says`（:551）改寫；`PROFILE_KEY`（:560）多認 `land.integration`／`land.push`；`stopReason` 交棒分支（:956-959）插入 `stopLayer` 的一句；新增 `stopLayer`；匯出 `PROFILE_KEY`
- Read: `hooks/guard.js` — Task 1 已讓 `extra` 帶 profile `values` 進 `preanswerStop`，hook 測試靠它
- Read: `tests/guard-preanswer.test.js` — Step 2、Step 4 跑它當 `STUCK_SENTENCE` 基線；Task 1 寫它、本任務不改（兩任務本已經 `lib/guard.js` 串行）
- Read: `tests/guard-rules-edit.test.js` — Step 4 跑它（`rulesEdit` 的既有測試），本任務不改
- Test: `tests/guard-split.test.js`

**Interfaces:**
- Consumes: `preanswerHit(data, command, cwd, rules, extra) → string|null`、`preanswerStop(data, command, cwd, rules, extra) → string|null`、`stopReason(data, hit, extra) → string`（Task 1）
- Produces: `PROFILE_KEY: RegExp`，`/\b(?:preanswer\s*\.\s*["']*rules|land\s*\.\s*["']*(?:integration|push))\b/i`；交棒 deny 的新句子都以 `Stopped by the ` 開頭，除 `land.push` 是 false 的 push 外都含 `does not lift it`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:494)

1. **Write the failing test.** 檔內 :9 已匯入 `preanswerHit, preanswerStop, QUEUE_PREFIX, STOP_PREFIX`，:11 有 `PRE`、:13 有 `MAIN`，:271-275 有 `spawnSync`、`fs`、`path`、`tmp`、`HANDOVER_PREFIX`。

   In `tests/guard-split.test.js`, append after the last test (:277-294):

   ```js
   // docs/90-agent/judgements/2026-11-16-handover-profile-priority.md §4, §5 2-4:
   // the stuck line STUCK_EXIT teaches is a note; land.integration and land.push are
   // the rules stop's to guard; the handover deny names the layer and what lifts it.
   const { stopReason, PROFILE_KEY } = require('../lib/guard.js');
   const HANDED_AT = '2026-11-16T00:00:00.000Z';
   const HANDED_PRE = { handoverAt: HANDED_AT, preanswer: PRE.preanswer };
   const SID = 'aaaaaaaa-0000-4000-8000-000000000001';
   const LANDED = Object.assign({}, HANDED_PRE, {
       stage: 'land', worktree: { path: '.fankeel/worktrees/aaaaaaaa', branch: 'fk/aaaaaaaa' }, land: { integration: 'merge', at: 1 },
   });
   const STUCK_TAIL = 'in your handoff. If every remaining step needs this one, run `node <plugin>/scripts/task.js stuck "<this step>" '
       + '--run "<the command>" --session <id>` and end the turn.';

   test('task.js stuck carries a merge, a launch or a push in its quoted --run without hitting it', () => {
       for (const c of ['node scripts/task.js stuck "land: merge main" --run "cd wt && git merge main" --session x',
           'node F:/ymlab/fankeel-dist/scripts/task.js stuck "open the report" --run "Start-Process report.html" --session x',
           'node scripts/task.js stuck "push" --run "git push origin main" --session x']) {
           assert.equal(preanswerHit(HANDED_PRE, c, MAIN), null, c);
       }
       assert.equal(preanswerHit(HANDED_PRE, 'node scripts/task.js stuck x && git merge fk/abc12345', MAIN), 'merge');
       assert.equal(preanswerHit(HANDED_PRE, 'node scripts/task.js stuck "$(git merge fk/abc12345)" --session x', MAIN), 'merge');
       assert.equal(preanswerHit(HANDED_PRE, 'node scripts/task.js land "git merge main" --session x', MAIN), 'merge');
   });

   test('a pre-answered task changing land.integration or land.push is the rules stop', () => {
       assert.ok(PROFILE_KEY.test('preanswer.rules') && PROFILE_KEY.test('land.integration') && PROFILE_KEY.test('land.push'));
       assert.ok(!PROFILE_KEY.test('land.archivePlan'));
       for (const c of ['node scripts/task.js profile set land.integration merge', 'node scripts/task.js profile set land.push true',
           'node scripts/task.js profile unset land.integration', 'node scripts/task.js profile set preanswer.rules "allow merge x"']) {
           assert.equal(preanswerHit(HANDED_PRE, c, MAIN), 'rules', c);
           assert.equal(preanswerHit(PRE, c, MAIN), 'rules', c);
       }
       for (const c of ['node scripts/task.js profile show', 'node scripts/task.js profile set land.archivePlan true',
           'git commit -m "profile set land.push"']) {
           assert.equal(preanswerHit(HANDED_PRE, c, MAIN), null, c);
       }
       const why = preanswerStop(HANDED_PRE, 'node scripts/task.js profile set land.integration merge', MAIN);
       assert.ok(why.startsWith(HANDOVER_PREFIX), why);
       assert.match(why, /land\.integration/);
   });

   test('after the handover the deny names the layer that stopped it and what lifts it', () => {
       const why = (data, c, values) => preanswerStop(data, c, MAIN, null, { values, sessionId: SID });
       const pr = why(LANDED, 'node /p/scripts/land.js merge --session ' + SID, { 'land.integration': 'pr' });
       assert.ok(pr.startsWith(HANDOVER_PREFIX), pr);
       assert.match(pr, /Stopped by the profile: land\.integration is `pr`/);
       assert.match(pr, /does not lift it/);
       assert.match(why(LANDED, 'git merge main', {}), /land\.integration is not set/);
       assert.match(why(LANDED, 'git merge main', null), /land\.integration is not set/);
       const early = why(Object.assign({}, LANDED, { stage: 'build' }), 'node /p/scripts/land.js merge --session ' + SID, { 'land.integration': 'merge' });
       assert.match(early, /only at land/);
       assert.match(early, /at build/);
       const direct = why(LANDED, 'git merge fk/abc12345', { 'land.integration': 'merge' });
       assert.match(direct, /Stopped by the hook/);
       assert.match(direct, /land\.js merge --session <id>/);
       const push = why(LANDED, 'git push origin main', { 'land.integration': 'merge', 'land.push': false });
       assert.match(push, /Stopped by the profile: land\.push is false/);
       assert.match(push, /do not retry/);
       assert.match(why(LANDED, 'git push origin main', { 'land.push': true }), /Stopped by the handover/);
       const del = stopReason(LANDED, 'delete', { values: {}, sessionId: SID });
       assert.match(del, /preanswer\.deletes/);
       assert.match(del, /land\.js clean --session <id>/);
       assert.match(del, /does not lift it/);
       assert.match(stopReason(LANDED, 'rules'), /Stopped by the hook/);
       assert.match(stopReason(LANDED, 'launch', { values: {}, sessionId: SID }), /Stopped by the handover/);
       for (const s of [pr, early, direct, push, del]) assert.ok(s.endsWith(STUCK_TAIL), s);
   });

   test('the away queue and the present-user ask keep their words', () => {
       const values = { 'land.integration': 'pr', 'land.push': false };
       const ask = preanswerStop(PRE, 'git push origin main', MAIN, null, { values, sessionId: SID });
       assert.ok(ask.startsWith(STOP_PREFIX), ask);
       assert.doesNotMatch(ask, /Stopped by/);
       const away = preanswerStop({ preanswer: PRE.preanswer, leavingAt: 1 }, 'git push origin main', MAIN, null, { values, sessionId: SID });
       assert.ok(away.startsWith(QUEUE_PREFIX), away);
       assert.doesNotMatch(away, /Stopped by/);
   });

   test('through the hook, the handover deny reads the profile it was stopped under', () => {
       const root = tmp('fankeel-guard-layer-');
       fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
       const file = path.join(root, '.fankeel', 'sessions', SID + '.json');
       fs.writeFileSync(file, JSON.stringify(Object.assign({ task: 't', route: ['plan', 'build', 'verify', 'land'], active: true,
           started: '2026-09-19T09:30:12.345Z', updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-') }, LANDED)) + '\n');
       fs.writeFileSync(path.join(root, '.fankeel', 'profile.json'), JSON.stringify({ 'land.integration': 'pr', 'land.push': false }));
       const run = (command) => JSON.parse(spawnSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'guard.js')], {
           cwd: root, encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
           input: JSON.stringify({ session_id: SID, cwd: root, tool_name: 'Bash', tool_input: { command, description: 'x' } }),
       }).stdout).hookSpecificOutput;
       const merge = run('node /p/scripts/land.js merge --session ' + SID);
       assert.equal(merge.permissionDecision, 'deny');
       assert.match(merge.permissionDecisionReason, /land\.integration is `pr`/);
       const push = run('git push origin main');
       assert.equal(push.permissionDecision, 'deny');
       assert.match(push.permissionDecisionReason, /land\.push is false/);
       const stopped = JSON.parse(fs.readFileSync(file, 'utf8')).stopped;
       assert.deepEqual(stopped.map((s) => [s.kind, s.queued]), [['merge', true], ['push', true]]);
   });
   ```

2. **Run it and watch it fail.**

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/guard-split.test.js
   node --test --require ./tests/subprocess-timeout.js tests/guard-preanswer.test.js
   ```

   期望：第一個檔的新測試失敗——stuck 那條回 `'merge'`、`profile set land.integration` 回 null、`PROFILE_KEY` 是 `undefined`、deny 文字沒有 `Stopped by`。第二個檔全綠（:241、:256 的 `STUCK_SENTENCE` 尾巴是本任務不可打破的基線）。

3. **Write the minimal implementation.**

   In `lib/guard.js`, replace the `NOTE_VERBS` line (:380) with:

   ```js
   // `task.js stuck` is a note too (2026-11-16-handover-profile-priority.md §4 row 1): STUCK_EXIT teaches
   // `stuck "<step>" --run "<the command>"`, and the refused command it quotes is the record, not a run.
   const NOTE_VERBS = { task: ['note', 'stuck'], ledger: ['complete', 'ruling', 'fix'], todo: ['new', 'done'], context: ['add'] };
   ```

   In `lib/guard.js`, in `HARD_STOPS` (:551), replace the `rules:` line with:

   ```js
       rules: { raw: true, re: { test: (c) => rulesEdit(c) }, says: 'changing preanswer.rules, land.integration or land.push, the settings that excuse the other stops' },
   ```

   In `lib/guard.js`, replace the `PROFILE_KEY` line (:560) with:

   ```js
   // land.integration answers land's merge and land.js clean (landAllows), land.push the push: a pre-answered
   // task setting either would be excusing its own stop (2026-11-16-handover-profile-priority.md §2 改動 2).
   const PROFILE_KEY = /\b(?:preanswer\s*\.\s*["']*rules|land\s*\.\s*["']*(?:integration|push))\b/i;
   ```

   In `lib/guard.js`, insert directly above the `// The words a hard stop of kind` comment (:949):

   ```js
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
           return 'Stopped by the handover: no profile key lets a push run after the handover.' + NOT_LIFTED;
       }
       if (hit === 'delete') {
           return 'Stopped by the handover: only the deletions approved at the handover gate (preanswer.deletes) run, and this '
               + 'task\'s own `node <plugin>/scripts/land.js clean --session <id>` once land.integration is `merge` and `task.js land` '
               + 'recorded the merge.' + NOT_LIFTED;
       }
       if (hit === 'rules') return 'Stopped by the hook: preanswer.rules, land.integration and land.push are the user\'s to change, not the task\'s they bind.';
       return 'Stopped by the handover: no profile key answers `' + hit + '`.' + NOT_LIFTED;
   }
   ```

   In `lib/guard.js`, replace the handover branch of `stopReason` (:956-959, from the `if (data && typeof data.handoverAt` line through the `+ 'under 還剩什麼 … STUCK_EXIT;` line; its closing `}` at :960 stays) with:

   ```js
       if (data && typeof data.handoverAt === 'string' && data.handoverAt) {
           return HANDOVER_PREFIX + ' — `' + hit + '` (' + HARD_STOPS[hit].says + ') did not run; it is on the 收工清單 '
               + 'written before land\'s gate. ' + stopLayer(data, hit, extra) + ' Skip this step, carry on with the work that '
               + 'does not need it, and name it under 還剩什麼 in your handoff. ' + STUCK_EXIT;
   ```

   In `lib/guard.js`, in the `module.exports` line, after `landAllows, stopReason,` add `PROFILE_KEY,` so that segment reads:

   ```js
   preanswerHit, preanswerStop, preanswerFileStop, landAllows, stopReason, PROFILE_KEY, awayInForce,
   ```

4. **Run it and watch it pass.**

   ```sh
   node --test --require ./tests/subprocess-timeout.js tests/guard-split.test.js
   node --test --require ./tests/subprocess-timeout.js tests/guard-preanswer.test.js
   node --test --require ./tests/subprocess-timeout.js tests/guard-rules-edit.test.js
   ```

   三個檔全綠；第三個是 `rulesEdit` 的既有測試，證明 `PROFILE_KEY` 變寬沒打翻 `preanswer.rules` 的判斷。

5. **Commit.**

   ```sh
   git add lib/guard.js tests/guard-split.test.js
   git commit -m "feat: stuck is a note, land keys are the rules stop, handover deny names its layer" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
   ```

## Coverage

| promise | task |
|---|---|
| lib/guard.js：`NOTE_VERBS.task` 加 `stuck` | Task 2 |
| lib/guard.js：`PROFILE_KEY` 加 `land.integration`/`land.push` | Task 2 |
| lib/guard.js：新 `landAllows`，接在 :932 的 merge 與 delete allow | Task 1 |
| lib/guard.js：`preanswerHit`/`preanswerStop`/`stopReason` 收 `extra` | Task 1 |
| lib/guard.js：deny 文字說哪一層擋、什麼解除 | Task 2 |
| hooks/guard.js：:186-190 留下 profile `values`，連同 `payload.session_id` 傳進去 | Task 1 |
| tests/guard-preanswer.test.js：三份判決 Summary 列的會失敗測試與對照組（profile-priority §5 1；cleanup-lookback §4 的 guard 與 hook 兩條） | Task 1 |
| tests/guard-split.test.js：profile-priority §5 2、3、4 與 deny 文字的 hook 測試 | Task 2 |
| 判決一 C 的 `stuck` 放行走 `NOTE_VERBS`，不比照 :563 的豁免。 | Task 2 |
| 判決二「clean 在交棒中仍 deny」由判決三 §4 的對照組取代。 | Task 1（`after the handover at land, this session's own land.js clean runs…` 的 `still` 清單：別人的 id、pr/keep/沒設、沒有 `land`、沒有 worktree、不在交棒、多 `--root`、接 `&& rm -rf`、`git branch -d`、`git worktree remove --force`、`stop delete` 規則、`preanswer.deletes` 清單內外） |
| `preanswerHit`、`preanswerStop`、`stopReason` 共用一個 `extra = {values, sessionId}`。 | Task 1 |
| profile-priority §6 對照：profile 是 `pr`、`keep` 或沒寫時 `land.js merge` 與 `git merge main` 仍 deny | Task 1 |
| profile-priority §6 對照：profile 是 merge 但 `stage: 'build'` 時 `land.js merge` 仍 deny | Task 1 |
| profile-priority §6 對照：`git merge fk/abc12345`、`gh pr merge 12`、`land.js merge --session x && git merge other` 仍 deny | Task 1 |
| profile-priority §6 對照：`land.push` 是 false 或 true，`git push origin main` 仍 deny | Task 1 |
| profile-priority §6 對照：`preanswer.rules` 的 `stop merge` 仍贏過 profile 的放行 | Task 1 |
| profile-priority §6 對照：沒有預答的任務 guard 不讀 profile，行為不變 | Task 1 |
| profile-priority §6 對照：`tests/land.test.js:185` 持鎖拒絕 | struck — A 組（`tests/land.test.js` 屬 A 組 owns） |
| cleanup-lookback §4 對照：不在交棒中的 clean 完全照舊（`tests/land.test.js` 等） | struck — A 組（`scripts/land.js` 的行為；guard 這邊由 `at({ handoverAt: undefined })` 回 `'delete'`（ask）覆蓋） |
