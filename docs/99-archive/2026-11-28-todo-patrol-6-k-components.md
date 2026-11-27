---
status: design-intent
task: task-20261127T172551
---

# 元件卡進 brief（design-36）Implementation Plan

**Goal:** 每個元件一張卡放在 `docs/90-agent/reference/components/`，plan 任務用 `**Components:**` 點名，`ledger.js brief <n>` 把點名卡片的條列全文接在任務內文後，沒點名的 brief 逐位元組不變；`lib/plantasks.js` 的 `lint()` 多四條。
**Architecture:** 卡片是純文字檔，`README.md` 的表格是封閉詞表（詞、涵蓋、觸發字）。`lib/plantasks.js` 負責三件事：解析 `**Components:**`（比照 `**Flows:**`），讀詞表與卡片（`componentWords`、`componentSpecs`，目錄由檔案自己的位置解析），以及 lint 的四條。`scripts/ledger.js` 的 `writeBrief` 只在任務點名時插入 `componentSpecs` 回傳的行，`prefix()` 不動。判決原本寫的 `skills/fankeel-design/reference/components/` 由 index 改到 `docs/90-agent/reference/components/`，dist 也帶這個目錄（E 組 notes 第 1 節）。
**Tech Stack:** Node >=22.13（`package.json:8`），CommonJS，`node:test`；沒有任何依賴。
**Spec:** [design-36.md](../todo/design-36.md)；判決 `docs/90-agent/judgements/2026-11-26-component-spec-home.md`（pick D）；分類取自 `docs/90-agent/plans/2026-11-28-todo-patrol-6-e-design-cards-notes.md` 第 1 節
**Planned at:** 878ba5074

## Global Constraints

- Node `>=22.13`（`package.json:8`）；`package.json` 沒有 `dependencies`，本組不加任何套件。
- `lib/`、`scripts/` 用 4 格縮排、開頭 `'use strict';`、CommonJS（`lib/plantasks.js:1-20`）；新測試檔用 2 格縮排，寫法比照 `tests/ledger-brief-task.test.js`。
- 測試用 `node --test --require ./tests/subprocess-timeout.js tests/<file>` 跑（`package.json:11`）；暫存資料夾一律從 `tests/tmp.js` 拿。
- `READ_CAP` 1500、`FILE_CAP` 3（`lib/plantasks.js` 匯出）：Task 3 的 `scripts/ledger.js` 只改 `:830-885` 的 `writeBrief`。
- 卡片標籤沿用 `tests/design-rules.test.js:13` 的 `TAGS`；本組只用 `ux-snacks` 與 `ux-dose`，每條規則以 `[標籤]` 結尾、後面沒有空白。
- 每張卡至多 12 條，湊滿 3 條才開卡（判決 :91、:93）。現有 10 個模組已有的規則不進卡：一個主要按鈕、動詞加受詞、五種狀態、標籤在欄位上方、44 觸控（E 組 notes :11）。9 條相反規則的判決已定，「送出後按鈕停用」改成忙碌態、寫在 `rules/data-extremes.md`，也不進卡（`docs/90-agent/judgements/2026-11-26-nine-contrary-rules.md:72`）。
- 元件詞不得是 `lib/designtraits.js:16` 的 `SCENES` 詞（`overlay` 已經是場景詞）。
- 判決 :103 列的檔不動：`lib/designtraits.js`、`scripts/design-traits.js`、`agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`、`skills/fankeel-design/SKILL.md`、所有 hook。`prefix()`（`scripts/ledger.js:604`）不動，快取才不會失效。
- 鄰居 session 正在改 `lib/situation.js`、`tests/situation-precedents.test.js`、`skills/fankeel-design/direction.md`、`docs/01-guide/design.md`：本組只讀 `direction.md`（index 第 13 行）。
- 寫 CJK 時直接寫進工具輸入，不要跳脫。
- commit 由 controller 跑 `scripts/commit.js`；implementer 不跑 `git`。

## Risks

- 新的「畫面任務沒有 `**Components:**` 行」錯誤，可能讓現有測試裡帶 `**Flows:** F1` 或 UI 檔 `Modify:`、又拿整份 lint 輸出比對的 fixture 變紅 — Task 3 — implementer 改之前先跑 `node --test --require ./tests/subprocess-timeout.js tests/plan-flows.test.js tests/design-scenes.test.js tests/render-walk-claimed.test.js tests/ledger-lint.test.js tests/plantasks-shared-files.test.js tests/plantasks-delete.test.js tests/plan-stamp.test.js`，改完再跑一次；我讀過的那幾個檔都先用正規式過濾 lint 行，預期不會變紅。有變紅就回報 `partial`，不要改那些檔（不在 owns）。
- 觸發字提醒可能出現在別的測試以 `deepEqual(lint(...), [])` 比對的 plan 裡 — Task 3 — 同一組指令；提醒只看任務名稱與 fence 外的文字，觸發字都是元件名稱，`tests/plantasks-shared-files.test.js` 的任務名稱是 `name`，不會命中。
- docs 檢查（`scripts/docs-check.js` 一類）會把參考檔裡反引號包住、卻沒有宣告的符號算成問題，也可能把沒被 `docs/README.md` 連到的新檔列為孤兒 — Task 1、Task 2 — 卡片內文不用反引號；README 只用反引號寫真實存在的路徑。`docs/README.md` 不在 owns，寫進 notes。
- `tests/brief-components.test.js` 用正規式從 `tests/design-rules.test.js` 取 `TAGS`；那一行改寫格式時會取不到 — Task 2 — 取不到時 `exec` 回傳 null、測試直接丟錯，看得出原因。
- 卡片與現有模組相反或重抄，沒有測試能自動抓（判決 :151）— Task 1、Task 2 — 卡片文字逐字照本計畫抄，排除項寫在 Global Constraints。

