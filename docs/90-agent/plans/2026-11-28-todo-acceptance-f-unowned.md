---
status: design-intent
task: task-20261128T145612
---

# TODO 驗收三段 — F unowned Implementation Plan

**Goal:** 六份技能檔與 registry.md 不再教「完成條件：」那一行，改教 `## 要做的`／`## 驗收`／`## 不算完成` 三段，land 技能寫明 done 被拒就停；todo-check 的 `no accept` 不讓既有測試因舊格式 fixture 變紅。
**Architecture:** 技能文字逐行替換、不加行，讓以行號定位的措詞測試照舊找得到那一行；替換後的位元組數都在 tests/skill-size.test.js 的上限內（上限不動）。測試 fixture 改用帶 `accept: acceptHash(body)` 的三段 body（`lib/todolint.js` `acceptHash`、`lib/todo.js` `add`／`serialize` 帶 `accept`），done 條目直接 `serialize` 寫檔，不經 `close`。
**Tech Stack:** Node >=22.13（package.json `engines`），只用 node 內建模組，`node --test`。
**Spec:** [2026-11-28-todo-acceptance-design.md](2026-11-28-todo-acceptance-design.md)
**Planned at:** 259f4d72d

## Global Constraints

- package.json:7-9 `"node": ">=22.13"`；package.json 沒有 `dependencies`，不准新增任何套件。
- 測試是 `node --test`，一個行為一支檔；暫存目錄一律從 `tests/tmp.js` 取。本組改的測試檔都是 `'use strict'`，縮排照各檔原樣（tests/stages-archive-deferred.test.js 是 4 格，其餘 2 格）。
- CJK 直接寫，不用 `\u` 跳脫。
- tests/skill-size.test.js:18-36 的位元組上限不准改（改上限就是 `limit:` 繞過）：`fankeel` 39500、`fankeel-build` 47600、`fankeel-audit` 24600、`fankeel-land` 34900、`fankeel-retro-all` 5400、`fankeel-init` 14500。量於 259f4d72d：現在 39496、47499、24299、34886、5393、14498；照本計畫替換後 39469、47509、24309、34895、5397、14481（land 第 196 行再 +2，量過）。
- 措詞測試以行號定位：skills/fankeel/SKILL.md:297、skills/fankeel-build/SKILL.md:678、skills/fankeel-audit/SKILL.md:222、skills/fankeel-land/SKILL.md:162、:196 與 :248（視窗 :247）、skills/fankeel-retro-all/SKILL.md:77、skills/fankeel-init/SKILL.md:181-182（視窗 176-190）、docs/90-agent/reference/registry.md:873。每處只在原行內替換，不增不刪行；本計畫在 retro-all 第 77 行之後的第 86、95、96 行省位元組，同樣只改行內字。
- skills/fankeel-land/SKILL.md:196 的 `in its 完成條件.` 本組改成 `` in its `## 要做的`. ``，同時改 tests/stages-archive-deferred.test.js:42 的斷言（本組擁有）；用 `## 要做的` 而不是 `## 驗收`，因為 ready 條目 new 時會實跑 `run:`，把 `archive.js` 放進驗收會在 new 時就把 plan 搬走。不屬本組、仍斷言「完成條件」字樣的測試不能被打紅：tests/todo-reference-wording.test.js（C 組）斷言 registry.md 含 `「完成條件：」`，所以 registry.md 的新句保留「not a 「完成條件：」 line, which `todo.js new` refuses」。
- 每個 implementer 只跑自己 Test: 列的檔與步驟裡點名的檔，不跑整套。

## Risks

- 別的 session 在 build 前又改了這六份技能檔，位元組或行號跑掉 — 打到 Task 1、2 — 兩個 task 的第 1 步先 `grep -n` 確認舊字串在規定的行，再於改完後跑 `node --test tests/skill-size.test.js`；超過上限就停下回報，不改上限、不刪別的規則來湊。
- `acceptHash` 與 todo-check 重算的範圍不一致（C 組 notes 第 1 條還沒定）— 打到 Task 3 — Task 3 第 1 步用 `node -e` 驗 `acceptHash(body) === acceptHash(lib.parse(lib.serialize({…, body})).body)`；不相等就停下回報。
- B 組 `close` 對有 `accept:` 或 `## 驗收` 的條目做完整驗證，假 sha 必 throw（b-done 計畫 `lockedOf`）— 打到 Task 3 的 tests/todo-check-claims.test.js 第 55-60 行（`lib.close(dir, 'c-1', { sha: 'abcdef1' })`）— 那一條改成直接 `serialize` 一條 done 條目寫檔，不經 `close`。
- 其餘點名的測試 grep 與實跑（259f4d72d，本組點名的測試全綠）後判定不受 `no accept` 影響：tests/todo-due.test.js（`station.todoOf`，不跑 todo-check）、tests/todo-completions-page.test.js、tests/todo-check-uncapped.test.js、tests/orient-todo.test.js、tests/station-todo.test.js、tests/workspace.test.js（手寫 TODO.md 模式，`folderProblems` 不跑）、tests/todo-check-subrepo.test.js（空資料夾）、tests/upgrade.test.js（不帶 `--apply` 時 `steps` 不呼叫 todo-check）、tests/record-todo-close.test.js（`closeLines` 不呼叫 todo-check；C 加的停止行在最後，第 51-52、71 行的斷言照舊）、tests/pane-todo.test.js（不跑 todo-check）— 打到 Task 3 — Task 3 最後一步在 A、B、C 落地後實跑這 10 檔；有紅就停下回報，不在本組湊。lib/todolint.js 在 259f4d72d 還不存在，這個判定沒有在新程式上跑過。

