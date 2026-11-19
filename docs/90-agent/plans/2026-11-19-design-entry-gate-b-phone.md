---
status: design-intent
task: task-20261119T094337
---

# design 畫面入口關卡 B phone Implementation Plan

**Goal:** render.json 的窄頁與 `design.phone` 不再替使用者答「要不要手機」：`design-traits.js` 只在 session 傳 `--phone`（關卡 A 題 2 答 `加畫手機版`）時列 `mobile-web`，`mobileDeclared(root)` 只回寬度。
**Architecture:** `lib/shots.js` 的 `mobileDeclared` 從「文字 → 布林」改成「專案根目錄 → 最窄且 ≤480 的頁寬或 `null`」，自己讀 `<root>/.fankeel/render.json`；`lib/designtraits.js` 拿掉讀 render.json 與 profile 的那段，改看 `opts.phone`；`scripts/design-traits.js` 加 `--phone`，並照 index `## 共用介面` 收 `--root`（`--project` 保留）。兩件互不讀對方的檔，可同時派。
**Tech Stack:** Node >=22.13（`package.json` engines），`node:test`，無新依賴。
**Spec:** [2026-11-19-design-entry-gate-design.md](2026-11-19-design-entry-gate-design.md)
**Planned at:** e2d4bfa37

## Global Constraints

- 本組依賴 D：D 改寫 `skills/fankeel-design/SKILL.md` 之後才開工。SKILL.md 只 Read；手機句用 grep `關卡 A 題 2` 找，不寫死行號（index `## 共用介面`「SKILL.md 手機句位置」）。
- 介面形狀照 index 一字不差：`mobileDeclared(root) → number | null`（render.json 中最窄且 ≤480 的頁寬，沒有回 `null`）；`node <plugin>/scripts/design-traits.js [--root <dir>] [--phone]`，不給 `--phone` 永不列 `mobile-web`。
- `PHONE_MAX` 維持 `480`（`lib/shots.js:159`）；≤480 含 480（`tests/shots-mobile.test.js:13` 現行斷言保留其意）。
- `lib/`、`scripts/`、`tests/` 縮排 4 個空格，`'use strict'`，CommonJS `require`（現行 `lib/designtraits.js:1`、`lib/shots.js:1`）。
- 測試用 `node --test`；暫存目錄一律 `require('./tmp.js')`（`tests/tmp.js`，`CONTRIBUTING.md` Tests 列）。
- 每個 exported name 都要有 importer，測試算（`tests/source.test.js:144`）：`mobileDeclared` 改完後只剩 `tests/shots-mobile.test.js` 與 D 的 SKILL.md 文字用它，測試這條足以讓它不成孤兒；不新增 export。
- 不加新依賴、不在 `hooks/` 加檔（`CONTRIBUTING.md:41`）。
- `mobile-web` 在 traits 輸出中的位置不變：`screen-jobs` 之後、`saas`／`app` 之前（`tests/design-traits-nature.test.js:36` 的順序 `operate, mobile-web, app`）。
- 實作者只跑自己這件的測試檔（命令寫在各 Task 的步驟裡），不跑全套。
- 不改：`skills/fankeel-build/SKILL.md:401-406` 的 412 檢查（spec §10）、Trovara 的 render.json、`lib/stages.js`。

## Risks

