---
status: design-intent
last_verified: 2026-11-06
---

# patrol 組 I：survey 與量測小修 Implementation Plan

**Goal:** survey 與 orient 看得到 map 落後 HEAD 幾個 commit 並在落後過多時重建，survey 報告缺「考量點」列會被檢查擋下；圖引擎的 `@`、`%`、emoji 字寬有測試釘住；設計檢查的負字距規則認得 `calc()` 與 `var()` 寫法。
**Architecture:** 三個互不相干的小修。survey-5 把「map 落後」做成 `lib/map.js` 的一個函式，orient 與 survey.js 各印一次；「考量點」檢查放在新檔 `lib/considerations.js`，由 `survey.js --check-report <file>` 呼叫。diagram-1 只加測試（含一個 `@slow` 真 Chrome fixture）。entry-5 在 `scripts/design-lint.js` 加一個解析長度前導數字的函式，其餘近似寫進規則註解為已知限制。
**Tech Stack:** Node `>=22.13`（`package.json` 的 `engines.node`），`node:test`，無執行期依賴；真 Chrome 案例以 `findBrowser()` 沒有瀏覽器時跳過。
**Spec:** [../records/task-20261106T132155/survey.md](../records/task-20261106T132155/survey.md)

## Global Constraints

- 此 repo 沒有 `CLAUDE.md`；慣例取自 `CONTRIBUTING.md` 與 `.fankeel/map.md`，程式檔一律 `'use strict';` 開頭、`scripts/` 與 `lib/` 縮排四格、`tests/orient.test.js` 與 `tests/survey.test.js` 縮排兩格——改既有檔照該檔的縮排。
- `package.json`：`"engines": { "node": ">=22.13" }`，`"private": true`，沒有 `dependencies`，不得新增依賴。
- 測試指令（`package.json` scripts）：`node --test --test-timeout=300000 --test-force-exit --test-skip-pattern=@slow --require ./tests/subprocess-timeout.js`（`test:fast`）；實作者只跑自己的測試檔，`node --test <file>`，父層再跑 `suite.js --fast`。
- `scripts/orient.js` 檔頭註解：「It never writes anything.」——orient 只印，不得寫檔或重建 map；重建只在 `survey.js`。
- `scripts/survey.js` 輸出上限 `MAX_OUTPUT_CHARS`（`capOutput`），`--max Infinity` 才不截；新增的行放在截斷之前。
- `lib/plantasks.js`：`READ_CAP` 1500 行、`FILE_CAP` 3（每個 task 最多三個 `Modify:`）。
- `tests/diagram-wrap.test.js` 現有 9 個案例全過；`lib/diagram/measure.js` 的 `FONT_SIZE` 14、`LINE_HEIGHT` 1.4，預設欄 `0.66`、`[MW@%]` 為 `1`，`wrap.js` 的 `MAX` 為一行寬上限。
- 真 Chrome 案例標 `@slow`，且以 `{ skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }` 跳過（`tests/render-layout.test.js:52` 起的寫法）。
- 判決已定、不重議：survey-5 取「落後 N 個以上重跑 map、報告加必填考量點列」（`docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md`）；本批清單見 `docs/90-agent/judgements/2026-11-06-retro-all-decision-todos.md`，三條皆 do now。
- commit 風格：`feat:` / `fix:` / `test:` 開頭的英文小寫祈使句（近期 `chore: 0.174.1 - station keeps a stopped session's account`）；版本號與發版另有流程，本 plan 不改 `package.json` 版本。

## Risks

