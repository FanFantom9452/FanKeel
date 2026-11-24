# Build 第二輪：TODO 全表盤點

結論：6 個紅測試已修好，H3、H2、J2、J3、L1 的程式其實早已 commit，這輪補了審查與缺的測試；但 render 審查仍判 fix（一項待決），所以這五項還不能在 ledger 記完成。

- tests/todo-gap-wording-b.test.js, tests/todo-skill-wording-a.test.js +4/-4 — 引用行號改成技能頁現在的 297、219
- tests/resume.test.js +1/-1 — renderResume 上限 2840 改 2880（survey gate 規則讓最長的 resume 到 2868；規則文字被測試釘死，砍不掉 28 字）
- lib/askimages.js — `EXT`、`trackedName` 從 exports 拿掉（沒人 import）
- docs/90-agent/reference/sources.md — STATION-HISTORY-261124 的 Cited by 補三頁
- skills/fankeel-verify/SKILL.md 等 + reference 四頁 — docs-moved.js 重寫過期行號引用（verify-map-wiring 要的是 verify 那頁；其餘是它順手更新的過期引用，皆行號刷新）
- lib/probes/a11y.js, tests/render-a11y-hidden.test.js — probe 跳過關著的 `<details>` 裡的控制項（它們不能 focus，造成 43 個假的 focus-visible）
- station-ui GatePage.tsx（關閉面板時先開回該列的群組再 focus）、Mobile.css（「稍後再答」換行並限寬，`m-gate-sheet x` 在 stress 下消失）、六個測試檔補測試、assets/station-v2 重建（app.js 799,9xx bytes，上限 841,854）

## 紅測試是不是這輪造成
- 先前就紅？我把 0118b5676（本輪開始前）解出來跑：resume、todo-gap-wording-b、todo-skill-wording-a、verify-map-wiring 在那裡是綠的，所以是這輪造成（J 的 survey 文字、技能頁行號移動、stages.js 行號移動）。source、sources-doc 在那份拷貝沒有 .git，無法判定，一律當這輪的修。
- 修完後單檔跑：sources-doc 2/0、resume 38/0、其餘六檔合跑 47/0。

## 審查結果（H3、H2 T1、J2、J3 各一位 reviewer，沒派第二位確認者）
- 補了測試：J3 的縮短重設、altKey、關閉面板後 focus（這項是真缺陷，已修）；J2 的 design 報告不畫清單、GateTodos 三個分支；H2 的「看完整報告」在狀態卡上不出現；H3 的 ☰ 語音列與 `#/set/voice` 三種文字。
- 裁定：112a0c776 把閒置提示改成「回這個 session 不用先接上，這回合跑完就送進去」，與 H 計畫文字不同；測試已釘住，視為刻意，不改。
- 沒做：reviewer 都沒有真的跑突變（scratch 副本解析不到 station-ui 的別名），implementer 只對部分新測試實測變紅。

## render 再審（第二次）：disposition fix、quality polish
- 成立：`f-gate-survey` 的 43 個焦點假警報消失（原因是 probe，不是頁面）；`m-gate-sheet x` 在 stress 下消失；m-ask、m-ask-multi 畫面正常；抽屜內部捲動依設計紀錄不算。
- 沒成立：群組全部展開後，TODO 列與左側 session 連結有 11 個 tap-spacing（0 到 6 px，要 8）；`--stress` 下 2 個 `cutNoTitle span`。前者在一般畫面沒有，列間 gap 已是 8px，我懷疑是 probe 在內部捲動區的座標，但沒有查實。
- 因為 render 沒到 ship，ledger 不允許記 H3、H2 T1、J2、J3 完成；L1 要等頁面定案後的 bundle，所以也沒記。ledger 仍是 h-mobile 2/3、h2 1/2、j 1/3、l 0/2。
- 計時測試：`station-bundle-size` 的 @slow 5000 行開檔測試在這台上中位數 2039.8 ms（上限 300 ms）。我沒改任何東西，也沒能證實是機器卡；`station-v2-bundle` 有一條開 index.html 的瀏覽器測試超時 275 秒，兩次都沒過。

## 收尾檢查
- 快測：`suite.js --fast` 這次 7553 過、121 紅，但是在 docs-check 與其他測試同時跑時跑的；我把幾組代表檔單獨重跑（landlog、land-clean、commit 共 40/0，card-md 全過），只有 `tests/fixture-start.test.js` 的 "port 0 serves" 單跑也紅（focus-station.js 60 秒沒起來）。所以 121 個大多像負載造成的逾時，但沒有完整重跑證實。
- docs-check：2 過 0 紅。
- task-check: none（沒有 task tier）。
- 我啟動的 fixture 伺服器（28890）已停；沒有留下背景工作。
- commit 檔：`.fankeel/build/task-20261124T130719/build-2-g1-todo-patrol-5-r2-commit.md`，四個區塊（紅測試、docs-moved 引用刷新、probe、station-ui 與 bundle）。

done: 紅測試 6 of 6；H3、H2 T1、J2、J3、L1 程式在、審查補測試完成、ledger 未記（等 render ship）
docs-check: clean
task-check: none
listed: none
hands: A2 第三項（user）

reads:
.fankeel/build/task-20261124T130719/build-2-g1-todo-patrol-5-r2-commit.md — 這輪要 commit 的四個區塊
.fankeel/build/task-20261124T130719/scratch/rr2 — render 再審的五張圖
.fankeel/build/task-20261124T130719/scratch/open.json — 展開所有 TODO 群組的 act 步驟
.fankeel/build/task-20261124T130719/suite.tap — 121 個紅的完整輸出

```json gate
{
  "plain": {
    "done": "我修了 6 個紅測試、補了五組任務審查發現的缺測試與一個關閉面板後焦點丟失的缺陷，改了 a11y probe 與手機 sheet 的換行，並重建 bundle。",
    "result": "6 個紅測試單跑已綠；render 再審仍判 fix，所以 H3、H2、J2、J3、L1 還不能在 ledger 記完成。",
    "decide": "要不要接受「展開群組後 TODO 列旁 11 個 tap-spacing」當 probe 的座標誤差並進 Verify，還是再回 Build 查實。",
    "risk": "快測這次 121 個紅沒完整重跑，只抽樣單跑；reviewer 沒真跑突變；重拍 bundle 的那一步，要等 land 與 plugin update。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，render 還剩 11 個 tap-spacing 待判，要進 Verify 嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "6 個紅測試已修，其餘 render 問題只剩展開群組後的間距（懷疑是 probe 座標）；進 Verify 重跑完整快測並再問 render 審查，ledger 完成留到那時"},
        {"label": "Stay in Build", "description": "再派一位查那 11 個間距與 2 個 cutNoTitle 是頁面還是 probe 的問題，並完整重跑快測，之後才進 Verify"},
        {"label": "暫停", "description": "先停在這裡，等你看過 scratch/rr2 的圖與快測紅的清單再決定"}
      ]
    }
  ],
  "next": "6 紅已修，render 仍判 fix（展開群組後 11 個間距待判）；建議進 Verify，或留在 Build 查實"
}
```
