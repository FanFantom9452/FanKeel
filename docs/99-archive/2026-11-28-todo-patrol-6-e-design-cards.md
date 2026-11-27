---
status: design-intent
task: task-20261127T172551
---

# 設計提煉：nature 未知詞報錯與前 4 張場景卡 Implementation Plan

**Goal:** `nature:` 寫錯一個詞時 design-traits 以 1 結束並印出那個詞（design-22）；search-filter、edit-save、wait-feedback、destructive 四張場景卡寫成，行數與來源標籤由測試釘住（design-24）。
**Architecture:** `lib/designtraits.js` 的 `natures()` 改成遇到 `NATURES` 以外的詞就丟出錯誤，`traits()` 的兩條路（users.md 的 `nature:` 行、`opts.nature`）都經過它，所以 `scripts/design-traits.js` 不用改也會以 1 結束。四張卡是 `skills/fankeel-design/scenes/` 下的純文字檔，內容取自 designmotionhq 判決第五節與 ui-guide.md，只收現有 10 個模組沒有的條目；和現有規則相反、還沒定案的條目照現有規則，不進卡。design-36（元件卡進 brief）已移到 K 組，本組不碰 `docs/90-agent/reference/components/` 與 brief。
**Tech Stack:** Node >=22.13（`package.json:8`），CommonJS，`node:test`；沒有任何依賴。
**Spec:** [design-24.md](../todo/design-24.md)，以及 `docs/90-agent/todo/design-22.md`；判決 `docs/90-agent/judgements/2026-11-26-design-extract-census.md`
**Planned at:** 6e48f8f3a

## Global Constraints

- Node `>=22.13`（`package.json:8`）；`package.json` 沒有 `dependencies`，本組不加任何套件。
- `lib/` 用 4 格縮排、開頭 `'use strict';`、CommonJS（`lib/designtraits.js:1-8`）；`tests/` 用 2 格縮排（`tests/design-scenes.test.js`）。
- 測試用 `node --test --require ./tests/subprocess-timeout.js tests/<file>` 跑（`package.json:11`）；暫存資料夾一律從 `tests/tmp.js` 拿（`tests/tmp.js:27-31`）。
- 場景卡的硬上限由 `tests/design-scenes.test.js:104-119` 斷言：檔名必須是 `SCENES` 裡的詞、不能是 `none`（:110）；`## Draw` 至多 12 行、`## Review` 至多 8 行，只數 `- ` 開頭的行（:112-115）；每行以 `[標籤]` 結尾，後面不能有空白（:116）。
- `skills/fankeel-design/scenes/README.md` 的詞表必須等於 `SCENES`：測試抓每一個 `^\| ([a-z-]+) \|` 開頭的列（`tests/design-scenes.test.js:106-107`），所以 README 不能多出任何以小寫詞開頭的表格列。
- 判決的卡片規則（census `:351-357`、`skills/fankeel-design/scenes/README.md:33-42`）：挑選順序是兩個以上來源都講的、可驗證的、現有模組沒有的；禁止句保留否定；Review 只收可驗證的；只講單一零件的規則不進場景卡（使用者第 2 題）；和現有規則相反的 9 條照現有規則（使用者第 4 題，census `:365-373`）。
- 鄰居 session 正在改 `lib/situation.js`、`tests/situation-precedents.test.js`、`skills/fankeel-design/direction.md`、`docs/01-guide/design.md`：本組不 Modify、不 Test 這四個檔（index 第 13 行）。
- `skills/registry.json` 屬 D 組；本組只在 D 之後跑 `node scripts/stage-registry.js` 重產（index `## 共用介面`）。`lib/stage-registry.js` 只量各站 SKILL.md，場景卡不在裡面，預期沒有差異。
- 寫 CJK 時直接寫進工具輸入，不要跳脫。
- commit 由 controller 跑 `scripts/commit.js`；implementer 不跑 `git`。