- `docs/90-agent/reference/profile-keys.md:30` 的 `design.phone` 列引用 `lib/designtraits.js:65`，`tests/hook-reads-profile.test.js:43-62` 檢查被引用的行仍含該鍵；Task 2 拿掉 designtraits 讀 `design.phone` 後，這個測試從 B 落地到 C 落地之間會紅 — Task 2 — 該檔屬 C（index 依賴 B），本組不碰；Task 2 第 5 步只跑本組測試檔，並在回報寫一句「hook-reads-profile 待 C 改 profile-keys.md」。已寫進 notes。
- D 改寫後 SKILL.md 可能不含 `--phone` 或含兩行 `關卡 A 題 2` — Task 2 — 第 1 步先 `grep -n "關卡 A 題 2\|--phone\|mobileDeclared" skills/fankeel-design/SKILL.md`；不合 index 形狀就停下回報，不改 SKILL.md（屬 D）。
- SKILL.md:178 現行 `mobileDeclared(fs.readFileSync(...))` 呼叫在 Task 1 之後會把文字當路徑、永遠回 `null` — Task 1 — D 的 §6 改寫拿掉這段；Task 2 的 `design-widths.test.js` 斷言 SKILL.md 不再含 `mobileDeclared(fs.readFileSync`，D 沒拿掉就紅。
- `tests/design-widths.test.js:24-31` 讀 `agents/fankeel-mockup.md`，E 與本組同時跑、會改該檔 — Task 2 — 本組不改那個 test，只改第一個 test；那幾句若被 E 拿掉，是 E 的範圍。
- 「任務本身就是手機畫面」不再有自動載入 mobile-web 的路：designtraits 從檔案看不出「這件任務」是不是手機畫面（users.md 的 `kind: phone-home` 說的是專案裡有這種畫面，不是這次要畫它），用檔案猜正是 §6 要拿掉的那種代答。這種任務在關卡 A 不問題 2、`mockup:` 行照樣寫 `phone <寬度>`，session 照那一行傳 `--phone` — Task 2 — index 第 21 列括號裡的「既有 nature 規則」實際不存在（`lib/designtraits.js:57-71` 沒有任何 nature 會載 mobile-web），已寫進 notes 請 D 的 SKILL 句寫明「`mockup:` 行是 `phone <寬度>` 就傳 `--phone`」。

## Task 1: `mobileDeclared(root)` 只回寬度

**Files:**
- Modify: `lib/shots.js` — `mobileDeclared` 改收 root、回最窄 ≤480 的寬度或 `null`；上方註解改寫
- Test: `tests/shots-mobile.test.js`

**Interfaces:**
- Consumes: `parseTargets(text: string) → { look: Map<string, { viewport?: string, theme?: string }>, … }`，同檔 `lib/shots.js:76`，throw 表示讀不懂
- Produces: `mobileDeclared(root: string) → number | null`（index `## 共用介面`，D 的 SKILL.md 用它取 `phone <寬度>`，沒有就 390）

**Dispatch:** implementer, opus, high — architectural floor (dispatchFor)

1. Write the failing test. 整個檔案換掉：

In `tests/shots-mobile.test.js`, the whole file:

```js
'use strict';
// design-entry-gate §6 (docs/90-agent/plans/2026-11-19-design-entry-gate-design.md):
// mobileDeclared(root) reads <root>/.fankeel/render.json and returns the
// narrowest page width that is 480 or less, or null. It is the width the
// phone question offers, never the answer to it: Trovara's 412 twin is a
// check build runs, not a phone layout the user asked for.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { mobileDeclared } = require('../lib/shots.js');

const conf = (pages) => JSON.stringify({ pages, roles: [{ name: 'guest' }] });
const page = (name, extra) => Object.assign({ name, url: 'http://127.0.0.1:9/' + name }, extra);

function root(text) {
    const dir = tmp('shots-mobile-');
    if (text !== undefined) {
        fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
        fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), text);
    }
    return dir;
}

test('a wide page plus a 412 twin gives 412, a number and not a yes', () => {
    const got = mobileDeclared(root(conf([page('home', { viewport: '1600,1000' }), page('home-412', { viewport: '412,900' })])));
    assert.equal(got, 412);
    assert.equal(typeof got, 'number');
});

test('the narrowest of several narrow pages wins, and 480 itself counts', () => {
    assert.equal(mobileDeclared(root(conf([page('a', { viewport: '480,900' }), page('b', { viewport: '390,844' }), page('c', { viewport: '412,900' })]))), 390);
    assert.equal(mobileDeclared(root(conf([page('edge', { viewport: '480,900' })]))), 480);
});

test('no viewport, or only wider ones, gives null', () => {
    assert.equal(mobileDeclared(root(conf([page('home')]))), null);
    assert.equal(mobileDeclared(root(conf([page('narrow-desktop', { viewport: '481,900' }), page('wide', { viewport: '1600,1000' })]))), null);
    assert.equal(mobileDeclared(root(conf([page('themed', { theme: 'light' })]))), null);
});

test('no render.json, or an empty, broken or invalid one, gives null and does not throw', () => {
    assert.equal(mobileDeclared(root()), null);
    for (const bad of ['', 'not json', '{}', conf([page('x', { viewport: 'wide' })])]) {
        assert.equal(mobileDeclared(root(bad)), null, JSON.stringify(bad));
    }
    assert.equal(mobileDeclared(undefined), null);
});
```