- `lib/map.js` 的 `headHash` 印的是 `git rev-parse --short HEAD`，map 檔裡記的是短雜湊；map 記的 commit 之後被 rebase 掉時 `git log <hash>..HEAD` 會失敗 — Task 1 — 先確認 `mapBehind` 在 git 回非零時回 `null`（不印、不重建），再寫其他測試。
- 「報告缺考量點列會被檢查擋下」的最強形式是接進 `lib/handoff.js` 的 `readGate`（會被 hook 拒絕 gate），但那個檔屬於 group H（gate-23 正在改 `gateProblems`） — Task 2 — 本 plan 刻意不動 `lib/handoff.js`，檢查做成 `survey.js --check-report <file>`（缺列時 exit 1），並由 SKILL.md 把它列為寫 gate 前必跑的一步；若日後要接進 hook，是 group H 之後的獨立條目。無需動別組檔案，所以沒有 cross-group 衝突。
- `@slow` 真 Chrome 的新 fixture 若 `svgText` 非空，代表 emoji 在 0.66 預設欄確實低估 — Task 3 — 先照原樣跑看結果；非空才執行該 task 內標明的 `measure.js` 補寬步驟，空則不動 `lib/diagram/measure.js`。沒有 Chrome 的機器只會跳過該案例，`@` `%` 的單元測試仍會抓到變異。
- 負字距的 `var(--x)` 解析只在同一份 `<style>` 的自訂屬性內查找，找不到定義就當 `NaN`（不報） — Task 4 — 先寫會先紅的 `calc()` 與 `var()` 兩個負例，確認現況是 0 筆命中。
- entry-5 還列了四個近似（`<p-card style>`、跨規則覆蓋、`pseudoText` 多 token、站 CSS 字級下限）；本 plan 只修負字距，其餘依條目「或在規則註解中明載為已知限制」寫成註解，不改行為 — Task 4。

## Task 1: survey-5 前半 — orient 比對 map 落後 HEAD

**Files:**
- Modify: `lib/map.js` — 新增 `MAP_BEHIND_MAX`、`mapBehind(root)`、`mapBehindLines(root)`，加進 `module.exports`
- Modify: `scripts/orient.js` — 單一專案報告在「last N commits」前印落後行
- Read: `tests/tmp.js` — 暫存目錄 helper
- Test: `tests/map-behind.test.js`

**Interfaces:**
- Consumes: `headHash(root)`（`lib/map.js`，已存在）；map 檔第 N 行 `generated at HEAD <short hash>`
- Produces: `mapBehind(root) → { hash: string, count: number, log: string[] } | null`；`mapBehindLines(root) → string[]`（`count === 0` 或讀不到時為 `[]`）；常數 `MAP_BEHIND_MAX = 10`

**Dispatch:** implementer, sonnet — 計畫帶完整程式碼，照抄加測試。

1. Write the failing test. Create `tests/map-behind.test.js`:

```js
'use strict';
// lib/map.js mapBehind: how far .fankeel/map.md's `generated at HEAD` is
// behind the repository's HEAD, shown by orient and acted on by survey.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { mapBehind, mapBehindLines, MAP_BEHIND_MAX } = require('../lib/map.js');

const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, encoding: 'utf8' }).trim();

function repoWithMap(commitsAfterMap) {
    const root = tmp('fankeel-map-behind-');
    git(root, 'init', '-q');
    fs.writeFileSync(path.join(root, 'a.txt'), '0');
    git(root, 'add', '-A');
    git(root, 'commit', '-q', '-m', 'first');
    const hash = git(root, 'rev-parse', '--short', 'HEAD');
    fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'map.md'), '# map\n\ngenerated at HEAD ' + hash + '\n');
    for (let i = 1; i <= commitsAfterMap; i++) {
        fs.writeFileSync(path.join(root, 'a.txt'), String(i));
        git(root, 'commit', '-q', '-am', 'change ' + i);
    }
    return { root, hash };
}

test('mapBehind counts and lists the commits after the map\'s HEAD', () => {
    const { root, hash } = repoWithMap(3);
    const b = mapBehind(root);
    assert.equal(b.hash, hash);
    assert.equal(b.count, 3);
    assert.equal(b.log.length, 3);
    assert.match(b.log[0], /change 3$/);
});

test('mapBehind is null with no map, an unreadable hash, or no repository', () => {
    const bare = tmp('fankeel-map-behind-none-');
    assert.equal(mapBehind(bare), null);
    const { root } = repoWithMap(0);
    fs.writeFileSync(path.join(root, '.fankeel', 'map.md'), 'generated at HEAD deadbee\n');
    assert.equal(mapBehind(root), null);
});

test('mapBehindLines is empty at HEAD and names the count and the commits when behind', () => {
    assert.deepEqual(mapBehindLines(repoWithMap(0).root), []);
    const lines = mapBehindLines(repoWithMap(2).root);
    assert.match(lines[0], /^map: generated at HEAD [0-9a-f]+, 2 commits behind HEAD$/);
    assert.equal(lines.length, 3);
});

test('mapBehindLines past MAP_BEHIND_MAX says survey rebuilds it, and caps the listed commits', () => {
    const lines = mapBehindLines(repoWithMap(MAP_BEHIND_MAX + 2).root);
    assert.match(lines[0], new RegExp((MAP_BEHIND_MAX + 2) + ' commits behind HEAD'));
    assert.ok(lines.some((l) => /survey rebuilds/.test(l)));
    assert.ok(lines.some((l) => /and 7 more/.test(l)));
});
```

