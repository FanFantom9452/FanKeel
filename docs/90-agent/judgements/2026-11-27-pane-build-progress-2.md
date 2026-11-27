---
judged: 2026-11-27T20:48:40.651Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: dcd8776b-55b5-4194-9ffb-5c9a7a807f21
stage: ask
human: yes
---

# Pane build 進度三種擺法，實際畫出來各長怎樣、放不放得進 512px，使用者看圖再選

## Question

record: docs/90-agent/judgements/2026-11-27-pane-build-progress.md
Pane build 進度三種擺法，實際畫出來各長怎樣、放不放得進 512px，使用者看圖再選
related: docs/90-agent/judgements/2026-11-27-pane-build-progress.md, docs/90-agent/judgements/2026-10-12-pane-band-redesign.md, docs/90-agent/judgements/2026-10-11-pane-content.md, docs/90-agent/judgements/2026-10-25-host-task-list-stages.md

## Question

第一份判決（record 行）的 ask human 問「build 進度要放回 Pane 的哪裡」，三個選項：
1. 總覽也畫一條進度條，但只在最上方沒有「等你回答的倒數列」時才畫；
2. 總覽永遠畫，由「任務名稱與路線圖」那塊縮矮一列讓位；
3. 只放 tasks 分頁：計畫一寫好就列步驟、最上面加一條進度條，總覽不動（判決假設）。

使用者的回答（原文，不在選項內）：「可以繪製出來給我看看嗎 我才知道市長怎樣」（＝長怎樣）。使用者選「帶我的回答重問判官」，沒有補充。

主控已在對話裡畫了一張示意圖（HTML 卡片，三欄，非真畫面）。這次要判官：
- 對照真實程式核對三種版面各自的確切高度：總覽 count / terminal / clear 三種狀態、有無倒數列（jump-gate）時，每塊幾 px，加上新進度列後總和是否 ≤ 512；選項 2 的任務塊（rule-task 16 + jump-task 96）縮一列後實際剩什麼、路線圖還在不在。
- 進度列本身要多高（16px 一列？含標籤 `build` 與 `12/34`？），用哪個既有元件（`bar()`、`groupsBlock` 的 `:837-840`、`limitsSvg` 的條）畫。
- tasks 分頁（選項 3）的實際列序：進度條在「計畫步驟 k/n」標頭之上還是之下、六步以上怎麼摺。
- 說清楚哪一種能用 `hooks/pane-svg.ts` / `hooks/pane-status.ts` 現有函式產出真的 SVG 給使用者看（例如用 `tests/pane-v3-overview.test.js` 的 fixture 餵 `paneParts` 輸出 SVG 檔），讓後續 design 站能出真圖而不是示意圖；給出可以照跑的命令或腳本骨架。

## Options

- A — 三種都放得下，照判決預設做 3，並附上 1、2 的確切高度給使用者比。
- B — 1 或 2 實際放不下（超過 512 或會吃掉某塊），從選項裡拿掉，只剩可行的讓使用者選。
- C — 其他。

## Background

- 第一份判決的 Summary 第四節：總覽 count 狀態 48+32+64+16+96+80+64+80+32=512 正好滿，terminal 與 clear 少 48（`docs/90-agent/plans/2026-11-28-todo-patrol-6-a-pane.md:28`）。
- `hooks/pane-svg.ts:1249` v3 只作用在總覽；tasks 分頁不受列數預算（`hooks/pane-status.ts:1255-1258`）。
- 使用者規則（記憶）：盡量視覺化，改畫面前先給新舊並排；設計問題先畫方向再問。
- 判決的 `## 白話` 要讓使用者看得懂三張圖的差別。

## Paths to read

- docs/90-agent/judgements/2026-11-27-pane-build-progress.md
- hooks/pane-svg.ts（paneParts、limitsSvg、cardsSvg、bar 相關）, hooks/pane-status.ts（tasksBlock :805-820、groupsBlock :830-845、:1160-1215）, hooks/pane.ts（planOf :336-364）
- docs/90-agent/plans/2026-11-28-todo-patrol-6-a-pane.md
- tests/pane-v3-overview.test.js（fixture 與 512 斷言）, tests/pane-status.test.js

## What counts as an answer