2. Run it and watch it fail:

```
node --test tests/shots-mobile.test.js
```

Expected: all four tests fail (`mobileDeclared` reads its argument as JSON text, so a directory path is "not JSON" and it returns `false`, not `412`/`390`/`null`).

3. Write the minimal implementation. Replace `lib/shots.js:156-172` (the `// design-4:` comment, `PHONE_MAX` and the whole `mobileDeclared` function) with:

In `lib/shots.js`, replacing the `design-4` comment through the end of `mobileDeclared`:

```js
// design-4, narrowed 2026-11-19 (design-entry-gate §6): the phone width the
// project's render.json already shoots — the narrowest page whose `viewport`
// is PHONE_MAX wide or less — or null. It is the width 關卡 A 題 2 offers and
// the `phone <width>` of the `mockup:` line; it no longer says a phone is
// wanted, since a 412 page can be build's check and not a phone layout.
const PHONE_MAX = 480;
function mobileDeclared(root) {
    let targets;
    try {
        targets = parseTargets(fs.readFileSync(path.join(String(root), '.fankeel', 'render.json'), 'utf8'));
    } catch {
        return null;
    }
    let narrowest = null;
    for (const look of targets.look.values()) {
        const width = look.viewport === undefined ? NaN : Number(String(look.viewport).split(',')[0]);
        if (width <= PHONE_MAX && (narrowest === null || width < narrowest)) narrowest = width;
    }
    return narrowest;
}
```

`module.exports` at `lib/shots.js:385` already lists `mobileDeclared`; leave it.

4. Run it and watch it pass:

```
node --test tests/shots-mobile.test.js
```

5. Commit:

```
git add lib/shots.js tests/shots-mobile.test.js
git commit -m "feat: mobileDeclared returns the phone width, not a yes"
```

## Task 2: mobile-web 只跟 `--phone` 走

**Files:**
- Modify: `lib/designtraits.js` — 拿掉 `shots.js`／`profile.js` 的 require 與 `:62-67` 那段，改看 `opts.phone`；檔頭註解改寫
- Modify: `scripts/design-traits.js` — 加 `--phone`；目錄收 `--root`，`--project` 保留
- Read: `skills/fankeel-design/SKILL.md` — D 改寫後含 `關卡 A 題 2` 的那一行與 `--phone`（不改）
- Test: `tests/design-traits-phone.test.js`
- Test: `tests/design-traits.test.js`
- Test: `tests/design-traits-nature.test.js`
- Test: `tests/design-widths.test.js`

**Interfaces:**
- Consumes: none（不再 require `lib/shots.js` 或 `lib/profile.js`）
- Produces: `traits(dir: string, opts: { surface?: string, nature?: string, motion?: boolean, saas?: boolean, phone?: boolean }) → Array<{ name: string, why: string }>`，`opts.phone` 為真才有 `{ name: 'mobile-web', why: '--phone' }`；`node <plugin>/scripts/design-traits.js [--root <dir>] [--phone]`（index `## 共用介面`，D 與 C 引用）

