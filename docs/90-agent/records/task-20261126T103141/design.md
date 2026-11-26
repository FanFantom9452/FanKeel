# design — design 審查者與 design 閘門

## Situation

- users: 跑 design 的 session（作者）與在閘門上核准設計的使用者。
- story: 作者寫完設計文字，閘門之前有一位不是作者的唯讀審查者只讀設計文字，對措辭發問；閘門頁上看得到它回了什麼。
- acceptance: design 報告少了 `- design-review: ...` 行，閘門出不去（stage agent 的 gate-check.js、主 session 的 hooks/gate.js 都擋）。
- scale: none — no screen，所以不畫 mockup。
- confirmed: 需求由開這個任務的 session 寫明（judgement 2026-11-26-spec-kit.md §8、§10），沒有待問的情境題。

## Approach

把 fankeel-design 第 8 步 1–4 項的作者自審，換成派一位 `fankeel:fankeel-reviewer`（design 文字用法），只給設計文字與三條規則；結果寫成 design.md 裡的 `- design-review: <它回了什麼，或 clean>` 行，`lib/stagegate.js` 的 `designReviewLine` 讓 gate-check.js、hooks/gate.js（主 session 與 stage agent 兩條路）缺行就拒絕。

審查者的三條規則（抄自 spec-kit templates/commands/checklist.md :226、:231、:243）：
1. 每一項對文字發問（「快」有沒有量化？），不驗實作行為 —— 不以 Verify / Test / Confirm / Check 開頭。
2. 每一項指回它質疑的那一句（引用原句），或標 gap / ambiguity / conflict / assumption 其中一種。
3. 只列漏了會出事的；沒有就回 `clean`。沒有條數上限，也沒有作者打勾。

不抄：作者自產自勾、「照樣繼續」的放行、40 條上限、結果只留在對話。

結果的寫法（寫進第 8 步）：
- 設計文字＝spec 檔（architectural），否則 design.md 閘門區塊以上的全文；不含 upstream 原文，那是第 7 項 cold read 的事。
- design.md 有一段 `## Design review`：審查者回的每一項照抄一行，後面接 `→ fixed` 或 `→ kept: <理由>`。
- 閘門區塊之上一行 `- design-review: <n> items, <m> fixed` 或 `- design-review: clean`。正規式照 adversary：冒號後要有非空白字，空的算缺行。
- 閘門只擋缺行；每項有沒有 fixed/kept 不由程式查（審查者回 clean 以外時，作者寫 kept 就是理由公開放在閘門頁，不是放行開關）。
- 拒絕字串：`the design report has no \`- design-review: ...\` line`，測試比對 `design-review` 這個字。
- 只在 stage 是 design 的閘門上要求；已經過了 design 的舊任務不受影響。

| file | change | dispatch |
|---|---|---|
| lib/stagegate.js | `DESIGN_REVIEW` 正規式、`designReviewLine(file)`；`gateErrors` 在 design 缺行時推 `at: design-review` | in-session — 十幾行，照 adversary 抄 |
| scripts/gate-check.js | design 缺行時拒絕，措辭同 verify | in-session |
| hooks/gate.js | design 在主 session 跑時（profile 的 stage.agents 沒有 design，hook 的 `own` 為真）缺行推一條 problem；stage agent 跑時走 `gateErrors` | in-session |
| hooks/gate-write.js | 不改：它已呼叫 `gateErrors`，新測試直接打 `gateErrors` 確認 | — |
| lib/flows.js、tests/fixtures/flows/gate.mmd | `GATE_CHECKS` 加 design 兩格，圖跟著重生 | in-session |
| skills/fankeel-design/SKILL.md、skills/registry.json | 第 8 步 1–4 換成派審查者，與第 7 項同一輪送出；registry 重生 | in-session |
| agents/fankeel-reviewer.md | Job 段加第五種用法；新 `## Design text` 段：三條規則與回報形狀 `- <引用原句或 tag>: <問題>`，或 `clean` | in-session |
| docs/90-agent/reference/enforcement.md | design.5 列改為 `hooks/gate.js`、`hooks/gate-write.js` / `scripts/gate-check.js` | in-session |
| tests/gate-check-design-review.test.js | 新：缺行被拒、空行被拒、有行放行、verify 閘門不要求這行——gate-check.js `main` 與 `gateErrors` 各跑一次 | in-session |