每個選項一行高度算式（有 path:line），能不能放進 512 的結論；一段能產出真 SVG 的命令或腳本骨架。

## Answer shape

pick: 一句
why: 三到六行，每行一個 path:line 證據
其餘照 judge 固定欄位；`ask human:` 重問一次擺法，選項只留可行的，每個選項的 pro/con 寫出確切高度代價。

## Answer

pick: A — 三種擺法實測都放得進 512px，沒有要拿掉的；仍假設第 3 種（只放 tasks 分頁），重問時附上用真畫面零件產出的新舊對照圖與下列確切高度，讓使用者看圖再選。
why: 總覽現況實跑：倒數中 48+32+64+16+96+80+64+80+32=512，等待與空閒都是 464（fit 斷言在 `tests/pane-v3-overview.test.js:221`）；差的 48 是題目塊 jump-gate 64→16（`hooks/pane-svg.ts:1273-1278`），空閒時換成一列 16 的說明（`:1270-1272`）。
  選項 1：464+16=480 ≤ 512，剩 32；倒數中已滿所以不畫。狀態由 `hooks/pane-status.ts:257-263` 判定（讀者標成 :260-266）。倒數秒數其實畫在 remote 那列（`hooks/pane-svg.ts:1269`），三種狀態都在，讓位的是題目塊。
  選項 2：jump-task 96 = 任務名稱三行 48 + 路線圖固定 48（`hooks/pane-svg.ts:367`、`:1343`；讀者標成 :369）。名稱限兩行變 80，路線圖不動，倒數中 496+16=512 零餘裕，另兩種維持 464；兩行上限與舊判決一致（`docs/90-agent/judgements/2026-10-12-pane-band-redesign.md:106`）。
  選項 3：tasks 分頁不進丟列迴圈（`hooks/pane-status.ts:1255-1258`）；進度列放在標題 `▾ 計畫步驟 k/n`（`:815`）正下方，六步全列 432→448、倒數中 496；超過六步摺成「完成 N、接下來 3 個、還有 n 個」（`:817-824`）。
  進度列用 `bar()`（`hooks/pane-bar.ts:123`）照 `hooks/pane-status.ts:837-840` 的寫法，是一列 16px 文字，含 `build` 與 `12 / 34`；它不是 SVG，`limitsSvg` 每列 22px 且標籤寫死，不適用。
would flip if: 分頁標籤列在真實資料下排成 5 列（80px，`hooks/pane-svg.ts:981`）— 倒數中現在就超過 512，選項 2 沒有任何餘裕 → 變 B，拿掉選項 2。
  Pane 對超過 512px 的總覽是捲動還是裁切沒查到；加列後沒過 `tests/pane-v3-overview.test.js:221`（含 extreme 測資，我沒有跑加列後的 extreme）的選項要拿掉。
