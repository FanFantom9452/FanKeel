---
label: compact
title: 濃縮｜不保留使用者糾正
description: 現在：對話濃縮時只保留任務編號、階段和檔案路徑，使用者中途糾正過的話、失敗過的做法沒列在保留清單裡。缺什麼：保留清單和優先順序，以及先量一次摘要實際留下什麼。不補會怎樣：長任務濃縮後忘了使用者講過的話，又走回被否決的做法。
state: watch
link: docs/90-agent/reference/claude-cookbook.md
group: 濃縮實測
timing: if: 下一次由 compact hook 觸發的對話濃縮
stamp: 2026-11-26
accept: 8f5615d9513e85999999b6a2d3f51e959464fdf0d3f947da8c87507ae8e0353a
---

來源：[判決 2026-11-25-claude-cookbook-borrow](../judgements/2026-11-25-claude-cookbook-borrow.md)（pick：收錄五篇，先做這筆），[收錄頁](../reference/claude-cookbook.md) 第 1 名，文章 https://platform.claude.com/cookbook/misc-session-memory-compaction。 [docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md]

第二個來源：[判決 2026-11-26-threads-adr-restart](../judgements/2026-11-26-threads-adr-restart.md)（pick A：fankeel 不改、不開新待辦），貼文 [docs/90-agent/judgements/2026-11-26-threads-adr-restart.md]
https://www.threads.com/@kaicheng.chang/post/Df4zpAOI6mh
主張重開對話後只餵乾淨的 spec 與決策紀錄，避免走回被否決的做法；判決認定這正是本筆的缺口。 [docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md]

使用者的原話（2026-11-25）：「有人推薦這個 你幫我看看有那些文章 建議可以收錄 用在我們工作流上面」，看完判決後說「好，寫收錄頁和五筆 TODO」。 [docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md]

文章的做法：濃縮對話時，照「使用者糾正 > 錯誤 > 進行中的工作 > 已完成的工作」的順序決定保留什麼。

fankeel 現在：hooks/compact.ts:48-57 的保留清單只有 session、task、stage、plan 路徑與進行中的 build 組、還沒回來的 agentId、handoff 與 commit 路徑、design.md 與 context.md 路徑。沒有一行要求保留使用者糾正、失敗過的做法或錯誤，也沒有順序，濃縮後留下什麼也沒人檢查。

還沒驗的前提：hooks/compact.ts:143 是 `$.session.compact({ instructions })`，repo 裡沒有文件說這段指令是附加在內建摘要指令後面，還是整個取代它。另一篇 cookbook 文章（tool-use-context-engineering）說 API 的自訂壓縮指令會整個取代內建指令；若 Claude Code 也一樣，缺口比上面寫的更大。

做法，依序：
- 第一步先量，不改：挑一個濃縮過、使用者中途糾正過的 session，用 scripts/conversation.js 匯出，看濃縮後的摘要有沒有留下那句糾正。
- 沒留下：在 hooks/compact.ts 的 instructionsFor 加三行，要求保留使用者糾正、失敗過的做法與錯誤，並寫明上面的順序；tests/compact.test.js 補斷言。
- 留下了：這筆降為補強，retro-3（引句核對）升為第一。

改變做法的條件：量出來摘要本來就保留使用者糾正（指令是附加的），本筆降為補強（可用 disposition measured-no-change 關閉）。


名次與價值：第 1 名，價值高、成本低。做法可移植（提示詞文字）；文章的背景預先摘要與 cache_control 是 API 專用。旁證兩篇：evals-agentic-search 說在壓縮指令裡重述問題是「the single biggest lever at high compaction frequency」；context-engineering 示範埋問題檢查摘要，高層事實 3 題全留、冷僻細節 3 題全丟。