## Task 1: 前三張元件卡：button、modal、text-field

**Files:**
- Modify: `docs/90-agent/reference/components/button.md` — 新檔，10 條
- Modify: `docs/90-agent/reference/components/modal.md` — 新檔，7 條
- Modify: `docs/90-agent/reference/components/text-field.md` — 新檔，11 條
- Read: `docs/90-agent/reference/ui-guide.md` — 條目原文：button 取 :165、:168、:171、:172、:178、:179、:180、:186、:193、:194、:202；modal 取 :81、:91、:161、:167、:187、:195、:310、:336；text-field 取 :208、:212、:217、:218、:219、:226、:235、:236、:238、:241、:242、:244、:245、:309、:313、:321
- Read: `docs/90-agent/judgements/2026-11-09-ux-dose-extract.md` — ux_dose 的元件規則：:136（顯示密碼勝過確認密碼）、:137（modal 只給兩個選項以內的決定，三個以上用 sheet）

**Interfaces:**
- Consumes: nothing.
- Produces: `button`, `modal`, `text-field` — 三個元件詞，各是 `docs/90-agent/reference/components/<詞>.md`，規則行以 `- ` 開頭、以 `[ux-snacks]` 或 `[ux-dose]` 結尾。

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus a count check.

這個任務沒有自己的測試檔：本組只有一個測試檔，三個任務都寫它，lint 會報「written by Tasks 1, 2, 3」。卡片由 Task 2 的測試釘住（README 詞表等於檔名、條數、標籤）。這裡用一條指令檢查條數與標籤。

1. Write `docs/90-agent/reference/components/button.md`：

```md
---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/reference/ui-guide.md
---

# button

按鈕本身的尺寸、變體與外觀。一個主要動作、動詞加受詞的文字、五種狀態、44 的觸控範圍，都已經寫在設計站的 10 個模組裡，這裡不重抄。

- 左右內距取上下內距的兩倍（x 與 2x），文字不要貼邊。[ux-snacks]
- 尺寸分固定級距（例如小 32/36、中 40/48、大 52/56），字級 14–17，主要 CTA 比次要動作大一級。[ux-snacks]
- 陰影用按鈕的同色系、不透明度 40% 以下，縮到約按鈕七成寬並往下偏移，像按鈕發出的光；不要用黑灰陰影。[ux-snacks]
- 除了預設態，還要畫出 focus 外圈光暈與 disabled 淡化，以及左圖示、右圖示、純圖示三種變體；不要只畫預設態讓寫程式的人猜。[ux-snacks]
- 圖示與文字間距 4–16，圖示所在那一側的內距略縮以求視覺平衡；圓形按鈕分 44/56/72 三級。[ux-snacks]
- 同一排或同一頁的按鈕統一圓角、高度、填色邏輯與圖示風格，只在層級上做差異。[ux-snacks]
- 連結與按鈕外觀分開：連結用強調色加底線；第三級動作用不加底線的純文字按鈕，不要做成像停用的灰字。[ux-snacks]
- 圖示放在文字前面當掃讀線索；放在文字後面只用來表示去向（送出、登出、下一步）。[ux-snacks]
- 主要按鈕用單一純色，不要套多色漸層。[ux-snacks]
- 按鈕不要大到像橫幅廣告，也不要寫「點我」；維持一般按鈕的比例。[ux-snacks]
```

2. Write `docs/90-agent/reference/components/modal.md`：

```md
---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/reference/ui-guide.md
---

# modal

置中彈窗與確認框：什麼時候用、按鈕放哪、確認框怎麼寫。點外面就關的浮層屬於 overlay 場景卡，不在這裡。

- 關閉 X 放右上，主要動作放右下；手機上主要動作改成底部滿寬。[ux-snacks]
- 評分、意見這類非必要的輕量互動，用內容底部的行內區塊，不要彈出 modal 擋住內容。[ux-snacks]
- 不可逆動作的確認框：標題寫出對象並說明無法復原、加警示圖示、危險按鈕用紅色、取消用框線按鈕；不要只寫「Are you sure?」配兩顆同色按鈕。[ux-snacks]
- 確認框的兩顆按鈕各自寫明動作（「是，刪除」「不，保留」），取消用灰色次要樣式，和確定一眼分得開。[ux-snacks]
- modal 只用在必須先完成或取消才能繼續的打斷流程，並附明確的取消與主按鈕；點外面就能關的資訊用 popover，兩者不混用。[ux-snacks]
- modal 只放需要保留背景脈絡的小任務；龐大的流程改用新頁面。[ux-snacks]
- 置中 modal 只給兩個選項以內的決定；三個以上的選項改用可以滑掉的底部 sheet。[ux-dose]
```