2. Run `node --test tests/map-behind.test.js` and watch it fail (`mapBehind is not a function`).
3. In `lib/map.js`, add `const fs = require('node:fs');` beside the other `require('node:...')` lines, then add after `headHash`:

```js
// How far the map is behind the repository. The map names the commit it
// describes (`generated at HEAD <short hash>`); past MAP_BEHIND_MAX commits
// since, survey rebuilds it instead of reading a stale one with confidence.
const MAP_BEHIND_MAX = 10;
const LISTED = 5;

function mapBehind(root) {
    let text;
    try { text = fs.readFileSync(path.join(root, '.fankeel', 'map.md'), 'utf8'); } catch { return null; }
    const m = /^generated at HEAD ([0-9a-f]{4,40})\s*$/m.exec(text);
    if (!m) return null;
    let out;
    try {
        out = execFileSync('git', ['log', '--oneline', '--no-decorate', m[1] + '..HEAD'], { cwd: root, windowsHide: true, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch { return null; }
    const log = out ? out.split(/\r?\n/) : [];
    return { hash: m[1], count: log.length, log };
}

function mapBehindLines(root) {
    const b = mapBehind(root);
    if (!b || b.count === 0) return [];
    const lines = ['map: generated at HEAD ' + b.hash + ', ' + b.count + ' commit' + (b.count === 1 ? '' : 's') + ' behind HEAD'];
    for (const l of b.log.slice(0, LISTED)) lines.push('  ' + l);
    if (b.count > LISTED) lines.push('  ... and ' + (b.count - LISTED) + ' more');
    if (b.count > MAP_BEHIND_MAX) lines.push('map: more than ' + MAP_BEHIND_MAX + ' behind — survey rebuilds it');
    return lines;
}
```

4. In `lib/map.js`, replace the last line `module.exports = { firstTable, signpost, layoutBlock, pagesByStatus, markdownUnder, buildMap, headHash, largest, PLUGIN_ROOT };` with:

```js
module.exports = { firstTable, signpost, layoutBlock, pagesByStatus, markdownUnder, buildMap, headHash, largest, mapBehind, mapBehindLines, MAP_BEHIND_MAX, PLUGIN_ROOT };
```

5. Run `node --test tests/map-behind.test.js`; expect pass.
6. In `scripts/orient.js`, change `const { firstTable } = require('../lib/map.js');` to:

```js
const { firstTable, mapBehindLines } = require('../lib/map.js');
```

7. In `scripts/orient.js`, in `report()` immediately before the `if (one.recent.length) {` block (the one printing `last N commits:`), add:

```js
        // The map names the commit it was written at. orient never rewrites it
        // (this file writes nothing); it says how stale the map is and survey,
        // which does write it, rebuilds past MAP_BEHIND_MAX.
        const behind = mapBehindLines(path.resolve(result.root, one.base));
        if (behind.length) {
            lines.push('');
            lines.push(...behind);
        }
```

8. Append a case to `tests/map-behind.test.js` for the orient wiring:

```js
test('orient prints the map line when behind, nothing when level', () => {
    const run = (root) => execFileSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'orient.js'), '--root', root], { encoding: 'utf8' });
    assert.match(run(repoWithMap(2).root), /^map: generated at HEAD [0-9a-f]+, 2 commits behind HEAD$/m);
    assert.doesNotMatch(run(repoWithMap(0).root), /^map: /m);
});

```

9. Run `node --test tests/map-behind.test.js tests/orient.test.js`; all pass. Commit `feat: orient says how far the map is behind HEAD`.

## Task 2: survey-5 後半 — survey 重建落後的 map、考量點列與檢查

