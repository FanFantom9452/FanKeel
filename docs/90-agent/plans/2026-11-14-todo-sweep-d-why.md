---
status: design-intent
last_verified: 2026-11-14
---

# 跨專案查 Implementation Plan

**Goal:** `why.js <詞> --projects` 一次列出登記簿專案清單上每個有 `.fankeel/docs.json` 的專案的命中列，每列標出專案名；不加旗標或沒有清單時輸出一字不變。
**Architecture:** scripts/why.js 加一個 `whyAcross(registryRoot, raw)`：用 lib/projects.js 的 `readProjects` 讀清單，對每個有 docs.json 的專案跑原本的 `why()`，列加上 `project`，合併後照原本的「最新在前」排序。`format()` 只在列有 `project` 時多印一欄。`main()` 照 scripts/weekly.js:153 的做法，用 `registry.findStateRoot(dir) || dir` 找登記簿；清單不存在時退回單專案的 `why()`。
**Tech Stack:** Node >=22.13（package.json `engines`），`node:test`，`node:util` 的 `parseArgs`；不加依賴。
**Spec:** [2026-11-14-land-log-design.md](2026-11-14-land-log-design.md)
**Planned at:** 3278b4d35

範圍：本組沒有設計段落，範圍是 survey 報告 `.fankeel/build/task-20261113T220349/survey.md:19` 的 why-2 一條，目標是 `docs/90-agent/todo/why-2.md` 的完成條件。

## Global Constraints

- Node `>=22.13`（package.json `engines.node`），`private: true`，不加任何依賴。
- 本 repo 沒有 CLAUDE.md；規則頁是 CONTRIBUTING.md（.fankeel/map.md:90）。既有程式碼四格縮排、`'use strict'`、CommonJS，照 scripts/why.js 現有寫法。
- 測試用 `tests/tmp.js` 拿暫存資料夾（每檔結束時刪掉），不要直接 `fs.mkdtempSync`。
- lib/projects.js:8-10：沒有清單檔時 `readProjects` 回 `null`，呼叫端必須「做跟清單出現前完全一樣的事」——本組的「不加旗標或沒有清單時輸出不變」即此規則。
- lib/projects.js:29-30：清單 parse 不了等同沒有清單（回 `null`），本組不另外報錯。
- lib/registry.js:104 `findStateRoot(start)`：往上找第一個有 `.fankeel/sessions/` 的資料夾，到使用者家目錄停、回 `null`；scripts/weekly.js:153 的用法是 `readProjects(registry.findStateRoot(cwd) || cwd)`，本組照抄。
- 實作者只跑自己的測試檔 `node --test tests/why.test.js`，不跑整套。
- TODO 條目用 `node scripts/todo.js done <id> --sha <sha> --session <id>` 關，在任務所在的 checkout 跑（worktree 裡就用 worktree 的 scripts/todo.js，不要 `--root` 指回 main）。
- commit 訊息照 repo 慣例 `feat: ...` / `docs: ...`，結尾帶 attribution 行。

## Risks

- tests 的暫存資料夾在 `os.tmpdir()` 底下，`findStateRoot` 從那裡往上可能找到別的 `.fankeel/sessions/` — Task 1 — 測試在登記簿暫存資料夾裡自己建 `.fankeel/sessions/`，讓它是第一個被找到的；`whyAcross` 本身吃明確的 `registryRoot`，不經 `findStateRoot`。
- 不是 git repo 的專案，`why()` 的 git log 會失敗留下 note — Task 1 — 合併時 note 加上專案名照樣印在「沒掃的」，測試不對 note 內容做精確比對。
- 既有測試 `format prints the head...`（tests/why.test.js:98-108）比對最後一行 `沒掃的：聊天裡的決定` — Task 1 — 單專案路徑的 `format` 輸出不改，只在 `r.project` 存在時多一欄，先跑既有測試確認全綠。

## Task 1: why.js 加 `--projects`，跨清單上的專案查

**Files:**
- Modify: `scripts/why.js` — 引入 lib/registry.js、lib/projects.js；抽出排序比較函式；加 `whyAcross`；`format` 多印專案欄；`main` 加 `--projects`；export `whyAcross`
- Modify: `docs/90-agent/todo/why-2.md` — 由 `todo.js done` 關成 `state: done`
- Read: `lib/projects.js` — `readProjects(registryRoot)` 回 `[{ name, path, purpose, kind, remote }]` 或 `null`
- Read: `lib/registry.js` — `findStateRoot(start)` 回資料夾或 `null`
- Read: `scripts/weekly.js` — :153 的清單讀法
- Read: `tests/tmp.js` — 暫存資料夾
- Test: `tests/why.test.js`

