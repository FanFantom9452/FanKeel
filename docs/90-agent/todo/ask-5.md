---
label: ask
title: ask｜一次只收一題
description: 現在：/fankeel-ask 規定一次一題（fankeel-ask SKILL.md:36），使用者要同時研究 N 個題目就得開 N 個對話，結論各自寫 Judgements 表、各自升版。 缺什麼：一則訊息收 N 題或一張清單，每題各開 brief、N 個判官同時跑、主對話逐份 judge.js record、最後一次 commit 一次升版（調度台）。 不補會怎樣：多線研究只能開多個對話，索引表與版號由多個寫手同時改，重演 11-07、11-10 的升版事故。
state: done
group: 多線研究
done:
  at: 2026-11-26
  sha: 84d6e0a04
  disposition: done
  session: 3d70308b-ebda-4f6c-91b8-aa67dfe2def8
---

**這條是索引，不是規格。** 規格是判決 [2026-11-25-orca-parallel-agents](../judgements/2026-11-25-orca-parallel-agents.md) 的原文，實作前整份讀完；這裡與判決有出入時以判決為準。
- pick：判決 :81（候選 E「調度台」，借報社 assignment desk：一人派題、稿子回同一張桌、只有這張桌登總表）。白話 :131：讓 fankeel「一個對話一次收好幾個研究題目」。
- 要做什麼、在哪：判決 :209（`skills/fankeel-ask/SKILL.md` :36 與 :47 起的四步驟、`scripts/judge.js`、`scripts/fanout.js`）；插件內目前沒有任何地方寫「深度分析」（:106），「深度分析 加多個網址」也走這條。
- 未查清、留給 design：判決 §9（:216-223）——judge.js 是否只容一份開著的 ask、record 是否自己 commit。
- 使用者原話（2026-11-25）：「你看我現在需要多開好幾個 對話 一次要研究很多東西」；ask human 第一題答「不裝，直接在 fankeel 裡做『一個對話收多題』」（題目 :113-119，回答表 `## 人類的回答`）；第二題答「需要」（:120-126；另一選項「不需要，照現在自己用手機瀏覽器打開監控頁看」是判官原假設，沒被選），所以 [notify-3](notify-3.md) 由使用者 11-12 決定的 watch 改成 ready，鎖屏推播在那條做。

判決排除的做法與限制（照做，不要重開）：
- 不裝 Orca、不試用（:81、:156 與先前 agent-desktop、Agent Teams 判決同向；判決 :99 檢查表原文「7. 2026-11-08-agent-teams-for-fankeel.md — 採不採用：answered」，結論是不採用）。理由不是 zed-delta 與 dsh 用過的「不同產品類」（:196），而是 Orca 的隔離單位服務改 code；A 直接裝當主力被否，因為 11-17 有 session 開在別人管的 worktree 裡、registry 沒記到的前例（:183）。
- 不用「多開對話」解（:35 把它換成動詞：同時追幾條研究線、各自產出、最後收斂）。選項「C. 兩者都不要：現有 Desktop 多 session + fankeel 已夠」只對一半（:32）：診斷對，但「補一條說明」不夠，因為規則白紙黑字禁止一次多題（:185）。
- 收斂只能有一個寫手：每題各自寫 Judgements 表、各自升版就是事故來源；本次起始工作樹裡就有別條研究線的判決檔（astryx-mwg-dts）未 commit（:147）。功能做好前的過渡做法是研究對話先講「先不要 commit」、最後一個對話一次收（:203）。
- 不做「由監控站開新對話」、不寫「分割視窗」的用法：repo 裡沒有任何「分割視窗」文字（:107、:159），有了一次收多題就不必開 N 個對話（:214）。Desktop 的 `start_session` 由一個對話開出 N 個對話，repo 內也沒有說明（:221），不是這條的解法。
- 過渡期不相干題目仍一題一對話，只看監控站的「等你決定」或手機 /m 的「等你」格（:202、:125）；鎖屏推播另由 notify-3 做（:122「不用記得去打開頁面」）。
- Orca 事實只來自判官時的研究檔，判官的 reader 不能上網（:43；:90 的 unread 列了「reader 不能上網）」而沒讀到的部分：Notifications & Inbox、啟動 Claude Code 的方式）。

判決的其他要點（設計時要守住）：
- 為什麼加寬一個對話裡的扇出、不是加對話數：自家數據扇出 5–8 寬 speedup 3.49，慢的是等人答 gate 的 156 分鐘（:85）。
- 研究「不改檔、撞檔風險低」只對一半：研究不改程式碼，但每題都寫同一張索引表、動同一個版號（:149）。
- 規則原文除了 SKILL.md:36 的一次一題，還有 :39「It interrupts; it does not run alongside」（判決 :144）；這條要改的就是這兩句。
- Orca 對研究相關的賣點只有兩個：一次起多條線、需要人時叫人；worktree 隔離、diff 審查、Annotate AI Diff、Resolve with AI、Git Graph、35 種 agent 都無關（:179）。B「只借做法」裡只有推播成立（:184）。不借、不開 TODO：一題一 worktree、Annotate AI Diff、Resolve with AI、監控站開新對話的按鈕（:214）。
- D 試用一週不選的理由：研究檔找不到 Orca 有研究功能，試用多半只驗相容性（:186）；而「Orca 沒有研究功能」只是 17 行研究檔沒提到，不是證實沒有（:218）。試用版的做法（6 題、3 個 Desktop 對 3 個 Orca，量時間、停下等人次數、結論是否進總表與監控站）在 :113，留作翻盤時用。
- F 平行實驗記錄本併入 E：缺的「當天索引頁」是 [ask-6](ask-6.md)（:188、:210）；使用說明是 [docs-23](docs-23.md)（:211），做完這條後它的第 2 步改成「一個對話貼一張題目清單」（:205）；notify-3 補註在 :212。
- whole-suite 方向：這個 pick 沒交給外部工具；A 與 D 會把平行工作台放到 fankeel 外面（:190）。與 agent-desktop 判決「我們沒有這個問題」不同，這次使用者自己說了痛點，所以是功能級 TODO（:197）。
- 會翻盤的條件（:88-89）：Orca 文件證實它認得 fankeel 的關卡、且有跨任務彙整結果的功能 → 改成先試用一週；一個對話同時跑 N 個判官實測撐不住（主對話 context 再過 400k 警戒，design.md:237 有前例）→ 退成「多對話＋單一收斂者」的使用說明版。
- 判官沒讀到的（:90）：Orca 的 Notifications & Inbox 與啟動 Claude Code 的方式、`scripts/judge.js` 與 `scripts/fanout.js` 原始碼、`docs/90-agent/reference/station.md`、`2026-11-09-neighbour-wait-no-wake.md`；design 前要補讀。
- 相關的已知坑（:227）：判官扇出項目多時，`fanout.js write --items -` 的 heredoc 約 8,000–13,000 字元被截斷；N 題同批時扇出更長，design 要一併處理或另開 TODO。

完成條件：一則訊息貼 3 個不相干網址，docs/90-agent/judgements/ 多 3 份 md 與 html、Judgements 表多 3 列、git log 只多一組 docs commit 加一次升版；一支 node --test 鎖住「N 份 brief 得 N 列」。

## 完成紀錄

ask 一次可以收多題，早已落地，這輪盤點確認後關檔。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-3d70308b)

- commit 84d6e0a04
