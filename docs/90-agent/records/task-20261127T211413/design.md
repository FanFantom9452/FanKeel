# Design：gate 只印 station 連結＋共用報告渲染器；Pane SVG build 進度條

## Use

- When 一站結束、gate 停下來等決定, 開發者（你） wants to 一眼看懂做完、有風險、沒驗過各有哪些，再選一個選項送出, so that 不用打開 md 檔就能放心作答。
- When 報告很長、想查某個檔案或證據, 開發者（你） wants to 點三欄裡的一張卡展開原段落、點 path:line 開檔, so that 找到依據只要兩步。

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when | scenes |
|---|---|---|---|---|---|---|---|---|
| F1 | 開發者 | 讀狀態三欄後作答 | 開 gate 頁 → 看三欄 → 選選項 → 送出 | `f-gate-survey` 站台 gate 頁 | gate 頁（改：報告區換成三欄狀態板＋排好版本文） | 狀態三欄 | 送出後回答卡顯示已送出（`data-action="gate-submit"`） | none |
| F2 | 開發者 | 從卡片找到依據 | 點一張卡 → 展開原段落 → 點 path:line | `f-gate-survey` 站台 gate 頁 | gate 頁（同上） | 展開的卡片段落 | 卡片展開並顯示可點的 path:line（`data-action="card-open"`） | none |

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| 卡片標題（報告一條） | `scripts/await.js:409-415 — pageLine 只在 probe 通時印 page:` | 120 字一條、路徑 `docs/90-agent/reports/evidence/2026-10-16-inflight-4-6-8/role-reader-20261016T111644/summary.json:1` | 某欄 0 張顯示「沒有」；1 張；做完欄 12 張 |
| 欄位行 `key: value` | `class: architectural — …` | 值 300 字 | 0 / 1 / 20 行 |
| 表格 | 3 欄 5 列 | 9 欄（flow 表） | 無表 / 1 / 4 張 |
| modules 清單 | 60 項 | 200 項 | 0 / 1 / 60 |

## Situation

誰：這個專案唯一的開發者（你），同時開著幾個 fankeel session。
什麼時候：
- 每一站結束、gate 停下來等你決定時——人在電腦前就點終端裡的桌機連結開 station gate 頁；不在電腦前就從手機開 `/m` 的 gate 頁。
- 平常工作中，眼角掃 Claude Desktop 旁的 Pane，想知道 build 做到哪。

每個畫面要回答的問題，最先看、最急的排前面：

Q1. 這一關做了什麼、要我決定什麼？（gate 頁最上方：四行白話與題目，作答區一直看得到）
Q2. 報告裡說的檔案、證據、數字在哪？（報告本文排好版：條列、欄位行、表格，檔名加行號點得開）
Q3. 報告很長，我要怎麼跳到想看的那段？（目錄、分段摺疊；手機寬度也能讀）
Q4. 終端裡我要看什麼？（只有桌機、手機兩行連結；station 沒開時只有一行提示加啟動指令，不再有 md 路徑或全文）
Q5. build 做到第幾步、共幾步？（Pane 總覽在沒有題目倒數時畫一條 SVG 進度條；tasks 分頁從計畫寫好起就列步驟，加同款進度條）

volume: now 251 · year 300 · payload 20 KB — 最大 list 是一份 gate 報告的行數（判決樣本最長 251 行；最近 task 最大的 handoff design-2.md 220 行、20,215 B，wc -lc）；一年後報告長度不隨時間累積，估 300；Pane 進度條只有一列，步驟最多 34
budget: gate 頁首屏 1000 ms 內畫出四行白話與題目，報告本文 payload 不超過 100 KB
confirmed: 對，照這個畫——依 Q1–Q5 的順序畫對照圖，先 gate 頁（桌機與手機），再 Pane 的兩處進度條。
mockup: sketches 4 layout · phone no — 使用者：「先看四個方向；只畫桌面；只看排版」
precedent: GitHub PR 審查 — https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/reviewing-proposed-changes-in-a-pull-request — 看得到：檔案樹導覽、每檔可收合並有已看進度、摘要留言加 Approve／Request changes 一起送出 — 不同：我們是單人關卡頁，報告 ≤300 行、只答一次，選項 2–4 個自訂
precedent: GitHub Actions 部署審核 — https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-deployments/reviewing-deployments — 看得到：run 頁按 Review deployments，留言後 Approve and deploy 或 Reject — 不同：它只有兩個選項，報告不在同一頁；我們在同頁讀長報告再答
example: GitHub Actions job summary — https://docs.github.com/en/actions/writing-workflows/choosing-what-your-workflow-does/workflow-commands-for-github-actions — 看得到：機器寫的 markdown 顯示在 run 摘要頁，annotation 用 file／line 欄位指向檔案 — 不同：只借結構（行參照用欄位不用猜），它沒有決策區