## Risks

- `tests/design-traits-nature.test.js:50-54` 斷言 `--nature landing,shop` 會把 `shop` 丟掉、照常輸出；Task 1 讓它以 1 結束，這條測試會變紅 — Task 1 — Task 1 第 4 步把這條換成只給已知詞的版本（未知詞的情況改由 `tests/designtraits.test.js` 釘）。implementer 動手前先跑 `node --test --require ./tests/subprocess-timeout.js tests/design-traits-nature.test.js tests/design-traits-nature-gaps.test.js tests/design-traits.test.js tests/design-traits-phone.test.js tests/design-traits-saas.test.js`，確認只有 :50 那一條會轉紅。
- 丟出的錯誤沒有被 `scripts/design-traits.js` 接住，stderr 會帶 Node 的堆疊，不是一行乾淨的訊息 — Task 1 — 完成條件只要求以 1 結束並印出 `sass`，Task 1 的測試釘的就是這兩件；改成一行訊息要動 `scripts/design-traits.js`，不在 owns，寫在 notes。
- 某個專案的 users.md 在 `nature:` 行尾寫了註解（例如 `nature: saas  # 之後加 app`），以前會被靜默略過，現在會報錯 — Task 1 — 這正是 design-22 要的；Grep 過本 repo，唯一的 `^nature:` 是 `docs/02-architecture/users.md:11` 的 `nature: tool, app`，照常通過。
- 卡片裡的數字與 `rules/universal.md:23` 的 1 秒／10 秒分界相衝（census `:367` 那一條待決）— Task 3 — 本計畫已把 300ms、2 秒、400ms 那幾條留在卡外；Task 2 的測試用 `PENDING` 正規式擋住「載入相關字＋毫秒或秒數」同一行出現。
- `skills/fankeel-design/scenes/README.md` 改字後，`tests/design-scenes.test.js:104` 的詞表比對變紅 — Task 2 — 只改第 48 行的條列，不碰表格；改完跑 `tests/design-scenes.test.js` 一次。
- README 新句子用反引號寫了 `docs/90-agent/reference/design-sources.md`，若有測試檢查 skill 文字裡的反引號路徑存在，它要等 C 組落地 — Task 2 — build order 是 E 等 D、D 等 C，所以到 Task 2 時檔案已在；implementer 先 Glob 確認它存在，不存在就回報 blocked。

## Task 1: nature: 未知詞報錯

**Files:**
- Modify: `lib/designtraits.js` — `natures()`（:28-30）遇到 `NATURES` 以外的詞丟出 `unknown nature: <詞>`；檔頭註解（:5-6）補一句
- Read: `scripts/design-traits.js` — `--nature` 只檢查有沒有給值（:17-21），之後把 `opt('--nature')` 交給 `traits()`（:31）；本組不改
- Read: `tests/tmp.js` — 暫存資料夾
- Test: `tests/designtraits.test.js`
- Test: `tests/design-traits-nature.test.js` — :50-54 那條「unknown words are dropped」換成只給已知詞；fixture 寫法（:12-20）不動

**Interfaces:**
- Consumes: nothing.
- Produces: `natures(line: string) → string[]`，遇到未知詞丟出 `Error`，`message` 以 `unknown nature: ` 開頭、接逗號分隔的未知詞，`code` 為 `'FANKEEL_NATURE'`；`traits(dir, opts)` 的簽名不變。

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. 在 `tests/designtraits.test.js` 寫入：