## Task 1: fankeel、build、audit 三份技能改教三段

**Components:** none

**Files:**
- Modify: `skills/fankeel/SKILL.md:295-299` — 第 297 行 body 那半句改成三段與 `run:`／`measure:`／`user:`
- Modify: `skills/fankeel-build/SKILL.md:676-680` — 第 678 行 `body:` 那段改成三段
- Modify: `skills/fankeel-audit/SKILL.md:220-224` — 第 222 行 `body:` 那段改成三段
- Read: `tests/skill-size.test.js` — 三份技能的位元組上限
- Test: `tests/todo-skill-wording-a.test.js`
- Test: `tests/todo-gap-wording-b.test.js`

**Interfaces:**
- Consumes: none
- Produces: tests/todo-skill-wording-a.test.js 檔頭的 `read`（`rel → string[]`，逐行）與 `SECTIONS`（三個帶反引號的標題字串），Task 3 在同檔檔尾加測試時沿用；三份技能檔的第 297、678、222 行含三段標題、不含「完成條件：」

**Dispatch:** implementer, sonnet — 字串與測試全在計畫裡，照抄加跑測試。

1. 確認舊字串還在規定的行（每行都要印出一個行號 297、678、222）：

```
grep -n "what it should become, and a 「完成條件：」 line for what counts as done" skills/fankeel/SKILL.md
grep -n "body: source, target, a 「完成條件：」 line;" skills/fankeel-build/SKILL.md skills/fankeel-audit/SKILL.md
```

2. Write the failing test. 把 `tests/todo-skill-wording-a.test.js` 整檔換成：

```js
'use strict';

// todo-acceptance §1: the TODO-writing steps in the skills name the three
// sections the body carries — ## 要做的, ## 驗收, ## 不算完成 — and no longer a
// 「完成條件：」 line, which todo.js new now refuses; not a character count.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').split(/\r?\n/);
const SECTIONS = ['`## 要做的`', '`## 驗收`', '`## 不算完成`'];

for (const [rel, line, needle] of [
  ['skills/fankeel/SKILL.md', 297, 'todo.js new'],
  ['skills/fankeel-build/SKILL.md', 678, 'todo.js new'],
  ['skills/fankeel-audit/SKILL.md', 222, 'todo.js new'],
]) {
  test(rel + ':' + line + ' tells the writer to carry the three sections, not a 完成條件 line', () => {
    const text = read(rel).slice(line - 2, line + 2).join('\n');
    assert.ok(text.includes(needle), 'line moved: ' + rel);
    for (const s of SECTIONS) assert.ok(text.includes(s), rel + ' lacks ' + s);
    assert.ok(!text.includes('「完成條件：」'), rel + ' still teaches 「完成條件：」');
    assert.ok(!/at least 200 characters/.test(text), rel + ' still counts characters');
  });
}

test('skills/fankeel/SKILL.md:297 names the three acceptance kinds and that todo.js new lints the body', () => {
  const text = read('skills/fankeel/SKILL.md')[296];
  for (const s of ['`run:`', '`measure:`', '`user:`', 'which `todo.js new` lints']) assert.ok(text.includes(s), s);
});
```

3. 在 `tests/todo-gap-wording-b.test.js`，第 20 行（`assert.ok(text.includes('「完成條件：」'), 'line moved: ' + rel);`）換成下面兩行：

```js
    assert.ok(text.includes('`## 驗收`'), 'line moved: ' + rel);
    assert.ok(!text.includes('「完成條件：」'), rel + ' still teaches 「完成條件：」');