A 決定置頂 — 繞著「這一關要你決定的那一題」組織；進出：題目與白話固定在頂端，報告在下方捲動，右側目錄跳段；第一眼最大：題目與選項；借：GitHub PR 審查
B 檔案為主 — 繞著報告提到的檔案組織；進出：左側檔案清單，點一個檔跳到提到它的段落與 path:line；第一眼最大：檔案清單與每檔一句結論；借：GitHub PR 審查
C 狀態三欄 — 繞著結果的狀態組織（做完、有風險、沒驗過）；進出：三欄卡片，點卡片展開原段落；第一眼最大：三欄狀態板；借：不借
D 維持現狀 — 現行 gate 頁的版面不動，報告區把摺疊裡的原文 <pre> 換成排好版的本文

was: C 狀態三欄 — 使用者：「C 狀態三欄」；草圖 .fankeel/build/2026-11-28-gate-report/sketch-C.html
direction: D 維持現狀 — 使用者改答：「本 task 只做底層 (Recommended)」——gate 頁版面先不動，只把摺疊裡的 <pre> 換成共用渲染器排好的本文；C 版 mockup（.fankeel/build/2026-11-28-gate-report/mockup.html）留作參考，gate 頁版面交給另開的 PM 系統 task

## Loading

- 不分頁：一份報告最長約 300 行、約 20 KB，整份一次送，比分頁的來回便宜；行數多的是 md 行，不是要捲動載入的資料列。
- 首屏抓什麼：現有的 gate 資料一次回應（`/station/...gate` 那條，`lib/gatereport.js:502` 回 `{stage, path, text, gate, parts}`），多帶一個 server 端轉好的 `html`（去掉結尾 `json gate` 塊的報告本文）；四行白話與題目照舊從 `gate` 欄畫，不等 `html`。
- API 形狀：路由與參數不變；回應多一欄 `html: string`（≤100 KB），`text` 保留給「原稿」入口。v3 的 `gateFrom`（`lib/station-v3-card.js:297-320`）同樣多帶 `html`。

## Approach

這個 task 只做底層：終端對人只印 `gate page:` 與 `phone:` 兩行（都由 `lib/render.js` 的 `gateLinks` 組）；`mdToHtml` 長成共用的 `lib/mdhtml.js`，gate 回應多帶 `html`，現行 gate 頁把摺疊裡的 `<pre>` 換成排好版的本文，v3 的 `gateFrom` 也帶 `html`；Pane 總覽在沒有題目倒數時多畫一列 SVG build 進度條，tasks 分頁從 plan 寫好起就列步驟並加同款進度列。版面照 D 不動。

