---
status: current
last_verified: 2026-11-10
---

# TODO 全表盤點（11-10 第五輪）：做了什麼、沒做什麼

一句話：這輪把 survey 列的 16 筆工作拆成五組 17 個任務，14 個做完、關掉 11 條 TODO；兩個 station 畫面任務只拿到一半證據，所以條目維持開著，2.1.316 重跑由使用者決定這次跳過。

五份計畫加一份索引，17 個任務，全部在 main 上落地；verify 沒有退回 build。

## 做了什麼

- 「launch 放行名單加寬需要釘住」（guard-13）：照使用者的決定縮成 14 個名稱（ruff、black、isort、mypy、flake8、pyright、rustfmt、gofmt、tsc、jq、wget、7z、ffmpeg、ffprobe），被排除的 32 個名稱各有一條測試。
- 「Edit／Write 改 profile.json 擋不到」（guard-14）：預答期間用 Edit 或 Write 改 profile 會硬停，判斷寫在 `lib/guard.js` 的 `preanswerFileStop`，由 `hooks/guard.js` 呼叫。
- 「預答改規則的比對可繞過」（guard-15）：照使用者的決定，`git diff`、`git log`、`git show`、`git status` 加進 `PROFILE_READERS`，不再誤擋讀 profile.json；條目改寫成剩下的六類繞過，沒有標完成。
- 「render.js 不接受 --session」（render-5）、「--max 只管單張」（render-6）：`--session` 接受並忽略，`--max` 改成整次截圖的總時限。
- 「gate 頁英文標籤」（station-90）：gate 頁的標籤搬進站頁字串表。
- 「await 遇到 verify、audit 沒頁面連結」（await-24）：每個有 gate 的階段都印 page 行。
- 「並行的組共用同一個 commit 檔名」（build-18）：handoff 的 commit 檔名多帶計畫檔名的 stem。
- 「nature 大小寫與 --nature 吃到旗標」（design-15）：`nature:` 不分大小寫，`--nature` 後面接旗標會被拒絕；saas.md 與 app.md 寫明 `--nature landing --saas` 載入哪些規則。
- 「task.js intends 一次只收一份計畫」（task-4）：可以一次收多份計畫，合併各份的 `Modify:`、`Test:` 路徑。
- 「why.js 沒有 docs 樹時不說明」（why-1）：沒有 docs 樹時印一行說明。
- 「altitude 幾行有沒有用」（altitude-1）：照使用者的決定關掉追蹤；skill 裡的 altitude 文字沒刪。
- fankeel-explain 補 gate 規則：只補了兩條 plain 的檢查，因為這個 skill 有 4700 bytes 上限。
- 文件：`tests/fixtures` 在 `.fankeel/docs.json` 登記成 `data` 桶；station.md、subagents.md、collisions.md、README.md 跟著改。

## verify 看到什麼

快速套件 7503 過、0 敗（HEAD 8b5ccabe），docs-check 乾淨。verify 先關掉三個舊站台，用新程式重開後重拍週報頁與手機 gate 頁。對抗審查員推翻了「button.btn 132x32 是週報按鈕」這個說法：那其實是頁首的 Copy command 按鈕。畫面審查判定 `fix`、`polish`，列出的都是既有或小修的項目，所以沒有退回 build。

## 沒做什麼

- 「手機 plain 只濾掉缺的段」（station-91）：單元測試驗了缺段的情形，但 `tests/fixtures/focus-station.js` 沒有缺段 plain 的 gate，所以真頁面上沒拍到；條目維持開著。
- 「週報按鈕 44px」（station-92）：CSS 寫的是 `min-height:44px`，a11y 探針也沒有列出 `.wk-rng`，但沒有量出像素值；條目維持開著。
- 「2.1.316 重跑 stage-agents-10」：使用者選這次跳過，條目留在 Watch。
- 「預答改規則的比對可繞過」剩下的六類繞過（guard-15）。
- fankeel-explain 的開場白與決策形狀兩條規則，受 4700 bytes 上限所限沒有加。
- 畫面審查列出、本輪沒動的部分：Copy command 按鈕高 32px、themebtn 間距 6px（要 8px）、305 寬時標題被工具列蓋住、手機 plain 標籤沒有粗細之分。
- 快速套件跑的時候沒有設定 `FANKEEL_BROWSER`，`@slow` 由 land 的完整套件跑。