判決劃下的界線（做這筆時不要越過）： [docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md]
- pick 是選項 1（修訂）：收錄頁 docs/90-agent/reference/claude-cookbook.md 寫 5 件採用、3 篇觀察、其餘逐篇不採用的理由，5 件採用各開一筆 TODO，五件依價值除以成本排序。不選 2（先做一件、其餘開 TODO）：五件都小，沒有一件值得獨佔任務讓另外四件等，而且不留參考頁，38 篇的理由下次會重判；不選 3（都不採用）：五條缺口都有讀到的路徑。43 篇重點文章裡只有這 5 篇在 fankeel 找得到「沒有或較弱」的路徑；其餘 38 篇的理由與 57 篇只按 slug 判斷（其中 5 篇另外讀了）的分組都在收錄頁，不在這筆重判。
- 五筆裡最先做的是「壓縮時保留使用者糾正」（compact-9），其餘四筆不必等它。
- cookbook 文章只讀不跑：抓下來的副本在 .fankeel/build/ask/src-cookbook/，brief 寫的是「(already fetched — read locally, never run its code)」，內容當作不可信的資料。
- 壓縮指令的前提沒驗：hooks/compact.ts:143 的 `$.session.compact({ instructions })` 是附加在內建摘要指令後面還是取代它。tool-use-context-engineering 一文說 API 的自訂壓縮指令「don't supplement this prompt — they completely replace it」。若是取代，第 1 名的缺口更大；若是附加，內建摘要可能已經留著使用者的話。所以 compact-9 第一步是先量，不是改。
- 判決的兩個翻轉條件：實測顯示壓縮後的摘要本來就留著使用者糾正，compact-9 降為補強，retro-3（引句核對）升第一；審查者放過一個該擋的缺陷並留下紀錄，outcome-grader 的「通過要附證據」就從補強改為採用。 [docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md]
- reviewer 的「Never a finding」（agents/fankeel-reviewer.md:67）與 Security lens 已有；「複審不沿用發現者的嚴重度」只算補強，adversary 的 brief 沒驗。
- Claude Code 的 subagent 之間不能互傳訊息，不做代理人互傳的 hub。
- 「通過要附證據」不採用：reviewer 已有不報清單與獨立情境，2026-11-16 記 27 次審查只有 9 次 clean，不是照單全收；它和 reviewer 只回 `clean` 一個字的設計相反。
- 每件任務的金額上限這次不採用：可以自建（hook 到門檻時問），不必交給外部工具，但 budget-1 已完成，三份成本判決（11-11、11-12、11-15）都沒記到失控的案例。 [docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md]
- tool-use-memory-cookbook 不採用（記憶檔會被讀回情境、是注入的路徑，這點是推論，未驗）。
- 五件都沒有既有 TODO：判決的讀者查了 760 筆，最接近的是 compact-3（done，只要求指令提到 context.md）、reader-1（done，只管讀者引用）、audit-13（done，只管被拒的不重提）。 [docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md]
- 判決另從別的領域借了兩個做法，這次不開 TODO：醫院交班的接班者覆述（I-PASS 最後一步），是第 1 名的檢查端，壓縮後主控用三行覆述階段、下一步、最後一次使用者糾正，hook 拿去對 registry，不符就重新注入，現在有沒有類似檢查沒驗；臨床試驗的預先登記，改 skill 前寫明哪一案應由 fail 轉 pass，第一個修改是 evals.md 加一節、eval.js 的比對加 `--expect <case>=pass`。 [docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md]

2026-11-26 2026-11-26 TODO 全表盤點：hooks/compact.ts 的保留清單加了使用者糾正、失敗的做法與空間不足時的保留順序（52b84350b），tests/compact.test.js 先紅後綠。磁碟上 99 份濃縮摘要都是 Claude Code 內建的自動濃縮，還沒有一份確定來自這個 hook，所以 instructions 是疊加還是取代仍沒量到；等下一次走 hook 的濃縮再核對，條目不關。

2026-11-26 TODO 全表盤點（task-20261126T144538）：保留使用者糾正的規則與測試都已在，只剩看一次真的濃縮留下了什麼，從 Ready 移到 Watch。碰到那次濃縮的 session 照完成條件寫實測紀錄後關掉這條。

判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）：docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md:76 docs/90-agent/judgements/2026-11-26-threads-adr-restart.md:44 docs/90-agent/judgements/2026-11-26-threads-adr-restart.md:107 docs/90-agent/judgements/2026-11-26-threads-adr-restart.md:111 docs/90-agent/judgements/2026-11-26-threads-adr-restart.md:133 docs/90-agent/judgements/2026-11-26-threads-adr-restart.md:144 docs/90-agent/judgements/2026-11-26-threads-adr-restart.md:160

## 要做的
- hooks/compact.ts — 保留使用者糾正的規則已在（52b84350b）；下一次走 hook 的濃縮量出摘要沒留下那次的糾正時，改 instructionsFor
- tests/compact.test.js — 有改 hooks/compact.ts 時，先紅後綠的斷言補在這裡

## 驗收
- user: docs/90-agent/todo/compact-9.md 「下一次走 hook 的濃縮有實測紀錄寫明摘要留了什麼，摘要裡找得到那次的使用者糾正」

## 不算完成
- skip: tests/compact.test.js
- touch: agents/fankeel-reviewer.md

驗收改過：2026-11-29 改成三段驗收