| file | change | dispatch |
|---|---|---|
| scripts/await.js、lib/render.js | `pageLine` 改用 `gateLinks`，多印 `phone:`；`:366`「print this path」拿掉；`tests/await-gate-rules.test.js` 加測 | implementer, sonnet |
| lib/stages.js、lib/profile.js | `LINK_RULE`／`REPORT_RULE`／`SURVEY_LINKS_RULE`／「Print a returned path」改成只印連結與 station 沒開一行；`station.link` 預設七站；`tests/render.test.js` 的 2400 上限照守 | implementer, sonnet |
| skills/fankeel-survey、fankeel-land、fankeel-ask 的 SKILL.md，skills/registry.json，docs/01-guide/profile.md | 印 md 路徑的句子改掉；`node scripts/stage-registry.js` 重產；`tests/skill-size.test.js` 照過 | implementer, sonnet |
| lib/mdhtml.js（新）、tests/mdhtml.test.js（新）、lib/judgepage.js | 共用渲染器（§2 全部規則）與它的測試；judgepage 改用它，judge-page 兩份測試不改照過 | implementer, opus — 渲染規則多、judgement 頁不能退步 |
| lib/gatereport.js、lib/station-v3-card.js、tests/gatereport.test.js | gate 回應與 v3 `gateFrom` 多帶 `html` 與加測 | implementer, sonnet |
| station-ui/src/components/GatePage.tsx、GatePage.css、GatePage.test.tsx，v3 gate 卡；assets/station-v2、v3 重建 | 報告摺疊顯示 `html`、「跳到」目錄、「看原稿」、四種狀態；`html` 缺席退回 `<pre>` 且不顯示「看原稿」 | implementer, sonnet |
| hooks/pane-svg.ts、hooks/pane-status.ts、tests/pane-v3-overview.test.js | 總覽非倒數時加 16px SVG 進度列（`well()`、`DIM`、`DONE`）與加測 | implementer, sonnet |
| hooks/pane.ts、hooks/pane-status.ts、tasks 分頁的 pane 測試 | `planOf` 不要求 ledger；tasks 分頁標題下加同款進度列與加測 | implementer, sonnet |

| 區塊 | 回答 | 改什麼 |
|---|---|---|
| gate-report | Q2 | 摺疊裡的 `<pre>` 換成 `html` 本文 |
| report-toc | Q3 | 「跳到」目錄，依結構切段 |
| report-body | Q2 | 排好版的本文，`path:line` 可點 |
| report-fold | Q2、Q3 | 摺疊標題列加「看原稿」 |
| report-states | Q2 | 讀取中、空、錯誤、退回原稿四種狀態 |
| gate-card | Q1 | 不動（照現行） |

proves it done（每條現在失敗、做完通過）:
- `tests/mdhtml.test.js`（新）：沒有 `##` 的 survey.md 轉出的 HTML 含 `href="#/files?path=scripts%2Fawait.js&mode=content&line=409"`、至少三個帶 id 的段落、`modules:` 60 項收在一個 `<details>`、巢狀條列成 `<ul><li><ul>`、欄位行成 `<dl>`、表格包在捲動容器、不含 ```json gate```；120 KB 的輸入轉出不超過 100 KB 並以「已截斷」結尾。現在沒有 `lib/mdhtml.js`。
- `tests/gatereport.test.js`：gate 回應帶 `html`，目錄的段數等於 `html` 裡帶 id 的段落數。現在沒有 `html`。
- `tests/await-gate-rules.test.js`：station 記錄帶 remote 時 `pageLine` 輸出含 `phone: https://…/m#/s/<id>/gate`；`lib/stages.js` 七站注入的規則都不含 `Print a returned path` 與 `print this path`。現在 `pageLine` 只印 `page:`，stages.js:939 仍有那句。
- `station-ui/src/components/GatePage.test.tsx`：有 `html` 時摺疊內沒有 `<pre>`、有「看原稿」；沒有 `html` 時有 `<pre>`、沒有「看原稿」。現在一律是 `<pre>`。
- `tests/pane-v3-overview.test.js`：build 站、ledger 12/34、非倒數時總覽含 `data-row="build-progress"` 且仍 `tabs + sum <= 512`；倒數時不含；同一 fixture 的 tasks 分頁標題 `k/n` 與進度列的 `12 / 34` 相同。
- tasks 分頁測試：plan 站、有 plan 檔、沒有 ledger 時列出全部步驟，完成 0；沒有 plan 檔的 design 站不列。現在 `planOf` 沒有 ledger 就回 null（pane.ts:343）。

