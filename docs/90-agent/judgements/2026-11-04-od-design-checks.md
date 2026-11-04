---
judged: 2026-11-04T04:32:19.545Z
model: fable
agent: fankeel-judge
task: "Open Design 比對：六條設計檢查怎麼設計進 FanKeel"
session: 7ca77e38-e401-4085-a3b7-3572227720fb
stage: design
human: yes
---

# 判官 brief：Open Design 比對的六條，怎麼設計進 FanKeel

## Question

# 判官 brief：Open Design 比對的六條，怎麼設計進 FanKeel

html: yes

## 問題

使用者給了一份 FanKeel 與 Open Design Agent Kit 的網頁設計比對，主 session 已核對事實並拆成六條 `decision` 狀態的 TODO。要裁決的是：**這六條怎麼切成任務、依什麼順序、每條的設計岔路選哪邊**，好讓使用者接著討論時有一個具體提案可以改。

## 選項（切法）

- **A. 六條各自一個任務**，照比對報告第六節的順序：CJK → 無障礙 → 壓力 → 站小字 → 品質審查 → 狀態。
- **B. 合成三個任務**：
  1. 規則類（低成本、只動 guide／catalog／lint）：CJK 三條 + 監控站小字裁決（design-6、station-73）。
  2. render.js 執行期檢查（一個共用 DevTools 路徑的 architectural 任務）：無障礙五項 + `--stress` + 狀態截圖的執行端（render-3、render-4、design-8 的檢查半）。
  3. design 站流程：gate 前品質審查 + mockup 畫狀態變體（design-7、design-8 的畫圖半）。
- **C. 只做低成本兩條**（CJK、站小字），其餘四條改 `watch`，`if: 下一個前端任務出現` 時隨任務做。

也可以提出別的切法，但要說為什麼比這三個好。

## 每條要順便裁決的岔路

1. **CJK（design-6）**：要不要在 `design-lint.js` 加「含中文的標題 line-height < 1.3 報錯」？lint 目前只讀 mockup 自己的 `<style>`。
2. **無障礙（render-3）**：五項全做還是先做幾項？放在 `scripts/render.js` 既有的 `--layout` DevTools 路徑（`lib/layout.js`）上擴充，還是另開 `lib/a11y.js`？有 login profile 的角色走 `--screenshot` 路徑、`layout: null`，這些格子怎麼辦？
3. **壓力（render-4）**：假資料怎麼注入 —— render.js 在 DevTools 裡改 DOM 文字節點，還是要求頁面自己提供 fixture？
4. **站小字（station-73）**：(a) lint 能吃一般 CSS 檔、對 `assets/station/*.css` 跑、逐步修到 12px；或 (b) guide 把監控站密集標籤列例外、寫下限與理由。注意 96 處裡 station.css 占 82。
5. **品質審查（design-7）**：新 agent，還是 `fankeel-reviewer` 加一個 design lens？模型用什麼？是否該受 `design.mockup` 類 profile 鍵控制（例如新鍵 `design.critic`）？
6. **狀態（design-8）**：怎麼界定「有資料的 data-block」？實作端用 render.json 的 `act` 步驟觸發三種狀態，還是只查 mockup？

## 背景

- 比對報告全文與本機核對表：`docs/90-agent/reports/2026-11-04-open-design-compare.md`（本機核對一節修正了一點：render.js 已有 `--layout`／`--viewport` 的 DevTools 路徑）。
- 六條 TODO：`docs/90-agent/todo/design-6.md`、`render-3.md`、`render-4.md`、`station-73.md`、`design-7.md`、`design-8.md`。
- 既有相關條目：`docs/90-agent/todo/design-2.md`（watch，`if: 下一個前端任務出現`）、`render-2.md`（watch，本地模型篩渲染審查）。
- 另一個 live session（13cc013b）正在做 spike：從 TikTok @ux_snacks 圖片提煉 APP UI 設計守則，產出一份守則文件；它之後可能也想改 `design-guide.md`。
- 專案慣例：零依賴（`package.json` 無 dependencies）；每次改動都發版（bug 修 patch、功能 minor）；guide 每條規則標出處，catalog 記來源與授權；點擊目標 44×44／8px、主色每畫面一個元素等數字沿用 FanKeel，不用 Open Design 的。

