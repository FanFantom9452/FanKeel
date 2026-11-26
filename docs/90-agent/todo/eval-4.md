---
label: eval
title: 評測｜不問哪裡難用
description: 現在：skill 評測只記每案過或不過，沒問剛用完腳本的代理人哪個指令或參數要用猜的。缺什麼：評測結尾的 feedback 段，存進紀錄但不計分。不補會怎樣：腳本和指示裡讓代理人卡住的地方，要等事後回顧才偶然發現。
state: done
link: docs/90-agent/reference/claude-cookbook.md
done:
  at: 2026-11-26
  sha: 7008ed0ac
  disposition: done
  session: 3d70308b-ebda-4f6c-91b8-aa67dfe2def8
---

來源：[判決 2026-11-25-claude-cookbook-borrow](../judgements/2026-11-25-claude-cookbook-borrow.md)（pick：收錄五篇），[收錄頁](../reference/claude-cookbook.md) 第 4 名，文章 https://platform.claude.com/cookbook/tool-evaluation-tool-evaluation。

使用者的原話（2026-11-25）：「有人推薦這個 你幫我看看有那些文章 建議可以收錄 用在我們工作流上面」，看完判決後說「好，寫收錄頁和五筆 TODO」。

文章的做法：跑完工具評測，請剛用過工具的代理人在結尾用 `<feedback>` 說哪個工具或參數難用、要用猜的。

fankeel 現在：lib/eval.js:134-141 只判 pass 或 fail；docs/90-agent/reference/evals.md 搜不到 feedback 或 friction；fankeel-retro 只在事後讀一個 session，沒有人在剛用完腳本時問。

做法：docs/90-agent/reference/evals.md 與 eval 案的提示尾加一段，要求結尾用 `<feedback>` 說出哪個指令或參數要猜；lib/eval.js 把它存進該次紀錄，不計分。

完成條件：跑一次 eval，紀錄裡每案都有 feedback 欄；分數算法不變，三跑基準不變差。

名次與價值：第 4 名，價值中、成本低。做法可移植；文章的 tool_use 迴圈是 API 專用。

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

評測會問哪裡難用，早已落地，這輪盤點確認後關檔。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-3d70308b)

- commit 7008ed0ac