3. Write `docs/90-agent/reference/components/text-field.md`：

```md
---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/reference/ui-guide.md
---

# text-field

單一輸入欄位的外觀、格式輔助與錯誤顯示。標籤放在欄位上方、表單單欄排列，已經寫在設計站的模組裡，這裡不重抄。

- placeholder 只放範例值或格式（name@example.com、XXXX XXXX XXXX），顏色比已輸入的字淡；不要重複標籤，也不要只寫「Enter Email」。[ux-snacks]
- 選項很多的清單（例如國家）做成可以打字即時過濾、也能捲動的 combobox，已輸入的字母加粗。[ux-snacks]
- 日期、電話這類有格式的欄位加輸入遮罩與格式範本（DD/MM/YYYY），自動帶出分隔符。[ux-snacks]
- 日期、時間、Email 各用單一欄位（日期附日曆圖示）；不要拆成多個下拉，也不要在 @ 處拆成兩欄。[ux-snacks]
- 高度採固定級距（約 36–56px，手機至少 44、桌面 36），標籤、前後圖示、提示文字的間距用固定數值。[ux-snacks]
- 輸入欄用有邊框或底色的方框，不要只有一條底線。[ux-snacks]
- 依欄位類型叫出對應的鍵盤（電話用數字鍵盤、Email 用含 @ 的鍵盤），並開啟自動完成。[ux-snacks]
- 密碼欄的規則事先列在欄位下方、符合一條就打勾一條，右側放眼睛圖示切換明文；不要等送出後才拒絕。[ux-snacks]
- 用「顯示密碼」取代「再輸入一次密碼」欄。[ux-dose]
- 驗證失敗時標籤、外框、訊息一起變紅並加驚嘆號圖示，不只靠顏色。[ux-snacks]
- 聚焦態用 2px 品牌色框加游標，和預設的淺灰描邊明顯不同。[ux-snacks]
```

4. Run the count check and watch it print `button 10 true`、`modal 7 true`、`text-field 11 true`:

```
node -e "const fs=require('fs');for(const w of ['button','modal','text-field']){const r=fs.readFileSync('docs/90-agent/reference/components/'+w+'.md','utf8').split(/\r?\n/).filter(l=>l.startsWith('- '));console.log(w,r.length,r.every(l=>/\[(ux-snacks|ux-dose)\]$/.test(l)))}"
```

5. Commit.

## Task 2: 後兩張卡、詞表 README 與卡片測試

**Files:**
- Modify: `docs/90-agent/reference/components/switch.md` — 新檔，4 條
- Modify: `docs/90-agent/reference/components/tab-bar.md` — 新檔，5 條
- Modify: `docs/90-agent/reference/components/README.md` — 新檔，封閉詞表
- Read: `docs/90-agent/reference/components/button.md` — Task 1 的卡，測試讀它
- Read: `docs/90-agent/reference/components/modal.md` — 同上
- Read: `docs/90-agent/reference/components/text-field.md` — 同上
- Read: `docs/90-agent/reference/ui-guide.md` — switch 取 :172、:182、:189、:216、:232、:247；tab-bar 取 :148、:331、:334、:340、:350、:352
- Read: `docs/90-agent/judgements/2026-11-09-ux-dose-extract.md` — :136「二選一用 toggle」
- Read: `lib/designtraits.js` — `SCENES`（:16），測試確認元件詞不是場景詞
- Read: `tests/design-rules.test.js` — `TAGS`（:13），測試用正規式取出
- Read: `skills/fankeel-design/SKILL.md` — 測試確認不含 `reference/components`
- Read: `skills/fankeel-design/design-guide.md` — 同上
- Read: `skills/fankeel-design/direction.md` — 同上；鄰居 session 在改，只讀
- Read: `agents/fankeel-mockup.md` — 同上
- Read: `scripts/design-traits.js` — 同上
- Test: `tests/brief-components.test.js`

**Interfaces:**
- Consumes: `button`, `modal`, `text-field` from Task 1.
- Produces: `docs/90-agent/reference/components/README.md` — 表格列 `| <詞> | <涵蓋> | <觸發字，逗號分隔> |`，詞依序為 button、modal、text-field、switch、tab-bar。

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the text and the test; transcription plus tests.

1. Write the failing test, `tests/brief-components.test.js`：

