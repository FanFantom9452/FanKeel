# Verify 報告：station token 組成圖

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 16ccc5ea-c560-4ce3-9283-b9d6815a8377 --fast
suite: 6312 pass, 0 fail @ 050e9992
```

```
$ node render.js "http://127.0.0.1:28895/#/days" --act (click .hit / [data-ren]) ; "#/s/<id>" --act (click .tc-chart .hitzone)
shots: .fankeel/build/task-20261103T175812/vshots/{days-tip,days-rename,days-rename2,sess-hover}.png
```

實頁檢查是對「工作樹的 station」做的：正在跑的 28888 是 0.156.1 舊版，沒有新區塊，所以我另開 28895（暫存設定目錄 `.fankeel/tmp/vcfg`，改名只寫進暫存，不碰真資料），檢查完已關掉。

- fast suite 6312 通過、0 失敗，HEAD 與 suite.json 的 sha 相同 — held
- 日期 tooltip（點柱子聚焦後顯示 10-29 各帳號金額與合計）— held（days-tip.png）
- 帳號改名（點鉛筆、輸入、失焦後存檔，出現「Saved… Undo」，圖例與按鈕同步改名）— held（days-rename2.png）
- token-vs-usd 區塊與 turn-cost 卡片在實頁出現並顯示 hover 線與浮框 — held（sess-hover.png）
- turn-cost 鍵盤狀態（方向鍵、Esc）— 未能檢查：render.js 沒有按鍵步驟，仍只有單元測試
- 英文介面的文字細節 — did not hold，三處（→ build）：
  1. `assets/station/days-page.js:491-492` 粗體領句與後句之間沒有空格，畫面顯示「($3461).Cache read」；`assets/station/session-page.js:343-344` 同樣顯示「lands.Median」。
  2. `assets/station/session-page.js:61` 單數也印「1 compactions」。
  3. turn-cost 浮框右側被截斷（「median of 15 $0.07…」，sess-hover.png）；此點只有截圖證據，adversary 未從程式碼確認。
- docs: `station.md:195`（`days-page.js:305-307` 找不到 `q.perPoint`）可能是本次 days-page 變動造成；`station.md:81`、`:286` 只是無引文可核對。其餘 `subagents.md:601`、`todo/model-3.md:12` 為 build 已說明的範圍外項目。
- fixed here: `docs/90-agent/reference/station.md:488`，`lib/detail.js:513` 改 `:530`（`stageWhen` 搬家），該行 docs-check 已不再報。該檔另有他 session 未提交的兩處行號更新（`detail.js:995`、`days-page.js:444`，我核對皆屬實），會一併進這個 commit。commit 檔 `.fankeel/build/task-20261103T175812/verify-commit.md`。
- adversary（1 個 reviewer，含 Security lens）：suite 與實頁兩項未被推翻；確認第 3 點三個缺陷屬實；Security：改名字串各處皆 `H.esc`，`parseAccountNames` 限 key 格式與 24 字，無新寫檔路徑，none。提醒：工作樹有未提交的測試檔修改，suite 是否含它們未查。

reads:
- assets/station/days-page.js:491 — 領句缺空格
- assets/station/session-page.js:343 — 同上；:61 複數；浮框截斷的 css
- .fankeel/build/task-20261103T175812/vshots/sess-hover.png — 浮框截斷截圖

```json gate
{"questions":[{"header":"Verify→Audit","question":"Verify -> Audit | fankeel : station token 組成圖（按 token 數 vs 按 USD）","options":[{"label":"Go to Audit (Recommended)","description":"功能與實頁互動（tooltip、改名、hover）都成立，suite 6312 通過；三個英文文字小瑕疵（缺空格、1 compactions、浮框截斷）可在 audit 一併記下。"},{"label":"Back to Build","description":"先修三個文字瑕疵：兩處領句缺空格、'1 compactions' 複數、turn-cost 浮框截斷，再重新 verify。"},{"label":"暫停","description":"先停在這裡，之後再決定要不要修瑕疵。"}],"multiSelect":false}],"next":"Audit：整理本次變動，三個英文文字瑕疵與 station.md:195 待處理"}
```