**Files:**
- Modify: `lib/considerations.js` — 新檔，`considerationsProblem(report)`
- Modify: `scripts/survey.js` — 前置落後行並在過多時重建 map；`--check-report <file>` 旗標
- Modify: `skills/fankeel-survey/SKILL.md` — 步驟 2、Output 區塊、`source_of_truth`
- Read: `scripts/map.js` — 重建時以子行程呼叫它；它沒有 `module.exports`
- Test: `tests/survey-considerations.test.js`

**Interfaces:**
- Consumes: Task 1 的 `mapBehind(root)`、`mapBehindLines(root)`、`MAP_BEHIND_MAX`（`lib/map.js`）
- Produces: `survey.js` 輸出最前面的 `map: …` 行，落後超過 10 時改印 `map: was N commits behind HEAD (past 10) — rebuilt .fankeel/map.md` 並重寫 map.md；`considerationsProblem(report: string) → string | null`（缺列或缺欄時回一句原因）；CLI `node scripts/survey.js --check-report <file>`，通過印 `fankeel survey: report has its considerations row`，缺則印原因並 exit 1；報告列格式 `considerations: stops=<硬停類別或 none>; away=<yes|no>; neighbours=<活著的鄰座路徑或 none>`（`考量點:` 亦可）

**Dispatch:** implementer, sonnet — 計畫帶完整程式碼，照抄加測試。

1. Write the failing test. Create `tests/survey-considerations.test.js`:

```js
'use strict';
// lib/considerations.js: a survey report owes one row naming the hard-stop
// classes the task will meet, whether it runs while the user is away, and the
// paths a live neighbour session holds (2026-11-05-slim-quality-away-stops-review.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { considerationsProblem } = require('../lib/considerations.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'survey.js');
const GOOD = 'class: bounded\nconsiderations: stops=delete,push; away=no; neighbours=lib/guard.js\nthen AskUserQuestion';

test('a report with the row and all three fields is clean', () => {
    assert.equal(considerationsProblem(GOOD), null);
    assert.equal(considerationsProblem('- 考量點: stops=none; away=yes; neighbours=none'), null);
});

test('a report with no row, or a row missing a field, is refused with the reason', () => {
    assert.match(considerationsProblem('class: bounded'), /no considerations row/);
    assert.match(considerationsProblem('considerations: stops=none; away=no'), /neighbours/);
    assert.match(considerationsProblem('considerations: stops=; away=no; neighbours=none'), /stops/);
});

test('a row below the gate block is not the report', () => {
    const text = 'class: bounded\n```json gate\n{}\n```\nconsiderations: stops=none; away=no; neighbours=none';
    assert.match(considerationsProblem(text), /no considerations row/);
});

test('survey.js prints the map line, and past MAP_BEHIND_MAX rebuilds map.md', () => {
    const { execFileSync } = require('node:child_process');
    const { MAP_BEHIND_MAX } = require('../lib/map.js');
    const git = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a], { cwd, encoding: 'utf8' }).trim();
    const repo = (after) => {
        const root = tmp('fankeel-survey-map-');
        git(root, 'init', '-q');
        fs.writeFileSync(path.join(root, 'a.txt'), '0');
        git(root, 'add', '-A');
        git(root, 'commit', '-q', '-m', 'first');
        fs.mkdirSync(path.join(root, '.fankeel'), { recursive: true });
        fs.writeFileSync(path.join(root, '.fankeel', 'map.md'), 'generated at HEAD ' + git(root, 'rev-parse', '--short', 'HEAD') + '\n');
        for (let i = 1; i <= after; i++) { fs.writeFileSync(path.join(root, 'a.txt'), String(i)); git(root, 'commit', '-q', '-am', 'change ' + i); }
        return root;
    };
    const run = (root) => execFileSync(process.execPath, [SCRIPT, '--root', root], { encoding: 'utf8' });
    assert.match(run(repo(2)), /^map: generated at HEAD [0-9a-f]+, 2 commits behind HEAD$/m);
    const far = repo(MAP_BEHIND_MAX + 1);
    assert.match(run(far), /^map: was 11 commits behind HEAD .* rebuilt/m);
    assert.match(fs.readFileSync(path.join(far, '.fankeel', 'map.md'), 'utf8'), new RegExp('generated at HEAD ' + git(far, 'rev-parse', '--short', 'HEAD')));
});

test('survey.js --check-report exits 1 without the row and 0 with it', () => {
    const dir = tmp('fankeel-considerations-');
    const bad = path.join(dir, 'bad.md');
    const good = path.join(dir, 'good.md');
    fs.writeFileSync(bad, 'class: bounded\n');
    fs.writeFileSync(good, GOOD);
    const rb = spawnSync(process.execPath, [SCRIPT, '--check-report', bad], { encoding: 'utf8' });
    assert.equal(rb.status, 1);
    assert.match(rb.stdout, /no considerations row/);
    const rg = spawnSync(process.execPath, [SCRIPT, '--check-report', good], { encoding: 'utf8' });
    assert.equal(rg.status, 0);
});
```