unread: brief 列的路徑都有讀者讀過；`docs/90-agent/plans/2026-11-28-todo-patrol-6-a-pane.md` 只讀到第 202 行加 grep，Task 2–3 內文未讀。主控在對話裡畫的示意圖沒有路徑，沒看到。
delegated: docs/90-agent/judgements/2026-11-27-pane-build-progress.md（sonnet）；docs/90-agent/plans/2026-11-28-todo-patrol-6-a-pane.md（sonnet）；hooks/pane-svg.ts（opus 版面高度、sonnet 長條元件、opus 實跑）；hooks/pane-status.ts（sonnet ×2、opus 實跑）；hooks/pane-bar.ts、hooks/pane-lang.ts（sonnet）；hooks/pane.ts planOf（sonnet）；tests/pane-v3-overview.test.js、package.json（opus）；tests/pane-status.test.js（sonnet）；docs/90-agent/judgements/ 的 2026-10-12-pane-band-redesign.md、2026-10-11-pane-content.md、2026-10-25-host-task-list-stages.md（sonnet）；ask human 冷讀（sonnet）。
checklist: 1 第一份判決的選項與算式 — answered；2 總覽每塊高度與三狀態總和 — answered（讀者量測，我另外實跑複核，數字一致）；3 任務塊 96 的組成與縮一列後剩什麼 — answered（名稱三行 48 + 路線圖 48，路線圖保留）；4 進度列元件 — answered；5 tasks 分頁列序、摺疊、預算 — answered；6 planOf 回傳形狀 — answered（`{ name, done, tasks }`，done 是完成的步驟編號陣列）；7 plan 文件 :28 與約束 — answered（沒有任何關於進度條的任務或約束）；8 fixture、匯入、512 斷言 — answered；9 pane-status 測試斷言 — answered（行號未複核）；10 實跑出真圖 — answered（量測與組頁在記憶體內實跑通過，寫檔兩行沒執行）；11 三份舊判決 — answered（沒有禁止總覽加列的決定）；cold read: 通過（讀者正確重述題目與三個選項；依它指出的補了 Pane、倒數、計畫步驟各半句說明，並把箭頭後的字改短）。
ask human:
  - q: 「build 進度條」要放在 Pane 的哪裡？（Pane 是 Claude 桌面版旁邊那塊顯示任務狀態的小面板；build 是照計畫一步一步動手做的階段，計畫步驟就是計畫裡一條一條要做的事。進度條是一行字高的長條，寫著做完幾步、共幾步，例如 build ███████░░░░░░ 12 / 34。px 是螢幕上的點，16px 就是一行字的高度。Pane 的「總覽」是打開 Pane 第一眼看到的那頁，整頁最多 512px；有題目等你回答時，題目旁會顯示「還剩幾秒」的倒數，這時題目那塊變高，總覽剛好排滿 512px，倒數結束或你回答後才空出 48px。「tasks 分頁」是點上方 tasks 標籤才看到的那頁，沒有高度上限。三種擺法都實際量過，都放得下。）
    option: 總覽在「沒有題目正在倒數」時多畫一條進度條，有題目倒數時不畫 → 改做這一種：總覽在沒有倒數時多一列進度條，倒數時維持現狀
      pro: 沒有題目倒數時，停在總覽就看得到進度條；那時整頁高度從 464px 變 480px，離上限還剩 32px，任務名稱、路線圖和其他區塊完全不用動。
      con: 題目一開始倒數，總覽就排滿 512px，進度條會暫時消失，等你回答完或倒數結束才回來。
    option: 總覽永遠畫一條進度條，任務名稱最多只顯示兩行來讓出位置 → 改做這一種：任務名稱限兩行、它下面多一列進度條，動手前先給你新舊對照圖
      pro: 不管有沒有題目在倒數，停在總覽都看得到進度條；路線圖（標出現在走到哪一站的那排圓點）完整保留。
      con: 任務名稱長到要三行時，第三行會被切掉（任務名稱加路線圖那一塊從 96px 變 80px）；而且題目倒數時整頁又是剛好 512px、一點空位都不剩。
    option: 只放在 tasks 分頁：在「計畫步驟 2/5」那行標題的正下方加一條進度條，再往下列出每個步驟；總覽完全不動 (assumed)
      pro: 總覽維持現在的樣子；tasks 分頁只多一行（16px），量到最高是 496px（題目倒數中、六個步驟全部列出時），不用捲動。
      con: 停在總覽時看不到進度條，只看得到上方 tasks 標籤旁的小數字（例如 2/5），要多點一下才看得到整條。
    reason: 這是你看畫面的偏好：要隨時看得到進度條而讓任務名稱少一行、接受它在倒數時消失，還是點進分頁才看。三種都量過放得下，程式和文件裡沒有記下你要哪一種，讀檔案讀不出來。

## 白話

三種擺法都量過、都放得下，所以一種都不用刪；先假設只放 tasks 分頁，但要先把三種畫成真畫面的圖給你看再定。
總覽像一張快貼滿的佈告欄，整張 512 點高（一行字 16 點）：有題目在倒數時剛好貼滿，沒在倒數時會空出三行字的位置。進度條佔一行。
圖一「有空才畫」：沒在倒數時多一條，整頁 464 變 480；一開始倒數就消失。
圖二「永遠畫」：任務名稱最多兩行，第三行切掉，路線圖不動；倒數時整頁又剛好 512，沒有任何空位。
圖三「放 tasks 分頁」：總覽不動；分頁在「計畫步驟 2/5」下面多一條，最高 496，不用捲。
這些圖可以用現有的畫圖程式直接拼出來，只有那一條進度條是另外插進去的一行字，因為它還沒寫進程式。