**Dispatch:** implementer, opus, high — architectural floor (dispatchFor)

1. 先確認 D 已落地（見 Risks 第二條）：

```
grep -n "關卡 A 題 2\|--phone\|mobileDeclared" skills/fankeel-design/SKILL.md
```

Expected: exactly one line containing `關卡 A 題 2`, and it names `` `design.phone` ``; `--phone` appears somewhere; no `mobileDeclared(fs.readFileSync`. Anything else: stop and report; SKILL.md belongs to group D.

2. Write the failing tests. 整個檔案換掉：

In `tests/design-traits-phone.test.js`, the whole file:

```js
'use strict';
// design-entry-gate §6 and Success 2 (docs/90-agent/plans/2026-11-19-design-entry-gate-design.md):
// mobile-web loads only when the session passes --phone, its record of the
// user's answer to 關卡 A 題 2. A narrow render.json page (Trovara: one wide
// page and a 412 twin) and design.phone no longer answer for the user;
// design.phone only picks which option of that question is recommended.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { traits } = require('../lib/designtraits.js');

const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'design-traits.js');
const ALWAYS = ['universal', 'a11y', 'data-extremes'];

function project(files) {
    const dir = tmp('traits-phone-');
    for (const [rel, body] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
        fs.writeFileSync(path.join(dir, rel), body);
    }
    return dir;
}
const trovara = JSON.stringify({
    pages: [
        { name: 'home', url: 'http://127.0.0.1:9/', viewport: '1600,1000' },
        { name: 'home-412', url: 'http://127.0.0.1:9/', viewport: '412,900' },
    ],
    roles: [{ name: 'guest' }],
});
const key = (v) => JSON.stringify({ 'design.phone': v });
const names = (list) => list.map((t) => t.name);
const run = (args) => execFileSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' }).trim().split('\n').map((l) => l.split('\t'));

test('a wide page plus a 412 twin, design.phone unset, no --phone: no mobile-web', () => {
    const dir = project({ '.fankeel/render.json': trovara });
    assert.deepEqual(names(traits(dir, {})), ALWAYS);
    assert.deepEqual(run(['--root', dir]).map((l) => l[0]), ALWAYS);
});

test('the same project with --phone lists mobile-web, its module path and --phone as the reason', () => {
    const dir = project({ '.fankeel/render.json': trovara });
    const got = traits(dir, { phone: true });
    assert.deepEqual(names(got), ['mobile-web', ...ALWAYS]);
    assert.equal(got[0].why, '--phone');
    const lines = run(['--root', dir, '--phone']);
    assert.deepEqual(lines.map((l) => l[0]), ['mobile-web', ...ALWAYS]);
    assert.match(lines[0][1], /rules[\\/]mobile-web\.md$/);
    assert.equal(lines[0][2], '--phone');
});

test('design.phone true or false loads nothing by itself; --phone loads mobile-web under either', () => {
    for (const v of [true, false]) {
        const dir = project({ '.fankeel/profile.json': key(v) });
        assert.deepEqual(names(traits(dir, {})), ALWAYS, 'design.phone ' + v);
        assert.deepEqual(names(traits(dir, { phone: true })), ['mobile-web', ...ALWAYS], 'design.phone ' + v + ' with --phone');
    }
});

test('--root and --project both name the project directory', () => {
    const dir = project({ 'docs/01-guide/users.md': '# users\n' });
    assert.deepEqual(run(['--root', dir]).map((l) => l[0]), ['operate', ...ALWAYS]);
    assert.deepEqual(run(['--project', dir]).map((l) => l[0]), ['operate', ...ALWAYS]);
});

test('lib/designtraits.js no longer requires shots.js or profile.js', () => {
    const src = fs.readFileSync(path.join(ROOT, 'lib', 'designtraits.js'), 'utf8');
    assert.doesNotMatch(src, /require\('\.\/shots\.js'\)/);
    assert.doesNotMatch(src, /require\('\.\/profile\.js'\)/);
});

test('the design skill settles the phone at 關卡 A 題 2, with design.phone on that line, and passes --phone', () => {
    const text = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'SKILL.md'), 'utf8');
    const at = text.split(/\r?\n/).filter((l) => l.includes('關卡 A 題 2'));
    assert.equal(at.length, 1, 'exactly one line names 關卡 A 題 2');
    assert.match(at[0], /`design\.phone`/);
    assert.match(text, /--phone/);
});
```