proves it done: tests/gate-check-design-review.test.js 的「缺行被拒」在現在的 gate-check.js 上會失敗（它放行），改完通過；把 stagegate 的檢查拿掉它又失敗。
against the map: docs/90-agent/reference/enforcement.md（design.5 列）、docs/02-architecture/pipeline.md 沒有衝突。
unverified: hooks/gate.js 主 session 那條路沒有現成測試範本，build 時要找或寫一個 hook 層的案例；找不到就只測 lib 與 gate-check，並在 verify 說明。
spec: .fankeel/build/task-20261126T103141/design.md

read at design: hooks/gate.js
read at design: lib/stagegate.js
read at design: tests/enforcement.test.js

## Design review

審查者（fankeel-reviewer，sonnet，只讀本檔）回了 11 項：
- 「閘門只擋缺行，不擋內容」：空字串算有行嗎？ → fixed（冒號後要非空白）
- 「作者在 design.md 修掉或寫明不修的理由」：寫在哪、誰查？ → fixed（`## Design review` 段，寫進第 8 步；不由程式查）
- 「只給設計文字與三條規則」：範圍是哪些？ → fixed（spec 或閘門以上全文，不含 upstream）
- 「`- design-review: …`」：多項怎麼放？ → fixed（一行摘要，各項在 `## Design review`）
- 「主 session（`own && gated`）」：條件沒定義 → fixed（表內寫明兩條路）
- 「措辭同 verify」：拒絕字串是什麼？ → fixed
- 「非 design 不要求」：舊報告要補嗎？ → fixed（只擋 design 閘門，舊任務不受影響）
- 「gateErrors 同樣三格」：哪三格？ → fixed（列出四格）
- 「agents/fankeel-reviewer.md」：與 Job 段怎麼並存、回報形狀沒寫 → fixed
- 「照樣繼續的放行」：kept 算不算放行？ → fixed（kept 理由公開在閘門頁，不是開關）
- 「hooks/gate-write.js」：表內沒有這一列 → fixed（加列，不改）

- design-review: 11 items, 11 fixed

```json gate
{"plain": {"done": "我寫好設計，並派了一位不是作者的審查者（sonnet）只讀設計文字，它回了 11 項措辭問題，我全部改進 design.md。", "result": "做法是：design 第 8 步改派審查者，結果寫成 `- design-review:` 行，gate-check.js 和 hooks/gate.js 缺這行就擋。", "decide": "你要決定照這個做法進 build。", "risk": "hooks/gate.js 主 session 那條路沒有現成的測試範本，所以 build 時可能只能測到 lib 和 gate-check.js。"}, "questions": [{"header": "Design→Build", "question": "Design -> Build | fankeel : design reviewer for fankeel-design step 8，照這個做法進 build 嗎？", "options": [{"label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准這個做法並交棒：第 8 步改派審查者、缺 design-review 行就擋，之後每站走 Recommended。不刪任何檔。"}, {"label": "Go to Build — 每站照問", "description": "核准同一個做法，但之後每個閘門照常問你。不刪任何檔。"}, {"label": "Stay in Design", "description": "沒有待決的問題；留下來只為了改做法，例如也要程式檢查每項都有 fixed/kept。"}, {"label": "暫停 Design", "description": "先停在這裡，next 設為「從 build 接續：照 design.md 做 stagegate 的 designReviewLine」。"}]}], "next": "從 build 接續：照 design.md 做 stagegate 的 designReviewLine。"}
```