```js
'use strict';
// design-22: an unknown nature: word is an error that names the word, on
// both paths — the users.md line and --nature — instead of being dropped.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { traits } = require('../lib/designtraits.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'design-traits.js');
const project = (line) => {
  const dir = tmp('designtraits-');
  fs.mkdirSync(path.join(dir, 'docs'));
  fs.writeFileSync(path.join(dir, 'docs', 'users.md'), '# users\n\n' + line + '\n');
  return dir;
};
const run = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
const names = (list) => list.map((t) => t.name);

test('nature: sass in users.md: design-traits exits 1 and prints sass', () => {
  const r = run(['--root', project('nature: sass')]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown nature: sass/);
  assert.equal(r.stdout, '');
});

test('--nature saas,sass: design-traits exits 1 and prints sass, whatever users.md says', () => {
  const r = run(['--root', project('nature: saas'), '--nature', 'saas,sass']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown nature: sass\b/);
  assert.equal(r.stdout, '');
});

test('traits() throws on an unknown word and names every one', () => {
  assert.throws(() => traits(project('nature: sass, shop'), {}), { code: 'FANKEEL_NATURE', message: /^unknown nature: sass, shop/ });
  assert.throws(() => traits(project('nature: saas'), { nature: 'landing,shop' }), { message: /^unknown nature: shop/ });
});

test('known words load as before, in any case, split by commas or spaces', () => {
  assert.deepEqual(names(traits(project('nature: SaaS, landing'), {})), ['operate', 'saas', 'universal', 'a11y', 'data-extremes']);
  assert.deepEqual(names(traits(project('nature: tool app'), {})), ['operate', 'app', 'universal', 'a11y', 'data-extremes']);
  assert.deepEqual(names(traits(project('nature: saas'), { nature: 'landing' })), ['landing', 'universal', 'a11y', 'data-extremes']);
});
```

2. Run it and watch it fail:

```
node --test --require ./tests/subprocess-timeout.js tests/designtraits.test.js
```

前三條失敗（現在 `sass` 被濾掉、以 0 結束），第四條通過。

3. Write the minimal implementation. 在 `lib/designtraits.js` 把 `natures()`（:28-30）整個換成：

```js
// An unknown word is an error, not a silent drop (design-22): `nature: sass`
// used to load no saas rules and nobody knew. Both paths reach here — the
// users.md line and --nature — so the script exits 1 on either.
function natures(line) {
    const words = String(line || '').toLowerCase().split(/[,\s]+/).filter(Boolean);
    const bad = words.filter((n) => !NATURES.includes(n));
    if (bad.length) {
        const e = new Error('unknown nature: ' + bad.join(', ') + ' (known: ' + NATURES.join(', ') + ')');
        e.code = 'FANKEEL_NATURE';
        throw e;
    }
    return words;
}
```

並在 `lib/designtraits.js` 檔頭註解，把第 5-6 行的「`nature:` and `--nature` are read without case; `--saas` forces the saas module.」換成：

```js
// record of the user's answer to 關卡 A 題 2 (design-entry-gate §6). `nature:`
// and `--nature` are read without case, and a word outside NATURES throws
// (design-22); `--saas` forces the saas module.
```

4. Replace the old test. 在 `tests/design-traits-nature.test.js`，把 :50-54 的整條：

```js
test('--nature overrides the map, and unknown words are dropped', () => {
    const dir = project(map('nature: saas'));
    const out = execFileSync(process.execPath, [SCRIPT, '--project', dir, '--nature', 'landing,shop'], { encoding: 'utf8' });
    assert.deepEqual(out.trim().split('
').map((l) => l.split('	')[0]), ['landing', 'universal', 'a11y', 'data-extremes']);
});
```

在 `tests/design-traits-nature.test.js` 換成（這個檔用 4 格縮排，照它）：

```js
// Unknown words are an error now (design-22); tests/designtraits.test.js
// pins that. This one keeps the override itself.
test('--nature overrides the map', () => {
    const dir = project(map('nature: saas'));
    const out = execFileSync(process.execPath, [SCRIPT, '--project', dir, '--nature', 'landing'], { encoding: 'utf8' });
    assert.deepEqual(out.trim().split('
').map((l) => l.split('	')[0]), ['landing', 'universal', 'a11y', 'data-extremes']);
});
```

5. Run it and watch it pass:

```
node --test --require ./tests/subprocess-timeout.js tests/designtraits.test.js tests/design-traits-nature.test.js tests/design-traits-nature-gaps.test.js tests/design-traits.test.js tests/design-traits-phone.test.js tests/design-traits-saas.test.js
```

`tests/designtraits.test.js` 四條、其餘五個檔全部都過。有別的紅就照實回報，不要改測試迎合。

6. Commit：`fix: nature: 未知詞報錯（design-22）`。

## Task 2: 場景卡 search-filter 與 edit-save

**Files:**
- Modify: `skills/fankeel-design/scenes/search-filter.md` — 新檔
- Modify: `skills/fankeel-design/scenes/edit-save.md` — 新檔
- Modify: `skills/fankeel-design/scenes/README.md:48` — 「由 design-24 寫，不在這次範圍」改成四張卡的檔名與超出上限的去處
- Read: `tests/design-scenes.test.js` — 卡片清單、行數上限、標籤格式（:104-119）
- Read: `docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md` — 第五節 search-filter（:247-270）、edit-save（:305-327）的條目，內容出處
- Read: `docs/90-agent/reference/ui-guide.md` — :215、:240、:307、:346 四條，內容出處
- Test: `tests/scenes-cards.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `tests/scenes-cards.test.js` 裡的 `checkCard(word: string) → void`（Task 3 在同一檔接著用）；`skills/fankeel-design/scenes/search-filter.md`、`edit-save.md` 兩張卡。

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

1. Write the failing test. 在 `tests/scenes-cards.test.js` 寫入：

```js
'use strict';
// design-24: the first four scene cards. tests/design-scenes.test.js already
// holds every card under scenes/ to 12 Draw and 8 Review lines with a tag at
// the end; this file pins which cards exist, that each tag is a known
// source, that Review lines are questions, and that no line carries the new
// side of a rule the census left pending (:365-373) — those follow the
// existing rule until each is settled.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'skills', 'fankeel-design', 'scenes');
const TAGS = new Set(['designmotionhq', 'ux-snacks', 'ux-dose', 'uxerflow']);
const lines = (text, heading) => {
  const m = new RegExp('^## ' + heading + '\\s*$([\\s\\S]*?)(?=^## |(?![\\s\\S]))', 'm').exec(text);
  return (m ? m[1] : '').split('\n').filter((l) => l.startsWith('- '));
};
// Optimistic updates (:372), a busy-but-pressable button (:365), a loading
// threshold other than universal.md:23's 1s and 10s (:367), long notification
// motion (:373), and the Doherty 400ms claim set against universal.md:23.
const PENDING = [
  /optimistic/i,
  /Doherty/i,
  /\bbusy\b/i,
  /500\s*[–-]\s*800/,
  /(skeleton|spinner|loading)[^\n]*\d+\s*(ms|seconds?)\b/i,
  /\d+\s*(ms|seconds?)\b[^\n]*(skeleton|spinner|loading)/i,
];

function checkCard(word) {
  const file = path.join(DIR, word + '.md');
  assert.ok(fs.existsSync(file), word + '.md is missing');
  const text = fs.readFileSync(file, 'utf8');
  const draw = lines(text, 'Draw');
  const review = lines(text, 'Review');
  assert.ok(draw.length >= 6 && draw.length <= 12, word + ': ' + draw.length + ' Draw lines, want 6 to 12');
  assert.ok(review.length >= 4 && review.length <= 8, word + ': ' + review.length + ' Review lines, want 4 to 8');
  for (const l of [...draw, ...review]) {
    const tag = l.match(/\[([a-z0-9-]+)\]$/);
    assert.ok(tag && TAGS.has(tag[1]), word + ': unknown or missing tag: ' + l);
    for (const re of PENDING) assert.doesNotMatch(l, re, word + ': carries a pending rule: ' + l);
  }
  for (const l of review) assert.match(l, /\? \[[a-z0-9-]+\]$/, word + ': a Review line is not a question: ' + l);
}

