---
label: handoff
title: 換手｜細節一層層流失
description: 現在：使用者原話到判決、TODO、計畫、實作，每一層都由 LLM 讀上一層的摘要再寫下一層，ask-4 第一版草稿就漏了 16 處、走樣 7 處。 缺什麼：每個換手點傳的是原文還是轉述的清單，以及在該對回上游原文的地方放一個冷讀對照檢查。 不補會怎樣：實作出來的東西和使用者原本要的差一大截，而每一層都以為自己照做了。
state: done
done:
  at: 2026-11-24
  sha: 2174824a8
  disposition: done
  session: 3afce359-518a-48e1-80c7-9d4b79d97466
---

來源：2026-11-23 session 31f404f6（判決 107、108，TODO ask-4，commit 3d3044535）。使用者原話：「每次和 LLM 對話 他可能漏掉一個細節 然後 他在撰寫 又漏掉細節 下個 AI 讀取 又漏掉 再實作 又漏掉 就和原本的差距十萬八千里」，接著要求「記錄到TODO 之後開個任務檢查看看」。

這次實際量到的流失：
- 主控照兩份判決寫 ask-4 的第一版草稿，派一位不知道主控想法的 reader（sonnet）拿草稿逐條對判決原文，找到 16 處漏寫、7 處走樣。漏的包括「不要」類規定（不要一題多選、不要 data URI）、會改變行為的條件（hook 代答也算使用者不在、主對話 commit 時要把圖一起加）、以及沒標出被取代的一句（107「圖預設不進 git」被 108 取代，照做會做錯）。
- 補完後第二位 reader 冷讀：沒有漏掉的規定、沒有走樣的事實，只剩一個行號引錯。
- `todo.js new` 的引文檢查擋下 6 處「path:行號 後面的反引號片段不在那一行」，證明機械檢查抓得到引用走樣，但抓不到漏寫。

fankeel 裡同樣的換手：使用者原話 → brief → 判官 → 判決 → TODO → survey → design → plan → planner 的群組計畫 → implementer 的 brief → verify。每一層都是 LLM 讀上一層的摘要再寫下一層；verify 現在對的是計畫或 TODO，不一定對回最上游的原文。

要查清楚的：
1. 每一個換手點，下一層拿到的是原文、路徑加行號，還是轉述？列出 skill／agent／script 的 path:line。
2. 哪幾層已經有「對回上游原文」的檢查（例如 plan review、verify 的逐條需求、todo.js 的引文檢查），哪幾層沒有。
3. 冷讀對照（一位不帶主控結論的 reader 拿產出逐條對上游原文，列 MISSING／CHANGED）放在哪幾層最划算，成本多少（這次一輪約 4.5 萬 token、80 秒）。
4. verify 該對哪一份：最上游的判決或使用者原話，而不是中間的 TODO 或計畫。

完成條件：一份換手點清單，每點寫出它傳的是原文還是轉述、有沒有對回上游的檢查；使用者在 gate 選定要補檢查的換手點；選定的每一點落地一個檢查，並用 ask-4 這次的漏寫案例（16 處）重跑，證明新檢查抓得到其中至少一類。

2026-11-24 更正（task-20261123T160542 land）：冷讀回覆原文（session 31f404f6 subagents/agent-a0d3529ff81b79c5f.jsonl 第 31 行）逐條數是 21 筆 MISSING、7 筆 CHANGED，上面寫的 16 處是少數的。

## 完成紀錄

換手點清單已列，判決→TODO、TODO→survey、design、verify 四點補了對回上游的檢查，ask-4 草稿重跑抓到 108:138「一題多選」. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-23-3afce359)

- commit 397ebb3cb
- commit 4891d3771
- commit e3a88175b
- commit ca28eda9b
- commit eff4ebeec
- commit aaae5f2f9
- commit bfa9b87cc
- commit 2174824a8