2. Run `node --test tests/survey-considerations.test.js` and watch it fail (`Cannot find module '../lib/considerations.js'`).
3. Create `lib/considerations.js`:

```js
'use strict';
// A survey report's considerations row: what the task will run into that
// reading the code does not show. Hard-stop classes (guard denies), whether
// it runs while the user is away, and the paths a live neighbour holds.
// One row, three `key=value` fields separated by `;`.
const FIELDS = ['stops', 'away', 'neighbours'];
const ROW = /^\s*(?:[-*]\s*)?(?:considerations|考量點)\s*[:：]/i;

function considerationsProblem(report) {
    const text = String(report);
    const gate = text.search(/`{3}json gate/);
    const body = gate < 0 ? text : text.slice(0, gate);
    const line = body.split(/\r?\n/).find((l) => ROW.test(l));
    if (!line) return 'no considerations row — add `considerations: stops=<hard-stop classes or none>; away=<yes|no>; neighbours=<live neighbours\' paths or none>`';
    const missing = FIELDS.filter((k) => !new RegExp('\\b' + k + '\\s*[=:：]\\s*[^;；\\s]').test(line));
    return missing.length ? 'considerations row is missing a value for: ' + missing.join(', ') : null;
}

module.exports = { considerationsProblem, FIELDS };
```

4. Run `node --test tests/survey-considerations.test.js`; the first three cases pass, the survey map case and the CLI case still fail.
5. In `scripts/survey.js`, below the existing `docsTree` require line, add these three requires:

```js
const { execFileSync } = require('node:child_process');
const { mapBehind, mapBehindLines, MAP_BEHIND_MAX } = require('../lib/map.js');
const { considerationsProblem } = require('../lib/considerations.js');
```

   Then in `parseArgs` of `scripts/survey.js`, add `let checkReport = null;` beside `let affected = null;`, and add before the `if (argv[i].startsWith('--')) continue;` line, in `scripts/survey.js`:

```js
        if (argv[i] === '--check-report') {
            checkReport = argv[i + 1] !== undefined ? String(argv[++i]) : '';
            continue;
        }
```

and change the return to `return { root, terms, max, tree, archive, include, affected, checkReport };`.

6. In `scripts/survey.js`, add before `function main`:

```js
// The stage reads the map before the code, so a map far behind HEAD is
// rebuilt here rather than read: scripts/map.js is the only writer.
function mapNote(root) {
    const b = mapBehind(root);
    if (!b || b.count === 0) return [];
    if (b.count > MAP_BEHIND_MAX) {
        execFileSync(process.execPath, [path.join(__dirname, 'map.js'), '--root', root], { windowsHide: true, stdio: 'ignore' });
        return ['map: was ' + b.count + ' commits behind HEAD (past ' + MAP_BEHIND_MAX + ') — rebuilt .fankeel/map.md', ''];
    }
    return [...mapBehindLines(root), ''];
}

