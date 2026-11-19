---
status: design-intent
task: task-20261119T094337
---

# design 畫面入口關卡 E agent Implementation Plan

**Goal:** `agents/fankeel-mockup.md` 收到以 `direction sketch:` 開頭的 prompt 時走草圖分支：只讀 `direction.md` `## Sketch reading` 列的版面層、沒有 `## Use` 也畫、靜態、只跑 lint 與一張 render shot、不派任何 reviewer、回傳網址；完整圖流程一字不動。
**Architecture:** 在 agent 檔開頭說明之後、`## Before drawing` 之前插入一節 `## Direction sketch`，宣告它對草圖蓋過後面各節；另外只改四處既有句子讓它們讓路（frontmatter description、`## Use` 段、`## Review it yourself` 開頭、`## Return` 結尾），每處都保留既有測試釘住的原字串。新測試檔 `tests/mockup-sketch.test.js` 釘住草圖分支的字句與節的位置。
**Tech Stack:** Node >=22.13（`package.json` engines），`node:test`，無新依賴；改的是 agent 的 markdown 指令文字。
**Spec:** [2026-11-19-design-entry-gate-design.md](2026-11-19-design-entry-gate-design.md)
**Planned at:** e2d4bfa37

## Global Constraints

- 本組只寫 `agents/fankeel-mockup.md` 與 `tests/mockup-sketch.test.js`（index E 列 `owns`）；`skills/fankeel-design/direction.md` 是 D 組產出，只讀（index `## 共用介面` 第 `direction.md ## Sketch reading` 列），草圖要讀的清單不抄進 agent。
- 本組在 D 完成之後才開工（index `build order:`）：Task 1 的測試會斷言 `direction.md` 存在且有 `## Sketch reading` 一節。
- agent frontmatter 不動 `name`、`tools: [Read, Grep, Glob, Bash, Write, Edit, Skill, Agent]`、`model: opus`、`effort: high`：`tests/agents.test.js:50-63`（`MAY_WRITE['fankeel-mockup']` 是 `['Edit', 'Write']`）、`tests/agents.test.js:241-244`、`tests/situation.test.js:112-117`。`description` 保持單行（`front()` 以 `^([\w-]+):\s*(.*)$` 逐行讀）。
- 以下既有斷言的字串要原樣留在 agent 檔（多數測試先把空白壓成一個空格再比對）：
  - `tests/design-use-block.test.js:47-51`：`return one line asking for it and draw nothing`、`` `## Use` ``。
  - `tests/design-guide.test.js:23-26,44-47`：`skills/fankeel-design/design-guide.md`、`catalog/include.json`、`` `check` is `review` ``、`scripts/design-lint.js`；且不得出現 `a prompt that names none is a prompt to say so`。
  - `tests/design-rules.test.js:54-56`：`skills/fankeel-design/rules/`、`CJK text win`。
  - `tests/design-widths.test.js:24-31`：`## Widths ` 在 frontmatter 之後、`one frame at the desktop width`、`` `ui` and `ix` ``、`narrow fallbacks and touch targets are CSS only`，且 `## Widths` 在 `## Check it served` 之前。
  - `tests/fanout-text.test.js:42-44`：`served: <url> (<dir>)`、`opens no server`。
  - `tests/mockup-roles.test.js:11-31`：`` `.fankeel/map.md` ``、`` `## Frame` ``、`` `data-roles="<role> <role>"` ``、`` `data-action="<task>"` ``、`` `data-long` ``、`` `data-rows` ``、`` `?state=extreme` ``、`one copy of its markup`、`render.js "<the served url>?state=extreme" --layout`、`` any `overflow` or `overlap` in it is a failure ``、`its main task, its largest block, the actions one click away, and its count of top-level blocks`、`more than seven is fixed before you return`，以及 `:30-31` 兩整句。
  - `tests/render-states.test.js:36`：`` `data-state="empty"`, `"loading"` and `"error"` ``。
  - `tests/agents.test.js:256-266`：以 `\n## Check it served\n` 切出的那節（到下一個 `\n## `）含 `` `node <plugin>/scripts/tune.js serve <dir>` ``、`` `node <plugin>/scripts/render.js <the served url>` ``、`` anything not `200` ``、`` never a `file://` url ``；`\n## Return\n` 之後含 `The served url you checked`。
  - `tests/situation.test.js:119-142`：`\n## Review it yourself\n` 那節（到下一個 `\n## `）含 `` one `fankeel:fankeel-render-reviewer` ``、`` one `fankeel:fankeel-reviewer` per rule module ``、`in one response`、`it has no Write`、`` `answer Q<n>: <data-block>` or `missing Q<n>` ``、`once, and dispatch no second review`、`A tuning request dispatches no review`、`` `rework` is not yours to fix ``；該節位置在 `## Check it served` 之後、`## Return` 之前；`## Return` 之後含 `` `quality: <ship|polish|rework> — <the saved review's path>` ``、`` each `missing Q<n>` ``、`never a shot, a matrix or a walk table`。
  - `tests/tune-overlay.test.js:138,144-146,1049`：`` A request with `items` is several changes sent together ``、`` A frame that wraps several blocks, and a row that sits between two blocks, each carry a `data-block` of their own ``、`One granularity per page`、`` An item may also carry `marks` ``。