```

4. Run it and watch it fail:

```
node --test tests/todo-skill-wording-a.test.js tests/todo-gap-wording-b.test.js
```

5. Write the minimal implementation. 在 `skills/fankeel/SKILL.md` 第 297 行，把這半句：

```text
the body says where it came from, what it should become, and a 「完成條件：」 line for what counts as done (`todo.js new` refuses a ready or decision entry without it)
```

   換成（`skills/fankeel/SKILL.md`，同一行內，不換行）：

```md
the body says where it came from, then `## 要做的`, `## 驗收` (`run:`, `measure:` or `user:`) and `## 不算完成`, which `todo.js new` lints
```

6. 在 `skills/fankeel-build/SKILL.md` 第 678 行與 `skills/fankeel-audit/SKILL.md` 第 222 行，各把 `body: source, target, a 「完成條件：」 line;` 換成下面這段（同一行內，不換行；兩份檔 `skills/fankeel-build/SKILL.md`、`skills/fankeel-audit/SKILL.md` 用同一段）：

```md
body: source, `## 要做的`, `## 驗收`, `## 不算完成`;
```

7. Run it and watch it pass — 第 4 步同一行指令，另加：

```
node --test tests/skill-size.test.js tests/todo-skill-wording-b.test.js
```

   skill-size 要綠（三份分別 39469、47509、24309 位元組）；超過就停下回報，不改 CAPS。
8. Commit：`docs: fankeel、build、audit 技能改教 TODO 三段驗收`。

## Task 2: land、retro-all、init 三份技能改教三段，land 寫明 done 被拒就停

**Components:** none

**Files:**
- Modify: `skills/fankeel-land/SKILL.md` — 第 162 行 done 指令加 `--session <id>`、任務紀錄連結改短、加「done 被拒就停」；第 196 行 `完成條件` 改 `` `## 要做的` ``；第 248 行 `body:` 那段改成三段
- Modify: `skills/fankeel-retro-all/SKILL.md` — 第 77 行 body 改成三段；第 86、95、96 行行內省字，讓位元組不過上限
- Modify: `skills/fankeel-init/SKILL.md` — 第 181 行 `thin body` 改 `no accept`；第 182 行三段與 `todo.js rewrite`
- Read: `tests/skill-size.test.js` — 三份技能的位元組上限
- Test: `tests/todo-skill-wording-b.test.js`
- Test: `tests/todo-gap-wording-c.test.js`
- Test: `tests/stages-archive-deferred.test.js` — 第 42 行改斷言 land:196 的新字

**Interfaces:**
- Consumes: none
- Produces: skills/fankeel-land/SKILL.md:196 的 `` in its `## 要做的`. ``；skills/fankeel-land/SKILL.md:162 帶 `--session <id>` 的 done 指令與「a refused done stops land」那句；land:248、retro-all:77、init:182 含三段標題，不含「完成條件：」

**Dispatch:** implementer, sonnet — 字串與測試全在計畫裡，照抄加跑測試。

1. 確認舊字串還在規定的行（依序要印出 162、162、162、196、248、77、86、95、96、181、182）：

```
grep -n "todo.js done <id> --sha <sha> --record" skills/fankeel-land/SKILL.md
grep -n "as a markdown link whose text is 任務紀錄 and whose target is that path and anchor" skills/fankeel-land/SKILL.md
grep -n "but not the one that writes the record; hand-written" skills/fankeel-land/SKILL.md
grep -n "^in its 完成條件. An unarchived plan" skills/fankeel-land/SKILL.md
grep -n "body: source, target, a 「完成條件：」 line)" skills/fankeel-land/SKILL.md
grep -n "(body ends 「完成條件：」 line;" skills/fankeel-retro-all/SKILL.md
grep -n "path and its$" skills/fankeel-retro-all/SKILL.md
grep -n "older one from another computer" skills/fankeel-retro-all/SKILL.md
grep -n "Either an export or an informal one will do:" skills/fankeel-retro-all/SKILL.md
grep -n "names \`thin body\` gets" skills/fankeel-init/SKILL.md
grep -n "in three parts: where it came from, what it should become" skills/fankeel-init/SKILL.md
```

2. Write the failing test. 把 `tests/todo-skill-wording-b.test.js` 整檔換成：

```js
'use strict';

// todo-acceptance §1 and §4: land, retro-all and init describe the entry body
// as the other three skills do — the three sections, no 「完成條件：」 line —
// and land's done line carries --session and stops land when done refuses.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').split(/\r?\n/);
const SECTIONS = ['`## 要做的`', '`## 驗收`', '`## 不算完成`'];

test('land:247 and retro-all:77 ask for the three sections, not a 完成條件 line', () => {
  for (const [rel, line] of [['skills/fankeel-land/SKILL.md', 247], ['skills/fankeel-retro-all/SKILL.md', 77]]) {
    const text = read(rel).slice(line - 2, line + 2).join('\n');
    assert.ok(text.includes('todo.js new'), 'line moved: ' + rel);
    for (const s of SECTIONS) assert.ok(text.includes(s), rel + ' lacks ' + s);
    assert.ok(!text.includes('「完成條件：」'), rel + ' still teaches 「完成條件：」');
    assert.ok(!text.includes('`要做成：` is not reason'), rel + ' keeps the old aside');
  }
});

test('land:162 closes with --session, and a refused done stops land', () => {
  const text = read('skills/fankeel-land/SKILL.md')[161];
  assert.ok(text.includes('`todo.js done <id> --sha <sha> --session <id> --record'), 'the done line has no --session');
  assert.ok(text.includes('a refused `done` stops land: show the user its lines; close it no other way'),
    'land does not stop on a refused done');
  assert.ok(text.includes('`[任務紀錄](<the filed: path from record.js write, relative to the TODO file>#<anchor>)`'),
    'the record link is not described');
});