```js
'use strict';
// design-36: component cards under docs/90-agent/reference/components/, the
// closed word list in its README, and the brief that carries the cards a plan
// task names. The design station never reads them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SCENES } = require('../lib/designtraits.js');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'docs', '90-agent', 'reference', 'components');
// The source tags tests/design-rules.test.js holds every rule module to.
const TAGS = new Set(JSON.parse('[' + /const TAGS = new Set\(\[([^\]]*)\]\)/.exec(fs.readFileSync(path.join(ROOT, 'tests', 'design-rules.test.js'), 'utf8'))[1].replace(/'/g, '"') + ']'));
const words = () => fs.readFileSync(path.join(DIR, 'README.md'), 'utf8').split(/\r?\n/).map((l) => /^\| ([a-z][a-z-]*) \|/.exec(l)).filter(Boolean).map((m) => m[1]);
const cards = () => fs.readdirSync(DIR).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => f.slice(0, -3));
const rules = (w) => fs.readFileSync(path.join(DIR, w + '.md'), 'utf8').split(/\r?\n/).filter((l) => l.startsWith('- '));

test('the README word list is the card files, and no word is a scene word', () => {
  assert.deepEqual(words().slice().sort(), cards().sort());
  assert.deepEqual(words().filter((w) => SCENES.includes(w)), []);
});

test('the first cards are the five components with three or more rules', () => {
  assert.deepEqual(cards().sort(), ['button', 'modal', 'switch', 'tab-bar', 'text-field']);
});

test('every card holds 3 to 12 rules, each ending on one known source tag', () => {
  for (const w of cards()) {
    const list = rules(w);
    assert.ok(list.length >= 3 && list.length <= 12, w + ': ' + list.length + ' rules');
    for (const line of list) {
      const tag = /\[([a-z0-9-]+)\]$/.exec(line);
      assert.ok(tag && TAGS.has(tag[1]), w + ': unknown or missing tag: ' + line);
    }
  }
});

test('the design station never reads the cards', () => {
  for (const rel of ['skills/fankeel-design/SKILL.md', 'skills/fankeel-design/design-guide.md', 'skills/fankeel-design/direction.md', 'agents/fankeel-mockup.md', 'scripts/design-traits.js', 'lib/designtraits.js']) {
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, rel), 'utf8'), /reference\/components/, rel);
  }
});
```

2. Run it and watch it fail: `node --test --require ./tests/subprocess-timeout.js tests/brief-components.test.js` — the first two tests fail (no README, no switch or tab-bar).

3. Write `docs/90-agent/reference/components/switch.md`：

```md
---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/reference/ui-guide.md
---

# switch

開關（toggle switch）：什麼時候用、開與關怎麼標示。

- 開啟時填色並標 ON、關閉時灰色並標 OFF，不單靠顏色分辨。[ux-snacks]
- 手機上的是／否設定用開關，點一下立即生效；不要用下拉選單。[ux-snacks]
- 深色／淺色模式給一個明確的切換開關，不要強制套用深色。[ux-snacks]
- 單一的是／否（例如同意條款）用核取方塊或開關，不要用單選圓鈕。[ux-snacks]
- 只有兩個選項、選了立刻生效時用開關，不要做成兩個按鈕。[ux-dose]
```

4. Write `docs/90-agent/reference/components/tab-bar.md`：

```md
---
status: current
last_verified: 2026-11-28
source_of_truth: docs/90-agent/reference/ui-guide.md
---

# tab-bar

手機底部分頁列：項目數、選中狀態、標籤與尺寸。

- 只有選中的分頁用實心圖示加強調色，其餘用灰色線條圖示；不要混用實心與線條。[ux-snacks]
- 限 3–5 個分頁，次要功能（設定、通知）移走或併入「More」。[ux-snacks]
- 標籤用一個詞（Home、Search、Profile），不寫長句。[ux-snacks]
- 尺寸固定：iOS 列高 50、標籤字 12、圖示 24。[ux-snacks]
- 列的上方留白是下方的兩倍（上 12–16px、標籤下 8px），抵消手勢條佔掉的空間。[ux-snacks]
```

5. Write `docs/90-agent/reference/components/README.md`：

```md
---
status: current
last_verified: 2026-11-28
source_of_truth: lib/plantasks.js
---

# 元件卡

設計站不讀，build 的 brief 產生器讀。plan 任務寫 `**Components:** modal, button`（至多 3 個詞，沒有就寫 `none`），`scripts/ledger.js` 的 `brief <n>` 就把每張點名卡的條列全文接在任務內文後，標題是 `## Component specs`。詞不在下表、或卡片檔不存在，`brief` 以非零結束。

| 詞 | 涵蓋 | 觸發字 |
|---|---|---|
| button | 按鈕的尺寸、內距、陰影、變體與圖示位置 | 按鈕, button, CTA |
| modal | 置中彈窗與確認框：何時用、按鈕位置、確認文字 | 彈窗, 對話框, 確認框, modal, dialog |
| text-field | 單一輸入欄位的外觀、格式輔助、鍵盤與錯誤顯示 | 輸入框, 輸入欄, text field, input field, textarea |
| switch | 開關：何時用、開與關的標示 | 開關, toggle switch |
| tab-bar | 手機底部分頁列：項目數、選中狀態、標籤與尺寸 | 分頁列, 底部導覽, tab bar, tabbar |