- 新節的標題 `## Direction sketch` 不得含 `Check it served`、`Review it yourself`、`Return`、`Widths` 這些既有測試用來切節的字，且插在 `## Before drawing` 之前，不落在 `## Check it served`、`## Review it yourself`、`## Return` 任兩節之間。
- 測試檔：`'use strict'`、CommonJS `require`、4 個空格縮排、`node:test` + `node:assert/strict`（同 `tests/design-use-block.test.js:1-9`）。新測試檔要 `git add` 後 `tests/source.test.js` 才看得到（`CONTRIBUTING.md:24`）。
- 實作者只跑：`node --test tests/mockup-sketch.test.js tests/agents.test.js tests/design-guide.test.js tests/design-rules.test.js tests/design-use-block.test.js tests/design-widths.test.js tests/fanout-text.test.js tests/mockup-roles.test.js tests/render-states.test.js tests/situation.test.js tests/tune-overlay.test.js`，不跑全套。
- 不動版本號（`CONTRIBUTING.md:29`：只用 `scripts/version.js`，land 時做）。

## Risks

- D 的 `direction.md` 尚未存在（context.md 第 1 條），若 D 的 `## Sketch reading` 標題拼法與 index 不同，Task 1 的 direction.md 斷言會失敗 — Task 1 — 第 1 步先 `Grep` `^## Sketch reading$` 於 `skills/fankeel-design/direction.md`，沒有就停下回報，不改測試去遷就。
- `tests/design-widths.test.js:31` 以未錨定的 `indexOf('## Check it served')` 比 `## Widths` 的位置；新節內文若出現 `## Check it served` 字樣會讓它先被找到 — Task 1 — 新節只寫「the served check below」，不寫該標題字樣；第 5 步跑 `tests/design-widths.test.js` 確認。
- 「只跑一張 render shot」與「維持現狀那張要從現行頁面的 DOM 起手」衝突：取 DOM 也是跑一次 `render.js` — Task 1 — agent 文字明寫取現行頁面 DOM 那次不算檢查用的那張 shot，檢查只拍一張。
- 新節若插錯位置，`tests/situation.test.js:132-133` 的節序斷言或 `tests/agents.test.js:258-260` 的切節會壞 — Task 1 — 第 4 步跑全部 11 個讀 agent 檔的測試。

## Task 1: mockup agent 的草圖分支

**Files:**
- Modify: `agents/fankeel-mockup.md` — 新增 `## Direction sketch` 一節；改 frontmatter `description`、`## Use` 段、`## Review it yourself` 開頭、`## Return` 結尾
- Read: `skills/fankeel-design/direction.md` — D 組的 `## Sketch reading` 一節（只確認它存在、標題拼法）
- Read: `tests/design-use-block.test.js` — 測試檔寫法
- Test: `tests/mockup-sketch.test.js`

**Interfaces:**
- Consumes: `skills/fankeel-design/direction.md` 的 `## Sketch reading` 一節（index `## 共用介面`，D 產出）；`direction sketch: <字母> <名字> — <繞著什麼組織>` prompt 第一行前綴（index `## 共用介面`，D 產出）；其後的 `grain: <layout|detail>` 與加畫時的 `add to: <既有草圖路徑>` 兩行（index `## 共用介面`，D 產出）
- Produces: none

**Dispatch:** implementer, opus, high — architectural floor (dispatchFor)

1. 確認 D 已完成：用 `Grep` 在 `skills/fankeel-design/direction.md` 找 `^## Sketch reading$`。找不到就停下，回報「D 的 direction.md 沒有 `## Sketch reading`」，不往下做。

2. Write the failing test. 新建測試檔。

In `tests/mockup-sketch.test.js`, the whole file:

```js
'use strict';

// docs/90-agent/plans/2026-11-19-design-entry-gate-design.md §8: a prompt
// opening `direction sketch:` gets the sketch branch of the mockup agent —
// only the layout layer that direction.md's `## Sketch reading` lists, drawn
// without `## Use`, static, one lint and one render shot, no reviewer, and
// the url returned. The full mockup's flow is unchanged.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const RAW = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-mockup.md'), 'utf8');
const flat = (s) => s.replace(/\s+/g, ' ');
const section = (heading) => {
    const parts = RAW.split('\n' + heading + '\n');
    assert.ok(parts[1], 'agents/fankeel-mockup.md has a ' + heading + ' section');
    return flat(parts[1].split('\n## ')[0]);
};

test('the sketch section sits before ## Before drawing and says it overrides what follows', () => {
    const at = RAW.indexOf('\n## Direction sketch\n');
    assert.ok(at > 0, 'agents/fankeel-mockup.md has a ## Direction sketch section');
    assert.ok(at < RAW.indexOf('\n## Before drawing\n'), '## Direction sketch comes before ## Before drawing');
    const body = section('## Direction sketch');
    assert.ok(body.includes('A prompt whose first line begins `direction sketch:`'));
    assert.ok(body.includes('everything after this section gives way to these rules'));
});

test('a sketch reads only what direction.md ## Sketch reading lists, and that section exists', () => {
    const body = section('## Direction sketch');
    assert.ok(body.includes('`<plugin>/skills/fankeel-design/direction.md`'));
    assert.ok(body.includes('Read only what the `## Sketch reading` table of `direction.md` lists'));
    assert.ok(body.includes('Open no catalogue entry and load no skill'));
    const direction = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'direction.md'), 'utf8');
    assert.match(direction, /\n## Sketch reading\n/);
});

test('a sketch is drawn without ## Use, static, first screen only, no phone frame', () => {
    const body = section('## Direction sketch');
    assert.ok(body.includes('Draw it without `## Use`'));
    assert.ok(body.includes('no `<script>`, no `data-block`, no `data-state` siblings — no empty, loading or error state'));
    assert.ok(body.includes('no phone frame'));
    assert.ok(body.includes('A sketch ignores `also draw a phone frame`'));
    assert.ok(body.includes('`layout` grain draws the first screen only'));
    assert.ok(body.includes("The prompt's `grain:` line picks the grain; with none it is `layout`"));
    assert.ok(body.includes('the main-operation screen too — draw it as a second frame'));
    assert.ok(body.includes('A prompt with an `add to: <path>` line adds that'));
    assert.ok(body.includes('changes nothing in the first'));
});

test('a sketch runs the lint and one render shot, dispatches no review and is never tuned', () => {
    const body = section('## Direction sketch');
    assert.ok(body.includes('one render shot (step 3) and the lint (step 4)'));
    assert.ok(body.includes('take no second shot'));
    assert.ok(body.includes('It dispatches no review: no `fankeel:fankeel-render-reviewer`, no module reviewer'));
    assert.ok(body.includes('It is never tuned'));
});

test('the ## Use rule, the review section and the return each make way for the sketch', () => {
    assert.ok(flat(RAW).includes('except a direction sketch, which draws from the prompt\'s `Q` lines'));
    assert.ok(flat(RAW).includes('return one line asking for it and draw nothing'));
    assert.ok(section('## Review it yourself').includes('A direction sketch dispatches no review'));
    assert.ok(section('## Return').includes('A direction sketch returns the served url'));
    const desc = /\ndescription: (.*)\n/.exec(RAW)[1];
    assert.ok(desc.includes('a `direction sketch:` prompt gets a static, unreviewed layout sketch'));
});
```

3. Run it and watch it fail:

```
node --test tests/mockup-sketch.test.js
```

Expected: 5 failures（第一個是 `agents/fankeel-mockup.md has a ## Direction sketch section`）。

4. Write the minimal implementation, five edits in `agents/fankeel-mockup.md`.

4a. In `agents/fankeel-mockup.md`, replace the frontmatter `description:` line (line 3, one line) with:

```md
description: Draws the design stage's mockup — one HTML page built from the project's own stylesheets and rendered DOM, every changed block carrying data-block — then dispatches its own render reviewer and one reviewer per rule module, fixes polish once, and returns only their conclusions; in a tuning loop, rewrites only the one block a request names; a `direction sketch:` prompt gets a static, unreviewed layout sketch and its url. Reads fankeel's design guide, then loads every design skill the prompt names, before drawing. Pinned to opus; the dispatching session passes a model only when design.mockup names another.
```

4b. In `agents/fankeel-mockup.md`, between the opening paragraph (ends `or — in a tuning loop — change one block of a page that already exists.`) and `## Before drawing`, insert this section, with one blank line above and below:

```md
## Direction sketch

A prompt whose first line begins `direction sketch:` asks for one of the
four layout sketches the design stage draws before the user picks a
direction (`<plugin>/skills/fankeel-design/direction.md`). A sketch is a
question put to the user, not a page to approve, and everything after this
section gives way to these rules for it:

- Read only what the `## Sketch reading` table of `direction.md` lists:
  those sections of `design-guide.md`, and the part of each module the
  table names, for each module the prompt also lists. Open no catalogue
  entry and load no skill.
- Draw it without `## Use`: the prompt carries the Situation's `Q` lines
  and, on its first line, what the sketch is organised around; draw the
  screen that answers them that way.
- Static: no `<script>`, no `data-block`, no `data-state` siblings — no
  empty, loading or error state — and no typical/extreme switch. Link the
  project's real stylesheets, at the project's width, with the data the
  prompt carries. The sketch named `維持現狀` or `照既有畫面` starts from the
  real page's DOM (`## Built from the project's own parts`); that
  `render.js` run is not the check's shot.
- One frame at the desktop width, and no phone frame — except where the
  prompt's module paths include `rules/mobile-web.md` (the task is itself a
  phone screen): its one frame is at the narrowest `.fankeel/render.json`
  page of 480 or less, else 390. A sketch ignores `also draw a phone frame`.
- The prompt's `grain:` line picks the grain; with none it is `layout`.
  `layout` grain draws the first screen only. `grain: detail` asks for
  the main-operation screen too — draw it as a second frame beside the
  first on the same page. A prompt with an `add to: <path>` line adds that
  frame to the sketch page at <path> and changes nothing in the first.
- Check it with step 1 of the served check below (or the prompt's `served:`
  line), one render shot (step 3) and the lint (step 4): fix what the lint
  prints and run the lint again, but take no second shot, request no
  stylesheet and shoot no extreme state.
- It dispatches no review: no `fankeel:fankeel-render-reviewer`, no module
  reviewer. It is never tuned.
```

4c. In `agents/fankeel-mockup.md`, replace the paragraph

```text
A front-end prompt carries a `## Use` block: one job story per screen.
Draw each screen for its story. If a front-end prompt arrives without
`## Use`, return one line asking for it and draw nothing.
```

with this, in `agents/fankeel-mockup.md`:

```md
A front-end prompt carries a `## Use` block: one job story per screen —
except a direction sketch, which draws from the prompt's `Q` lines
(`## Direction sketch`). Draw each screen for its story. If any other
front-end prompt arrives without `## Use`, return one line asking for it
and draw nothing.
```

4d. In `agents/fankeel-mockup.md`, under `## Review it yourself`, replace the last paragraph of that section

```text
A tuning request dispatches no review: it changes one named block, and the
gate's review already stands for the rest of the page.
```

with this, in `agents/fankeel-mockup.md`:

```md
A tuning request dispatches no review: it changes one named block, and the
gate's review already stands for the rest of the page. A direction sketch
dispatches no review either: the user's pick at gate B is its review, and
the full mockup drawn from that pick gets this section whole.
```

4e. In `agents/fankeel-mockup.md`, at the end of `## Return` (after `that url rather than serving the page again.`), add one blank line and:

```md
A direction sketch returns the served url, the directory being served and
the page's path, one line each, then each lint line it could not fix — no
block list, no screen line and no `quality:` line, since nothing reviewed
it.
```

5. Run it and watch it pass, together with every test that reads the agent file:

```
node --test tests/mockup-sketch.test.js tests/agents.test.js tests/design-guide.test.js tests/design-rules.test.js tests/design-use-block.test.js tests/design-widths.test.js tests/fanout-text.test.js tests/mockup-roles.test.js tests/render-states.test.js tests/situation.test.js tests/tune-overlay.test.js
```

Expected: all pass（`tests/render-states.test.js` 與 `tests/tune-overlay.test.js` 裡標 `@slow` 的在沒有瀏覽器時 skip）。

6. Commit:

```
git add agents/fankeel-mockup.md tests/mockup-sketch.test.js
git commit -m "feat: mockup agent sketch branch for direction sketch prompts"
```

## Coverage

| promise | task |
|---|---|
| prompt 以 `direction sketch:` 開頭時：只讀第 3 節的版面層清單；沒有 `## Use` 也畫；靜態；不派 render reviewer 與模組 reviewer；只跑 lint 與一張 render shot；回傳網址。 | Task 1 |
| 加畫（`detail`）的 prompt 形狀：同一張草圖多一個主要操作畫面。 | Task 1 |
| 完整圖的流程不變。 | Task 1 |