// The survey gate's last check: the report owes its considerations row.
function checkReportText(file) {
    let text;
    try { text = fs.readFileSync(file, 'utf8'); } catch { process.exitCode = 1; return 'fankeel survey: no report at ' + file; }
    const problem = considerationsProblem(text);
    if (problem) { process.exitCode = 1; return 'fankeel survey: ' + problem; }
    return 'fankeel survey: report has its considerations row';
}
```

   Then replace the whole `main` function in `scripts/survey.js` with:

```js
function main(argv) {
    const { root, terms, max, tree, archive, include, affected, checkReport } = parseArgs(argv);
    if (checkReport !== null) return checkReportText(checkReport);
    const note = affected !== null ? '' : mapNote(root).join('\n');
    const text = affected !== null
        ? affectedReport(root, affected, max)
        : report(scan(root, terms, { archive, include }), terms, { max, tree, root });
    const full = note ? note + '\n' + text : text;
    return max === Infinity ? full : capOutput(full, MAX_OUTPUT_CHARS);
}
```

7. Run `node --test tests/survey-considerations.test.js tests/survey.test.js tests/map-behind.test.js`; all pass.
8. In `skills/fankeel-survey/SKILL.md`, in the frontmatter replace `source_of_truth: lib/stages.js, lib/map.js, scripts/map.js, scripts/survey.js, scripts/layout.js` with:

```md
source_of_truth: lib/stages.js, lib/map.js, lib/considerations.js, scripts/map.js, scripts/survey.js, scripts/layout.js
```

9. In `skills/fankeel-survey/SKILL.md` step 2, after the paragraph ending `page's declared status.` add:

```md
`orient.js` and `survey.js` both print `map: generated at HEAD <hash>, N commits behind HEAD` with the newest five. Past `MAP_BEHIND_MAX` (10) `survey.js` rebuilds the map itself and says so; at or under it, read the commits listed before trusting the map on anything they touch.
```

10. In `skills/fankeel-survey/SKILL.md`, in the `## Output` block replace the line `users: <path, or "none — <why>">` with:

```md
users: <path, or "none — <why>">
considerations: stops=<hard-stop classes this task will meet, or none>; away=<yes|no — runs while the user is away>; neighbours=<live neighbour sessions' paths, or none>
```

and after the paragraph that begins `Under 120 words of your own;` add the sentence: `Before the gate, run \`node <plugin>/scripts/survey.js --check-report .fankeel/build/task-<started>/survey.md\`; it exits 1 while the considerations row is missing or has an empty field.`