收錄規則（判決 docs/90-agent/judgements/2026-11-26-component-spec-home.md 的 Summary 第一節）：

- 一張卡一個元件、至多 12 條，每條以來源標籤結尾；湊滿 3 條的元件才開卡。
- 挑選順序：兩個以上來源都講的、可驗證的、設計站 10 個模組沒有的。禁止句保留否定。
- 超過 12 條的留在 `docs/90-agent/reference/ui-guide.md`，不搬。
- 元件詞不得與場景詞重複（`lib/designtraits.js` 的 `SCENES`）。
- 觸發字出現在任務文字、而任務沒點名那個詞時，`ledger.js lint` 印一行提醒。
```

6. Run the test and watch it pass: `node --test --require ./tests/subprocess-timeout.js tests/brief-components.test.js` — 4 pass. Red when: delete the `| tab-bar |` row from README (the first test), or add a thirteenth `- ` line to button.md (the third).

7. Commit.

## Task 3: `**Components:**` 解析、brief 接卡、lint 四條、planner 說明

**Files:**
- Modify: `lib/plantasks.js` — `parsePlan` 加 `components`；新增 `componentWords`、`componentSpecs`、`componentFindings`；`lint()` 呼叫 `componentFindings`；匯出
- Modify: `scripts/ledger.js:830-885` — `writeBrief` 在 `task.body` 之後插入 `componentSpecs` 的行
- Modify: `agents/fankeel-planner.md` — `## Writing` 加一段欄位說明
- Read: `lib/uidetect.js` — `kindOf(rel, text)`（:17）判定 UI 檔
- Read: `docs/90-agent/reference/components/README.md` — Task 2 的詞表
- Read: `docs/90-agent/reference/components/modal.md` — 測試比對 modal 卡每一條
- Read: `tests/tmp.js` — 暫存資料夾
- Read: `tests/ledger-brief-task.test.js` — 以子程序跑 `ledger.js brief` 的寫法（:25-51）
- Test: `tests/brief-components.test.js`

**Interfaces:**
- Consumes: `docs/90-agent/reference/components/README.md` from Task 2.
- Produces: `parsePlan(text).tasks[i].components: string[] | null` — 沒有那一行為 `null`，`none` 為 `[]`，否則為小寫詞；`COMPONENT_DIR: string`；`componentWords(dir?: string) → Array<{ word: string, covers: string, triggers: string[] }>`；`componentSpecs(words: string[] | null, dir?: string) → string[]`，沒點名回傳 `[]`，詞未知或卡片不存在丟出 `code === 'FANKEEL_COMPONENT'` 的錯誤。

**Flows:** none

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests: append to the end of `tests/brief-components.test.js`：

