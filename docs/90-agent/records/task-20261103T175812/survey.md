fankeel map — 1507 份 markdown，7 份 planned, not built，429 retired，168 undeclared。
survey.js quota chart spend usage prices：3762 檔；skipped 1 份過大、1845 份無宣告樣式（皆為文件／資料證據檔，未開，不影響結論）。

你的回覆是「先分析想看到什麼、現在能看到什麼、用來觀察什麼變化、每張圖想傳達什麼，再設計」。下面照這個順序寫，結論先講：現有花費頁只能回答「錢花在誰身上」，回答不了這次爭論的核心「同一份資料換單位後結論為何完全不同」，也看不出「context 變長 → 每輪變貴 → 壓縮後掉下來」，所以要加的是兩張傳達不同訊息的圖，不是一張。

## 一、你想看到什麼（出自判決與你的原話）
1. 我看到的比例到底是字數還是錢：同一份資料，token 數佔比與 USD 佔比並排，四類（uncached input、cache write、cache read、output），主 session、子 agent、合計。傳達：cache read 在 token 是 95%、在錢是 34%；output 在 token 是 0.6%、在錢是 20%；差距就是單價倍數，不是誰的工作流異常。
2. 長 context 讓每輪變貴、壓縮救回多少：主 session 每輪 cache read 對 context 長度，加壓縮前後單輪成本。傳達：單輪成本幾乎正比於 context（r=0.99），壓縮後單輪降約 72%。
3. 判決另指出最大一筆其實是 cache write（45% USD），且大宗是子 agent 的 5 分鐘開場寫入；這要在第 1 張圖裡看得到（主／子分欄）。

## 二、現在能看到什麼（已讀碼確認）
- 花費頁（assets/station/days-page.js:392-402）有 總覽、7 天額度、5 小時額度、明細 四個分頁；明細有「依成分」「主 session 對 agent」維度切換（days-page.js:475），單一軸，一次只能看 USD 或 tokens 其中一個。
- 儀表板卡（assets/station/dash.js:84-122）：依專案花費（USD 橫條）、近 7 天 token（總量直條，下方五類成分只列絕對 token 數，沒有佔比，也沒有對應 USD）、模型用量分布（只按花費）。
- 結果：同一頁上 token 與 USD 從不放在同一個畫面對照，所以看不到「95% 變 34%」；而且沒有任何地方畫逐輪 context。

## 三、各圖用來觀察什麼變化
- 圖 A（成分並排）：觀察「換單位後佔比怎麼移動」，並可隨日期範圍看 cache write、output 的 USD 份額是否因派更多 agent 而升高，或因壓縮／縮 context 而降。放在花費頁，讀既有範圍控制。
- 圖 B（逐輪 context 與單輪成本）：觀察「一個 session 內，輪數增加時單輪成本爬升、壓縮時斷崖下降」的鋸齒。適合放 session 頁而非花費總覽，因為它是單一 session 的故事。

## 四、資料能否在 station 端即時算
- 圖 A 能：lib/spend.js:28-38 與 lib/prices.js:44-53 已有單價；station.js:224 已有五類 KIND_KEYS；station 每個 session 的 detail.bins 含 per-model tokens（lib/station.js:922-935 在用）。主／子分開要確認 bins 是否已帶 who 欄（未驗證）。
- 圖 B 不確定：bins 是時間分桶，不是逐輪；判決的 r=0.99 與 72% 是一次性 node 腳本讀 jsonl 算的，沒留腳本。要即時畫就要新增逐輪 prompt 長度的採集。這是 bounded 轉 architectural 的分界。

planned, not built: 7 份 design-intent，與花費圖無關。
not found: 「DESIGN.md」——倉庫沒有這個檔名。
unknown: 「新設計的 DESIGN」指哪一份。最接近的是 skills/fankeel-design/design-guide.md 的 Operate 小節（最大區塊承載問題、≤7 區塊、密度帶、沿用元件庫）與 docs/90-agent/plans/2026-11-03-saas-user-map-design.md；也可能指 station 現行 CSS 視覺。另：圖 B 的逐輪資料來源。
撞檔：工作樹有未提交的 tests/station-docs-page.test.js、station-gate-mark.test.js、station-mobile-shell.test.js（TODO 全表盤點 session）；本任務要動的 assets/station/days-page.js、chart.js、dash.js 目前乾淨，但動前須再確認。
users: none — 在既有花費頁／session 頁加圖，不新增角色。
class: bounded（圖 A）；圖 B 若要新增逐輪資料管線則升 architectural。先以 bounded 進 design，由 design 決定 B 是否納入。
route: unchanged

reads:
assets/station/days-page.js — 花費頁分頁與維度切換（:392-402、:475），圖 A 掛這裡
assets/station/dash.js — 現有三張卡（:84-122），看哪些可改成並排而不是新增
assets/station/chart.js — SVG 圖畫法與 hseg／focus 互動（:393）
assets/station/spend-kinds.js — 五類名稱、單價、說明，可復用
lib/station.js — session detail.bins 的形狀（:922-935）與有無 who 欄
docs/90-agent/judgements/2026-11-03-cache-read-quota.md — 要圖表化的數字（判點 1、3）
skills/fankeel-design/design-guide.md — 若「新 DESIGN」指它，規則在這

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : station 成分圖（先定每張圖傳達什麼）","options":[{"label":"Go to Design (Recommended)","description":"照上面的分析進 design：圖 A 傳達「同一份資料 token 佔比對 USD 佔比」，圖 B 傳達「context 越長單輪越貴、壓縮後掉下來」；design 先為每張圖寫一句要傳達的話與要觀察的變化，再畫 mockup，並決定圖 B 是否納入。"},{"label":"Stay in Survey","description":"先指定「新設計的 DESIGN」是哪一份文件（倉庫沒有 DESIGN.md），或修改上面的圖 A／圖 B 傳達內容後再進 design。"},{"label":"暫停","description":"先停在這裡，之後再接。"}]}],"next":"Go to Design：先定每張圖傳達的話，再畫 token 對 USD 並排圖"}
```
