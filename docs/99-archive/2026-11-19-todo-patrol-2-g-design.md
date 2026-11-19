---
status: current
---

# TODO 全表盤點（第二輪） — G 組：design 的手機版面與補讀 Implementation Plan

**Goal:** 手機版面每個專案只問一次並記進 `design.phone`；design 談到 survey 沒讀到的地方時自己派 reader 補讀，記成 `read at design:`，audit 的 `--miss` 照算並多印一行小計。
**Architecture:** Task 1 在 `lib/profile.js` 加 `design.phone` 鍵（`builtin: null`，未設先問），並補上兩張會因新鍵變紅的表。Task 2 讓 `lib/designtraits.js` 在鍵為 true 時載入 mobile-web，改寫 design skill 的 Widths 段為「render.json／kind: phone-home → 鍵 → 問一次並寫回」的順序。Task 3 在 design skill 加「談到缺口就地補讀」一段，`scripts/survey.js` 的 `missReport` 多解析 `read at design:` 並在主數字下多印一行，不扣主數字；audit skill 說明那一行。
**Tech Stack:** Node >=22.13（`package.json` engines），`node --test`；不加依賴。
**Spec:** [../judgements/2026-11-19-patrol-user-feedback.md](../judgements/2026-11-19-patrol-user-feedback.md) — 本組的範圍是 `### 第 4 條：手機版面只問一次`（Task 1、2）與 `### 第 1 條：survey 與 design 的接縫`（Task 3）。
**Planned at:** 7242569bf

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md:18-29`：`lib/*.js` 是純函式、直接測，`lib/` 不得 require `scripts/` 或 `hooks/`；`scripts/*.js` 是 `lib/` 的薄包裝；新的測試檔要先 `git add` 才看得到（`tests/source.test.js`）；每個 export 都要有人 import（本組不新增 export）。
- 版本號只用 `scripts/version.js` 動，本組不升版；兩條都是功能與流程改動，land 時在 main 升 minor。
- commit 標題符合 `.fankeel/profile.json` 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`，60 字元內。
- `.fankeel/profile.json` 有別人沒 commit 的改動：每個 commit 只 `git add` 自己 Files 區塊列的檔，不用 `git commit -a`，不碰那個檔。
- `tests/skill-size.test.js:25` 把 `fankeel-design` 卡在 19400 bytes，HEAD 7242569bf 量得 19365；`:22` 把 `fankeel-audit` 卡在 22000，量得 21790（`node scripts/input-check.js --skills`）。註解寫明：超過上限是「在這裡調高」的決定，同一個改動調高並在註解記一筆。
- `tests/design-skill-inject.test.js:22-25`：design skill 第 158 行必須仍含 `` `design.skill` ``，所以 skill 第 172 行以上一行都不能增減。
- `tests/design-widths.test.js:14-19` 要 design skill（壓成單行後）仍含 `**Widths follow the project.**`、`.fankeel/render.json`、`mobileDeclared`、`480`、`desktop width alone`、`writes the answer into the prompt`；`tests/design-screen-jobs-docs.test.js:18` 要仍含 ``where its user map has `kind: phone-home`, the session writes `true` itself``；`tests/survey-module-miss-skills.test.js:24` 要仍含 `` `added at gate: <path>` ``，`:20` 要 audit skill 仍含 `node <plugin>/scripts/survey.js --miss --session <id>`。
- `tests/hook-reads-profile.test.js:43-62`：`KEYS` 每個鍵在 `docs/90-agent/reference/profile-keys.md` 恰好一列，列裡引用的 `path:line` 不超出檔尾，且該檔以引號或反引號寫著那個鍵；判決欄以 `一致` 開頭。
- `tests/profile-table.test.js:13`：`docs/01-guide/profile.md` 的表必須等於 `node scripts/profile-table.js` 重生成的結果，不手改那張表。
- `tests/profile.test.js:531`：`WIZARD_KEYS` 自動收進每個有 `values` 的鍵，`design.phone` 會進 station 精靈（`lib/station.js:1266` 把它整個送出），測試不必改。
- `tests/survey-miss.test.js` 現有十三條斷言不變：沒有 `read at design:` 路徑落在漏讀名單時，輸出與今天一字不差。
- 派出的實作者只跑自己 Files 列的測試檔與 Run 步驟列出的檔；主控在 commit 一組前跑 `node scripts/suite.js --fast`。

## Risks

- `design.phone` 進了 `WIZARD_KEYS`，station 精靈的標籤表 `station-ui/src/lib/profile-setup.ts:66` 沒有它的中文標籤，精靈會顯示鍵名 — Task 1 — 第 1 步 grep `station-ui/src` 有沒有測試逐一比對 `profileKeys`；7242569bf 時沒有，有就停下回報（那些檔不在本組）。
- `lib/designtraits.js` 改 require `./profile.js`，若形成循環 require 會在載入時拿到半個模組 — Task 2 — 第 1 步跑 `node -e "require('./lib/designtraits.js')"` 與 `grep -n "designtraits" lib/*.js` 確認 profile.js 那一側沒有回頭 require。
- skill 大小上限要調高兩次（design 19400 → 20100 → 21100），這是使用者在 plan 關卡批准的決定 — Task 2、3 — 各自量完再改數字，量到的數比計畫的大就照「量到的數進位到 100」改，並在回報說實際數字。
- design 在主對話跑時，`hooks/guard.js` 有沒有擋 design 派 `fankeel:fankeel-reader` 沒人追過（判決 `would flip if:`；`lib/stages.js:931` 只證明站 agent 的清單允許） — Task 3 — 第 1 步 grep `hooks/guard.js` 的 reader 與 design 擋法；若擋，停下回報，不改 hooks（不在本組）。
- `docs/90-agent/reference/profile-keys.md` 引用的行號隨 Task 2 改動位移 — Task 2 — `tests/design-traits-phone.test.js` 直接斷言 skill 第 180 行與 designtraits 第 65 行含 `design.phone`。

## Task 1: `design.phone` 鍵

**Files:**
- Modify: `lib/profile.js` — `KEYS` 在 `design.skill`（:45）下面加 `design.phone`
- Modify: `docs/01-guide/profile.md` — 用 `node scripts/profile-table.js` 重生成，多一列 `design.phone`
- Modify: `docs/90-agent/reference/profile-keys.md` — 在 `design.skill` 列（:29）下面加一列
- Read: `scripts/profile-table.js` — 重生成 `docs/01-guide/profile.md` 的表
- Read: `tests/hook-reads-profile.test.js` — :43-62 每鍵一列、引用行要寫著鍵
- Read: `tests/profile-phone.test.js` — 同形狀的鍵測試，照抄寫法
- Test: `tests/profile-design-phone.test.js`

**Interfaces:**
- Consumes: none
- Produces: profile 鍵 `design.phone`，`values: ['true', 'false']`、`builtin: null`；`profile.read(dir, null).values['design.phone']` 未設為 `undefined`，設了是布林 `true`／`false`；寫入指令 `node scripts/task.js profile set design.phone <true|false>`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 先查精靈的風險：

```
cd F:/ymlab/fankeel
grep -rln "profileKeys" station-ui/src --include=*.test.* ; echo "exit $?"
```

印出任何檔名就停下回報；沒有就繼續。

2. Write the failing test. 新檔 `tests/profile-design-phone.test.js`：

```js
'use strict';
// judgement 2026-11-19-patrol-user-feedback, 第 4 條: whether a project wants
// a phone layout is asked once and kept in design.phone; unset means ask.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

test('design.phone is true or false, and unset by default so design asks once', () => {
    assert.deepEqual(profile.KEYS['design.phone'].values, ['true', 'false']);
    assert.equal(profile.KEYS['design.phone'].builtin, null);
    assert.deepEqual(profile.parseValue('design.phone', 'true'), { value: true });
    assert.deepEqual(profile.parseValue('design.phone', 'FALSE'), { value: false });
    assert.equal(profile.parseValue('design.phone', 'yes').error, 'design.phone is one of: true, false');
    const got = profile.read(tmp('fankeel-design-phone-'), null);
    assert.equal(got.values['design.phone'], undefined);
    assert.equal(got.sources['design.phone'], undefined);
    assert.match(profile.KEYS['design.phone'].desc, /^[^\n|]+$/);
});

test('profile set design.phone writes the project file, and the answer reads back', () => {
    const d = tmp('fankeel-design-phone-');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    assert.equal(profile.write(profile.projectFile(d), 'design.phone', 'false').ok, true);
    assert.equal(profile.read(d, null).values['design.phone'], false);
    assert.equal(profile.write(profile.projectFile(d), 'design.phone', 'true').ok, true);
    const got = profile.read(d, null);
    assert.equal(got.values['design.phone'], true);
    assert.equal(got.sources['design.phone'], 'project');
});
```

3. Run it and watch it fail.

```
cd F:/ymlab/fankeel
git add tests/profile-design-phone.test.js
node --test tests/profile-design-phone.test.js   # fails: KEYS['design.phone'] is undefined
```

4. Write the key. In `lib/profile.js`, right under the `'design.skill'` line (:45), add:

```js
    'design.phone': { values: ['true', 'false'], builtin: null, desc: '這個專案要不要手機版面：true 時 design 的 mockup 加畫手機框、載入 mobile-web 規則，false 只畫桌面；未設時 design 第一次遇到前端工作問一次，答案寫回這裡' },
```

It lands on line 46; `profile-keys.md` cites that line.

5. Regenerate the guide table, then check what changed in `docs/01-guide/profile.md`:

```
cd F:/ymlab/fankeel
node scripts/profile-table.js
git diff --stat docs/01-guide/profile.md   # 1 file changed, 1 insertion
```

The one inserted row in `docs/01-guide/profile.md`, right under the `design.skill` row, reads:

```md
| `design.phone` | 這個專案要不要手機版面：true 時 design 的 mockup 加畫手機框、載入 mobile-web 規則，false 只畫桌面；未設時 design 第一次遇到前端工作問一次，答案寫回這裡 | `true`、`false` | 不設 |
```

6. Write the reference row. In `docs/90-agent/reference/profile-keys.md`, right under the `design.skill` row (:29), add:

```md
| `design.phone` | `lib/profile.js:46` | design 的手機版面：mockup 加不加畫手機框、載不載 mobile-web 規則 | 一致 |
```

7. Run the tests and watch them pass.

```
cd F:/ymlab/fankeel
node --test tests/profile-design-phone.test.js tests/hook-reads-profile.test.js tests/profile-table.test.js tests/profile.test.js tests/station.test.js
```

8. Commit：`git add lib/profile.js docs/01-guide/profile.md docs/90-agent/reference/profile-keys.md tests/profile-design-phone.test.js` 後 `git commit -m "feat: design.phone profile key, asked once per project"`。

## Task 2: design 照 `design.phone` 畫手機框、載 mobile-web

**Files:**
- Modify: `lib/designtraits.js` — :61-64 render.json 沒宣告手機頁時，`design.phone` 為 true 也載入 mobile-web
- Modify: `skills/fankeel-design/SKILL.md:173-180` — Widths 段改成三步順序，未設才問一次並寫回
- Modify: `docs/90-agent/reference/profile-keys.md` — `design.phone` 列改引真正的讀者
- Read: `lib/profile.js` — `read(projectRoot, configDir)`，`configDir` 給 `null` 只讀專案層
- Read: `lib/shots.js` — `mobileDeclared`，skill 的 node 檢查沿用
- Read: `tests/design-traits.test.js` — `project()`、`phone` fixture 照抄
- Read: `agents/fankeel-mockup.md` — :118-124 只有 prompt 寫明「also draw a phone frame」且給寬度才畫手機框
- Test: `tests/design-traits-phone.test.js`
- Test: `tests/skill-size.test.js` — `fankeel-design` 上限 19400 → 20100

**Interfaces:**
- Consumes: Task 1 的 `design.phone`：`profile.read(dir, null).values['design.phone'] === true`
- Produces: `traits(dir, opts)`（`lib/designtraits.js`）在 render.json 沒宣告手機頁而 `design.phone` 為 true 時多回 `{ name: 'mobile-web', why: 'design.phone: true' }`，位置與 render.json 那條相同

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 確認沒有循環 require：

```
cd F:/ymlab/fankeel
grep -n "designtraits" lib/*.js scripts/*.js   # only lib/designtraits.js itself and scripts/design-traits.js
```

2. Write the failing test. 新檔 `tests/design-traits-phone.test.js`：

```js
'use strict';
// judgement 2026-11-19-patrol-user-feedback, 第 4 條: design.phone true loads
// mobile-web without a phone page in render.json, and the design skill
// settles the width in order — declared phone, then the key, then one question.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { traits } = require('../lib/designtraits.js');

const ROOT = path.join(__dirname, '..');

function project(files) {
    const dir = tmp('traits-phone-');
    for (const [rel, body] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
        fs.writeFileSync(path.join(dir, rel), body);
    }
    return dir;
}
const phone = JSON.stringify({ pages: [{ name: 'm', url: 'http://127.0.0.1:9/m', viewport: '390,844' }], roles: [{ name: 'guest' }] });
const key = (v) => JSON.stringify({ 'design.phone': v });
const names = (list) => list.map((t) => t.name);

test('design.phone true loads mobile-web with no phone page in render.json', () => {
    const got = traits(project({ '.fankeel/profile.json': key(true) }), {});
    assert.deepEqual(names(got), ['mobile-web', 'universal', 'a11y', 'data-extremes']);
    assert.equal(got.find((t) => t.name === 'mobile-web').why, 'design.phone: true');
});

test('design.phone false or unset loads no mobile-web, and a phone in render.json still does', () => {
    assert.deepEqual(names(traits(project({ '.fankeel/profile.json': key(false) }), {})), ['universal', 'a11y', 'data-extremes']);
    assert.deepEqual(names(traits(project({}), {})), ['universal', 'a11y', 'data-extremes']);
    const got = traits(project({ '.fankeel/render.json': phone, '.fankeel/profile.json': key(false) }), {});
    assert.deepEqual(names(got), ['mobile-web', 'universal', 'a11y', 'data-extremes']);
    assert.equal(got.find((t) => t.name === 'mobile-web').why, '.fankeel/render.json declares a phone');
});

test('the design skill takes a declared phone first, then design.phone, then asks once and writes it back', () => {
    const text = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8');
    const flat = text.replace(/\s+/g, ' ');
    const at = flat.indexOf('**Widths follow the project.**');
    const block = flat.slice(at, flat.indexOf('The path goes on the `spec:` line', at));
    const keyAt = block.indexOf('`design.phone`');
    assert.ok(keyAt > 0, 'the Widths block names design.phone');
    assert.ok(block.indexOf('mobileDeclared') < keyAt, 'render.json is read before the key');
    assert.ok(block.indexOf('`kind: phone-home`') < keyAt, 'kind: phone-home is read before the key');
    assert.match(block, /ask the user once/);
    assert.match(block, /`node <plugin>\/scripts\/task\.js profile set design\.phone <true\|false>`/);
});

test('the lines profile-keys.md cites for design.phone still name it', () => {
    assert.match(fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8').split(/\r?\n/)[179], /`design\.phone`/);
    assert.match(fs.readFileSync(path.join(ROOT, 'lib', 'designtraits.js'), 'utf8').split(/\r?\n/)[64], /'design\.phone'/);
    assert.match(fs.readFileSync(path.join(ROOT, 'docs', '90-agent', 'reference', 'profile-keys.md'), 'utf8'),
        /^\| `design\.phone` \| `lib\/designtraits\.js:65`、`skills\/fankeel-design\/SKILL\.md:180` \|/m);
});
```

3. Run it and watch it fail.

```
cd F:/ymlab/fankeel
git add tests/design-traits-phone.test.js
node --test tests/design-traits-phone.test.js   # four failures
```

4. Write the traits change. In `lib/designtraits.js`, under `const { mobileDeclared } = require('./shots.js');` (:8), add:

```js
const profile = require('./profile.js');
```

In `lib/designtraits.js`, replace the render.json block (:61-64 before the line above was added) with:

```js
    const render = path.join(dir, '.fankeel', 'render.json');
    if (fs.existsSync(render) && mobileDeclared(fs.readFileSync(render, 'utf8'))) {
        out.push({ name: 'mobile-web', why: '.fankeel/render.json declares a phone' });
    } else if (profile.read(dir, null).values['design.phone'] === true) {
        out.push({ name: 'mobile-web', why: 'design.phone: true' });
    }
```

The `else if` line is line 65.

5. Write the skill change. In `skills/fankeel-design/SKILL.md`, replace lines 173-180 (from `**Widths follow the project.**` through `` screen itself is the exception only when the user says so at the gate; say which way you decided, as for `class`. ``) with exactly these lines, so `` 2. `design.phone` `` lands on line 180:

```md
**Widths follow the project.** The mockup is drawn at desktop width alone unless the project wants a
phone. Settle it once, before writing the prompt, at the first step that answers:

1. The project declared a phone, and nobody is asked: `.fankeel/render.json` holds a page whose
   `viewport` is 480 pixels wide or less —
   `node -e "const f='.fankeel/render.json',fs=require('fs');console.log(fs.existsSync(f)&&require('<plugin>/lib/shots.js').mobileDeclared(fs.readFileSync(f,'utf8')))"`
   prints `true` — or, where its user map has `kind: phone-home`, the session writes `true` itself.
2. `design.phone` in `node <plugin>/scripts/task.js profile show`: `true` or `false` as set.
3. Unset: ask the user once, through AskUserQuestion, whether this project needs a phone layout,
   then `node <plugin>/scripts/task.js profile set design.phone <true|false>`; no later task asks
   again. To turn it back on, the same command with `true`, or the user says so at any gate and the
   session runs it.

The session writes the answer into the prompt: `true` becomes "also draw a phone frame at the declared
viewport width" (390 when only `design.phone` asked for it), `false` "desktop only; draw no phone frame".
Say at the gate in one sentence which way it went. `true` with no phone page in `render.json`: the plan
adds one, so build's and verify's render reviewer can shoot it. A task about the phone
screen itself is the exception only when the user says so at the gate; say which way you decided, as for `class`.
```

6. Write the reference row. In `docs/90-agent/reference/profile-keys.md`, replace the `design.phone` row Task 1 wrote with:

```md
| `design.phone` | `lib/designtraits.js:65`、`skills/fankeel-design/SKILL.md:180` | design 的手機版面：mockup 加不加畫手機框、載不載 mobile-web 規則；未設時 design 問一次並寫回 | 一致：只由 design 讀，skill 文字照 `task.js profile show` 讀、未設才問，`lib/designtraits.js` 照它載入 mobile-web；沒有 hook 該讀它（`tests/design-traits-phone.test.js` 證明） |
```

7. Raise the design skill's size cap. Measure first:

```
cd F:/ymlab/fankeel
node scripts/input-check.js --skills | grep fankeel-design   # about 20,069 B at plan time
```

In `tests/skill-size.test.js`, replace the `'fankeel-design'` line (:25) with the following; if the measured bytes are above 20100, use them rounded up to the next 100 instead and say so in the report:

```js
    'fankeel-design': 20100, // raised by the screen kinds and phone-home sentences (11-09 screen-jobs), then the `## Use` block rules (11-12 design-use), then the numbered flow table and first-screen-first rule (11-14 todo-sweep：設計走查), then the three-step Widths order with design.phone (11-19 patrol-2 G)
```

8. Run the tests and watch them pass.

```
cd F:/ymlab/fankeel
node --test tests/design-traits-phone.test.js tests/design-traits.test.js tests/design-traits-nature.test.js tests/design-traits-nature-gaps.test.js tests/design-traits-saas.test.js tests/design-widths.test.js tests/design-screen-jobs-docs.test.js tests/design-skill-inject.test.js tests/hook-reads-profile.test.js tests/skill-size.test.js
```

9. Commit：`git add lib/designtraits.js skills/fankeel-design/SKILL.md docs/90-agent/reference/profile-keys.md tests/design-traits-phone.test.js tests/skill-size.test.js` 後 `git commit -m "feat: design reads design.phone before asking about phones"`。

## Task 3: design 就地補讀，記成 `read at design:`

**Files:**
- Modify: `skills/fankeel-design/SKILL.md` — `When the user's answer at the gate widens the scope` 那段（7242569bf 的 :306，Task 2 之後在 :316）前面加一段
- Modify: `scripts/survey.js` — `missReport`（:713-754）多解析 `read at design:`，在主數字下多印一行，不扣主數字
- Modify: `skills/fankeel-audit/SKILL.md:307-314` — `## The survey's miss` 說明那一行
- Read: `skills/fankeel-survey/SKILL.md` — :468-470 survey 報告的 `not found:`、`unknown:`、`skipped:` 三行
- Read: `lib/stages.js` — :928-931 design 站可派 `fankeel:fankeel-reader`
- Read: `hooks/guard.js` — 只 grep，看 design 派 reader 有沒有被擋
- Test: `tests/survey-miss.test.js`
- Test: `tests/survey-module-miss-skills.test.js`
- Test: `tests/skill-size.test.js` — `fankeel-design` 上限 20100 → 21100

**Interfaces:**
- Consumes: none（Task 2 的 skill 文字只影響行號，本 task 以段落開頭定位）
- Produces: design.md 的行格式 `read at design: <path>`（一行可列多個，逗號或空白分隔，反引號可有可無）；`node scripts/survey.js --miss --session <id>` 在 `survey-miss:` 行與 `not counted` 行之間印 `of which read at design: <n> — <path, …>`，只在 n > 0 時印

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. 查 guard 有沒有擋 design 派 reader：

```
cd F:/ymlab/fankeel
grep -n "fankeel-reader" hooks/guard.js lib/guard.js
```

若有任何一行在 design 站拒絕 `fankeel:fankeel-reader`，停下回報；沒有就繼續。

2. Write the failing tests. In `tests/survey-miss.test.js`, at the end of the file, add:

```js
test('a read at design: path still counts, and a second line says design read it', () => {
    const root = fixture(SILENT, GATE + 'read at design: `skills/fankeel-land/SKILL.md`\n');
    assert.equal(miss(root), 'survey-miss: 1 — skills/fankeel-land/SKILL.md\nof which read at design: 1 — skills/fankeel-land/SKILL.md');
});

test('a read at design: path the task never changed prints no second line', () => {
    const root = fixture(SILENT, GATE + 'read at design: lib/c.js\n');
    assert.equal(miss(root), 'survey-miss: 1 — skills/fankeel-land/SKILL.md');
});

test('the read at design: line sits between the count and the not counted line', () => {
    const bad = 'a'.repeat(40) + '..' + 'b'.repeat(40);
    const root = fixture(SILENT, GATE + 'read at design: lib/b.js, lib/c.js\n', { ranged: true, ledger: true, claimPlan: true, badRange: bad });
    assert.equal(miss(root), 'survey-miss: 2 — skills/fankeel-land/SKILL.md, lib/b.js\nof which read at design: 1 — lib/b.js\nnot counted, git could not read: ' + bad);
});
```

In `tests/survey-module-miss-skills.test.js`, at the end of the file, add:

```js
test('the design skill reads a gap itself and writes read at design:, never added at gate:', () => {
    const s = flat('skills/fankeel-design/SKILL.md');
    assert.match(s, /`not found:`, `unknown:` and `skipped:`/);
    assert.match(s, /dispatch one `fankeel:fankeel-reader`/);
    assert.match(s, /`read at design: <path>` — never `added at gate:`/);
    assert.ok(s.indexOf('`read at design: <path>`') < s.indexOf('`added at gate: <path>`'), 'the gap paragraph comes before the gate paragraph');
});

test('the audit skill names the read at design: line and keeps those paths in the count', () => {
    const a = flat('skills/fankeel-audit/SKILL.md');
    assert.match(a, /`of which read at design: <n> — <path, …>`/);
    assert.match(a, /A `read at design:` path stays in the count/);
});
```

3. Run them and watch them fail.

```
cd F:/ymlab/fankeel
node --test tests/survey-miss.test.js tests/survey-module-miss-skills.test.js   # the five new tests fail
```

4. Write the survey change. In `scripts/survey.js`, replace the comment above `missReport` (:713-717) with:

```js
// The files this task changed — its claims, and what the ranges its build
// ledger recorded actually landed, because claims miss files written by Bash
// or by a worktree implementer — that existed when it started, that no `- `
// line of its survey names, and that design.md did not add at its gate. A
// `read at design:` path stays in the count — design caught it, the survey
// still missed it — and a second line names those.
// Prints only; audit quotes the line.
```

In `scripts/survey.js`, replace the `const atGate = …` statement (:726-728) with:

```js
    const design = stageReports(dir, 'design').split(/\r?\n/);
    const pathsOn = (label) => design
        .map((l) => new RegExp('^' + label + ':(.*)$').exec(l.trim())).filter(Boolean)
        .flatMap((m) => m[1].replace(/`/g, '').split(/[,\s]+/)).filter(Boolean);
    const atGate = pathsOn('added at gate');
    const atDesign = pathsOn('read at design');
```

In `scripts/survey.js`, replace the last three lines of `missReport` (the `// A range git cannot read…` comment and the `return 'survey-miss: '…` statement, :751-753) with:

```js
    const caught = missed.filter((p) => atDesign.includes(p));
    // A range git cannot read is named: dropped silently, the count would read as complete.
    return 'survey-miss: ' + missed.length + (missed.length ? ' — ' + missed.join(', ') : '')
        + (caught.length ? '\nof which read at design: ' + caught.length + ' — ' + caught.join(', ') : '')
        + (unreadable.length ? '\nnot counted, git could not read: ' + unreadable.join(', ') : '');
```

5. Write the design skill paragraph. In `skills/fankeel-design/SKILL.md`, step 8, right above the paragraph that begins `When the user's answer at the gate widens the scope to a file that already`, insert these lines followed by one blank line:

```md
**A gap found while talking is read here, not sent back to survey.** On entry,
read the survey report's `not found:`, `unknown:` and `skipped:` lines before
the first question: they are what it knows it did not read. When the talk turns
up something the survey did not read and you can name its paths, or a grep that
answers it, dispatch one `fankeel:fankeel-reader` on just that and take back
only the lines that decide it. Write one line per existing file it read into
design.md, above its gate block: `read at design: <path>` — never
`added at gate:`, which is for scope the user widened. Audit's `survey.js --miss`
still counts these files as the survey's miss and names them on a line of their
own. A fact a later stage needs goes in with `node <plugin>/scripts/context.js
add "<fact>" --at <path:line> --session <id>`. `Back to Survey` stays for the
gap with no path to name: what the project does was read wrong as a whole.
```

6. Write the audit skill change. In `skills/fankeel-audit/SKILL.md`, replace lines 307-314 (from `` Run `node <plugin>/scripts/survey.js --miss --session <id>` and quote its `` through `` and every `added at gate:` path in design.md. It blocks nothing. It is the ``) with:

```md
Run `node <plugin>/scripts/survey.js --miss --session <id>` and quote its
`survey-miss:` line, and any `of which read at design:` or `not counted` line
under it, above the findings, as printed: `survey-miss: <n> — <path, …>`. The script can also
print `survey-miss: unknown — git could not read history` and a second line
`not counted, git could not read: <range>`. It counts
the files this task changed that existed when it started and that its survey
named nowhere, less `tests/`, `docs/90-agent/`, `docs/99-archive/`, `.fankeel/`
and every `added at gate:` path in design.md. A `read at design:` path stays in
the count; `of which read at design: <n> — <path, …>` names the ones design read
itself before build. It blocks nothing. It is the
```

7. Raise the design skill's size cap again. Measure first:

```
cd F:/ymlab/fankeel
node scripts/input-check.js --skills | grep -E "fankeel-design|fankeel-audit"   # about 21,003 B and 21,960 B at plan time
```

In `tests/skill-size.test.js`, replace the `'fankeel-design'` line Task 2 wrote with the following; if the measured bytes are above 21100, use them rounded up to the next 100 instead and say so in the report. `fankeel-audit` stays at 22000; if it measured above that, stop and report rather than raise it:

```js
    'fankeel-design': 21100, // raised by the screen kinds and phone-home sentences (11-09 screen-jobs), then the `## Use` block rules (11-12 design-use), then the numbered flow table and first-screen-first rule (11-14 todo-sweep：設計走查), then the three-step Widths order with design.phone and the read-at-design paragraph (11-19 patrol-2 G)
```

8. Run the tests and watch them pass.

```
cd F:/ymlab/fankeel
node --test tests/survey-miss.test.js tests/survey-module-miss-skills.test.js tests/skill-size.test.js tests/design-skill-inject.test.js tests/design-traits-phone.test.js tests/design-widths.test.js
```

9. Commit：`git add skills/fankeel-design/SKILL.md scripts/survey.js skills/fankeel-audit/SKILL.md tests/survey-miss.test.js tests/survey-module-miss-skills.test.js tests/skill-size.test.js` 後 `git commit -m "feat: design reads survey gaps itself, logged read at design"`。

## Coverage

| promise | task |
|---|---|
| lib/profile.js 加一個 key `design.phone`，`values: ['true','false'], builtin: null`。 | Task 1 |
| skills/fankeel-design/SKILL.md:173-180 改寫順序：render.json 已宣告手機頁或 users.md 有 `kind: phone-home` → 當作 true，不問；否則讀 key，true 畫手機框、false 只畫桌面；未設才問使用者一次，答完用 `task.js profile set design.phone <答案>` 寫進專案設定 | Task 2 |
| lib/designtraits.js:62：key 為 true 時也載入 mobile-web，不必等 render.json 先有手機頁。 | Task 2 |
| 再打開：`node scripts/task.js profile set design.phone true`，或使用者在任何關卡說一聲，由 session 代跑。答 true 而 render.json 還沒有手機頁時，plan 要補一頁 | Task 2 |
| 沒查到的：列出 profile key 的說明頁或測試有沒有「每個 key 都要有文件」的檢查；若有，這個 task 會超過三個 Modify，要拆成兩個。 | Task 1（有：`tests/hook-reads-profile.test.js:43`、`tests/profile-table.test.js:13`；拆成 Task 1、2） |
| skills/fankeel-design/SKILL.md，在 306-309 那段旁邊加一步：進站先看 survey.md 的 `not found:`、`unknown:`、`skipped:` 三行；談的途中發現沒讀到…當場派一個 fankeel-reader…`read at design: <path>`…明寫不可借用 `added at gate:`。 | Task 3 |
| scripts/survey.js 的 missReport：照 :726-728 的寫法多解析 `read at design:`，在輸出多印一行「其中 design 補讀到的 n 個」，主數字不扣。 | Task 3 |
| skills/fankeel-audit/SKILL.md:314 附近加一行說明這個小計。 | Task 3 |
| 測試：tests/survey-miss.test.js（:82、:102、:140 已有 added at gate 的 fixture 可照抄）、tests/survey-module-miss-skills.test.js:23-24。 | Task 3 |