test('search-filter.md: 6 to 12 Draw lines, 4 to 8 Review questions, each tagged, none pending', () => checkCard('search-filter'));

test('edit-save.md: 6 to 12 Draw lines, 4 to 8 Review questions, each tagged, none pending', () => checkCard('edit-save'));

test('the README names the four cards and no longer calls them out of scope', () => {
  const readme = fs.readFileSync(path.join(DIR, 'README.md'), 'utf8');
  assert.doesNotMatch(readme, /不在這次範圍/);
  for (const w of ['search-filter', 'edit-save', 'wait-feedback', 'destructive']) assert.match(readme, new RegExp('`' + w + '\\.md`'));
});
```

2. Run it and watch it fail:

```
node --test --require ./tests/subprocess-timeout.js tests/scenes-cards.test.js
```

三條都失敗（兩張卡不存在，README 還寫著「不在這次範圍」）。

3. Write the cards. 在 `skills/fankeel-design/scenes/search-filter.md` 寫入：

```md
---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md, docs/90-agent/reference/ui-guide.md
---

# search-filter — finding one item among many

Loaded when a flow's `scenes` cell names `search-filter` (skills/fankeel-design/scenes/README.md). Where a line here meets a loaded rule module, the module wins; saas.md's URL-state and applied-filter-chip rules are not repeated here.

## Draw

- When a filter changes, every count tied to it (results, selected rows, the apply button) updates in the same frame as the results. [designmotionhq]
- Focusing an empty search field lists recent searches before anything is typed. [designmotionhq]
- Autocomplete highlights the first suggestion, bolds the part already typed and marks each suggestion's category. [ux-snacks]
- A search with no results offers popular searches or category links beside the way to clear filters. [designmotionhq]
- Within one filter group options combine with OR, across groups with AND, and the panel says so in words. [designmotionhq]
- Filter chips are drawn in three states: idle, active and disabled. [designmotionhq]
- Chips that overflow scroll sideways in one row with the trailing edge fading out; they do not wrap to a second row. [designmotionhq]
- The button that applies filters carries the live result count, "Show 96 results", and updates as conditions change. [designmotionhq]
- A range such as price is a two-handle slider with the band between the handles filled and both values shown, not two empty inputs. [ux-snacks]
- On a phone, search opens as a full-screen panel that does only that, and a long filter set lives in a bottom sheet. [designmotionhq]
- A command palette opens prefilled with recent items and suggestions, matches fuzzily, and groups results as recent, actions and pages. [designmotionhq]
- A command palette sits beside visible navigation and never replaces it; a nested command shows a breadcrumb and Esc steps back one level. [designmotionhq]

## Review

- Does every count tied to the filters change in the same frame as the results? [designmotionhq]
- Does focusing the empty search field show recent searches? [designmotionhq]
- Does the no-results state offer a way forward other than retyping? [designmotionhq]
- Does the filter panel state that options within a group are OR and groups are AND? [designmotionhq]
- Are chips drawn idle, active and disabled, and do overflowing chips stay in one scrolling row? [designmotionhq]
- Does the apply button show the live result count? [designmotionhq]
- Where there is a command palette, is the visible navigation still on screen? [designmotionhq]
```

在 `skills/fankeel-design/scenes/edit-save.md` 寫入：

```md
---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md, docs/90-agent/reference/ui-guide.md
---

# edit-save — changing a value in place and keeping it

Loaded when a flow's `scenes` cell names `edit-save` (skills/fankeel-design/scenes/README.md). Where a line here meets a loaded rule module, the module wins. Changing the screen before the server answers is still pending (census :372), so this card does not ask for it.

## Draw