In `tests/design-traits.test.js`, replace the test at `:22-25` (`'a phone in render.json and an operate surface load …'`) with:

```js
test('--phone and an operate surface load operate, mobile-web and the always-on modules; a phone page in render.json alone does not', () => {
    const dir = project({ '.fankeel/render.json': phone });
    assert.deepEqual(names(traits(dir, { surface: 'operate', phone: true })), ['operate', 'mobile-web', 'universal', 'a11y', 'data-extremes']);
    assert.deepEqual(names(traits(dir, { surface: 'operate' })), ['operate', 'universal', 'a11y', 'data-extremes']);
});
```

In `tests/design-traits-nature.test.js`, replace the test at `:34-37` (`'nature: app with a phone in render.json loads app and mobile-web'`) with:

```js
test('nature: app with --phone loads app and mobile-web; a phone in render.json alone does not', () => {
    const dir = project({ ...map('nature: app'), '.fankeel/render.json': phone });
    assert.deepEqual(names(traits(dir, { phone: true })), ['operate', 'mobile-web', 'app', 'universal', 'a11y', 'data-extremes']);
    assert.deepEqual(names(traits(dir, {})), ['operate', 'app', 'universal', 'a11y', 'data-extremes']);
});
```

In `tests/design-widths.test.js`, replace the comment and first test at `:10-22` with the block below; leave the mockup-agent test at `:24-31` as it is. The `方向` ban is dropped on purpose: the gate's own labels (`先看四個方向`, `挑方向`, spec §1 and §4) are words the skill may now quote.

```js
// design-entry-gate §6: the phone is the user's answer to 關卡 A 題 2. The old
// three steps — render.json first, then design.phone, then ask once — are gone,
// and so is the skill's mobileDeclared call on render.json's text, which since
// mobileDeclared(root) would read that text as a directory and print null.
test('the design skill no longer lets render.json answer the phone question', () => {
    const design = flat('skills/fankeel-design/SKILL.md');
    assert.match(design, /關卡 A 題 2/);
    assert.doesNotMatch(design, /mobileDeclared\(fs\.readFileSync/);
    assert.doesNotMatch(design, /The project declared a phone, and nobody is asked/);
    assert.doesNotMatch(design, /ask the user once, through AskUserQuestion, whether this project needs a phone layout/);
    assert.doesNotMatch(design, /逐塊/);
});
```

3. Run them and watch them fail:

```
node --test tests/design-traits-phone.test.js tests/design-traits.test.js tests/design-traits-nature.test.js tests/design-widths.test.js
```

Expected failures: the Trovara test (mobile-web listed without `--phone`), the `--phone` test (no mobile-web line), the design.phone test (`true` loads it), the `--root` test (`--root` ignored, cwd read), the require test, and the two "alone does not" halves in design-traits and design-traits-nature. The SKILL-text tests pass already once D has landed.

4. Write the minimal implementation.

In `lib/designtraits.js`, replace the header comment and requires at `:1-9` with:

```js
'use strict';
// Which rule modules under skills/fankeel-design/rules/ a mockup loads,
// read from the project: a user map, the surface and whether the approach
// changes motion — and mobile-web only when the session passes `phone`, its
// record of the user's answer to 關卡 A 題 2 (design-entry-gate §6). `nature:`
// and `--nature` are read without case; `--saas` forces the saas module.
const fs = require('node:fs');
const path = require('node:path');
```