## Summary

### 1. 三種擺法的高度算式

總覽現況，用測試的三個畫面實跑（讀者量一次，我自己再跑一次，數字相同）：

| 狀態 | 各塊（px） | 合計 |
|---|---|---|
| 倒數中（count） | tabs 48、remote 32、jump-gate 64、rule-task 16、jump-task 96、limits 80、cards 64、donuts 80、foot 32 | 512 |
| 等待中（terminal） | 同上，jump-gate 變 16 | 464 |
| 空閒（clear） | 同上，jump-gate 換成一列 16 的說明 | 464 |

- **選項 1（沒在倒數才畫）**：48+32+16+16+96+**16**+80+64+80+32 = 480 ≤ 512，剩 32。倒數中不畫，維持 512。
- **選項 2（永遠畫，任務名稱限兩行）**：倒數中 48+32+64+16+80+**16**+80+64+80+32 = 512，零餘裕。等待與空閒是 464。
- **選項 3（只放 tasks 分頁）**：六步全列、沒有題目時 48+32+32+48+32+48+16+32+**16**+112+32 = 448；同一頁在倒數中是 496。總覽不變。

另外量到兩個數字：倒數中題目只有一行時 jump-gate 是 48，整頁 496；任務名稱只有一行時 jump-task 是 64，整頁 480。所以選項 1 若改成「量得下就畫」，倒數中有時也畫得下，這是設計階段可以決定的細節。

### 2. 讀者找到什麼、抽查結果

- **版面高度（opus）**：512 只由測試斷言，執行時沒有任何裁切或上限（`tests/pane-v3-overview.test.js:221`）；執行時的丟塊是算列數不是算 px（`hooks/pane-status.ts:1258`）。各塊位置是累加的，沒有寫死的 y。
  - 抽查 `hooks/pane-svg.ts:1270-1278`、`:1300`、`:1343` 都如其所述。
  - 兩處行號偏移：狀態判定實際在 `hooks/pane-status.ts:257-263`（讀者標 :260-266）；路線圖高度實際在 `hooks/pane-svg.ts:367`（讀者標 :369）。內容無誤。
- **brief 的前提要修正一處**：brief 把 jump-gate 稱作「倒數列」。倒數秒數其實畫在 remote 那列（`hooks/pane-svg.ts:1269`），三種狀態都在；jump-gate 是它下面的題目塊，倒數中 64、等待中 16、空閒時沒有。所以選項 1 的條件應寫成「沒有題目正在倒數」，ask human 已照此改寫。
- **任務塊（選項 2）**：96 沒有寫死，是內容決定的。測試用的任務名稱折成三行（48），下面是固定 48 的路線圖（`hooks/pane-svg.ts:367`）。要少 16 就是名稱限兩行，路線圖還在。舊判決本來就寫「標題 wrap，1–2 列」（`docs/90-agent/judgements/2026-10-12-pane-band-redesign.md:106`，已抽查）。截到兩行的程式還不存在。
- **長條元件（sonnet）**：`bar(part, whole, cells)` 回傳兩段方塊字元，沒有標籤、沒有數字、不是 SVG（`hooks/pane-bar.ts:123`，已抽查）。現在唯一畫出進度列的是 groupsBlock，內容是 `build ` + 長條 + ` 12 / 34`，長條 4 到 20 格（`hooks/pane-status.ts:837-840`，已抽查，逐字相符）。它只在兩組以上的建置才跑（`:1160`）。`limitsSvg` 每列 22px、標籤固定是 ctx／5h／7d；`cardsSvg` 的條是卡片內 5px 的多色條。兩者都不是一列 16px 的「標籤＋條＋k/n」。
- **tasks 分頁（sonnet）**：列序是問句列「走到哪、還剩什麼？」、警示（有才有）、任務塊、路線、`▾ 計畫步驟 k/n` 標題、步驟列、notes、foot。六步以內全列；超過六步是「✓ 完成 N」、接下來 3 個未完成、「還有 n 個」（`hooks/pane-status.ts:815-824`，已抽查；`WHOLE = 6` 在 `:582`）。
  - 進度列要放在標題**之下**：groupsBlock 就是這個順序（`:840`），而且測試要求標題是該塊第一列（讀者引 `tests/pane-status.test.js:360`，我沒複核）。
  - 加一列會動到的測試：`tests/pane-status.test.js:281-288`、`:344-352`、`:359`（讀者所列，未複核）。