- Autosave writes once after about 800ms without typing, never on every keystroke. [designmotionhq]
- Save status is shown in words as one of editing, saving, saved, offline and error; "saved" appears only after the write succeeded. [designmotionhq]
- Edits made offline wait in a local queue, a badge shows how many are waiting, and they send oldest first once the connection is back. [designmotionhq]
- Turning a value into an input keeps its font, size and padding; only the border changes, from transparent to the accent. [designmotionhq]
- Enter saves and Esc cancels; what leaving the field does is the same on every editable field in the product. [designmotionhq]
- How an edit starts matches the cost of a mistake: a cheap field edits on click, an expensive one needs an explicit Edit button. [designmotionhq]
- A dragged item lifts: scale 1.03, 8px more shadow and a 3° tilt. [designmotionhq]
- Before the item is released, the drop position shows: an insertion line means between, a filled zone means into. [designmotionhq]
- A panel being placed snaps to the nearest grid cell, with the valid cells outlined dashed while dragging. [designmotionhq]
- A drop or a move offers Undo in a toast for about 5s, and Ctrl/Cmd+Z walks back through every change in order. [designmotionhq]
- A success screen says who, how much and when, not only "Success", and offers one next step such as share or invite. [ux-snacks]
- Celebration matches rarity: confetti is for a first, such as the first invoice paid, never for every save. [designmotionhq]

## Review

- Does the save indicator show each of editing, saving, saved, offline and error, with "saved" only after a write? [designmotionhq]
- Does each in-place input keep the text's font, size and padding? [designmotionhq]
- Do Enter and Esc save and cancel on every editable field drawn? [designmotionhq]
- Does each expensive field need an explicit Edit action? [designmotionhq]
- Is the drop position visible before release? [designmotionhq]
- Does each drop or move offer Undo? [designmotionhq]
- Does the success state name who, how much and when? [ux-snacks]
```

4. Edit the README. 在 `skills/fankeel-design/scenes/README.md`，把第 48 行：

```text
- 先寫 4 張卡：搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作。由 design-24 寫，不在這次範圍。
```

在 `skills/fankeel-design/scenes/README.md` 把那一行整行換成：

```md
- 先寫 4 張卡：搜尋與篩選、就地編輯與儲存、等待與結果回饋、刪除這類收不回的動作。design-24 寫成 `search-filter.md`、`edit-save.md`、`wait-feedback.md`、`destructive.md`；超出上限的條目和還待決的新說法不進卡，記在來源去向表 `docs/90-agent/reference/design-sources.md`。
```

5. Run it and watch it pass:

```
node --test --require ./tests/subprocess-timeout.js tests/scenes-cards.test.js tests/design-scenes.test.js
```

`tests/scenes-cards.test.js` 三條、`tests/design-scenes.test.js` 全部都過（README 的詞表沒動，兩張新卡在上限內）。

6. Commit：`feat: 場景卡 search-filter、edit-save（design-24）`。

## Task 3: 場景卡 wait-feedback 與 destructive

**Files:**
- Modify: `skills/fankeel-design/scenes/wait-feedback.md` — 新檔
- Modify: `skills/fankeel-design/scenes/destructive.md` — 新檔
- Read: `docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md` — 第五節 destructive（:329-338）、wait-feedback（:340-356），內容出處
- Read: `docs/90-agent/reference/ui-guide.md` — :167、:187、:306、:316 四條，內容出處
- Test: `tests/scenes-cards.test.js` — 在 Task 2 寫的檔尾接兩條

**Interfaces:**
- Consumes: `checkCard(word: string) → void`，Task 2 在 `tests/scenes-cards.test.js` 定義。
- Produces: `skills/fankeel-design/scenes/wait-feedback.md`、`destructive.md` 兩張卡。

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

1. Write the failing test. 在 `tests/scenes-cards.test.js` 檔尾接上：

```js
test('wait-feedback.md: 6 to 12 Draw lines, 4 to 8 Review questions, each tagged, none pending', () => checkCard('wait-feedback'));