## 要讀的路徑

- `skills/fankeel-design/SKILL.md`、`skills/fankeel-design/design-guide.md`、`skills/fankeel-design/catalog/include.json`、`exclude.json`
- `scripts/design-lint.js`、`scripts/render.js`、`lib/layout.js`、`lib/shots.js`
- `agents/fankeel-mockup.md`、`agents/fankeel-render-reviewer.md`、`agents/fankeel-reviewer.md`
- `assets/station/station.css`（抽看小於 12px 的是哪類元素）
- `docs/01-guide/design.md`、`docs/90-agent/reference/subagents.md`（agent 增減的成本考量）

## 什麼算答案

- `pick:` 一個切法（A／B／C 或自提），以及六條岔路各一個選擇。
- 每個任務給：class（spike／bounded／architectural）、route、主要檔案、能失敗的驗收。
- 指出比對報告裡有沒有判斷錯或高估的地方（例如某項其實 render.js 已經做了一半、某項成本被低估）。
- 若有一題只有使用者能答（品味或優先度），用 `ask human:` 問，最多兩題。

## 答案的形狀

照 fankeel-judge 的七個欄位，`ask human:` 放最後；接 `## 白話`（≤600 字）；再接 `## Summary`，內含一張「任務 × 檔案 × class × 驗收」的比較表，必要時用 chartroom fence 畫任務順序。

## Answer