test('init has a migrated entry rewritten into the three sections through todo.js rewrite, and no 200 characters', () => {
  const text = read('skills/fankeel-init/SKILL.md').slice(175, 190).join('\n');
  assert.ok(text.includes('`no accept`'));
  assert.ok(text.includes('through `todo.js rewrite`'));
  for (const s of SECTIONS) assert.ok(text.includes(s), s);
  assert.ok(!text.includes('「完成條件：」'));
  assert.ok(!/at\s+least 200 characters together/.test(text));
});
```

3. 在 `tests/todo-gap-wording-c.test.js`，第 20 行（迴圈裡的 `assert.ok(text.includes('「完成條件：」'), 'line moved: ' + rel);`）換成下面兩行：

```js
    assert.ok(text.includes('`## 驗收`'), 'line moved: ' + rel);
    assert.ok(!text.includes('「完成條件：」'), rel + ' still teaches 「完成條件：」');
```

   同檔（`tests/todo-gap-wording-c.test.js`）第 29 行（init 那條 `assert.ok(text.includes('「完成條件：」'), 'line moved: skills/fankeel-init/SKILL.md');`）換成：

```js
  assert.ok(text.includes('`## 驗收`') && !text.includes('「完成條件：」'), 'line moved: skills/fankeel-init/SKILL.md');
```

   在 `tests/stages-archive-deferred.test.js`，第 42 行（`'the deferred-step exception'` 那條）換成下面兩行（4 格縮排，照原檔）：

```js
    assert.ok(skill.includes('A plan with a `later: Task` step stays unarchived, and that step\'s TODO gains the `archive.js` line below in its `## 要做的`.'), 'the deferred-step exception');
    assert.ok(!skill.includes('in its 完成條件'), 'the land skill still files the archive.js line under 完成條件');
```

4. Run it and watch it fail:

```
node --test tests/todo-skill-wording-b.test.js tests/todo-gap-wording-c.test.js tests/stages-archive-deferred.test.js
```

5. Write the minimal implementation. 在 `skills/fankeel-land/SKILL.md` 第 162 行做三處行內替換（不換行）。第一處，`` `todo.js done <id> --sha <sha> --record `` 換成：