test('destructive.md: 6 to 12 Draw lines, 4 to 8 Review questions, each tagged, none pending', () => checkCard('destructive'));

test('where a new source disagrees, the cards keep the existing rule', () => {
  const wait = fs.readFileSync(path.join(DIR, 'wait-feedback.md'), 'utf8');
  // data-extremes.md:31 disables a submit while its request is pending; the
  // busy-but-pressable side (census :365) stays out until it is settled.
  assert.match(wait, /blocks a second press/);
  const del = fs.readFileSync(path.join(DIR, 'destructive.md'), 'utf8');
  // universal.md:24: a reversible action offers Undo instead of a confirm.
  assert.match(del, /does not ask for confirmation/);
});
```

2. Run it and watch it fail:

```
node --test --require ./tests/subprocess-timeout.js tests/scenes-cards.test.js
```

新接的三條失敗（兩張卡不存在），Task 2 的三條照常過。

3. Write the cards. 在 `skills/fankeel-design/scenes/wait-feedback.md` 寫入：

```md
---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md, docs/90-agent/reference/ui-guide.md
---

# wait-feedback — waiting on the server and saying how it ended

Loaded when a flow's `scenes` cell names `wait-feedback` (skills/fankeel-design/scenes/README.md). How long a wait gets before a skeleton or a bar stays as universal.md says (under 1s nothing, 1 to 10s a skeleton, over 10s progress); the newer thresholds are still pending (census :367).

## Draw

- A button waiting on its request keeps its width, shows a spinner in place of its label and blocks a second press. [designmotionhq]
- A spinner and a skeleton never share one view. [designmotionhq]
- The carrier follows the severity: a field's error inline, the result of an action a toast, a page-wide condition a banner, a decision that cannot wait a modal, a waiting count a badge. [designmotionhq]
- When everything goes through the loudest carrier, people ignore all of it; most results are quiet. [designmotionhq]
- Modals never stack; toasts may. [designmotionhq]
- Toasts sit bottom-right on a desktop and at the top edge on a phone, never in the centre. [designmotionhq]
- At most three toasts show at once; the rest wait their turn. [designmotionhq]
- A tooltip appears after about 300ms of hovering, not at once. [designmotionhq]
- A long wait says what it is doing and counts what is done, "12 of 18", and says "keep this window open" when closing would lose work; never only "Please wait". [ux-snacks]
- A progress bar is shown only when the length is known; an unknown length gets a spinner, never a fake bar. [ux-snacks]

## Review

- Does each pending button keep its width and refuse a second press? [designmotionhq]
- Does any view show a spinner and a skeleton at the same time? [designmotionhq]
- Does each message use the carrier its severity calls for? [designmotionhq]
- Is any modal opened over another modal? [designmotionhq]
- Are toasts bottom-right on a desktop or at the top on a phone, never more than three at once? [designmotionhq]
- Does each long wait say what it is doing and count progress? [ux-snacks]
- Is a progress bar shown only where the length is known? [ux-snacks]
```

在 `skills/fankeel-design/scenes/destructive.md` 寫入：

```md
---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md, docs/90-agent/reference/ui-guide.md
---

# destructive — deleting and other actions that cannot be taken back

Loaded when a flow's `scenes` cell names `destructive` (skills/fankeel-design/scenes/README.md). universal.md already says a reversible action offers Undo instead of a confirm dialog and a delete confirmation names its object; saas.md's danger zone and type-the-name rules are not repeated here.

## Draw

