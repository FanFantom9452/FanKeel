---
status: current
last_verified: 2026-11-10
---

# TODO 全表盤點（11-09 第二輪）：做了什麼、沒做什麼

一句話：這輪關掉五條 TODO，判決頁能在 station 上看到、重跑 commit 不再重複 trailer、變異測試不碰主工作區、跨機搬移有手冊；手機 gate 沒量到，那條維持開啟。

一份計畫，10 個任務，全部在 main 上落地，發版 0.189.0。

## 做了什麼

- 「ask 判決即時顯示在 station」：判決寫出來就有 station 頁，不必等 session 回報。
- 「commit 重跑會重複 trailer」：重跑 `commit.js` 不再多出一樣的 trailer。
- 「mergeOf 異常 started 失敗」：查證後結案，在 build 期間關閉。
- 「verify 變異者用 worktree」：變異測試在獨立 worktree 跑。
- 「跨機搬移手冊」：`docs/01-guide/migrate.md` 寫好，輸出欄位與 `scripts/migrate.js` 逐項對過。
- 順手加的：`migrate.js` 會把讀不到的檔案算成錯誤；多開一條「判決頁 station 網址指到 ..」記已知限制。

## 沒做什麼

- 「手機 gate 送出列蓋選項」：瀏覽器三次都被別的 session 占用，沒有量測，維持開啟，不憑閱讀結案。
- 「migrate.js 跨機搬移專案」：腳本與手冊有了，還沒有真的搬過一台機器，維持開啟。
- Chartroom 外部 repo：使用者指示不動，等 fankeel 好用後才獨立拉出去。
- 「盤點 gate 列出抓到的條目」：盤點中使用者提出，記成新 TODO，這輪沒做。

## 驗過、沒驗過

- 完整套件 7380 過、1 敗。紅的是 `tests/sources-doc.test.js`：另一個 session 未追蹤的判決頁 `2026-11-09-ai-manage-all-fankeel.md` 沒列進 Cited by，不是這輪造成，使用者同意帶著收工。
- 第一次完整套件是 13 敗，都來自別的 session 未提交的檔案或負載；等那些檔案收好後只剩上面這一條。
- 變異測試只試了 `migrate.js` 的一行（`bad > 0` 改 `bad > 99`），由 5 過 0 敗變 4 過 1 敗。
- verify 沒有派 adversary，證據沒有經過獨立反駁。
