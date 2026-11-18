---
status: decision
last_verified: 2026-11-18
---

# station 重排：五項導覽、PM 首頁「現在」、Pane foot 一列、情境先行擋點（11-18）

一句話：station 以「同時跑好幾個任務、抽空看 30 秒的 PM」為準重排成五項導覽（現在 · Sessions · 專案 · 花費 · 文件），首頁「現在」依急迫程度回答卡在誰身上、額度夠不夠、任務進度三題；Pane foot 拿掉模型與思考，遠端 chip 移到 overview 第一列可點；design 在派 mockup 前必須先寫好並確認使用情境。

計畫索引在 [../99-archive/2026-11-18-station-rework-index.md](../99-archive/2026-11-18-station-rework-index.md)，搜尋範圍的判決在 [../90-agent/judgements/2026-11-18-search-scope.md](../90-agent/judgements/2026-11-18-search-scope.md)。

## 決定

- 側欄五項：現在 · Sessions · 專案 · 花費 · 文件；週報是文件裡的一個分頁，設定留在頂列。home 與 live 併成「現在」，sessions 與 list 併成「Sessions」，projects 與 project 併成主從兩欄的「專案」；舊網址轉到新頁（`station-ui/src/lib/route.ts`）。
- 「現在」上方四塊 KPI：等你（最久等多久）、5h 剩多少（約幾點用完）、7d 剩多少（約哪天用完）、今日落地（件數與每件花費）；下方是卡在你身上、額度 5h、任務進度。任務進度全列、卡片內捲，桌機 1440×900 整頁不捲動。
- LOGO 換回六段蜂巢環加「測站」。
- 每頁開頭一條「要你做的事」，一頁一個最大區塊，同一份資料只在一頁畫完整版。
- Pane：foot 只剩監控站按鈕與語言；遠端 chip 在 overview 第一列，未連上時點了開 Remote Control；圓盤動畫每個 session 只播一次。
- 週報的核心 token 改從 React station 取，`assets/weekly/report.css` 只留報告專屬的部分。
- mockup agent 畫完自己派 render reviewer 與模組 reviewer，修一輪 polish 再回報；主對話只收結論。
- design.md 沒有 `## Situation` 與 `confirmed:` 行時，派 mockup 會被擋下；審查逐題回答在哪個區塊第一眼看到答案。
- guard 擋子代理從 repo 根做遞迴 grep，`walledOf` 加上 worktrees 與 tmp，擋大於 1000 的區間；stall 記下父行程。

## 為什麼

- 舊版九個頁面各畫一份 session 列表，使用者說太雜、找不到、不知道該做什麼、風格不一；以 PM 的三個問題排頁，首頁就能在 30 秒內看完。
- Pane foot 第一列和下面疊在一起，模型與思考 Desktop 已經顯示，留著只是重複。
- 這輪 design 跳過了「先問誰、在什麼情境打開」，畫了兩版才由使用者點出要以 PM 情境出發；寫成擋點，下一次就不必靠使用者發現。
- 一次 grep 開了 22 萬個檔，防毒逐檔掃描讓電腦卡住；擋的是範圍，不是工具。

## 放棄了什麼

- 保留九頁、只統一樣式：問題在於找不到東西，換樣式解決不了。
- 用一長條捲動頁放全部區塊：使用者要求少捲動，所以改成並排欄位，資料多時只在區塊內捲。
- 把情境寫成 skill 裡的建議而不擋：11-13 的判決只落了區塊清單，結果情境還是被跳過。
