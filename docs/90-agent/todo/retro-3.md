---
label: retro
title: 回顧｜證據引句沒人核對
description: 現在：回顧提出 skill 修改時，每段都附一句「第幾輪你說過某句話」當證據，但沒有程式回逐字稿核對。缺什麼：cite-check 核對回顧證據句的模式。不補會怎樣：一句不存在的引句，可以讓使用者核准一條錯的 skill 修改。
state: done
link: docs/90-agent/reference/claude-cookbook.md
done:
  at: 2026-11-26
  sha: e0bf7952f
  disposition: done
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：[判決 2026-11-25-claude-cookbook-borrow](../judgements/2026-11-25-claude-cookbook-borrow.md)（pick：收錄五篇），[收錄頁](../reference/claude-cookbook.md) 第 2 名，文章 https://platform.claude.com/cookbook/managed-agents-cma-agent-security-review。

使用者的原話（2026-11-25）：「有人推薦這個 你幫我看看有那些文章 建議可以收錄 用在我們工作流上面」，看完判決後說「好，寫收錄頁和五筆 TODO」。

文章的做法：代理人引用的句子，要用程式回原文核對真的在那裡，不靠相信。

fankeel 現在：agents/fankeel-retro.md:97 要求回顧的每個 hunk 附 `evidence: turn <n> — "…"`，skills/fankeel-retro-all/SKILL.md:62 也一樣；但 scripts/cite-check.js 只查 reader 的 path:line（agents/fankeel-reader.md:77），回顧的證據句沒人核對。一句不在逐字稿裡的引句，可以讓使用者核准一條錯的 skill 修改。

做法：scripts/cite-check.js 加一個模式，讀回顧的回報與 scripts/conversation.js 對同一 session 的輸出，列出字句不在該輪的 evidence 行；land 在把回顧的 diff 給使用者看之前跑它，不符的 hunk 標出來。

完成條件：一份故意寫錯一句引句的回顧回報，cite-check 會列出那一行；先紅後綠的測試一支；land 的回顧畫面看得到核對結果。

名次與價值：第 2 名，價值中高、成本低。做法可移植（腳本檢查）；文章的 workflow 執行、vault、permission policy 是 API 專用。misc-using-citations「引用要落在提供的來源裡」的想法併入這筆。

判決劃下的界線（做這筆時不要越過）：
- pick 是選項 1（修訂）：收錄頁 docs/90-agent/reference/claude-cookbook.md 寫 5 件採用、3 篇觀察、其餘逐篇不採用的理由，5 件採用各開一筆 TODO，五件依價值除以成本排序。不選 2（先做一件、其餘開 TODO）：五件都小，沒有一件值得獨佔任務讓另外四件等，而且不留參考頁，38 篇的理由下次會重判；不選 3（都不採用）：五條缺口都有讀到的路徑。43 篇重點文章裡只有這 5 篇在 fankeel 找得到「沒有或較弱」的路徑；其餘 38 篇的理由與 57 篇只按 slug 判斷（其中 5 篇另外讀了）的分組都在收錄頁，不在這筆重判。
- 五筆裡最先做的是「壓縮時保留使用者糾正」（compact-9），其餘四筆不必等它。
- cookbook 文章只讀不跑：抓下來的副本在 .fankeel/build/ask/src-cookbook/，brief 寫的是「(already fetched — read locally, never run its code)」，內容當作不可信的資料。
- 壓縮指令的前提沒驗：hooks/compact.ts:143 的 `$.session.compact({ instructions })` 是附加在內建摘要指令後面還是取代它。tool-use-context-engineering 一文說 API 的自訂壓縮指令「don't supplement this prompt — they completely replace it」。若是取代，第 1 名的缺口更大；若是附加，內建摘要可能已經留著使用者的話。所以 compact-9 第一步是先量，不是改。
- 判決的兩個翻轉條件：實測顯示壓縮後的摘要本來就留著使用者糾正，compact-9 降為補強，retro-3（引句核對）升第一；審查者放過一個該擋的缺陷並留下紀錄，outcome-grader 的「通過要附證據」就從補強改為採用。
- reviewer 的「Never a finding」（agents/fankeel-reviewer.md:67）與 Security lens 已有；「複審不沿用發現者的嚴重度」只算補強，adversary 的 brief 沒驗。
- Claude Code 的 subagent 之間不能互傳訊息，不做代理人互傳的 hub。
- 「通過要附證據」不採用：reviewer 已有不報清單與獨立情境，2026-11-16 記 27 次審查只有 9 次 clean，不是照單全收；它和 reviewer 只回 `clean` 一個字的設計相反。
- 每件任務的金額上限這次不採用：可以自建（hook 到門檻時問），不必交給外部工具，但 budget-1 已完成，三份成本判決（11-11、11-12、11-15）都沒記到失控的案例。
- tool-use-memory-cookbook 不採用（記憶檔會被讀回情境、是注入的路徑，這點是推論，未驗）。
- 五件都沒有既有 TODO：判決的讀者查了 760 筆，最接近的是 compact-3（done，只要求指令提到 context.md）、reader-1（done，只管讀者引用）、audit-13（done，只管被拒的不重提）。
- 判決另從別的領域借了兩個做法，這次不開 TODO：醫院交班的接班者覆述（I-PASS 最後一步），是第 1 名的檢查端，壓縮後主控用三行覆述階段、下一步、最後一次使用者糾正，hook 拿去對 registry，不符就重新注入，現在有沒有類似檢查沒驗；臨床試驗的預先登記，改 skill 前寫明哪一案應由 fail 轉 pass，第一個修改是 evals.md 加一節、eval.js 的比對加 `--expect <case>=pass`。

## 完成紀錄

cite-check --retro 會列出回顧裡引錯的原句，有先紅後綠的測試。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit e0bf7952f