11. Run `node --test tests/skills.test.js` (the skill file's own checks) and `node scripts/docs-check.js`; no new finding on `skills/fankeel-survey/SKILL.md`.
12. Commit `feat: survey report owes a considerations row, checked by survey.js --check-report`.
13. Run `node F:/ymlab/fankeel-dist/scripts/todo.js done survey-5`.

## Task 3: diagram-1 — `@` `%` emoji 字寬測試

**Files:**
- Modify: `tests/diagram-wrap.test.js` — 加 `@`、`%`、emoji 字寬案例
- Modify: `tests/render-layout.test.js` — `@slow` 案例加 emoji fixture
- Modify: `lib/diagram/measure.js` — 僅在 fixture 實測 `svgText` 非空時才動（見步驟 6）
- Test: `tests/fixtures/emoji-width.board`

**Interfaces:**
- Consumes: `lineWidth(line, fontSize = 14)`（`lib/diagram/measure.js`）；`board.renderBoard(text)`（`lib/board.js`）
- Produces: `@` `%` 各量 1em 的測試；`tests/fixtures/emoji-width.board`（一個 diamond、帶 `detail`、固定 `w` 的 emoji 標籤）

**Dispatch:** implementer, sonnet — 加測試，另有一個條件式的字寬補丁，指令與判斷條件都已寫明。

1. Write the failing test. In `tests/diagram-wrap.test.js`, add after the `measure: wide Latin letters ...` case:

```js
test('measure: @ and % are as wide as M and W, and an emoji falls on the 0.66 default column', () => {
    assert.equal(lineWidth('@'), lineWidth('M'));
    assert.equal(lineWidth('%'), lineWidth('W'));
    assert.equal(lineWidth('@%'), 2 * 14);
    assert.equal(lineWidth('😀'), 0.66 * 14);
    assert.ok(lineWidth('100%') > lineWidth('1000'), '% is wider than a digit');
});
```

2. Mutation check: change `lib/diagram/measure.js:13` from `/[MW@%]/` to `/[MW]/`, run `node --test tests/diagram-wrap.test.js`, confirm the new case fails and the other nine still pass, then restore `/[MW@%]/` and run again to confirm all ten pass. `git diff --stat lib/diagram/measure.js` must be empty at the end of this step.
3. Create `tests/fixtures/emoji-width.board`:

```json
{"chartroom":1,"title":"emoji width","root":"v"}
{"view":"v","title":"v"}
{"view":"inner","title":"inner"}
{"node":"gem","in":"v","label":"🚀 deploy 100% @ staging 🔥 ok ✅","shape":"diamond","w":180,"h":120,"detail":"inner"}
{"node":"at","in":"v","label":"@%@%@% 100% @ 50%","w":120,"h":48}
{"node":"inside","in":"inner","label":"inner"}
{"edge":"e1","in":"v","from":"gem","to":"at","label":"calls","arrow":"end"}
```

4. In `tests/render-layout.test.js`, change the line `const want = { 'levelmark.board': [], 'long-label.board': [], 'pinned-overlap.board': ['a|b'] };` to:

```js
    const want = { 'levelmark.board': [], 'long-label.board': [], 'emoji-width.board': [], 'pinned-overlap.board': ['a|b'] };
```

5. Run `node --test --test-name-pattern="drawn boards" tests/render-layout.test.js`. On a machine with Chrome the `emoji-width.board` pass means emoji is not under-measured: leave `lib/diagram/measure.js` alone and go to step 7. Without Chrome the case skips; say so in the report and go to step 7.
6. Only if step 5 fails with `svgText` non-empty for `emoji-width.board`: in `lib/diagram/measure.js`, in `em()` after the `/[MW@%]/` line, add:

```js
    if (/\p{Extended_Pictographic}/u.test(ch)) return 1.2;
```

   and rerun step 5 and `node --test tests/diagram-wrap.test.js`; change the emoji assertion in Task 3 step 1 to `1.2 * 14` in the same commit.
7. Run `node --test tests/diagram-wrap.test.js tests/diagram-board.test.js tests/diagram-verify.test.js`; all pass. Commit `test: pin @ % and emoji widths in the diagram measure`.
8. Run `node F:/ymlab/fankeel-dist/scripts/todo.js done diagram-1`.

## Task 4: entry-5 — 負字距認得 `calc()` 與 `var()`

**Files:**
- Modify: `scripts/design-lint.js` — 新增 `leadingNumber(v, rs)`，`cjk-negative-tracking` 改用它；其餘近似寫成註解
- Test: `tests/design-lint-tracking.test.js`

**Interfaces:**
- Consumes: `lint(html, catalog)`、`RULES`（`scripts/design-lint.js` 已匯出）；`rules(html)` 回的 `{ sel, decls: [prop, value][] }`
- Produces: `cjk-negative-tracking` 對 `letter-spacing:calc(-0.02em)` 與 `letter-spacing:var(--track)`（`--track` 為負）各命中一次；`leadingNumber` 不匯出

**Dispatch:** implementer, sonnet — 計畫帶完整程式碼，照抄加測試。

1. Write the failing test. Create `tests/design-lint-tracking.test.js`:

```js
'use strict';
// scripts/design-lint.js cjk-negative-tracking: calc() and var() spellings of
// a negative letter-spacing were NaN to parseFloat and slipped through
// (docs/90-agent/todo/entry-5.md).
const test = require('node:test');
const assert = require('node:assert/strict');
const { lint } = require('../scripts/design-lint.js');

const ZH = '<h1>自動化你的日常工作</h1>';
const hits = (css, html) => lint('<style>' + css + '</style>' + html, null).filter((h) => h.rule === 'cjk-negative-tracking').length;

test('a calc() negative letter-spacing on a Chinese page is a hit', () => {
    assert.equal(hits('h1{letter-spacing:calc(-0.02em)}', ZH), 1);
    assert.equal(hits('h1{letter-spacing:calc(0.02em)}', ZH), 0);
});

test('a var() that resolves to a negative letter-spacing is a hit, a positive or unknown one is not', () => {
    assert.equal(hits(':root{--track:-0.02em}h1{letter-spacing:var(--track)}', ZH), 1);
    assert.equal(hits(':root{--track:0.02em}h1{letter-spacing:var(--track)}', ZH), 0);
    assert.equal(hits('h1{letter-spacing:var(--missing)}', ZH), 0);
    assert.equal(hits('h1{letter-spacing:var(--missing,-1px)}', ZH), 1);
});

test('the plain forms still behave', () => {
    assert.equal(hits('h1{letter-spacing:-0.02em}', ZH), 1);
    assert.equal(hits('h1{letter-spacing:0}', ZH), 0);
    assert.equal(hits('h1{letter-spacing:calc(-0.02em)}', '<h1>Release notes</h1>'), 0);
});
```

2. Run `node --test tests/design-lint-tracking.test.js` and watch the `calc()` and `var()` negative cases fail (0 hits, expected 1).
3. In `scripts/design-lint.js`, add after the `px()` function:

```js
// The leading number of a length, looking through calc( and one var(--x) hop.
// parseFloat gives NaN for both spellings, and NaN < 0 is false: a negative
// tracking written that way passed the rule unseen.
function leadingNumber(v, rs, depth = 0) {
    const t = String(v).trim();
    const ref = /^var\(\s*(--[\w-]+)\s*(?:,([^)]*))?\)$/.exec(t);
    if (ref && depth < 3) {
        const defs = rs.flatMap((r) => r.decls).filter(([p]) => p === ref[1]);
        return leadingNumber(defs.length ? defs[defs.length - 1][1] : (ref[2] || ''), rs, depth + 1);
    }
    const calc = /^calc\(\s*(-?[\d.]+)/.exec(t);
    return parseFloat(calc ? calc[1] : t);
}
```

4. In `scripts/design-lint.js`, in the `'cjk-negative-tracking'` rule replace the `return rs.filter(...)` line with:

```js
        return rs.filter((r) => r.decls.some(([p, v]) => p === 'letter-spacing' && leadingNumber(v, rs) < 0)).map((r) => r.sel);
```

5. In `scripts/design-lint.js`, directly above the `RULES` object's opening line (`const RULES = {`), add the known-limits comment:

```js
// Known approximations, kept rather than fixed (docs/90-agent/todo/entry-5.md):
// - a selector like `p-card` is read as `p` when only the leading name is tested;
// - `ratio()` honours a later override inside one rule only, so `h1{line-height:1.1}`
//   followed by another `h1{line-height:1.6}` rule or an @media override can still flag;
// - `pseudoText` looks at the first token of `content`, so `"(" attr(x) ")"`,
//   `"" counter(x)` and `var(--t)` stay exempt and an icon-font escape like `"101"`
//   is read as text;
// - the station CSS font-size floor is exempt when `content` and the size sit in two rules.
// Only the letter-spacing spellings (calc, var) are resolved.
```

   If `grep -n "^const RULES" scripts/design-lint.js` shows a different declaration name, put the comment above that declaration instead.
6. Run `node --test tests/design-lint-tracking.test.js tests/design-lint.test.js`; all pass. Then `node scripts/suite.js --fast` and confirm green. Commit `fix: negative tracking written as calc() or var() is caught`.
7. Run `node F:/ymlab/fankeel-dist/scripts/todo.js done entry-5`.

## Coverage

| promise | task |
|---|---|
| survey-5：survey 報告與 orient 印 git log <map HEAD>..HEAD --oneline，落後超過 N 個 commit 就重跑 map | Task 1 |
| survey-5：報告加必填「考量點」列：此任務會碰到的硬停類別、是否會在使用者不在時執行、活著的鄰座 session 的路徑 | Task 2 |
| survey-5：survey 報告與 orient 都印落後的 commit；超過 N 重跑 map；報告缺「考量點」列會被檢查擋下；有測試 | Task 1, Task 2 |
| diagram-1：diagram-wrap.test.js 加一個含 @、% 的標籤寬度案例（改回 /[MW]/ 會失敗） | Task 3 |
| diagram-1：tests/render-layout.test.js 的 @slow 真 Chrome 案例加一個含 emoji、diamond、detail、固定 w 的 fixture | Task 3 |
| diagram-1：那個變異被抓到，且真 Chrome 對新 fixture 的 svgText 為空 | Task 3 |
| entry-5：負字距規則漏掉 calc(-0.02em) 與 var() 寫法 — 每處各有一個會先紅的負例並修正 | Task 4 |
| entry-5：<p-card style>、跨規則覆蓋、pseudoText 多 token、站 CSS 字級下限 — 在規則註解中明載為已知限制 | Task 4 |