- A destructive batch action does not ask for confirmation: it says how many items it touched, runs at once, and offers Undo with a 10-second countdown ring. [designmotionhq]
- An Undo toast shows the time it has left as a ring or a bar. [designmotionhq]
- Deleted items go to a trash that keeps them for 30 days. [designmotionhq]
- A deletion that cannot be reversed, such as closing an account, gets a cooling-off period the user can cancel, such as 14 days. [designmotionhq]
- A press-and-hold confirm fills a ring over about 300ms; letting go early cancels it. [designmotionhq]
- The destructive button never sits where the confirm button usually sits. [designmotionhq]
- Red is only for destructive actions; sign-out and cancel are never red. [designmotionhq]
- A confirm for an irreversible action shows a warning icon, a title that names the object and says it cannot be undone, a red button named for its outcome such as "Delete project", and an outlined Cancel; never "Are you sure?" over two buttons of one colour. [ux-snacks]
- Swiping a row halfway reveals the delete button; a full swipe deletes and offers Undo. [designmotionhq]
- In a menu, delete sits last, alone below a divider, in red. [designmotionhq]

## Review

- Does each destructive batch run at once with Undo rather than a confirm? [designmotionhq]
- Does each Undo toast show the time it has left? [designmotionhq]
- Is the destructive button away from where the confirm button usually sits? [designmotionhq]
- Is red used on anything that is neither destructive nor an error, such as sign-out? [designmotionhq]
- Does each irreversible confirm name its object in the title and name its buttons by outcome? [ux-snacks]
- Is delete last in its menu, below a divider? [designmotionhq]
```

4. Run it and watch it pass:

```
node --test --require ./tests/subprocess-timeout.js tests/scenes-cards.test.js tests/design-scenes.test.js
```

`tests/scenes-cards.test.js` 六條、`tests/design-scenes.test.js` 全部都過。

5. Regenerate the registry after D, per `## 共用介面`:

```
node scripts/stage-registry.js
git diff --stat -- skills/registry.json
```

第一行印 `skills/registry.json written.`；第二行預期空白（場景卡不是 SKILL.md）。有差異就照實回報，不要手改。

6. Commit：`feat: 場景卡 wait-feedback、destructive（design-24）`。

## Coverage

| promise | task |
|---|---|
| design-22 要做：natures() 只留 NATURES 裡的詞；未知詞要印出是哪個詞並以 1 結束，users.md 與 --nature 兩條路都要 | Task 1 |
| design-22 完成條件：一條測試餵 nature: sass，design-traits.js 以 1 結束並印出 sass | Task 1 |
| design-22 完成條件：現有測試照常通過 | Task 1（第 4 步換掉 `tests/design-traits-nature.test.js:50-54` 斷言舊靜默丟掉的那條，第 5 步跑六個檔） |
| design-24 要做：等流程表 scenes 欄落地後寫四張卡（search-filter、edit-save、wait-feedback、destructive） | Task 2、Task 3 |
| design-24：每張 Draw 最多 12 行、Review 最多 8 行；挑選順序是兩個以上來源都講的、可驗證的、現有模組沒有的；禁止句保留否定；Review 只收可驗證的 | Task 2、Task 3 |
| design-24：超出的在索引標「參考：超出上限」 | struck — 索引是來源去向表 `docs/90-agent/reference/design-sources.md`（C 組）；README 只寫去處（Task 2），逐條清單在 notes 檔交給 C |
| design-24：相反的 9 條在逐條定案前照現有規則寫 | Task 2、Task 3（`PENDING` 正規式與「keep the existing rule」測試） |
| design-24：只講單一零件的規則不寫進卡片 | Task 2、Task 3 |
| design-24 完成條件：四張卡存在、每行有來源標籤、行數在上限內，由流程表 scenes 欄的測試釘住 | Task 2、Task 3（`tests/design-scenes.test.js:104` 已有，`tests/scenes-cards.test.js` 再釘四張） |
| design-24 完成條件（後半）：`agents/fankeel-mockup.md` 的每模組一位 reviewer 改成所有場景卡合派一位；mockup 對一份帶四個場景的 design.md 只多派一位 reviewer | struck — 這輪不做；落地時開後續 TODO（建議 `node scripts/todo.js new`，正文見 notes 檔第 1 節），design-24 收掉時把這一半指向它 |