- **舊判決（sonnet）**：三份都沒有禁止總覽加列或任務塊縮列的決定。10-12 那份把進度數字 `tasks 2/5` 放在 band 上，並以「同一件事不畫兩次」為由不在 band 畫長條（`:199`，讀者引，未複核），對總覽再畫一條只是類比，不是約束。
- **第一份判決留下的提醒**：現行建置的 ledger 一直不寫完成行，進度條會卡在 0/34（`docs/90-agent/judgements/2026-11-27-pane-build-progress.md:71`，已抽查）。三種擺法都受這件事影響，要修的是寫入端。

### 3. 怎麼出真圖

舊畫面不用寫任何東西：`node --test tests/pane-v3-overview.test.js` 本來就會把總覽三種狀態加空白狀態寫成靜態頁，放在 `.fankeel/build/pane-overview/`（`tests/pane-v3-overview.test.js:282-300`，已抽查），尺寸 328×512。

新畫面三種都能用真零件拼，差別在那一列進度條：

- **選項 3 最接近真畫面**。tasks 分頁的步驟列本來就是文字列，進度列也是文字列，字樣與現在多組建置畫的那一列完全相同。
- **選項 1、2 高度是真的，進度列的字體是近似**。總覽的零件全是 SVG，真做出來的進度列會經過 `linesSvg`，而它沒有匯出（`hooks/pane-svg.ts:1038`），腳本只能插一列 `<pre>` 文字。
- **選項 2 的截行是模擬的**：用一個剛好兩行的任務名稱代替。
- 進度列放在任務塊正下方是我為了出圖選的位置，沒有任何文件決定過。

下面的腳本除了三行寫檔（`import` 的 fs、`mkdirSync`、`writeFileSync`）以外，我已在記憶體內實跑過，九個案例的高度就是第 1 節的數字。卡片標題我簡化成 `agent N`，要與測試完全一樣就照抄測試第 98 行。