pick: B（三個任務），順序改為「規則類 → design 站流程 → render 執行期」；六岔路：①加 lint 規則 `cjk-heading-leading`（頁面含中文時，標題 selector 宣告 line-height<1.3 報錯）②五項全做，新開 `lib/a11y.js` 掛在 runAct 既有的 Runtime.evaluate 上，登入角色讓 runAct 改吃 `profiles/<role>`，失敗則格子標「未量」不擋 ship ③render.js 在 DevTools 裡改 DOM 文字節點 ④(b) guide 列監控站密集標籤為例外、下限 11px，≤10.5px 的真文字修到 11px，加一條掃 CSS 的測試守門 ⑤`fankeel-reviewer` 加 `## Design` lens、sonnet、不加 profile 鍵 ⑥「有資料」= 帶 `data-rows`／`data-long` 的 data-block；mockup 畫 `data-state` 三變體＋lint 查缺；實作端走 render.json 的 `states` 固定網址，不走 act
why: 規則三條只動 guide／catalog／lint，最便宜，且和 session 13cc013b 要改的同一份 design-guide.md 相撞，先落地最省衝突。design-7／8 的畫圖半定下 data-state 慣例，render 端的 `states` 欄位要消費它，所以站流程排在 render 前；FanKeel 自己有 `.fankeel/render.json`，render 任務用站頁就能驗，C 的「等下一個前端任務」前提不成立。runAct 已用 `Runtime.evaluate` 跑 `layout.EXPRESSION`（scripts/render.js:425），a11y 與 stress 各加一段頁內運算式即可；320px 重排檢查其實已由 `--viewport`＋既有 `overflow` 做完，報告高估。act 只有 click/drag/type/wait/shot（lib/act.js:6），觸發不了 loading／error，狀態實作端只能靠固定網址。reviewer 已有六個「When the brief asks for」lens 段；新 agent 要動 plugin.json、agents.test.js、guard.js、subagents.md 計數，報告低估。
would flip if: 使用者要監控站全部改到 12px → station-73 轉 (a)，且 lint 得先處理 station.css 37 個 `@media` 巢狀（現行正則不吃）；使用者近期無前端任務且不想為站頁跑檢查 → render 任務降 watch，即 B 的 1＋2 加 C。
unread: nothing
delegated: docs/90-agent/reports/2026-11-04-open-design-compare.md（sonnet）；docs/90-agent/todo/{design-6,render-3,render-4,station-73,design-7,design-8,design-2,render-2}.md＋scripts/todo.js --help（sonnet）；scripts/design-lint.js＋tests/design-lint.test.js（sonnet）；scripts/render.js、lib/layout.js、lib/shots.js、lib/act.js＋tests/render-*.test.js 名稱（opus）；agents/fankeel-mockup.md、fankeel-render-reviewer.md、fankeel-reviewer.md＋lib/profile.js、lib/stages.js 的 design.* 鍵（sonnet）；assets/station/*.css 19 檔（sonnet）；docs/01-guide/design.md、docs/90-agent/reference/subagents.md、.claude-plugin/plugin.json、tests/agents.test.js（sonnet）；skills/fankeel-design/SKILL.md、design-guide.md、catalog/include.json、exclude.json（sonnet）
checklist: 1 比對報告第六節順序／核對表／高估處 — answered；2 八條 TODO 的狀態與岔路、watch 重疊 — answered（無重疊）；3 design-lint 規則、輸入、line-height／CJK — answered；4 render.js 兩條路徑、act 格式、注入點 — answered；5 三個 agent 與 design.* 鍵 — answered；6 station.css <12px 分布 — answered（97/83，非 96/82）；7 design 站流程與 agent 增減成本 — answered；8 guide／catalog 既有規則與格式 — answered
ask human:
  - q: 監控站密集標籤的字級下限要定在哪？
    option: 11px，≤10.5px 的真文字修上來，guide 寫明例外與理由 (assumed)
      pro: 97 處裡 78 處是 11–11.5px 的標籤與中繼資料，沒有內文或按鈕，只改約 10 處就守得住。
      con: guide 的「不得小於 12px」從此有一個自家例外，外部 skill 的規則被打折。
    option: 全部修到 12px → station-73 轉 (a)：lint 加 `.css` 輸入與 `@media` 解析，83 處逐步改
      pro: guide 一條規則無例外，lint 也能量產品 CSS。
      con: 監控站密度明顯變鬆，且 lint 正則要先重寫才吃得下 37 個 `@media`，成本從「低」變「中」。
    option: 不修、只在 guide 註明監控站為例外 → task 1 刪掉 station.css 改動，測試改為只記錄不 fail
      pro: 零改動。
      con: 8px 的單位後綴與 9.5px 的序號字仍留著，例外沒有下限等於沒有規則。
    reason: 這是監控站密度的品味，12px 這個數字來自 impeccable／taste 而非使用者自己定的，檔案看不出使用者要多密。
  - q: render 執行期任務（無障礙五項＋壓力＋狀態截圖）這一輪就做，還是等下一個前端任務？
    option: 這一輪排第三、用 `.fankeel/render.json` 的站頁驗證 (assumed)
      pro: 管線與測試用 fixture 頁和站頁就能跑，做完後任何前端任務一來就有數字可看。
      con: 是三個任務裡最大的一個（兩個新 lib、render.js 改三處、reviewer 文案），在沒有外部前端案子時先花這筆。
    option: 改 watch，`if: 下一個前端任務出現` → 切法變成 B 的 1＋2 先做、3 併入 design-2 的觸發條件
      pro: 錢花在有真頁面可量的時候，和 design-2 同一個觸發點。
      con: 站頁本身的無障礙與壓力問題延後發現，design-8 的 `states` 欄位也要等。
    reason: 近期有沒有前端任務、要不要為站頁本身跑這些檢查，是優先度，不是檔案能回答的。

## 白話

建議照 B 切成三個任務，但順序改成「規則 → 設計站流程 → 渲染檢查」。
好比整修房子：先把規範貼在牆上（中文排版三條、監控站小字怎麼算例外），再改驗收流程（畫完先讓第二個人看一眼、空白／載入／錯誤三種畫面都要畫），最後才裝自動量尺（渲染時量按鈕大小、對比、塞長字看會不會爆版）。
規則最便宜，又和另一個 session 要改的同一份指南相撞，先落地最省事；流程先定下「哪些區塊算有資料」的寫法，量尺才知道要量什麼。
監控站小字我傾向例外到 11px，因為九成七是密集標籤，沒有內文；量尺任務用 FanKeel 自己的站頁就能測，不必等下一個前端案子。
比對報告有三處看走眼：320px 重排檢查其實已經能做、狀態截圖靠 act 觸發不了、新 agent 比加一個審查視角貴得多。

## Summary

### 各讀者找到的事實（含抽查）

**比對報告**（docs/90-agent/reports/2026-11-04-open-design-compare.md）：第六節 :121-130 的順序與成本是 CJK 低、無障礙中、壓力中、站小字低～中、品質審查中（含新 agent）、狀態中～高。本機核對表 :19-25；抽查 :25 確認報告自己已寫「render.js 沒有執行期檢查」部分不準，`--layout` 已走 DevTools 寫 overflow／clipped／overlap。門檻：:67 重排 320px、:69 對比 4.5:1／3:1、:71 動畫 >200ms、:73 44×44／8、:79 壓力 60 字名／9,999,999／2.5×／root 20px、:87-91 CJK 標題 1.3–1.4、內文 1.7–1.8、lint 規則 <1.3 報錯。

**八條 TODO**：六條皆 `state: decision`，無 class／route 欄；`todo.js` 的欄位是 `state` 不是 `status`，無 `class` 欄。抽查 station-73.md:11 的 (a)/(b) 二選一與讀者一致。render-3.md:11 其實沒有岔路，只有「五項、index.json、error 不得 ship」。design-2（watch，`if: 下一個前端任務出現`）要做的是 `CLASSES` 表與 design-axes.md，與六條無重疊；render-2（watch）是本地模型預篩，無重疊。

**design-lint.js**：14 條規則（:89-119），`small-text` 為 px<12（:103）；輸入只有 `<style>` 與 `style=""`（:77-81，抽查屬實），`[^{}]*` 不吃巢狀 `@media`；無 line-height／CJK 邏輯；唯一呼叫點是 agents/fankeel-mockup.md:135（mockup agent 自己跑），SKILL.md 沒有 lint 步驟。測試 :29「每條 exclusion 的樣本自己要 fail」、:38「每個 check 要對到存在的規則或 review」——新規則要配一條 exclude.json 條目與樣本。

**render.js／layout.js／shots.js／act.js**：runAct（render.js:374）用 CDP，已 `Runtime.evaluate` 跑 `layout.EXPRESSION`（:425）與 outerHTML（:420）；抽查 :231-241 確認只有 guest 走 runAct（temp profile，:378），其他角色走 `shoot` 的 `--user-data-dir=profiles/<role>`（:236），`layout` 於是為 null（:241），理由是「runAct has no login profile」。layout 只量頂層 `[data-block]` 的 sw/cw/sh/ch/ox/oy/cut/clamp/act/rect（lib/layout.js:11-26），classify 出 overflow／clipped／overlap（:38-57）；沒有 font-size、對比、tap、alt、aria、focus。act 的 KINDS 是 click/drag/type/wait/shot（lib/act.js:6）；render.json 沒有 `act` 也沒有 `profile` 鍵（lib/shots.js:44-69）。檔案大小：render.js 503、layout.js 68、shots.js 229、act.js 47 行。

**三個 agent 與 profile 鍵**：reviewer（sonnet，medium）已是「一個合約讀多種形狀」，lens 段落 `## Cuts`:95、`## Security`:126、`## Sensitive`:205、`## Silent failure`:230、`## Comment`:251、`## Verify`:267；抽查 :18-24 與 :42-43 屬實——「What a page renders is fankeel-render-reviewer's question, not yours」，所以 design lens 只能審 mockup 的 HTML／CSS 文字，不能審截圖。mockup（opus，high）已有 `data-long`／`data-rows`／`?state=extreme` 慣例（:65-69），空／載入／錯誤只引 guide :96，沒要求畫變體。render-reviewer（sonnet）只做 data-block × role 矩陣與 overflow／overlap，disposition recapture／fix／ship（:90-96），無 a11y、小字、狀態檢查。`design.mockup` 在 lib/profile.js:30，值 false/auto/sonnet/opus/fable；另一個鍵只有 `design.skill`（:31）；「No profile value reaches a subagent」（SKILL.md:123-138）。

**station.css**：19 檔共 731 個 font-size 宣告，97 處 <12px（station.css 83、其他 14），比報告的 96/82 各多一，差在 station.css:118 `.ro .v .u{font-size:.5em}`（=8px，抽查屬實）——px 文字搜尋漏掉 em。分布：11–11.5px 約 78 處，是 `small`、`.mute`、`.key`、表頭、chip、時間軸刻度；≤10px 約 10 處，是 `::after` 卡榫（:632 8px）、caret（:605 9px）、序號（:477 9.5px）、單位後綴（:118）、`.ctl .cr`／`.pill.sm`／`.stn`（10px）。沒有內文或按鈕。沒有字級 CSS 變數。我另查到 station.css 有 37 個 `@media`。

**design.md／subagents.md／plugin.json／agents.test.js**：design 站流程（design.md:72-105）mockup 之後直接是檔案表 → 對 map → gate（:99），沒有審查或 lint 步驟。新 agent 要動：agent 檔、plugin.json:10 的 16 條清單、tests/agents.test.js 的 NAMES／EFFORT（:64-72、:281-291）、lib/guard.js 的唯讀清單（subagents.md:55）、subagents.md:28-32 的「Sixteen」。抽查 tests/agents.test.js:238-248 屬實：mockup 釘 opus，SKILL step 3 必須恰有兩次 `subagent_type: fankeel:fankeel-mockup`——design-7 的 rework 不能再派第三次，要走 tuning 那一次。

**design skill／guide／catalog**：guide 規則格式是一行 bullet 加 `[tag]`，tag 定義在 :10-14，新來源要加 tag 與 `source_of_truth`；Type 段 :54。抽查 :58「line-height near 1.5; no text under 12px」與 :96「Each state is drawn」屬實。已有：焦點 :94、tap :95、對比 :75、長短值與 0/1/many :50、不橫捲 :89；沒有 CJK、alt、標題順序。SKILL.md 八步（:54-:279）沒有 lint／render 步驟，mockup 回來後直接 tune（:159-184）與自審文字（:279-291）。catalog 授權記在 `notice.sources`（T/I/D，各自 licence），條目有 `src`、`from`、`guide.at`；沒有任何 Open Design／WCAG／CJK 來源；`guide.at` 行號（guide:48、guide:90）對不上現行 129 行的 guide，看來已過期（讀者推論，我未逐條核）。

### 報告裡判斷錯或高估的地方

1. **建議 1 重排 320px 已能做**：`--viewport 320,…`＋`--layout` 的 `overflow` 就是它（render-look.test.js:60「412 below the 500 minimum」證明 viewport 可低於 500）。報告 :73 列為缺、成本「中」有一項是零成本。
2. **建議 5 實作端走 act 不通**：act 只有 click/drag/type/wait/shot，觸發不了 loading／error／empty。只能靠頁面自己給固定網址（render.json 新 `states` 表），成本變成「多幾頁」。畫圖半反而便宜：mockup 已有 `?state=extreme` 與 `data-rows`，加三個 `data-state` 是同一套。報告的「中～高」是畫圖半高估、實作半看錯方向。
3. **建議 4 新 agent 成本低估**：要動五處（上面列）；reviewer 現成的 lens 機制一段文字就夠。但注意 reviewer :42-43 明文不審「頁面渲染什麼」，design lens 要寫成審 HTML／CSS 與 guide／catalog 的對照，不是看截圖。
4. **站小字嚴重度高估、(a) 成本低估**：97 處裡 78 處是 11–11.5px 標籤，無內文；(a) 要先重寫 lint 的規則正則才吃得下 37 個 `@media`，且 lint 其他 13 條（accent-overuse、pure-bw…）會在 2322 行的 station.css 上噴一堆無關 hit，需要 `--only` 之類的開關。
5. **lint 結果 gate 前沒人看**：lint 是 mockup agent 自己跑（mockup.md:135），SKILL 沒有步驟；design-7 應把 lint 輸出一併交給 reviewer，否則「品質審查」看不到數字。
6. **96/82 計數**：實為 97/83，漏了 em。

### 任務 × 檔案 × class × 驗收

| # | 任務 | class | route | 主要檔案 | 能失敗的驗收 |
|---|---|---|---|---|---|
| 1 | 規則類：design-6＋station-73 | bounded | design 直接進 build，implementer sonnet；先於 13cc013b 的 guide 改動落地，或排在它之後 rebase | `skills/fankeel-design/design-guide.md`（Type 段三條、新 tag `[open-design]`、`source_of_truth`；Operate 段加監控站例外一句）；`catalog/include.json`（三條，`notice.sources` 記 Open Design Apache-2.0）；`catalog/exclude.json`（一條 `check: cjk-heading-leading` 含樣本）；`scripts/design-lint.js`；`tests/design-lint.test.js`；`assets/station/station.css`（≤10.5px 真文字約 10 處→11px）；`tests/station-css-floor.test.js`（新） | (a) lint 對「visible text 含 Han、`h1{line-height:1.1}`」的樣本回 1 並命名 `cjk-heading-leading`，`line-height:1.4` 回 0；(b) 測試掃 `assets/station/*.css`（含 em／rem 換算），任何 <11px 且不在豁免 selector 清單（`::after`、`.caret`、`.ro .v .u`）的宣告即 fail；(c) design-lint.test.js:29／:38 既有斷言仍過 |
| 2 | design 站流程：design-7＋design-8 畫圖半 | bounded | design（流程改動本身）；implementer sonnet | `agents/fankeel-reviewer.md`（`## Design` lens：對 guide 與 exclude.json 57 條 `check: review`、data-block 覆蓋、`data-state` 三變體、lint 輸出；回 ship／polish≤5／rework）；`skills/fankeel-design/SKILL.md` step 3（mockup 回來後、`tune.js serve` 前派 `fankeel:fankeel-reviewer`，rework 走 tuning 那次 mockup 派送）；`agents/fankeel-mockup.md`（帶 `data-rows`／`data-long` 的 block 畫 `data-state="empty\|loading\|error"`，`?state=` 切換）；`scripts/design-lint.js`（`state-missing`）＋`exclude.json` 一條；`tests/agents.test.js`、`tests/design-lint.test.js` | (a) agents.test.js 新 case：reviewer.md 含 `## Design`，SKILL step 3 在 `tune.js serve` 前含 `subagent_type: fankeel:fankeel-reviewer`；(b) 既有 :245「恰兩次 fankeel-mockup」仍過；(c) lint 對「有 `data-rows` 但無三個 `data-state`」樣本回 1 |
| 3 | render 執行期：render-3＋render-4＋design-8 實作半 | architectural | design 寫 spec → build（implementer opus）→ verify | `lib/a11y.js`（新：tap 44×44／8、對比 4.5:1／3:1、focus-visible、reduced-motion >200ms；重排沿用 viewport 320＋既有 overflow）；`lib/stress.js`（新：頁內改文字節點 60 字／9,999,999／2.5×、root 20px，與 baseline layout diff 只留新增）；`scripts/render.js`（runAct 多兩段 evaluate、`--a11y`／`--stress`、runAct 改吃 `profiles/<role>` 取代 mkdtemp）；`lib/shots.js`（page 的 `states` 網址表）；`agents/fankeel-render-reviewer.md`（Evidence：任一格 a11y error → 不得 ship；stress 新增 overflow 列 fix；未宣告 `states` 的格標 not shot）；`tests/render-a11y.test.js`、`render-stress.test.js`、`shots.test.js`、`render-reviewer-layout.test.js` | (a) @slow：30×30 按鈕的 fixture 頁 → `a11y.tap` 有 error；(b) @slow：固定寬儲存格 fixture 頁 `--stress` → 新增 clipped 一筆、baseline 無；(c) @slow：登入角色 a11y 非 null——若 profile 鎖使 runAct 失敗，退回 null 並以「unmeasured」字樣入 error，測試改斷言該字樣；(d) render-reviewer 文案測試含「a11y」與「not ship」 |

```chartroom
{"chartroom":1,"title":"六條怎麼切","root":"main"}
{"view":"main","title":"任務順序","dir":"LR"}
{"node":"s","in":"main","label":"session 13cc013b 改 design-guide.md"}
{"node":"t1","in":"main","label":"1 規則類 design-6 + station-73 (bounded)"}
{"node":"t2","in":"main","label":"2 design 站流程 design-7 + design-8 畫 (bounded)"}
{"node":"t3","in":"main","label":"3 render 執行期 render-3 + render-4 + design-8 查 (architectural)"}
{"edge":"e0","in":"main","from":"s","to":"t1","label":"同一檔，先後落地","arrow":"end"}
{"edge":"e1","in":"main","from":"t1","to":"t2","label":"guide 先定","arrow":"end"}
{"edge":"e2","in":"main","from":"t2","to":"t3","label":"data-state 慣例 → states 欄位","arrow":"end"}
```

### 六岔路的理由

1. **CJK lint**：加。lint 讀得到整頁 HTML，頁面含 Han 很好判；標題用 selector 含 `h1`–`h3` 或 font-size≥20px 的規則做近似，只抓「明寫 line-height<1.3」的緊標題。配一條 exclude.json 條目才過 :29／:38 的既有測試。
2. **無障礙**：五項全做但一個任務，因為管線（index.json 欄位、reviewer Evidence、profile 統一）是共用的；重排零成本、tap 與 reduced-motion（`Emulation.setEmulatedMedia` 已在 :392 用來切 theme，加 `prefers-reduced-motion` 一個 feature 再 `document.getAnimations()`）各約 15 行、對比約 40 行、焦點約 30 行。另開 `lib/a11y.js` 而非塞進 layout.js，因為 layout 只量頂層 data-block 而 a11y 要掃全頁元素，且 layout 的 classify 有獨立測試。登入角色：把 runAct 的 mkdtemp 換成 `profiles/<role>` 是一行改動，先試；不成就 null＝未量、不擋 ship。
3. **壓力注入**：DOM 文字節點。要求頁面提供 fixture 等於每個專案都要做 `?state=extreme`，mockup 有這慣例但真實 app 沒有；頁內替換零專案成本，baseline 就是沒壓力那次。
4. **站小字**：(b)。數據在上面；(a) 的隱藏成本是 `@media` 解析與其他 13 條規則的噪音。守門改用一條專門測試而非 lint，不碰 lint 的輸入形狀。
5. **品質審查**：lens＋sonnet＋不加鍵。「畫了就審」比多一個 profile 鍵乾淨；design.mockup 已決定要不要畫。sonnet 審 opus 是 FanKeel 既有的 reviewer／implementer 配比。
6. **狀態**：用 mockup 自己的 `data-rows`／`data-long` 標記定義「有資料」，不另造名詞；實作端只能靠 `states` 網址，act 做不到。

### 沒查到或沒做的

- 沒有 session id，`context.js add` 未執行；以上 path:line 全在本摘要。
- station.css 的「家族」分類是讀者按 selector 名稱推的，沒逐條看用途；`@media` 使 lint 正則失效是推論（regex 形狀明確，但未實跑）。
- runAct 吃登入 profile 是否會撞 Chrome 的 profile 鎖，沒試過，所以驗收 (c) 寫了退路。
- catalog `guide.at` 行號過期是讀者推論，未逐條核對；若屬實，task 1 改 guide 行數時會再漂移一次。
- 另一個 session 13cc013b 要改 design-guide.md 的內容與時程我沒看，只能在圖上標先後。

## 人類的回答

answered: 2026-11-04T04:36:56.512Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 監控站密集標籤的字級下限要定在哪？ | 11px，≤10.5px 的真文字修上來，guide 寫明例外與理由 | 11px，≤10.5px 的真文字修上來，guide 寫明例外與理由 | 照 pick: |
| render 執行期任務（無障礙五項＋壓力＋狀態截圖）這一輪就做，還是等下一個前端任務？ | 這一輪排第三、用 `.fankeel/render.json` 的站頁驗證 | 這一輪排第三、用 `.fankeel/render.json` 的站頁驗證 | 照 pick: |
decision: 照 pick:

