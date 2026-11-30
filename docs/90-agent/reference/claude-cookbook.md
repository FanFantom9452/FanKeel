---
status: current
last_verified: 2026-11-25
source_of_truth: docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md — 判決的 Summary 表；本頁只整理它，不重判
---

# Claude Cookbook 收錄頁

https://platform.claude.com/cookbook/ 約一百篇，2026-11-25 由判官（fable）帶 12 位 reader 讀過一輪，結論是：
fankeel 已有大部分做法，只有五篇在 fankeel 找得到「沒有或較弱」的路徑，各開一筆 TODO。
其餘的不採用理由寫在下面，下次有人再推薦同一篇時，先看這頁，不必重判。
完整的比較表、抽查紀錄和從別的領域借的兩個做法，看
[判決頁](../judgements/2026-11-25-claude-cookbook-borrow.md)。

判斷一篇能不能用，先看它的做法靠什麼：fankeel 是 Claude Code 外掛，不直接呼叫 Messages API。
只靠 API 參數（`cache_control`、`tool_choice`、batch、memory store、advisor 工具）的做法搬不進來；
做法本身是提示詞、腳本檢查或分派方式的，才搬得進來。

## 採用的五篇

依價值除以成本排序。每一篇都有一位 reader 讀到 fankeel 對應的路徑（樹在 f61e588bc）。