```js
// node F:/ymlab/fankeel/.fankeel/build/task-20261127T194302/scratch/pane-build-progress.mjs
import { pathToFileURL } from "node:url";
import { writeFileSync, mkdirSync } from "node:fs";
const L = (n) => import(pathToFileURL("F:/ymlab/fankeel/hooks/" + n + ".ts").href);
const { paneParts, tabsSvg, tabCounts } = await L("pane-svg");
const { statusRows } = await L("pane-status");
const { bar } = await L("pane-bar");
// fixture: tests/pane-v3-overview.test.js:12-25, 98-110, 118-125
const NOW = Date.parse("2026-11-27T04:40:13.000Z"), M = 60000;
const entry = { task: "Station 前端重新設計：先談使用定義、使用者場景、每個功能做什麼，分清 overview 與點進去看的 detail", stage: "design", active: true, route: ["survey","design","plan","build","verify","audit","land"], clock: { survey: [NOW - 173*M, NOW - 161*M], design: [NOW - 161*M, null] }, updated: new Date(NOW - M).toISOString() };
const Q = { question: "額度長條和近 30 天花費圖照這樣，接著畫回顧・花費和 Pane 嗎？", header: "design", options: [{ label: "照這樣，畫其餘 (Recommended)" }, { label: "改圖" }, { label: "暫停" }] };
const PENDING = { questions: [Q], at: NOW - 47000, until: NOW + 253000 };
const base = { id: "20e8a5f8-8952-46ed-9fc3-d05ac8782b31", entry, others: [], plan: null, cols: 41, room: 400, now: NOW, tab: "overview", lang: "zh" };
const node = (i, end, usd) => ({ id: "a"+i, title: "agent "+i, type: "fankeel-mockup", model: "opus 5.5", effort: "medium", at: NOW - 30*M, end, tokens: null, kids: [], stalled: false, spend: { peak: 1000, usd, written: 0 } });
const RUNNING = [node(0,null,0.49), node(1,null,0.31), node(2,null,0.65)];
const DONE = Array.from({ length: 39 }, (_, i) => node(3+i, NOW - M, 0.1));
const SHELL = { id: "b1", command: "node scripts/serve.js", description: "Serve project root on a free port", at: NOW - 138*M, end: null, code: null };
const cat = (usd, share) => ({ usd, share, reports: 1 });
const SPEND = { main: cat(10.87,29), foreground: null, background: cat(26.70,71), workflow: null, total: 37.57 };
const TODOS = [["ready",16],["decision",6],["blocked",12],["watch",44]].flatMap(([state,n]) => Array.from({ length: n }, (_, i) => ({ id: state+"-"+i, title: state+i, state })));
const frame = (over) => Object.assign({}, base, { room: 400, station: "http://127.0.0.1:28888/", remote: true, version: "0.263.0", desktop: true, main: { model: "opus 5.5", effort: "high", spend: { usd: 10.87 } }, shells: [SHELL], todos: TODOS, pkey: "F:/ymlab/fankeel", limits: { ctx: 19, five: null, seven: 10 } }, over);
const CTX = { tokens: 640000, at: 780000, window: 1000000 };
const LIMS = [{ kind: "five_hour", percentUsed: 62, resetsAt: new Date(NOW + 110*M).toISOString() }, { kind: "seven_day", percentUsed: 48, resetsAt: new Date(NOW + 3*1440*M).toISOString() }];
const draw = (input) => paneParts(input, statusRows(input), { client: true, spend: SPEND, context: CTX, limits: LIMS, gate: input.pending && input.pending.until > NOW ? input.pending : null });
const h = (p) => ("rows" in p ? p.rows.length * 16 : Number(/height="([\d.]+)"/.exec(p.source)[1]));
const C = { count: frame({ gateAt: PENDING.at, pending: PENDING, agents: DONE }), terminal: frame({ gateAt: NOW - 16*M, pending: null, agents: DONE }), clear: frame({ pending: null, agents: [...RUNNING, ...DONE] }) };
// the one spliced row: text from the exported bar(), the same pieces hooks/pane-status.ts:837-840 builds
const barPart = (done, total) => { const b = bar(done, total, 20); return { rows: [{ block: "tasks", segs: [{ text: " build " }, { text: b.fill }, { text: b.track }, { text: " " + done + " / " + total }] }] }; };
const after = (ps, id, part) => { const i = ps.findIndex((p) => p.id === id); return [...ps.slice(0, i + 1), part, ...ps.slice(i + 1)]; };
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// the page shape of overviewPage, tests/pane-v3-overview.test.js:269-277
const page = (input, ps, title) => "<!doctype html><html lang=\"zh-Hant\"><head><meta charset=\"utf-8\"><title>" + title + "</title><style>body{margin:0;background:#1f1e1d;color:#e4e4e4;font:12px ui-monospace,Consolas,monospace}.pane{width:328px}pre{margin:0;white-space:pre;color:#8a8a8a;line-height:16px}div>svg{display:block}</style></head><body><main data-block=\"pane-build-progress\"><div class=\"pane\">" + tabsSvg(input.tab, 41, "zh", undefined, tabCounts(input)).source + ps.map((x) => ("source" in x ? "<div>" + x.source + "</div>" : "<pre>" + x.rows.map((r) => esc(r.segs.map((g) => g.text).join("") || " ")).join("\n") + "</pre>")).join("") + "</div></main></body></html>";
const plan = (n, done) => ({ name: "2026-11-28-demo", done, tasks: Array.from({ length: n }, (_, i) => ({ n: i+1, name: "task " + (i+1), user: false, dispatch: "sonnet" })) });
const T2 = Object.assign({}, C.count, { entry: Object.assign({}, entry, { task: "Station 前端重新設計：先談使用定義、使用者場景" }) });
const TK = Object.assign({}, C.clear, { tab: "tasks", plan: plan(6, [1, 2]) });
const TKC = Object.assign({}, C.count, { tab: "tasks", plan: plan(6, [1, 2]) });
const CASES = {
  "old-count": [C.count, draw(C.count)], "old-terminal": [C.terminal, draw(C.terminal)], "old-clear": [C.clear, draw(C.clear)],
  "opt1-terminal": [C.terminal, after(draw(C.terminal), "jump-task", barPart(12, 34))],
  "opt1-clear": [C.clear, after(draw(C.clear), "jump-task", barPart(12, 34))],
  "opt2-count": [T2, after(draw(T2), "jump-task", barPart(12, 34))],
  "old-tasks": [TK, draw(TK)], "opt3-tasks": [TK, after(draw(TK), "fold-tasks", barPart(2, 6))],
  "opt3-tasks-while-counting": [TKC, after(draw(TKC), "fold-tasks", barPart(2, 6))],
};
const out = "F:/ymlab/fankeel/.fankeel/build/pane-build-progress/";
mkdirSync(out, { recursive: true });
for (const [name, [input, ps]] of Object.entries(CASES)) {
  const t = tabsSvg(input.tab, 41, "zh", undefined, tabCounts(input)).rows * 16;
  console.log(name + ": " + (t + ps.reduce((n, p) => n + h(p), 0)) + " px");
  writeFileSync(out + name + ".html", page(input, ps, name));
}
```