costliest: 無 `##` 時依結構切段的目錄 — 不做的話，使用者看到的是排好版但沒有目錄的長本文，要自己捲；survey 報告最長約 300 行，捲得完。
against the map: `.fankeel/map.md` 列的 `lib/render.js`（注入規則）與 `hooks/gate.js` 是現行頁，本設計改的是它們引用的規則字串，不衝突；v3 只多吃一欄 `html`，不假設 v3 其他部分已建好。
unverified: v3 gate 卡實際長什麼樣沒在瀏覽器看過，mockup 只畫了現行版。
spec: docs/90-agent/plans/2026-11-28-gate-report-design.md（mockup：.fankeel/build/2026-11-28-gate-report/mockup-D.html，新舊對照 compare-D.html）
quality: polish — .fankeel/build/task-20261127T211413/mockup-review-D.md
mockup checks left: screen-jobs gate-card（first 不是最大塊）、gate-page（送出鈕在第一屏下）、gate-report（spot 前無狀態標記）、render report-toc／gate-card（40px、36px 低於 44px）——都是 D 不動版面留下的，交給 PM 系統 task 一起看

## Design review

1. §1「七站」比 `pageLine` 寬，group／workflow／fanout 與 probe 不通時沒說印什麼 → fixed：那時照注入的 `gateLinks` 行印，station.link 保留鍵、預設七站
2. `phone:` 網址沒有來源 → fixed：用 `lib/render.js:299` `gateLinks`
3. 準則 2 前提錯（audit 已在 PAGE_TAB、await 不印全文），「無 .md 路徑」今天就會過 → fixed：改測 `pageLine` 印 `phone:` 與 stages.js 規則字串
4. 準則 3 的 464→480 沒有來源 → fixed：改測 `data-row="build-progress"` 出現與否，高度守現有 `<= 512`
5. `planOf` 改動沒有測試，且影響 lone-plan 與 group → fixed：加 tasks 分頁測試，現有 :493、:1182 測試照過
6. 準則 4 產物自檢不是測試 → fixed：併進 gatereport 與 pane-v3-overview 的斷言
7. `<a` 沒測到目標，§2 多項沒有準則 → fixed：`tests/mdhtml.test.js` 逐項列
8. 檔案表缺測試檔、`skills/registry.json`、`tests/skill-size.test.js` → fixed
9. v3 與 unverified 矛盾，建議砍 → kept: 使用者在判決答「新版也同時裝上同一套報告排版」；縮成 server 端帶 `html`（可測）加卡片「有就顯示」
10. 「看原稿」與 `<pre>` 退回重疊、四種狀態沒有準則 → fixed：退回時不顯示「看原稿」，GatePage.test.tsx 測兩種
11. §4、§5 與 gate 報告無關，可另開 → kept: 使用者「開 task 照判決做，進度條用 SVG」把兩份判決放進同一個 task；plan 會把它們拆成獨立組

- design-review: 11 items, 9 fixed
upstream: none — `upstream.js sources` 印 `upstream: none`

```json gate
{
  "plain": {
    "done": "做了什麼：畫了四張方向草圖。你先選 C，後來改成「本 task 只做底層」，所以照 D 畫了完整 mockup 和新舊對照頁，寫了 spec 並請一位 reviewer 審過。",
    "result": "結果：gate 頁版面不動，摺疊裡的原文換成排好版的本文；終端只印桌機和手機兩行連結；Pane 在沒有題目倒數時多一條 SVG 進度條。reviewer 挑出 11 項，修了 9 項，2 項照你先前的回答保留。",
    "decide": "要你決定：照這個方案和 mockup-D 進 Plan 嗎？",
    "risk": "還沒驗過或有風險：v3 的 gate 卡沒在瀏覽器看過；按鈕和目錄連結低於 44px、送出鈕在第一屏下，因為版面不動，這些留給 PM 系統 task。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : gate 只印連結＋共用渲染器、Pane SVG 進度條，照這個方案進 Plan 嗎？",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "核准 spec 與 mockup-D，依據判決 2026-11-27-gate-station-only 與 pane-build-progress-2；plan 拆四組。"
        },
        {
          "label": "Stay in Design",
          "description": "還沒定的是：v3 gate 卡這次要不要做（reviewer 建議砍，現在保留成 server 帶 html、卡片有就顯示）。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，next 設成「design gate：照 mockup-D 進 Plan」，下次從這個關卡接著問。"
        }
      ]
    }
  ],
  "next": "進 Plan：把連結、渲染器、gate 頁、Pane 拆成獨立組寫 plan"
}
```