**Interfaces:**
- Consumes: `readProjects(registryRoot) → Array<{ name: string, path: string, purpose: string, kind: string, remote: string|null }> | null`（lib/projects.js:31）；`findStateRoot(start: string) → string | null`（lib/registry.js:104）
- Produces: `whyAcross(registryRoot: string, raw: string[]) → Array<row & { project: string }> & { notes: string[], skipped: string[] } | null`，從 scripts/why.js export；CLI 旗標 `--projects`（boolean）

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests. In `tests/why.test.js`, replace line 10:

```js
const { why, format, whyAcross } = require('../scripts/why.js');
```

   Then append at the end of `tests/why.test.js`:

```js
// why-2: --projects searches every project on the registry's list that keeps
// a .fankeel/docs.json, and each row names its project.
function workspace() {
    const reg = tmp('fankeel-why-reg-');
    fs.mkdirSync(path.join(reg, '.fankeel', 'sessions'), { recursive: true });
    const alpha = seed();
    const beta = tmp('fankeel-why-beta-');
    put(beta, '.fankeel/docs.json', JSON.stringify({ buckets: [{ path: 'docs/decisions', role: 'decision' }] }));
    put(beta, 'docs/decisions/2026-02-01-pane.md', '# Beta pane\n\npane-12 came back here.\n');
    const bare = tmp('fankeel-why-bare-');
    put(bare, 'docs/notes.md', 'pane-12\n');
    put(reg, '.fankeel/projects.json', JSON.stringify({ projects: [
        { name: 'alpha', path: alpha },
        { name: 'beta', path: beta },
        { name: 'bare', path: bare },
    ] }));
    return { reg, alpha, beta, bare };
}

test('--projects lists the hits of every listed project with a docs.json, each row naming its project', () => {
    const { reg } = workspace();
    const rows = whyAcross(reg, ['pane-12']);
    assert.ok(rows.some((r) => r.project === 'alpha' && r.where === 'docs/decisions/2026-01-02-pick-colour.md:4'));
    assert.ok(rows.some((r) => r.project === 'beta' && r.where === 'docs/decisions/2026-02-01-pane.md:3'));
    assert.ok(rows.every((r) => r.project === 'alpha' || r.project === 'beta'));
    assert.ok(rows.skipped.includes('bare（沒有 .fankeel/docs.json）'));
    for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].date >= rows[i].date, 'newest first');
    const out = format(['pane-12'], rows, 50).split('\n');
    assert.ok(out.includes('2026-02-01  決策  beta  docs/decisions/2026-02-01-pane.md:3  pane-12 came back here.'), out.join('\n'));
    assert.match(out[out.length - 1], /bare（沒有 \.fankeel\/docs\.json）/);
});

test('without --projects, or with no project list, the output is what one project prints', () => {
    const alpha = seed();
    fs.mkdirSync(path.join(alpha, '.fankeel', 'sessions'), { recursive: true });
    const one = execFileSync(process.execPath, [SCRIPT, 'pane-12', '--project', alpha], { encoding: 'utf8' });
    assert.equal(one, format(['pane-12'], why(alpha, ['pane-12']), 20) + '\n');
    assert.equal(whyAcross(alpha, ['pane-12']), null);
    const noList = execFileSync(process.execPath, [SCRIPT, 'pane-12', '--project', alpha, '--projects'], { encoding: 'utf8' });
    assert.equal(noList, one);
});

test('the command reads the list beside the registry it finds from --project', () => {
    const { reg } = workspace();
    const out = execFileSync(process.execPath, [SCRIPT, 'pane-12', '--project', reg, '--projects'], { encoding: 'utf8' });
    assert.match(out, /決策 {2}beta {2}docs\/decisions\/2026-02-01-pane\.md:3 {2}pane-12 came back here\./);
    assert.match(out, /決策 {2}alpha {2}docs\/decisions\/2026-01-02-pick-colour\.md:4 {2}Because of the pane-12 complaint\./);
});
```

2. Run `node --test tests/why.test.js` and watch the three new tests fail (`whyAcross is not a function`, and the CLI ignoring `--projects`); every older test still passes.

3. Write the implementation. In `scripts/why.js`, after line 16 (`const seen = require('../lib/seen.js');`), add:

```js
const registry = require('../lib/registry.js');
const projectList = require('../lib/projects.js');
```

   In `scripts/why.js`, replace the `OPTIONS` block (lines 43-46) with:

```js
const OPTIONS = {
    limit: { type: 'string' },
    project: { type: 'string' },
    projects: { type: 'boolean' },
};
```

   In `scripts/why.js`, in `why()`, replace line 198 (`rows.sort((a, b) => ...);`) with:

```js
    rows.sort(newestFirst);
```

   In `scripts/why.js`, directly above `function why(dir, raw) {`, add:

```js
// Newest first; on one date a page sits above a commit.
function newestFirst(a, b) {
    return a.date === b.date ? Number(b.page) - Number(a.page) : a.date < b.date ? 1 : -1;
}
```

   In `scripts/why.js`, directly below the closing `}` of `why()`, add:

```js
// why-2: --projects reads the project list beside the registry
// (lib/projects.js) and runs the same search in every listed project that
// keeps a .fankeel/docs.json, each row carrying its project's name. With no
// list it returns null, and main falls back to the one directory as before.
function whyAcross(registryRoot, raw) {
    const listed = projectList.readProjects(registryRoot);
    if (!listed) return null;
    const rows = [];
    const notes = [];
    const skipped = [];
    for (const p of listed) {
        if (!fs.existsSync(path.join(p.path, '.fankeel', 'docs.json'))) {
            skipped.push(p.name + '（沒有 .fankeel/docs.json）');
            continue;
        }
        const got = why(p.path, raw);
        for (const r of got) rows.push({ ...r, project: p.name });
        for (const n of got.notes) notes.push(p.name + ' ' + n);
        for (const s of got.skipped) skipped.push(p.name + ' ' + s);
    }
    rows.sort(newestFirst);
    rows.notes = notes;
    rows.skipped = skipped;
    return rows;
}
```

   In `scripts/why.js`, in `format()`, replace line 208 (the `lines.push([r.date || '----------', r.kind, r.where, r.text].join('  ') ...` line) with:

```js
        lines.push([r.date || '----------', r.kind, ...(r.project ? [r.project] : []), r.where, r.text].join('  ') + (r.link ? '  ' + r.link : '') + (r.superseded ? '  （已被 ' + r.superseded + ' 修正）' : ''));
```

   In `scripts/why.js`, replace `main()` through the export (lines 218-230) with:

```js
function main(argv) {
    const { values, positionals } = parseArgs({ args: argv, strict: false, allowPositionals: true, options: OPTIONS });
    for (const f of Object.keys(OPTIONS)) {
        if (OPTIONS[f].type === 'string' && values[f] !== undefined && typeof values[f] !== 'string') fail('--' + f + ' needs a value.');
    }
    if (!positionals.length) fail('why.js <詞或路徑>... [--limit 20] [--project <dir>] [--projects]');
    const limit = values.limit === undefined ? LIMIT : Number(values.limit);
    if (!Number.isInteger(limit) || limit < 1) fail('--limit needs a whole number above 0.');
    const dir = path.resolve(values.project || process.cwd());
    // record-6's list sits beside the registry; weekly.js:153 finds it the same way.
    const across = values.projects ? whyAcross(registry.findStateRoot(dir) || dir, positionals) : null;
    process.stdout.write(format(positionals, across || why(dir, positionals), limit) + '\n');
}

if (require.main === module) main(process.argv.slice(2));

module.exports = { why, whyAcross, format };
```

   Also update the header comment of `scripts/why.js` (lines 4-8): after `the line above and below it.` add the sentence ` --projects runs it in every project on the registry's project list.` so the file says what it does.

4. Run `node --test tests/why.test.js` and watch every test pass, the older ones unchanged.

5. Commit `feat: why.js --projects searches every project on the list` with the two files `scripts/why.js` and `tests/why.test.js`.

6. Close the entry with that commit's sha, from the checkout this task runs in:

```
node scripts/todo.js done why-2 --sha <the step-5 sha> --session <session id>
```

   It rewrites `docs/90-agent/todo/why-2.md` to `state: done` with a `done:` block (`at`, `sha`, `disposition`, `session`), as docs/90-agent/todo/record-6.md:5-12 shows. Commit `docs: close why-2` with that one file.

## Coverage

本組的範圍是 survey 的 why-2 一條；`**Spec:**` 指的設計檔 2026-11-14-land-log-design.md 的 §1 land 步驟紀錄、§2 land 鎖、§3 audit 被拒紀錄與成功條件屬 A、B、E 組（見索引 2026-11-14-todo-sweep-index.md），本組不承擔，lint 對那些段落列出的行都是別組的。

| promise | task |
|---|---|
| why-2 完成條件：`why.js <詞>` 加一個旗標後，一次列出目前登記簿的專案清單上每個有 `docs.json` 的專案的命中列，每列標出專案名，有測試 | Task 1 |
| why-2 完成條件：不加旗標或沒有清單時輸出不變，有測試 | Task 1 |
| 關 why-2（state done） | Task 1 |