```js
// --- the plan field, the brief and the four lint rules (Task 3) ---
const { execFileSync, spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const plantasks = require('../lib/plantasks.js');

process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-brief-components-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const SCRIPT = path.join(ROOT, 'scripts', 'ledger.js');
const planTask = (n, extra) => [
  '## Task ' + n + ': task ' + n, '',
  '**Files:**', '- Modify: `lib/m' + n + '.js`', '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  ...extra,
  '**Dispatch:** implementer, sonnet', '',
].join('\n');
const PLAN = (one) => ['# P', '', '**Goal:** g.', '**Spec:** d.md', '', '## Global Constraints', '', '- none', '', planTask(1, one), planTask(2, [])].join('\n');

function project(one) {
  const dir = tmp('fankeel-brief-components-');
  execFileSync('git', ['init', '-q'], { cwd: dir, stdio: 'ignore' });
  fs.writeFileSync(path.join(dir, 'p.md'), PLAN(one));
  return dir;
}
const brief = (dir, n) => spawnSync(process.execPath, [SCRIPT, '--root', dir, '--plan', 'p.md', 'brief', String(n)], { cwd: dir, encoding: 'utf8' });
const briefText = (dir, n) => fs.readFileSync(path.join(dir, '.fankeel', 'build', 'p', 'task-' + n + '-brief.md'), 'utf8');

test('a task naming modal gets every modal rule; a task naming nothing gets the brief it always had', () => {
  const dir = project(['**Components:** modal', '']);
  assert.equal(brief(dir, 1).status, 0);
  const one = briefText(dir, 1);
  assert.match(one, /^## Component specs$/m);
  assert.match(one, /^已核准的設計稿或任務內文不同時，以它們為準。$/m);
  assert.match(one, /^### modal$/m);
  for (const r of rules('modal')) assert.ok(one.includes(r), r);
  const at = one.indexOf('## Component specs');
  assert.ok(at > one.indexOf('**Dispatch:**') && at < one.indexOf('## From the tasks this consumes'));

  assert.equal(brief(dir, 2).status, 0);
  const two = briefText(dir, 2);
  assert.doesNotMatch(two, /Component specs/);
  const plain = project([]);
  assert.equal(brief(plain, 2).status, 0);
  assert.equal(two, briefText(plain, 2));
});

test('`**Components:** none` adds no section: the brief is the one without the line, byte for byte', () => {
  const none = project(['**Components:** none', '']);
  const plain = project([]);
  brief(none, 1);
  brief(plain, 1);
  assert.equal(briefText(none, 1).replace('**Components:** none\n\n', ''), briefText(plain, 1));
});

test('brief exits non-zero on a word not in the list, and on a listed word with no card', () => {
  const r = brief(project(['**Components:** carousel', '']), 1);
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /`carousel` is not a component word/);
  const d = tmp('fankeel-components-dir-');
  fs.writeFileSync(path.join(d, 'README.md'), '| ghost | nothing | ghost |\n');
  assert.throws(() => plantasks.componentSpecs(['ghost'], d), (e) => e.code === 'FANKEEL_COMPONENT' && /`ghost` has no card/.test(e.message));
});

const DESIGN = '# A design\n\n## File table\n\n| file | change | dispatch |\n|---|---|---|\n\n';
const lintTask = (n, { modify = ['lib/m' + n + '.js'], extra = [], name = 'name' } = {}) => [
  '## Task ' + n + ': ' + name, '',
  '**Files:**', ...modify.map((p) => '- Modify: `' + p + '`'), '',
  '**Interfaces:**', '- Consumes: nothing.', '- Produces: nothing.', '',
  ...extra,
].join('\n');
const errors = (plan) => plantasks.lint(plan, DESIGN).filter((l) => /Components/.test(l) && !l.startsWith('提醒：'));
const notes = (plan) => plantasks.lint(plan, DESIGN).filter((l) => l.startsWith('提醒：'));

test('lint: a word not in the list is an error', () => {
  const out = errors(lintTask(1, { extra: ['**Components:** carousel', ''] }));
  assert.equal(out.length, 1, out.join('\n'));
  assert.match(out[0], /^Task 1: `\*\*Components:\*\*` names `carousel`, which is not a component word \(button, modal, text-field, switch, tab-bar\)/);
});

test('lint: more than three words is an error', () => {
  const out = errors(lintTask(1, { extra: ['**Components:** button, modal, switch, tab-bar', ''] }));
  assert.equal(out.length, 1, out.join('\n'));
  assert.match(out[0], /^Task 1: `\*\*Components:\*\*` names 4 components, over 3/);
});

test('lint: a screen task with no Components line is an error, and `none` clears it', () => {
  for (const plan of [lintTask(1, { modify: ['web/App.tsx'] }), lintTask(1, { extra: ['**Flows:** F1', ''] })]) {
    const out = errors(plan);
    assert.equal(out.length, 1, out.join('\n'));
    assert.match(out[0], /^Task 1: a screen task .* has no `\*\*Components:\*\*` line/);
  }
  assert.deepEqual(errors(lintTask(1, { modify: ['web/App.tsx'], extra: ['**Components:** none', ''] })), []);
  assert.deepEqual(errors(lintTask(1)), [], 'a task drawing no screen owes no line');
});

test('lint: a trigger word in the task text with the word not named is a reminder, and a fence is not text', () => {
  assert.deepEqual(notes(lintTask(1, { name: 'the delete 彈窗', extra: ['**Components:** none', ''] })),
    ['提醒：Task 1 mentions `彈窗` but `**Components:**` lacks `modal`']);
  assert.deepEqual(notes(lintTask(1, { name: 'the delete 彈窗', extra: ['**Components:** modal', ''] })), []);
  assert.deepEqual(notes(lintTask(1, { extra: ['```js', "el.className = 'button';", '```', ''] })), []);
});

test('the planner explains the field', () => {
  const planner = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-planner.md'), 'utf8').replace(/\s+/g, ' ');
  assert.match(planner, /`\*\*Components:\*\*`/);
  assert.match(planner, /docs\/90-agent\/reference\/components\/README\.md/);
  assert.match(planner, /at most 3/);
});
```

2. Run it and watch the new tests fail: `node --test --require ./tests/subprocess-timeout.js tests/brief-components.test.js` — the 4 card tests from Task 2 still pass; the 8 new ones fail (`componentSpecs` is not a function, no `## Component specs`, no lint lines, no planner text).

3. Write the parsing. In `lib/plantasks.js`, below `const FLOWS = /^\*\*Flows:\*\*\s*(.*)$/;` (:33), add:

```js
// A task that builds or changes a component names it (design-36):
// `**Components:** modal, button`, at most COMPONENT_CAP words from the
// README's closed list, or `none`. `ledger.js brief` prints each named card
// under the task; a task with no line, or `none`, gets the brief it always had.
const COMPONENTS = /^\*\*Components:\*\*\s*(.*)$/;
const COMPONENT_CAP = 3;
const COMPONENT_DIR = path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'components');
// A README table row: `| word | what it covers | trigger, trigger |`.
const COMPONENT_ROW = /^\|\s*([a-z][a-z-]*)\s*\|([^|]*)\|([^|]*)\|/;
```

In `lib/plantasks.js`, after line 20 (`const { SCENES, … } = require('./designtraits.js');`), add:

```js
const { kindOf } = require('./uidetect.js');
```

In `lib/plantasks.js`, in `parsePlan`, in the task object literal (:122), add `components: null` after `flows: [],`:

```js
            task = { n: Number(t[1]), name: t[2].trim(), line: n, modify: [], test: [], read: [], delete: [], consumes: [], produces: [], consumesText: [], producesText: [], interfaces: false, dispatch: null, dispatchNote: '', model: '', effort: '', flows: [], components: null, budget: [], lines: [] };
```

In `lib/plantasks.js`, in `parsePlan`, directly after the `**Flows:**` block (after its `continue; }` at :178-179), add:

```js
        const cl = COMPONENTS.exec(line);
        if (cl) {
            // Only the first line counts, as for Dispatch.
            if (task.components === null) {
                task.components = cl[1].split(/[\s,，、]+/).map((w) => w.replace(/`/g, '').toLowerCase()).filter((w) => w && w !== 'none');
            }
            block = null;
            continue;
        }
```

4. Write the cards reader and the lint rules. In `lib/plantasks.js`, directly above `// What a plan got wrong against its design` (:923), add:

```js
// The closed word list: every README row, in file order. No README is no
// words — every named word is then unknown, which is the error it should be.
function componentWords(dir) {
    const d = dir || COMPONENT_DIR;
    let text;
    try { text = fs.readFileSync(path.join(d, 'README.md'), 'utf8'); } catch (e) {
        if (e.code === 'ENOENT') return [];
        throw e;
    }
    const out = [];
    for (const line of text.split(/\r?\n/)) {
        const m = COMPONENT_ROW.exec(line.trim());
        if (m) out.push({ word: m[1], covers: m[2].trim(), triggers: m[3].split(/[,，、]/).map((s) => s.trim()).filter(Boolean) });
    }
    return out;
}

const componentError = (message) => Object.assign(new Error(message), { code: 'FANKEEL_COMPONENT' });

// The lines a brief carries for the words a task names, ending on a blank
// line; [] when it names none, so that brief keeps every byte it had. A word
// the list lacks, or a listed word with no card, throws rather than being
// dropped: a card that silently goes missing is the reference nobody reads.
function componentSpecs(words, dir) {
    if (!words || !words.length) return [];
    const d = dir || COMPONENT_DIR;
    const known = componentWords(d).map((c) => c.word);
    const out = ['## Component specs', '', '已核准的設計稿或任務內文不同時，以它們為準。'];
    for (const w of words) {
        if (!known.includes(w)) throw componentError('`' + w + '` is not a component word (' + known.join(', ') + ') — ' + path.join(d, 'README.md') + ' lists them');
        let text;
        try { text = fs.readFileSync(path.join(d, w + '.md'), 'utf8'); } catch (e) {
            if (e.code !== 'ENOENT') throw e;
            throw componentError('`' + w + '` has no card: ' + path.join(d, w + '.md'));
        }
        out.push('', '### ' + w, '', ...text.split(/\r?\n/).filter((l) => l.startsWith('- ')));
    }
    return out.concat('');
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// An ASCII trigger matches as a whole word, so `cta` is not found in `dictate`.
const triggerRe = (w) => new RegExp(/^[\x20-\x7e]+$/.test(w) ? '\\b' + escapeRe(w) + '\\b' : escapeRe(w), 'i');

// design-36's four plan rules: an unknown word and more than COMPONENT_CAP
// words are errors; a screen task — one claiming a flow, or modifying a file
// lib/uidetect.js reads as UI by its name — with no line is an error, which
// `none` clears; a trigger word in the task's name or prose (fences are code,
// not prose) with its word not named is a 提醒, as SCENE_WORDS is for flows.
function componentFindings(tasks, dir) {
    const cards = componentWords(dir);
    const known = cards.map((c) => c.word);
    const readme = 'docs/90-agent/reference/components/README.md';
    const out = [];
    for (const t of tasks) {
        const given = t.components || [];
        for (const w of given) {
            if (!known.includes(w)) out.push('Task ' + t.n + ': `**Components:**` names `' + w + '`, which is not a component word (' + known.join(', ') + ') — ' + readme + ' lists them');
        }
        if (given.length > COMPONENT_CAP) {
            out.push('Task ' + t.n + ': `**Components:**` names ' + given.length + ' components, over ' + COMPONENT_CAP + ' — name only the ones this task builds or changes');
        }
        const screen = t.flows.length > 0 || t.modify.some((p) => kindOf(barePath(p), '') === 'ui');
        if (screen && t.components === null) {
            out.push('Task ' + t.n + ': a screen task (`**Flows:**`, or a UI file under `Modify:`) has no `**Components:**` line — name the components it builds or changes, at most ' + COMPONENT_CAP + ', from ' + readme + ', or write `**Components:** none`; `ledger.js brief` prints each named card into the task\'s brief');
        }
        const prose = (t.name + '\n' + String(t.body || '').replace(/^[ \t]*(`{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*$/gm, ''))
            .replace(/^\*\*Components:\*\*.*$/gm, '');
        for (const c of cards) {
            if (given.includes(c.word)) continue;
            const hit = c.triggers.find((w) => triggerRe(w).test(prose));
            if (hit) out.push('提醒：Task ' + t.n + ' mentions `' + hit + '` but `**Components:**` lacks `' + c.word + '`');
        }
    }
    return out;
}
```

In `lib/plantasks.js`, in `lint()`, directly above `out.push(...sharedFileFindings(tasks));` (:1018), add:

```js
    out.push(...componentFindings(tasks));