node v24 直接載入 `.ts`，不用任何旗標；只會多一行 `MODULE_TYPELESS_PACKAGE_JSON` 警告。頁面裡 `<pre>` 是灰字，真畫面的長條填色是綠色（`hooks/pane-status.ts:577`），出圖時可自行上色。要看現在真正畫出來的進度列長相，給 tasks 分頁兩組以上的 `groups` 加 `total`，就會畫出 `build ███████░░░░░░░░░░░░░ 12 / 34`，我跑過，整頁 400px。

### 4. 沒查到或沒做的

- Pane 在內容超過 512px 時是捲動還是裁切。
- 加列之後的 extreme 測資（999 個代理、四題長題目）。
- 分頁標籤列何時會排成 5 列。plan 文件寫的是「3 列變 4 列」，程式是 3 或 5（`hooks/pane-svg.ts:981`）。
- 寫檔與截圖本身：我不能寫檔，所以沒有產出任何圖。
- 一件操作上的事：這台機器上 `fanout.js write --items -` 的 heredoc 整條命令超過約 7.7k 字元就會以 bash 引號錯誤失敗，所以原本八位讀者併成六位。

### 相關檔案

- F:\ymlab\fankeel\hooks\pane-svg.ts
- F:\ymlab\fankeel\hooks\pane-status.ts
- F:\ymlab\fankeel\hooks\pane-bar.ts
- F:\ymlab\fankeel\tests\pane-v3-overview.test.js
- F:\ymlab\fankeel\tests\pane-status.test.js
- F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-27-pane-build-progress.md
- F:\ymlab\fankeel\docs\90-agent\judgements\2026-10-12-pane-band-redesign.md
- F:\ymlab\fankeel\docs\90-agent\plans\2026-11-28-todo-patrol-6-a-pane.md
- F:\ymlab\fankeel\.fankeel\build\task-20261127T194302\context.md（新增五筆已查證的事實）

## 人類的回答

answered: 2026-11-27T20:50:36.205Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 「build 進度條」要放在 Pane 的哪裡？（Pane 是 Claude 桌面版旁邊那塊顯示任務狀態的小面板；build 是照計畫一步一步動手做的階段，計畫步驟就是計畫裡一條一條要做的事。進度條是一行字高的長條，寫著做完幾步、共幾步，例如 build ███████░░░░░░ 12 / 34。px 是螢幕上的點，16px 就是一行字的高度。Pane 的「總覽」是打開 Pane 第一眼看到的那頁，整頁最多 512px；有題目等你回答時，題目旁會顯示「還剩幾秒」的倒數，這時題目那塊變高，總覽剛好排滿 512px，倒數結束或你回答後才空出 48px。「tasks 分頁」是點上方 tasks 標籤才看到的那頁，沒有高度上限。三種擺法都實際量過，都放得下。） | 只放在 tasks 分頁：在「計畫步驟 2/5」那行標題的正下方加一條進度條，再往下列出每個步驟；總覽完全不動 | 總覽在「沒有題目正在倒數」時多畫一條進度條，有題目倒數時不畫 | 改做這一種：總覽在沒有倒數時多一列進度條，倒數時維持現狀 |
decision: 照 總覽在「沒有題目正在倒數」時多畫一條進度條，有題目倒數時不畫 → 改做這一種：總覽在沒有倒數時多一列進度條，倒數時維持現狀

