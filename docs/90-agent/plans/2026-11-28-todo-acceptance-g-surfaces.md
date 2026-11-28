---
status: design-intent
task: task-20261128T145612
---

# TODO 驗收三段 — G surfaces Implementation Plan

**Goal:** 三個不屬其他組、還在教或讀「完成條件：」的地方改成三段：controller 規則句、station 的「記成 TODO」、Pane 的 TODO 詳情。
**Architecture:** lib/stages.js 的 `TODO wanted:` 規則句改教三段，長度不增加（render.test.js 的 2400 上限不動）。scripts/station.js `addTodoFile` 在 `fromLine` 之後、`add` 之前跑 A 組的 `lint`（state decision、無 `--from`），通過才用 B 組 `add(…, { accept: acceptHash(body) })` 寫入，所以 C 組「todo-check 的舊格式旗標」不會把 station 寫的條目算成新問題。hooks/pane-survey.ts `parseTodoEntry` 先讀 `## 驗收` 的 `- ` 項目當 `done`，並把那一段從 `body` 拿掉（詳情頁把 `done` 畫在最後，不畫兩次）；沒有 `## 驗收` 項目時照舊讀「完成條件：」那一行，已結的舊條目照樣有內容。
**Tech Stack:** Node >=22.13（package.json `engines`），只用 node 內建模組，`node --test`；hooks/*.ts 由 node 直接 import（tests/pane-survey.test.js:14）。
**Spec:** [2026-11-28-todo-acceptance-design.md](2026-11-28-todo-acceptance-design.md)
**Planned at:** 259f4d72d

## Global Constraints

- package.json:7-9 `"node": ">=22.13"`；package.json 沒有 `dependencies`，不准新增任何套件。
- 測試是 `node --test`，一個行為一支檔（.fankeel/map.md）；暫存目錄一律從 `tests/tmp.js` 取。測試名稱含 `@slow` 的不進 `test:fast`（package.json:12）；tests/station-todo-files.test.js 的 POST 測試名稱保留 `@slow`。
- 縮排照各檔原樣：lib/stages.js、scripts/station.js 4 格、`'use strict'`；hooks/*.ts 2 格、不加分號；tests/stages.test.js 2 格；tests/station-todo-files.test.js、tests/pane-survey.test.js、tests/pane-todo-press.test.js 4 格。
- CJK 直接寫，不用 `\u` 跳脫。
- hooks/ 的模組不能 require lib/（tests/pane-survey.test.js:3「The engine cannot require lib/, so each rule is pinned here to the code it copies」）：`## 驗收` 的讀法在 pane-survey.ts 裡照 lib/todolint.js `blocks()` 重寫一份，由測試對 `sections(text).accept` 釘住。
- tests/render.test.js 的 2400 上限不准提高。現況（259f4d72d 實跑）：build renderResume 2384、station serving 60 的 build 2389。新規則句 109 字元，舊的 111，所以只會變短。
- `lib/render.js:207` `HUMAN_ONLY` 以 `/^TODO wanted:/` 認這條規則，tests/inject-machine.test.js:47-48 與 tests/render-machine.test.js:32 也找 `TODO wanted`：規則句開頭 `TODO wanted: ` 不准動。
- scripts/station.js 2106 行，超過 READ_CAP 1500：只改 `addTodoFile`（:404-428），`require` 寫在函式裡，不動檔頭的 require 區（鄰居 session 可能也在改這支檔）。
- 每個 implementer 只跑自己 Test: 列的檔，不跑整套。

## Risks

- A 組 `lint` 或 B 組 `add({ accept })` 還沒落地 — 打到 Task 2、3 — Task 2 第 1 步先跑 `node -e` 確認 `lint` 與 `acceptHash` 是函式、`add` 寫得出 `accept:`；不是就停下回報。
- B 組 `lockedOf` 把「有 `## 驗收`」的條目當受管，fixture 裡用假 sha `lib.close` 的條目若改成三段會 throw — 打到 Task 2 — fixture 的三條 `lib.add` 照舊用舊的 `BODY`，只有 POST 送的 body 用三段的 `FILED`。
- `parseTodoEntry` 把 `## 驗收` 段從 `body` 拿掉，跟 `todo.parse(text).body` 不再逐行相等 — 打到 Task 3 — 舊條目（沒有 `## 驗收`）的相等測試照舊；三段條目另寫斷言，明說拿掉的是哪幾行。
- 規則句變短後 tests/render.test.js 的尺寸測試照舊通過 — 打到 Task 1 — Task 1 第 4 步實跑 tests/render.test.js。

## Task 1: controller 規則句教三段

**Files:**
- Modify: `lib/stages.js` — 第 925 行 `TODO wanted:` 規則句
- Test: `tests/stages.test.js`
- Read: `tests/render.test.js` — 2400 上限（:802-864），只跑不改

**Interfaces:**
- Consumes: none
- Produces: `controlFor(stage, …).rules[1]` 等於 `TODO wanted: reader checks it's new; implementer: \`todo.js new\` 要做的/驗收/不算完成, returns file; you run commit.js.`

**Components:** none
**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 在 `tests/stages.test.js`，把第 1190 行換成：

```js
    assert.equal(rules[1], 'TODO wanted: reader checks it\'s new; implementer: `todo.js new` 要做的/驗收/不算完成, returns file; you run commit.js.', stage);
```

   在 `tests/stages.test.js`，第 1183-1184 行的註解換成：

```js
// todo-5: a TODO the user asks for mid-stage lands that turn, through a
// reader and an implementer, rather than as a note that waits for down.
// todo-acceptance §1: the entry is written in three sections, 要做的／驗收／不算完成.
```

2. Run it and watch it fail.

```
node --test --test-name-pattern="land an asked-for TODO" tests/stages.test.js
```

   Expected: 7 個 stage 都 `AssertionError`，實際值還是 `+「完成條件：」`。

3. Write the minimal implementation. 在 `lib/stages.js`，第 925 行換成：

```js
    // todo-acceptance §1 (2026-11-28): the entry is three sections, not a
    // 完成條件 line; two characters shorter, under tests/render.test.js's 2400.
    'TODO wanted: reader checks it\'s new; implementer: `todo.js new` 要做的/驗收/不算完成, returns file; you run commit.js.',
```

4. Run it and watch it pass, and the size caps with it.

```
node --test --test-name-pattern="land an asked-for TODO" tests/stages.test.js
node --test tests/render.test.js tests/render-machine.test.js tests/inject-machine.test.js
```

   Expected: 全綠；render.test.js 印出的 build renderResume 不超過 2384。

5. Commit：`feat: controller 的 TODO 規則句改教三段`。

## Task 2: station 記成 TODO 走 lint 並蓋 accept:

**Files:**
- Modify: `scripts/station.js:404-428` — `addTodoFile` 在 `fromLine` 後跑 `lint`，`add` 帶 `accept`
- Test: `tests/station-todo-files.test.js`
- Read: `lib/todolint.js` — `lint`、`acceptHash`（A 組，index `## 共用介面`）
- Read: `lib/todo.js` — `add(root, { …, accept })`、`parse(text).accept`（B 組，index `## 共用介面`）

**Interfaces:**
- Consumes: `lint(text, { state, froms: string[], root, plugin }) → string[]`、`acceptHash(text) → string`（`lib/todolint.js`，A）；`add(root, { …原欄位, accept })`、`parse(text).accept`（`lib/todo.js`，B）；todo-check 的舊格式旗標（C，index `## 共用介面` 同名一列）
- Produces: POST /todo 在資料夾模式：body 沒過 lint 回 400，內文 `entry lint — <第一條違規>`，之後每行一條；過了就寫一條帶 `accept: <64 hex>` 的 decision 條目、回 201 與 id

**Components:** none
**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 先驗上游已落地（Risk 1）。要印 `function function true`：

```
node -e "const l=require('./lib/todolint.js');const t=require('./lib/todo.js');const h='a'.repeat(64);console.log(typeof l.lint,typeof l.acceptHash,t.parse(t.serialize({label:'',title:'t',description:'d',state:'decision',link:'',group:'',timing:'',stamp:'',accept:h,done:null,body:'b'})).accept===h)"
```

   不是就停下，把輸出回報。

2. Write the failing test. 在 `tests/station-todo-files.test.js`，`const tmp = require('./tmp.js');` 之後加：

```js
const { acceptHash } = require('../lib/todolint.js');
```

   在 `tests/station-todo-files.test.js`，`const BODY = …;` 之後加：

```js
// todo-acceptance §2: what 記成 TODO sends now — the three sections the entry lint
// (lib/todolint.js) asks of a decision entry. The fixture's own entries keep BODY:
// they are closed with a made-up sha, which an entry with ## 驗收 would refuse.
const FILED = ['From the station, 2026-10-02: a question raised in the middle of a session and parked here.', '',
    '## 要做的', '- docs/station.md 寫下這個問題的決定', '',
    '## 驗收', '- user: docs/station.md 「這樣決定可以」', '',
    '## 不算完成', '- touch: docs/todo/a-1.md'].join('\n');
```

   在 `tests/station-todo-files.test.js`，第 75-102 行整段 `test('POST /todo in folder mode …')` 換成：

```js
test('POST /todo in folder mode writes an entry file with its body and accept: and no TODO.md; a refused one leaves no file @slow', async () => {
    const f = fixture();
    const { serve } = require('../scripts/station.js');
    const s = await serve({ configDir: f.cfg, roots: [f.r1], port: 0, idleMs: 60e3, open: false });
    try {
        const data = await request(s.url + 'station/station-data.js');
        const nonce = /"nonce":"([^"]+)"/.exec(data.text)[1];
        const post = (o) => request(s.url + 'todo', new URLSearchParams(Object.assign({ nonce, root: f.r1, id: SID }, o)).toString());
        const dir = path.join(f.r1, 'docs', 'todo');
        const before = fs.readdirSync(dir).sort();
        const dead = await post({ text: FORM('死連結'), link: 'docs/nope.md', body: FILED });
        assert.deepEqual([dead.status, dead.text.startsWith('dead link — docs/nope.md')], [400, true]);
        assert.deepEqual(fs.readdirSync(dir).sort(), before, 'a refused entry leaves no file');
        const plain = await post({ text: '〔station〕a new question', link: 'docs/station.md', body: FILED });
        assert.equal(plain.status, 400);
        assert.ok(plain.text.startsWith('no gap — the description needs 現在：'), plain.text);
        assert.deepEqual(fs.readdirSync(dir).sort(), before, 'a plain line leaves no file');
        const prose = await post({ text: FORM('沒有三段'), link: 'docs/station.md', body: BODY });
        assert.equal(prose.status, 400);
        assert.ok(prose.text.startsWith('entry lint — 缺標題 ## 要做的'), prose.text);
        assert.deepEqual(fs.readdirSync(dir).sort(), before, 'a body without the three sections leaves no file');
        const ok = await post({ text: FORM('一個新問題'), link: 'docs/station.md', body: FILED });
        assert.equal(ok.status, 201, ok.text);
        assert.equal(ok.text.trim(), 'station-1');
        const made = lib.parse(fs.readFileSync(path.join(dir, 'station-1.md'), 'utf8'));
        assert.deepEqual([made.label, made.state, made.link, made.body], ['station', 'decision', 'docs/station.md', FILED]);
        assert.deepEqual([made.title, made.description], ['station｜一個新問題', GAP]);
        assert.equal(made.accept, acceptHash(FILED), 'the entry carries the hash of its three sections, as todo.js new stamps it');
        assert.equal(fs.existsSync(path.join(f.r1, 'TODO.md')), false, 'no TODO.md is written');
    } finally {
        s.close();
    }
});
```

3. Run it and watch it fail.

```
node --test tests/station-todo-files.test.js
```

   Expected: POST 測試紅 — `prose` 回 201（沒有 lint），或 `ok` 回 400，內文是 todo-check 的舊格式旗標（station-1: open entry has no accept:）。

4. Write the minimal implementation. 在 `scripts/station.js`，第 404-428 行（註解加 `function addTodoFile` 整段）換成：

```js
// 記成 TODO where the project keeps entry files: the entry is written through
// `lib/todo.js`'s `add`, the one writer, with the body the form sent, and the
// same before-and-after `check()` on the project directory decides — a
// problem the folder has now that it did not have before (a dead link; a `thin body` is only a warning now) is the refusal, and the file comes out again.
// todo-acceptance §2: the body passes the entry lint `todo.js new` runs
// (lib/todolint.js, as a decision entry with no --from) before anything is
// written, and the entry carries the accept: hash of its three sections —
// without it todo-check's `no accept` is a new problem and refuses it below.
function addTodoFile(dir, text, link, body) {
    if (!String(text || '').trim()) return { status: 400, text: 'empty entry — nothing to write' };
    const { lint, acceptHash } = require('../lib/todolint.js');
    const key = (p) => p.kind + '\n' + p.detail;
    const had = new Map();
    for (const p of todoCheck.check(dir).problems) had.set(key(p), (had.get(key(p)) || 0) + 1);
    const filed = String(body || '').trim();
    let made;
    try {
        const fields = todoFiles.fromLine(text, link, 'decision');
        const said = lint(filed, { state: fields.state, froms: [], root: dir, plugin: path.join(__dirname, '..') });
        if (said.length) return { status: 400, text: 'entry lint — ' + said.join('\n') };
        made = todoFiles.add(dir, Object.assign(fields, { body: filed, accept: acceptHash(filed) }));
    } catch (e) {
        return { status: 400, text: e.message };
    }
    const seen = new Map();
    for (const p of todoCheck.check(dir).problems) {
        seen.set(key(p), (seen.get(key(p)) || 0) + 1);
        if (seen.get(key(p)) > (had.get(key(p)) || 0)) {
            fs.unlinkSync(made.path);
            return { status: 400, text: p.kind + ' — ' + p.detail };
        }
    }
    return { status: 201, text: made.id };
}
```

5. Run it and watch it pass.

```
node --test tests/station-todo-files.test.js
```

   Expected: 5 個測試全綠。

6. Commit：`feat: station 記成 TODO 先過條目 lint 並蓋 accept:`。

## Task 3: Pane 詳情讀 `## 驗收`

**Files:**
- Modify: `hooks/pane-survey.ts` — `parseTodoEntry` 先讀 `## 驗收` 的項目當 `done`、把那段從 `body` 拿掉；沒有項目時照舊讀「完成條件：」
- Test: `tests/pane-survey.test.js`
- Test: `tests/pane-todo-press.test.js`
- Read: `lib/todolint.js` — `sections`（A 組）：測試用它釘住 `done` 的讀法
- Read: `hooks/pane-status.ts` — `detailBlock`（:754-772）把 `done` 畫在最後、前面加 `survey.done`（`完成條件：`），不改
- Read: `hooks/pane.ts` — :914 `parseTodoEntry` 的唯一呼叫點，形狀不變所以不改

**Interfaces:**
- Consumes: `sections(text) → { accept: [{ raw, … }] }`（`lib/todolint.js`，A，只在測試裡）
- Produces: `parseTodoEntry(id, text) → TodoEntry` 形狀不變；條目有 `## 驗收` 項目時 `done` 是那些項目（`- ` 之後的字）以 `\n` 相接，`body` 少了 `## 驗收` 標題到下一個標題前的那幾行；沒有項目時 `done`、`body` 照舊

**Flows:** none
**Components:** none
**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 在 `tests/pane-survey.test.js`，第 253 行（`an entry with no frontmatter …` 那個測試的 `});`）之後加：

```js
const { sections } = require('../lib/todolint.js');
// todo-acceptance §1: docs-23 as group E rewrites an open entry — a source line, then 要做的, 驗收 and 不算完成.
const DOCS_23_NEW = [
    '---',
    'label: docs',
    'title: docs｜一次研究很多題沒有說明',
    'description: 現在：guide 12 頁沒有一頁說要同時研究很多題時怎麼做。',
    'state: ready',
    '---',
    '',
    '來源：docs-23 的重寫。',
    '',
    '## 要做的',
    '- docs/01-guide/getting-started.md 新增「一次研究很多題」一節',
    '',
    '## 驗收',
    '- run: node --test tests/getting-started.test.js',
    '- user: docs/01-guide/getting-started.md 「這節看得懂」',
    '',
    '## 不算完成',
    '- touch: tests/skill-size.test.js',
    '',
].join('\n');

test('parseTodoEntry reads the ## 驗收 items lib/todolint.js sections reads as done, and leaves that section out of the body', async () => {
    const { parseTodoEntry } = await load();
    for (const text of [DOCS_23_NEW, DOCS_23_NEW.replace(/\n/g, '\r\n')]) {
        const e = parseTodoEntry('docs-23', text);
        assert.equal(e.done, sections(text).accept.map((a) => a.raw).join('\n'));
        assert.equal(e.done, 'run: node --test tests/getting-started.test.js\nuser: docs/01-guide/getting-started.md 「這節看得懂」');
        assert.deepEqual(e.body, ['來源：docs-23 的重寫。', '', '## 要做的', '- docs/01-guide/getting-started.md 新增「一次研究很多題」一節', '',
            '## 不算完成', '- touch: tests/skill-size.test.js']);
        assert.equal(e.state, 'ready');
    }
});

test('a ## 驗收 with no items falls back to the 完成條件 line, and a done entry with both reads the items', async () => {
    const { parseTodoEntry } = await load();
    const empty = parseTodoEntry('x-5', '---\ntitle: t\n---\n## 驗收\n\n完成條件：舊的一行\n');
    assert.equal(empty.done, '舊的一行');
    assert.deepEqual(empty.body, ['## 驗收', '', '完成條件：舊的一行']);
    const both = parseTodoEntry('x-6', '---\ntitle: t\nstate: done\n---\n完成條件：舊的\n\n## 驗收\n- run: node scripts/a.js\n');
    assert.equal(both.done, 'run: node scripts/a.js');
    assert.deepEqual(both.body, ['完成條件：舊的', '']);
});
```

   在 `tests/pane-todo-press.test.js`，第 58 行 `const T12 = …;` 之後加：

```js
// todo-acceptance §1: todo-12 rewritten in three sections — its ## 驗收 item is drawn where 完成條件 was.
const T12_NEW = ['---', 'title: 盤點｜已做完未關', 'description: 12 條 TODO 做完了卻沒關', 'state: ready', 'label: todo', '---', '',
    '逐條找做完它的 commit。', '', '## 要做的', '- scripts/todo.js 關掉做完的', '', '## 驗收', '- run: node scripts/a.js', '',
    '## 不算完成', '- touch: docs/a.md'].join('\n');
```

   在 `tests/pane-todo-press.test.js`，第 108 行（`a survey-2.md with three do-now rows …` 那個測試的 `});`）之後加：

```js
test('an opened TODO in three sections shows its ## 驗收 item under 完成條件 once, and its other sections as body', async () => {
    const m = await hook('pane-status.ts');
    const p = await hook('pane.ts');
    const sv = await hook('pane-survey.ts');
    const survey = p.surveyNext(sv.parseSurvey(REPORT), entry.route);
    const open = base({ survey, todoOpen: { id: 'todo-12', entry: sv.parseTodoEntry('todo-12', T12_NEW) }, todoCur: 'todo-12' });
    const detail = words(m.statusRows(open), 'survey');
    assert.ok(detail.includes('完成條件：run: node scripts/a.js'), detail.join(' | '));
    assert.equal(detail.filter((t) => t.includes('run: node scripts/a.js')).length, 1, detail.join(' | '));
    assert.ok(detail.includes('## 要做的') && detail.includes('- scripts/todo.js 關掉做完的'), detail.join(' | '));
    assert.ok(!detail.includes('## 驗收'), detail.join(' | '));
});
```

   在 `tests/pane-todo-press.test.js`，第 423 行（`tick: an open TODO's file is read again each tick …` 那個測試的 `});`）之後加：

```js
test('pane.ts pressed: a TODO file in three sections opens with its ## 驗收 item drawn', async () => {
    const r = await rig(Object.assign({}, withSurvey, { [ROOT + '/docs/todo/todo-12.md']: T12_NEW }));
    await r.open('todo-12');
    const open = await r.drawn();
    assert.ok(open.includes('完成條件：run: node scripts/a.js'), 'the 驗收 item is drawn where 完成條件 was');
    assert.ok(!open.includes('## 驗收'), 'the 驗收 heading is not drawn as a body line');
});
```

2. Run it and watch it fail.

```
node --test tests/pane-survey.test.js tests/pane-todo-press.test.js
```

   Expected: 新加的 4 個測試紅 — `done` 是 `''`、`body` 還含 `## 驗收`；其餘照舊綠。

3. Write the minimal implementation. 在 `hooks/pane-survey.ts`，第 182-183 行（`// lib/todo.js DONE_LINE …` 與 `const DONE = …`）之後加：

```ts
// lib/todolint.js blocks(): `## 驗收` on a line of its own (right-trimmed) opens the section, the next `#` heading
// ends it, and each `- ` line in it is one item, the text after `- ` trimmed (todo-acceptance §1). The first such
// heading is the one read.
const HEADING = /^#{1,6} /
const ACCEPT = '## 驗收'
function acceptBlock(lines: string[]): { items: string[]; from: number; to: number } {
  const from = lines.findIndex((l) => l.replace(/[ \t]+$/, '') === ACCEPT)
  if (from < 0) return { items: [], from, to: from }
  const items: string[] = []
  let to = from + 1
  for (; to < lines.length; to++) {
    const line = lines[to]!.replace(/[ \t]+$/, '')
    if (HEADING.test(line)) break
    if (line.startsWith('- ')) items.push(line.slice(2).trim())
  }
  return { items, from, to }
}
```

   在 `hooks/pane-survey.ts` 的 `parseTodoEntry` 裡，第 197-209 行（`const rest = …` 到 `done = [first, ...more].join('\n').trim()` 那個 `if` 的 `}`）換成：

```ts
  const rest = (m ? src.slice(m[0].length) : src).trim()
  const lines = rest ? rest.split(/\r?\n/) : []
  // An entry in the three sections: its 驗收 items are what counts as done, and the full view draws them last
  // (hooks/pane-status.ts detailBlock), so the section is not in the body too. An older entry, or one whose
  // 驗收 has no items, keeps its 完成條件 line.
  const acc = acceptBlock(lines)
  const body = acc.items.length ? [...lines.slice(0, acc.from), ...lines.slice(acc.to)] : lines
  let done = acc.items.join('\n')
  const at = done ? -1 : body.findIndex((l) => DONE.test(l))
  if (at >= 0) {
    const first = (DONE.exec(body[at]!) || ['', ''])[1]!.trim()
    const more: string[] = []
    for (const l of body.slice(at + 1)) {
      if (!l.trim()) break
      more.push(l.trim())
    }
    done = [first, ...more].join('\n').trim()
  }
```

   在 `hooks/pane-survey.ts`，第 185-186 行的註解換成：

```ts
// One TODO entry file's text → what the TODO tab's full view draws. The title falls back to the id, as the
// mod's listing does (hooks/pane.ts todosOf). `done` is the ## 驗收 items, else the 完成條件 line.
```

4. Run it and watch it pass.

```
node --test tests/pane-survey.test.js tests/pane-todo-press.test.js tests/pane-todo.test.js
```

   Expected: 全綠；tests/pane-todo.test.js 用舊格式的 `FILE`，沒有改也照舊綠。

5. Commit：`feat: Pane 的 TODO 詳情讀 ## 驗收，舊條目照舊讀完成條件`。

## Coverage

| promise | task |
|---|---|
| 未結條目的 body 有三個標題：`## 要做的`、`## 驗收`、`## 不算完成`，各至少一個 `- ` 項目。來源段照舊寫在三段之前。 | 不屬本組 — A 組（lib/todolint.js）；Task 2 的 `FILED` 與 Task 3 的 `DOCS_23_NEW` 照這個形狀寫 |
| `## 要做的` 每一項以一個 repository 路徑開頭，後面可以接說明。路徑不存在時要寫「（新檔）」，而且它的上層目錄要存在。下列路徑不算數：`package.json`、`CHANGELOG.md`、`.claude-plugin/` 下的檔、`docs/90-agent/todo/`、`docs/90-agent/records/`。 | 不屬本組 — A 組（lib/todolint.js） |
| `## 驗收` 每一項以 `run:`、`measure:` 或 `user:` 開頭，沒有第四種： | 不屬本組 — A 組（lib/todolint.js）；Task 3 讀這些項目給 Pane 詳情 |
| `## 不算完成` 每一項以 `touch:`、`limit:` 或 `skip:` 開頭，沒有散文項目： | 不屬本組 — A 組（lib/todolint.js） |
| decision 條目的驗收就是使用者的決定：至少一條 `user:`。 | 不屬本組 — A 組（lib/todolint.js）；Task 2 的 station 條目是 decision，`FILED` 帶一條 `user:` |
| watch／blocked 條目同樣三段；它們的 `run:`／`measure:` 在 new 時不要求紅（觸發條件還沒發生），轉成 ready 時才要求（見 2）。 | 不屬本組 — A 組（lib/todolint.js） |
| 「完成條件：」那一行由 `## 驗收` 取代；docs/90-agent/reference/todo.md 與 agents/fankeel-todo-writer.md 改寫成三段。 | Task 1（lib/stages.js 規則句）、Task 3（Pane 詳情讀 `## 驗收`）；reference/todo.md 與 todo-writer 是 C 組 Task 3，技能檔與 registry 是 F 組 |
| 缺標題、標題下沒有項目、項目開頭不是規定的幾種，就拒絕，訊息寫出哪一段哪一項。 | Task 2（station 送沒有三段的 body 回 `entry lint — 缺標題 ## 要做的`）；檢查本身在 A 組 |
| `user:` 沒有路徑、沒有「」引號，分開報。 | 不屬本組 — A 組（lib/todolint.js）；Task 2 經 `lint` 一併生效 |
| `measure:` 沒有比較符號或沒有數字就拒絕。 | 不屬本組 — A 組（lib/todolint.js）；Task 2 經 `lint` 一併生效 |
| 指令不經 shell 執行：拆成 argv 直接 spawn。出現 `;`、`&`、`|`、`` ` ``、`$(`、`>`、`<`（`measure:` 的比較符號除外，它在指令之後）、`..` 就拒絕。 | 不屬本組 — A 組（lib/todolint.js）；Task 2 傳 `plugin: path.join(__dirname, '..')` |
| ready 條目在 new 時把每條 `run:` 實際跑一次，必須紅（exit ≠ 0）；每條 `measure:` 跑一次，數字必須「還不滿足」比較。 | 不屬本組 — A 組（lib/todolint.js）；station 只寫 decision，不跑指令 |
| body 出現「判決」兩個字或 `docs/90-agent/judgements/` 下的路徑，就要求每一份被提到的判決都有路徑，而且有對應的 `--from`。 | 不屬本組 — A 組（lib/todolint.js）；Task 2 傳 `froms: []`，station 表單沒有 `--from`，引了判決的 body 被拒 |
| 通過後把三段的內容算一個 sha256，寫進 frontmatter 的 `accept:`。 | Task 2（station 條目帶 `accept: acceptHash(FILED)`）；`todo.js new` 那條路是 C 組 Task 1 |
| `todo.js done` 先重算三段的 sha256，跟 `accept:` 不同就拒絕：done 前手改驗收的那份不收。 | 不屬本組 — B 組（close） |
| `node scripts/todo-check.js` 對每條未結條目重算，不同就紅；suite 跑 todo-check，所以手改會在 suite 被抓到。 | Task 2 — station 寫的條目帶 `accept:`，不會多出舊格式旗標；檢查本身在 C 組 Task 2 |
| 要改驗收只有一條路：新子指令 `todo.js rewrite <id> --body <file> --why <一句話>`。 | 不屬本組 — C 組（scripts/todo.js） |
| 現有 `amend` 的 `--timing/--group/--stamp/--append` 不碰三段，照舊；`--append` 寫到三段裡面就拒絕。 | 不屬本組 — C 組（scripts/todo.js） |
| `--sha` 必須存在（`git cat-file -e <sha>^{commit}`），是 HEAD 的祖先，而且晚於這條條目第一次被 commit 的那個 commit。 | 不屬本組 — B 組（close） |
| 範圍（`<sha>`，或 `--commits a,b,c`）的 diff 至少碰到 `## 要做的` 一個算數的路徑。 | 不屬本組 — B 組（close） |
| `touch:` 點名的檔被改到、`limit:` 點名的檔有數字變大、`skip:` 點名的檔加了 skip 或刪了測試，就拒絕。 | 不屬本組 — B 組（close） |
| 每條 `run:` 在目前的 tree 跑，必須綠；每條 `measure:` 的數字必須滿足比較。 | 不屬本組 — B 組（close） |
| **基準要紅**：在暫存 worktree 檢出範圍起點的上一個 commit，只把範圍裡新增或修改的測試檔放上去，再跑一次 `run:`，必須紅。 | 不屬本組 — B 組（close） |
| 每條 `user:` 由 `--session <id>` 找到那個 session 的對話紀錄（scripts/conversation.js 讀的同一份 transcript），在 AskUserQuestion 的回答或使用者自己打的訊息裡，必須找得到引號裡那句話。 | 不屬本組 — B 組（close） |
| `--disposition abandoned` 與 `measured-no-change` 不跑 `run:`，但同樣要對話紀錄裡使用者的話。 | 不屬本組 — B 組（close） |
| 拒絕訊息逐條寫出哪一項沒過、跑的指令、exit code 或印出的數字。 | 不屬本組 — B 組（close）、C 組（todo.js done） |
| land 的 record.js closeLines（scripts/record.js:211）照舊印 done 指令，但要加上 `--session`；done 被拒時 land 停下、把訊息印給使用者，不另開路。 | 不屬本組 — C 組（scripts/record.js）、F 組（land 技能） |
| lib/upstream.js:16 的 `NEGATION` 把「別人、別家、別處、別的」排除在外。 | 不屬本組 — D 組 |
| `negations` 照舊掃表格列（判決有 205 處表格列寫了不採用，不能略過），只略過 `使用者原話` 那幾行與 `>` 引用列。 | 不屬本組 — D 組 |
| 改到 scripts/upstream.js:94 的 handoff-upstream 檢查，兩處現有測試照舊通過；回歸例用 inject-8 的兩份判決，誤抓從 9 條和 21 條降到只剩真正的不採用行，數字寫進測試。 | 不屬本組 — D 組 |
| 14 條 ready／decision、55 條 watch／blocked、inject-8、9、10，全部改成三段並過 lint（使用者 2026-11-28 選了「69 條未結全改」，加上那三條）。 | 不屬本組 — E 組；Task 3 讓重寫後的條目在 Pane 詳情照樣有內容 |
| ready 條目的 `run:` 照第 2 節必須現在是紅的；寫不出的，改成 decision，驗收是一條 `user:`，讓使用者決定怎麼驗，不用湊數的指令。 | 不屬本組 — E 組 |
| 重寫由 fankeel-todo-writer 分批做，每批跑 `node scripts/todo.js lint --all`（新子指令）與 `node scripts/todo-check.js`。 | 不屬本組 — E 組 |
| tests/todolint.test.js（新檔），每一種各一個先紅後綠的拒絕案例：缺段、錯開頭、`user:` 缺路徑、`user:` 缺引號、`measure:` 缺比較 | 不屬本組 — A 組 |
| tests/todo-done-verify.test.js（新檔），各一個被拒案例 | 不屬本組 — B 組 |
| tests/todo-rewrite.test.js（新檔）：`rewrite` 重跑 lint、更新 `accept:`、追加「驗收改過」；`amend --state ready` 重跑 lint；`--append` 寫進三段被拒。 | 不屬本組 — C 組 |
| lib/upstream.js 的回歸測試：inject-8 的兩份判決誤抓數。 | 不屬本組 — D 組 |
| verify 的 mutation：lib/todolint.js 與 close 裡每一條檢查各拿掉一次，上面對應的測試要紅；每條檢查都對到一個測試案例。 | 不屬本組 — verify 站 |
| `node scripts/todo.js lint --all` exit 0，72 條全過；`node scripts/todo-check.js` 綠。 | 不屬本組 — E 組；Task 2 讓 station 新寫的條目也在 todo-check 綠的範圍內 |