```md
`todo.js done <id> --sha <sha> --session <id> --record
```

   第二處（`skills/fankeel-land/SKILL.md` 第 162 行），把

```text
the link is the `filed:` path from `record.js write` written relative to the TODO file, with its anchor, as a markdown link whose text is 任務紀錄 and whose target is that path and anchor, and the record itself lives there, not here;
```

   換成（`skills/fankeel-land/SKILL.md`）：

```md
the link is `[任務紀錄](<the filed: path from record.js write, relative to the TODO file>#<anchor>)` and the record lives there, not here;
```

   第三處（`skills/fankeel-land/SKILL.md` 第 162 行），把

```text
but not the one that writes the record; hand-written `TODO.md`: remove the line)
```

   換成（`skills/fankeel-land/SKILL.md`）：

```md
but not the one that writes the record; a refused `done` stops land: show the user its lines; close it no other way; hand-written `TODO.md`: remove the line)
```

6. 在 `skills/fankeel-land/SKILL.md` 第 248 行，`body: source, target, a 「完成條件：」 line)` 換成：

```md
body: source, `## 要做的`, `## 驗收`, `## 不算完成`)
```

   同檔（`skills/fankeel-land/SKILL.md`）第 196 行開頭的 `in its 完成條件.` 換成（同一行內，第 194-196 行的句子其餘不動）：

```md
in its `## 要做的`.
```

7. 在 `skills/fankeel-retro-all/SKILL.md` 做四處行內替換。第 77 行 `(body ends 「完成條件：」 line;` 換成：

```md
(body: `## 要做的`, `## 驗收`, `## 不算完成`;
```

   同檔（`skills/fankeel-retro-all/SKILL.md`）第 86 行行尾 `` `export:` path and its `` 改成 `` `export:` path and ``（第 87 行 `last line. Nothing is pushed.` 不動）；第 95 行 `or an older one from another computer` 改成 `or an older one from another machine`；第 96 行的 `Either an export or an informal one will do:`（在 `user as a ZIP.` 之後）改成下面這句（`informal` 字樣要留，tests/retro-all-facets.test.js 會找）：

```md
An export or an informal one will do:
```

8. 在 `skills/fankeel-init/SKILL.md` 第 181 行，`` names `thin body` gets `` 改成 `` names `no accept` gets ``；第 182 行，

```text
in three parts: where it came from, what it should become, and a 「完成條件：」 line saying what counts as done.
```

   換成（`skills/fankeel-init/SKILL.md`，同一行內）：

```md
through `todo.js rewrite`: where it came from, then `## 要做的`, `## 驗收` and `## 不算完成`.
```

9. Run it and watch it pass — 第 4 步同一行指令，另加：

```
node --test tests/skill-size.test.js tests/stages-archive-deferred.test.js tests/retro-all-facets.test.js tests/rejected.test.js tests/conversation-rewrite.test.js
```

   全部要綠；skill-size 的三份分別是 34895、5397、14481 位元組（land 上限 34900）。超過就停下回報，不改 CAPS、不刪別的規則來湊。
10. Commit：`docs: land、retro-all、init 技能改教 TODO 三段，land 的 done 被拒就停`。

## Task 3: registry.md 改教三段；todo-check 的 no accept 下 fixture 改成三段帶 accept:

**Components:** none

**Files:**
- Modify: `docs/90-agent/reference/registry.md` — 第 873 行 body 那半句改成三段，並寫明「完成條件：」那行會被拒
- Read: `lib/todolint.js` — `acceptHash`（A 組）
- Read: `lib/todo.js` — `add({ accept })`、`serialize`、`parse().accept`（B 組）
- Test: `tests/todo-skill-wording-a.test.js` — 檔尾加 registry.md 的測試（Task 1 寫的檔，本 task 在 Task 1 之後）
- Test: `tests/todo-check-gap.test.js`
- Test: `tests/todo-check-claims.test.js`

**Interfaces:**
- Consumes: `acceptHash(text) → string`（`lib/todolint.js`，A）；`add(root, { …, accept })`、`serialize(e)` 帶 `accept`、`parse(text).accept`（`lib/todo.js`，B）；todo-check 對沒有 `accept:` 的未結條目報 `<id>: open entry has no accept:` 並紅（index 共用介面「todo-check 的舊格式旗標」，C）；tests/todo-skill-wording-a.test.js 檔頭的 `read`、`SECTIONS`（同一個 Test: 檔，ledger 依檔案衝突排在寫它的 task 之後）
- Produces: none

**Dispatch:** implementer, sonnet — 程式與測試全在計畫裡，照抄加跑測試。

1. 先驗 A、B 的介面（Risk 2），要印 `true true`；不是就停下回報：

```
node -e "const lib=require('./lib/todo.js');const {acceptHash}=require('./lib/todolint.js');const b='來源：x。\n\n## 要做的\n- lib/a.js 改\n\n## 驗收\n- user: docs/a.md 「好」\n\n## 不算完成\n- touch: docs/a.md';const e=lib.parse(lib.serialize({label:'',title:'t｜u',description:'d',state:'ready',link:'',group:'',timing:'',stamp:'',accept:acceptHash(b),done:null,body:b}));console.log(e.accept===acceptHash(b),acceptHash(e.body)===acceptHash(b))"
```

2. Run it and watch it fail — C 組落地後，舊格式 fixture 會多出 `no accept`：

```
node --test tests/todo-check-gap.test.js tests/todo-check-claims.test.js
```

   預期 todo-check-gap 的第 34 行與第 86 行兩個測試紅、todo-check-claims 的第 40、46、64、78 行四個測試紅，訊息裡有 `no accept`。若一個都沒紅，C 組的 `no accept` 還沒落地：停下回報。
3. Write the failing test. 在 `tests/todo-skill-wording-a.test.js` 檔尾加：

```js
// todo-acceptance §1: the implementer's body in registry.md is the three
// sections; 「完成條件：」 is named only as the line todo.js new refuses.
test('registry.md:873 has the implementer file the three sections, and names 「完成條件：」 only as refused', () => {
  const text = read('docs/90-agent/reference/registry.md')[872];
  assert.ok(text.startsWith('new` with a body saying where it came from'), 'line moved: registry.md');
  for (const s of SECTIONS) assert.ok(text.includes(s), 'registry.md lacks ' + s);
  assert.ok(text.includes('not a 「完成條件：」 line, which `todo.js new` refuses'), 'registry.md still asks for 「完成條件：」');
});
```

4. 在 `tests/todo-check-gap.test.js`：`const tmp = require('./tmp.js');` 之後加 `const { acceptHash } = require('../lib/todolint.js');`；第 15 行的 `const BODY = 'b'.repeat(200);` 換成下面兩行：

```js
// An open entry in the three sections, locked as todo.js new locks it (todo-acceptance §1, §3).
const BODY = '來源：todo-check-gap 的測試，一條三段的條目。\n\n## 要做的\n- lib/a.js 改讀對的欄位\n\n## 驗收\n- user: docs/a.md 「這樣可以」\n\n## 不算完成\n- touch: docs/a.md';
```

   同檔（`tests/todo-check-gap.test.js`）`root()` 裡 `fs.mkdirSync(path.join(dir, 'docs', 'todo'), …);` 那行之後加：

```js
  fs.mkdirSync(path.join(dir, 'lib'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'lib', 'a.js'), '// a\n');
  fs.writeFileSync(path.join(dir, 'docs', 'a.md'), '# a\n');
```

   同檔（`tests/todo-check-gap.test.js`）第 28-30 行的 `put` 換成帶 `accept` 的版本：

```js
const put = (dir, id, fields) => fs.writeFileSync(path.join(dir, 'docs', 'todo', id + '.md'), lib.serialize(Object.assign(
  { label: '', title: '測試｜偶發紅', description: GOOD, state: 'ready', link: '', group: '', timing: '', stamp: '',
    accept: acceptHash(BODY), done: null, body: BODY },
  fields)));
```

5. 在 `tests/todo-check-claims.test.js`：`const tmp = require('./tmp.js');` 之後加 `const { acceptHash } = require('../lib/todolint.js');`；第 16-17 行（`PAD` 的註解與宣告）刪掉，第 36-37 行（`entry` 的註解與宣告）換成：

```js
// The title and description are in the 2026-11-13 shape, and the body carries the
// three sections with the accept: todo.js new gives it (todo-acceptance §3), so the
// only problems are the claims'. lib/a.js and docs/a.md are in project().
const TITLE = '計數｜待核對';
const DESC = '現在：條目裡寫了數字。 缺什麼：要跟樹上的數目對。 不補會怎樣：數字過期沒人發現。';
const SECTIONS = '\n來源：todo-check-claims 的測試。\n\n## 要做的\n- lib/a.js 改讀對的欄位\n\n## 驗收\n'
  + '- user: docs/a.md 「這樣可以」\n\n## 不算完成\n- touch: docs/a.md';
const entry = (dir, claims) => {
  const body = claims + SECTIONS;
  return lib.add(dir, { label: 'c', title: TITLE, description: DESC, state: 'ready', body, accept: acceptHash(body) });
};
```

   同檔（`tests/todo-check-claims.test.js`）第 55-60 行的 done 測試換成直接寫一條 done 條目 — 有三段的條目經 `close` 要真的 sha 與範圍（B 組），這支測試問的只是「done 的 claim 不重算」：

```js
test('a done entry\'s claims are of the day it closed, and are not recounted', () => {
  const dir = project();
  fs.writeFileSync(path.join(dir, 'docs', 'todo', 'c-1.md'), lib.serialize({ label: 'c', title: TITLE, description: DESC,
    state: 'done', link: '', group: '', timing: '', stamp: '', accept: '',
    done: { at: '2026-10-03', sha: 'abcdef1', disposition: 'done', session: '' }, body: 'refs: 0 `helper`\n' + SECTIONS }));
  assert.deepEqual(kinds(dir), []);
});
```

6. Write the minimal implementation. 在 `docs/90-agent/reference/registry.md` 第 873 行，把

```text
with a body saying where it came from, what it should become, and a 「完成條件：」 line for what counts as done (title
```

   換成（`docs/90-agent/reference/registry.md`，同一行內，不換行）：

```md
with a body saying where it came from, then `## 要做的`, `## 驗收` and `## 不算完成` — not a 「完成條件：」 line, which `todo.js new` refuses (title
```

7. Run it and watch it pass：

```
node --test tests/todo-skill-wording-a.test.js tests/todo-check-gap.test.js tests/todo-check-claims.test.js tests/todo-reference-wording.test.js
```

   全部要綠（最後一支是 C 組的，斷言 registry.md 仍含 `「完成條件：」`）。再實跑 Risks 末條判定不受影響的 10 檔，要全綠；有紅就停下回報，不在本組改：

```
node --test tests/todo-due.test.js tests/todo-completions-page.test.js tests/todo-check-uncapped.test.js tests/orient-todo.test.js tests/station-todo.test.js tests/workspace.test.js tests/todo-check-subrepo.test.js tests/upgrade.test.js tests/record-todo-close.test.js tests/pane-todo.test.js
```

8. Commit：`test: todo-check 的 no accept 下 fixture 改三段帶 accept:；registry.md 改教三段`。

## Coverage

| promise | task |
|---|---|
| 「完成條件：」那一行由 `## 驗收` 取代；docs/90-agent/reference/todo.md 與 agents/fankeel-todo-writer.md 改寫成三段。 | Task 1（fankeel、build、audit）、Task 2（land 第 162、196、248 行，retro-all、init）、Task 3（registry.md）；reference/todo.md 與 todo-writer 是 C 組 Task 3 |
| `node scripts/todo-check.js` 對每條未結條目重算，不同就紅；suite 跑 todo-check，所以手改會在 suite 被抓到。 | Task 3 — 檢查本身在 C 組 Task 2；本組讓 todo-check-gap、todo-check-claims 的 fixture 帶 `accept:`，其餘 10 檔實跑確認不受影響；tests/station-todo-files.test.js、tests/pane-todo-press.test.js 屬 G 組 |
| land 的 record.js closeLines（scripts/record.js:211）照舊印 done 指令，但要加上 `--session`；done 被拒時 land 停下、把訊息印給使用者，不另開路。 | Task 2 — land 技能第 162 行；closeLines 的輸出是 C 組 Task 1 |
| 未結條目的 body 有三個標題：`## 要做的`、`## 驗收`、`## 不算完成`，各至少一個 `- ` 項目。來源段照舊寫在三段之前。 | 不屬本組 — A 組（lib/todolint.js） |
| `## 要做的` 每一項以一個 repository 路徑開頭，後面可以接說明。路徑不存在時要寫「（新檔）」，而且它的上層目錄要存在。下列路徑不算數：`package.json`、`CHANGELOG.md`、`.claude-plugin/` 下的檔、`docs/90-agent/todo/`、`docs/90-agent/records/`。 | 不屬本組 — A 組（lib/todolint.js） |
| `## 驗收` 每一項以 `run:`、`measure:` 或 `user:` 開頭，沒有第四種： | 不屬本組 — A 組（lib/todolint.js） |
| `## 不算完成` 每一項以 `touch:`、`limit:` 或 `skip:` 開頭，沒有散文項目： | 不屬本組 — A 組（lib/todolint.js） |
| decision 條目的驗收就是使用者的決定：至少一條 `user:`。 | 不屬本組 — A 組（lib/todolint.js） |
| watch／blocked 條目同樣三段；它們的 `run:`／`measure:` 在 new 時不要求紅（觸發條件還沒發生），轉成 ready 時才要求（見 2）。 | 不屬本組 — A 組（lib/todolint.js） |
| 缺標題、標題下沒有項目、項目開頭不是規定的幾種，就拒絕，訊息寫出哪一段哪一項。 | 不屬本組 — A 組（lib/todolint.js） |
| `user:` 沒有路徑、沒有「」引號，分開報。 | 不屬本組 — A 組（lib/todolint.js） |
| `measure:` 沒有比較符號或沒有數字就拒絕。 | 不屬本組 — A 組（lib/todolint.js） |
| 指令不經 shell 執行：拆成 argv 直接 spawn。出現 `;`、`&`、`|`、`` ` ``、`$(`、`>`、`<`（`measure:` 的比較符號除外，它在指令之後）、`..` 就拒絕。開頭只准 `node --test <tests/ 下的檔>`、`node scripts/<檔>`、`node <plugin>/scripts/<檔>`、`npx vitest run <檔>`、`count-bytes <路徑>`、`count-lines <路徑>`、`count-matches <字串> <路徑>`。後三個由 lib/todolint.js 自己在 JS 裡算，不呼叫 `wc`／`grep`，Windows 上也一樣。`<plugin>` 代換成 fankeel skill 的 `## Script paths` 解出的 plugin 根目錄。`node --test` 一定要帶檔名，不准跑全套。 | 不屬本組 — A 組（lib/todolint.js） |
| ready 條目在 new 時把每條 `run:` 實際跑一次，必須紅（exit ≠ 0）；每條 `measure:` 跑一次，數字必須「還不滿足」比較。已經綠的驗收證明不了任何事，直接拒絕（擋 `run: count-lines README.md`、`measure: ... >= 0`）。 | 不屬本組 — A 組（lib/todolint.js） |
| body 出現「判決」兩個字或 `docs/90-agent/judgements/` 下的路徑，就要求每一份被提到的判決都有路徑，而且有對應的 `--from`。只寫「依某某判決」不貼路徑也會被拒（擋 2026-11-28 主 session 拿掉 `--from` 的那招，和換句話說的版本）。 | 不屬本組 — A 組（lib/todolint.js） |
| 通過後把三段的內容算一個 sha256，寫進 frontmatter 的 `accept:`。 | 不屬本組 — A 組（lib/todolint.js） |
| `todo.js done` 先重算三段的 sha256，跟 `accept:` 不同就拒絕：done 前手改驗收的那份不收。 | 不屬本組 — B 組（close） |
| 要改驗收只有一條路：新子指令 `todo.js rewrite <id> --body <file> --why <一句話>`。它重跑第 2 節整套 lint（含 ready 的「必須紅」），通過才寫入新 `accept:`，並在 body 末尾追加一行 `驗收改過：<日期> <why>`。state 改成 ready 也只能經 `todo.js amend <id> --state ready`，它同樣重跑 lint。 | 不屬本組 — C 組（scripts/todo.js） |
| 現有 `amend` 的 `--timing/--group/--stamp/--append` 不碰三段，照舊；`--append` 寫到三段裡面就拒絕。 | 不屬本組 — C 組（scripts/todo.js） |
| `--sha` 必須存在（`git cat-file -e <sha>^{commit}`），是 HEAD 的祖先，而且晚於這條條目第一次被 commit 的那個 commit（條目檔的第一個 commit 是 `--sha` 範圍起點的祖先）。拿舊 commit 充數會被拒。 | 不屬本組 — B 組（close） |
| 範圍（`<sha>`，或 `--commits a,b,c`）的 diff 至少碰到 `## 要做的` 一個算數的路徑。 | 不屬本組 — B 組（close） |
| `touch:` 點名的檔被改到、`limit:` 點名的檔有數字變大、`skip:` 點名的檔加了 skip 或刪了測試，就拒絕。 | 不屬本組 — B 組（close） |
| 每條 `run:` 在目前的 tree 跑，必須綠；每條 `measure:` 的數字必須滿足比較。 | 不屬本組 — B 組（close） |
| **基準要紅**：在暫存 worktree 檢出範圍起點的上一個 commit，只把範圍裡新增或修改的測試檔放上去，再跑一次 `run:`，必須紅。這擋住「同一個 commit 加一支 `assert(true)` 的測試來認證自己」：那支測試在沒有改動的基準上也是綠的，所以不收。 | 不屬本組 — B 組（close） |
| 每條 `user:` 由 `--session <id>` 找到那個 session 的對話紀錄（scripts/conversation.js 讀的同一份 transcript），在 AskUserQuestion 的回答或使用者自己打的訊息裡，必須找得到引號裡那句話。對話紀錄由 harness 寫，agent 不能自己寫一份 answer 檔充數；`.fankeel/build/` 和 records 下的檔不算證據。 | 不屬本組 — B 組（close） |
| `--disposition abandoned` 與 `measured-no-change` 不跑 `run:`，但同樣要對話紀錄裡使用者的話：abandoned 要使用者說了放棄這一條（訊息或回答裡出現這條的 title）；measured-no-change 要至少一條 `measure:` 實際跑出數字，寫進 done 區塊。 | 不屬本組 — B 組（close） |
| 拒絕訊息逐條寫出哪一項沒過、跑的指令、exit code 或印出的數字。 | 不屬本組 — B 組（close） |
| lib/upstream.js:16 的 `NEGATION` 把「別人、別家、別處、別的」排除在外。 | 不屬本組 — D 組（lib/upstream.js） |
| `negations` 照舊掃表格列（判決有 205 處表格列寫了不採用，不能略過），只略過 `使用者原話` 那幾行與 `>` 引用列。 | 不屬本組 — D 組（lib/upstream.js） |
| 改到 scripts/upstream.js:94 的 handoff-upstream 檢查，兩處現有測試照舊通過；回歸例用 inject-8 的兩份判決，誤抓從 9 條和 21 條降到只剩真正的不採用行，數字寫進測試。 | 不屬本組 — D 組（lib/upstream.js） |
| 14 條 ready／decision、55 條 watch／blocked、inject-8、9、10，全部改成三段並過 lint（使用者 2026-11-28 選了「69 條未結全改」，加上那三條）。 | 不屬本組 — E 組（docs/90-agent/todo/） |
| ready 條目的 `run:` 照第 2 節必須現在是紅的；寫不出的，改成 decision，驗收是一條 `user:`，讓使用者決定怎麼驗，不用湊數的指令。 | 不屬本組 — E 組（docs/90-agent/todo/） |
| 重寫由 fankeel-todo-writer 分批做，每批跑 `node scripts/todo.js lint --all`（新子指令）與 `node scripts/todo-check.js`。 | 不屬本組 — E 組（docs/90-agent/todo/） |
| tests/todolint.test.js（新檔），每一種各一個先紅後綠的拒絕案例：缺段、錯開頭、`user:` 缺路徑、`user:` 缺引號、`measure:` 缺比較、shell 字元、`..`、白名單外指令、`node --test` 不帶檔、ready 的 `run:` 已經綠、寫「判決」沒路徑、有路徑沒 `--from`、`不算完成` 散文項目。 | 不屬本組 — A 組 |
| tests/todo-done-verify.test.js（新檔），各一個被拒案例：`accept:` 對不上、sha 不存在、sha 早於條目、只碰不算數路徑、碰 `touch:`、`limit:` 數字變大、`skip:` 加 skip、`run:` 紅、`measure:` 沒達標、基準上測試已綠（`assert(true)`）、`user:` 在對話紀錄找不到、abandoned 沒有使用者的話；以及全部滿足、被收的一個案例。 | 不屬本組 — B 組 |
| tests/todo-rewrite.test.js（新檔）：`rewrite` 重跑 lint、更新 `accept:`、追加「驗收改過」；`amend --state ready` 重跑 lint；`--append` 寫進三段被拒。 | 不屬本組 — C 組 |
| lib/upstream.js 的回歸測試：inject-8 的兩份判決誤抓數。 | 不屬本組 — D 組 |
| verify 的 mutation：lib/todolint.js 與 close 裡每一條檢查各拿掉一次，上面對應的測試要紅；每條檢查都對到一個測試案例。 | 不屬本組 — A、B 組，verify 站跑 |
| `node scripts/todo.js lint --all` exit 0，72 條全過；`node scripts/todo-check.js` 綠。 | 不屬本組 — C 組提供指令，E 組讓 72 條過 |