```

In `lib/plantasks.js`, replace the `module.exports` line (:1022) with:

```js
module.exports = { parsePlan, parseTasks, deletesOf, conflict, groups, ready, proseConflicts, surfaces, missingInterfaces, fences, lint, filedPaths, requireConflicts, readSize, workflowScript, isName, situationOf, flowsClaimed, flowRows, componentWords, componentSpecs, COMPONENT_DIR, EXEMPT, barePath, REVIEWER_MODEL, READ_CAP, FILE_CAP };
```

5. Write the brief half. In `scripts/ledger.js`, in `writeBrief`, directly above `const out = [` (:859), add:

```js
    // design-36: the cards the task names, under its body. A task naming
    // none adds nothing, so its brief keeps every byte it had, and `prefix()`
    // never sees the cards, so a group's cached prefix stays the same.
    let specs;
    try {
        specs = plantasks.componentSpecs(task.components);
    } catch (e) {
        if (e.code !== 'FANKEEL_COMPONENT') throw e;
        fail('brief: Task ' + n + ' ' + e.message);
    }
```

In `scripts/ledger.js`, in the `out` array of `writeBrief`, replace

```js
        task.body,
        '',
        '## From the tasks this consumes',
```

with, in `scripts/ledger.js`:

```js
        task.body,
        '',
        ...specs,
        '## From the tasks this consumes',
```

6. Write the planner text. In `agents/fankeel-planner.md`, at the end of `## Writing` (after the paragraph ending `not in a fourth task.`), add:

```md
A task that builds or changes a component carries `**Components:** modal,
button` — at most 3 words from
docs/90-agent/reference/components/README.md — or `**Components:** none`.
A screen task (`**Flows:**`, or a UI file under `Modify:`) has to carry the
line, and `ledger.js lint` says so. `ledger.js brief` prints each named card
into that task's brief under `## Component specs`; nothing else reads them.
```

7. Run it and watch it pass: `node --test --require ./tests/subprocess-timeout.js tests/brief-components.test.js` — 12 pass. Then the Risks command (`tests/plan-flows.test.js` and the six beside it) and `tests/ledger-brief-task.test.js tests/ledger-brief-prefix.test.js tests/agents.test.js tests/plan-planner-notes.test.js tests/planindex-fields.test.js` stay green. Red when: drop `...specs,` from `writeBrief` (the modal brief test); drop the `known.includes` push (the unknown-word lint test); drop the `COMPONENT_CAP` push (the over-3 test); drop the `screen` push (the screen-task test); drop the trigger loop (the reminder test); drop the fence strip (the reminder test's third assertion); drop the `ENOENT` rethrow as `componentError` (the no-card test).

8. Commit.

## Coverage

| promise | task |
|---|---|
| README.md 列封閉詞表，<詞>.md 一張一元件、至多 12 條、每條帶 TAGS 標籤 | Task 1, Task 2（路徑依 index 改在 `docs/90-agent/reference/components/`） |
| planner 在新做或改動元件的任務寫 **Components:**（至多 3 個或 none） | Task 3（`agents/fankeel-planner.md`、`parsePlan`） |
| scripts/ledger.js 的 writeBrief 在任務內文後接 ## Component specs，沒點名的 brief 逐位元組不變 | Task 3 |
| 詞未知或卡片不存在就非零結束 | Task 3 |
| lib/plantasks.js lint 加四條 | Task 3 |
| 設計站、mockup、design-traits 都不讀這些卡 | Task 2（測試） |
| tests/brief-components.test.js 證明點名 modal 的 brief 含 modal 卡每一條、沒點名的 brief 不變 | Task 3 |
| lint 四條各一個會失敗的測試 | Task 3 |
| 首批卡片依 census 的 44+7 條分好 | Task 1, Task 2（ux_snacks 依 E 組 notes 的分類；ux_dose 只收 ux-dose 判決 :136-:137 的 3 條，7 條沒有逐條對帳，見 notes） |
| 順序：design-31 落到 main 之後才動 | 已滿足：`SCENES` 與 `sceneFindings` 在 main 的 `lib/designtraits.js:16`、`lib/plantasks.js:741` |
| 釘住卡片：README 詞表等於目錄檔名；每張至多 12 條；每條有 TAGS 內的標籤；元件詞與場景詞不相交 | Task 2 |
| 卡片第一行固定寫「已核准的設計稿或任務內文不同時，以它們為準」 | Task 3 |
| 群組共用前綴 prefix() 不動 | Task 3（不改 `scripts/ledger.js:604`） |