| # | 文章 | 借的做法 | fankeel 現在 | 第一步 | TODO |
|---|---|---|---|---|---|
| 1 | [misc-session-memory-compaction](https://platform.claude.com/cookbook/misc-session-memory-compaction) | 濃縮時依「使用者糾正 > 錯誤 > 進行中 > 已完成」的順序保留 | `hooks/compact.ts:41-57` 的 `instructionsFor` 只保留 session、task、stage 與各種路徑，沒有使用者糾正 | 先量：匯出一個濃縮過的 session，看摘要有沒有留下使用者糾正；沒有才改保留清單 | compact-9 |
| 2 | [managed-agents-cma-agent-security-review](https://platform.claude.com/cookbook/managed-agents-cma-agent-security-review) | 引句要用程式回原文核對 | `agents/fankeel-retro.md:108` 要求 `evidence: turn <n> —` 開頭的證據行，但 cite-check.js 只查 reader 的 path:line | cite-check.js 加一個模式，比對回顧的證據行與 conversation.js 的輸出 | retro-3 |
| 3 | [multimodal-crop-tool](https://platform.claude.com/cookbook/multimodal-crop-tool) | 小字與細節先拍局部再判（文章實測：不裁切 40 次錯 36 次，裁切後全對） | `scripts/render.js:257` 的 `--screenshot=` 只拍整頁，沒有 clip 選項 | render.js 加 clip 選項；render-reviewer 對清單點名的區塊先拍局部 | render-12 |
| 4 | [tool-evaluation-tool-evaluation](https://platform.claude.com/cookbook/tool-evaluation-tool-evaluation) | 跑完請代理人用 feedback 段說哪個指令或參數要用猜的 | lib/eval.js 第 134 到 141 行只判 pass／fail | eval 案提示尾加 feedback 段，lib/eval.js 存進紀錄，不計分 | eval-4 |
| 5 | [claude-agent-sdk-scheduled-repository-reviewer](https://platform.claude.com/cookbook/claude-agent-sdk-scheduled-repository-reviewer-scheduled-repository-reviewer) | 每次巡檢帶上次的 finding id，報告分新增、已解決、已知；認不出的判定預設「有疑慮」 | `skills/fankeel-audit/SKILL.md:55` `--record`：audit.json 只記上次日期 | audit.json 加 findings（id、target、state），audit 報告開頭列三類 | audit-15 |

第 1 名有一個沒驗到的前提：`hooks/compact.ts:154` 的 `$.session.compact({ instructions })` 交給引擎的指令 是附加在內建摘要指令後面，還是整個取代它。
若實測發現摘要本來就留著使用者的糾正，第 1 名降為補強，第 2 名升第一。

## 觀察、暫不開 TODO

- **latency-optimization、patterns-agents-latency-multi-agent**：一句「time matters」或輪數上限。fankeel 已有 token 提醒與硬擋（`hooks/budget.js:10` 的 `SOFT` 與 `HARD`），沒有 reader 找到「讀者太慢」的紀錄。要試就用 `scripts/bench.js` 做對照。
- **misc-generate-test-cases**：把一個手寫案擴成多個變體。每案要跑三趟 `claude -p`，變體會把成本乘上去；等某一類案真的漏抓再做。
- **managed-agents-cma-cap-session-spend**：每件任務的金額上限可以自建（hook 到門檻時問），不必交給外部工具；三份成本判決都沒記到失控的案例，先不做。

## 不採用

**fankeel 已有同等或更嚴的做法：**

| 文章 | fankeel 的對應 |
|---|---|
| patterns-agents-orchestrator-workers | `subagents.md` 的「Split it by lens, not by slice」與 `scripts/fanout.js` |
| patterns-agents-evaluator-optimizer | 文章是 `while True`；build 的修正輪上限五輪（`skills/fankeel-build/SKILL.md:531` `Fix rounds are bounded at`） |
| patterns-agents-basic-workflows | `subagents.md:412` 依數量決定分派方式 |
| claude-agent-sdk-08-dynamic-workflows | 論點與 `subagents.md:370` 相同；確認後再派懷疑者在 build `SKILL.md:513` 與 verify `SKILL.md:318` |
| claude-agent-sdk-06-the-vulnerability-detection-agent | `agents/fankeel-reviewer.md` 的 Security lens |
| managed-agents-cma-plan-big-execute-small | Dispatch 行（`lib/stages.js:296`）與 `dispatch.floor`；「切更細反而更貴」與 2026-11-15 判決一致 |
| managed-agents-cma-coordinate-specialist-team | 各 agent 檔的 tools 清單與固定回報形狀 |
| managed-agents-cma-iterate-fix-failing-tests | verifier 不信自報、獨立重跑 |
| managed-agents-cma-prompt-versioning-and-rollback | `lib/eval.js:164` 的 `MAX_DROP` 與三跑基準 |
| managed-agents-cma-dreaming-with-a-dynamic-workflow、managed-agents-cma-remember-user-preferences | TODO memory-1 已借上限、合併、相似檢查 |
| misc-building-evals | 程式判分與三跑基準已有，llm 判分交給 `claude plugin eval` |
| coding-prompting-for-frontend-aesthetics | `skills/fankeel-design/design-guide.md` 更嚴；固定配方和「設計跟著產品走」相反 |
| multimodal-using-sub-agents | 每片一位 reader 已有 |
| misc-read-web-pages-with-haiku | `agents/fankeel-researcher.md` 更嚴 |
| tool-use-programmatic-tool-calling-ptc | 腳本先處理大量資料、只回摘要，已是做法 |
| cost-optimization-cost-optimization | 2026-11-15 已這樣量；對照實驗在 TODO model-3 |
| managed-agents-cma-use-skills-from-a-repo | 2026-11-10 判決已採「該叫／不該叫」題組 |
| managed-agents-cma-verify-with-outcome-grader | 「通過要附證據」和 reviewer 只回 `clean` 一個字的設計相反，只算補強 |

**只能透過 API 或 SDK：** patterns-agents-async-multi-agent-orchestration（subagent 之間不能互傳訊息）、
claude-agent-sdk-05-building-a-session-browser（fork 做不到，station-ui 已有 session 頁）、
managed-agents-cma-consult-an-advisor、managed-agents-cma-watch-subagents-live、
tool-use-automatic-context-compaction、misc-prompt-caching、misc-speculative-prompt-caching、
observability-usage-cost-api、observability-opentelemetry-tracing、skills-notebooks-03-skills-custom-development、
tool-use-tool-search-with-embeddings、evals-agentic-search-reproduce-agentic-search-benchmarks、
misc-using-citations（「引用要落在來源裡」的想法併入第 2 名）、fable-5-fallback-billing-guide。

**沒有找到對應缺口：** misc-metaprompt。

**其餘 57 篇只按 slug 判斷（其中 5 篇另外讀了，結論是已有或 API 專用）：** tool-use 基本機制與玩具範例、領域示範（客服、SRE、資料分析、text-to-sql、RAG 等）、
第三方整合（elevenlabs、deepgram、pinecone、mongodb、llamaindex 等）、fine-tuning、extended-thinking 參數、多模態入門。
和外掛的工作流無關。