In `lib/designtraits.js`, replace the block at `:62-67` (from `const render = path.join(dir, '.fankeel', 'render.json');` through the closing `}` of the `else if` on `design.phone`) with:

```js
    // Not a narrow page in the project's screenshot list, not the profile
    // key: those answered for the user (design-entry-gate §6). A task that is
    // itself a phone screen gets here the same way — its `mockup:` line says
    // `phone <width>` and the session passes it.
    if (opts.phone) out.push({ name: 'mobile-web', why: '--phone' });
```

In `scripts/design-traits.js`, replace the header comment at `:3-4` with:

```js
// design-traits: the rule modules a mockup prompt carries, one per line —
// name, module path, why. `--root <dir>` (or `--project <dir>`) names the
// project; `--phone` adds mobile-web, passed only when 關卡 A 題 2 was
// answered 加畫手機版 or the task is itself a phone screen.
```

In `scripts/design-traits.js`, replace `:18-20` (the `const dir =…` line through the `for (const t of traits(…)) {` line) with:

```js
const dir = path.resolve(opt('--root') || opt('--project') || process.cwd());
const RULES = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules');
for (const t of traits(dir, { surface: opt('--surface'), nature: opt('--nature'), motion: args.includes('--motion'), saas: args.includes('--saas'), phone: args.includes('--phone') })) {
```

5. Run them and watch them pass:

```
node --test tests/design-traits-phone.test.js tests/design-traits.test.js tests/design-traits-nature.test.js tests/design-widths.test.js tests/design-traits-saas.test.js tests/design-traits-nature-gaps.test.js
```

The last two are not this task's files; they call `traits` and must stay green.

6. Commit, and say in the return that `tests/hook-reads-profile.test.js` stays red until group C moves the `design.phone` row of `docs/90-agent/reference/profile-keys.md` off `lib/designtraits.js:65`:

```
git add lib/designtraits.js scripts/design-traits.js tests/design-traits-phone.test.js tests/design-traits.test.js tests/design-traits-nature.test.js tests/design-widths.test.js
git commit -m "feat: mobile-web loads only with --phone"
```

## Coverage

| promise | task |
|---|---|
| `lib/designtraits.js` 不再因 render.json 的窄頁或 `design.phone` 自動載入 mobile-web；`scripts/design-traits.js` 加 `--phone` 旗標，關卡 A 答 `加畫手機版` 時由 session 傳入。 | Task 2 |
| `lib/shots.js` 的 `mobileDeclared` 改成只回寬度（最窄 ≤480 的頁，沒有則 null），不再當成「要手機」的布林。 | Task 1 |
| SKILL.md 的手機三步（render.json 優先、未設才問一次）換成一句：手機由關卡 A 題 2 決定，`design.phone` 只決定建議項。 | group D（本組 Task 2 的 `design-widths.test.js` 與 `design-traits-phone.test.js` 釘住結果） |
| `skills/fankeel-design/rules/screen-jobs.md:22` 的「render.json 宣告手機就載入 mobile-web」改掉。 | group D |
| 測試（今天會失敗，`lib/designtraits.js:63`）：Trovara 形狀的 render.json（一個寬頁加一個 412 分身）、`design.phone` 未設、沒傳 `--phone` → design-traits 不列 mobile-web；傳 `--phone` → 列。 | Task 2 |
| 寬度取 render.json 裡最窄且不超過 480 的頁，沒有就 390。 | Task 1（`mobileDeclared(root)` 回最窄 ≤480 或 `null`；`null` 換成 390 是 group D 的 SKILL 句） |
| 不改 `lib/stages.js` 的規則列（區塊約 2636/2640）。 | Task 1、Task 2 — 兩件都不碰 `lib/stages.js`（Global Constraints 末條） |
| 不改 Trovara 的 render.json 或 profile（使用者的專案）。 | Task 2 — Trovara 的形狀只在 `tests/design-traits-phone.test.js` 的暫存目錄裡重建 |
