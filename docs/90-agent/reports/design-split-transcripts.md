---
status: current
last_verified: 2026-11-29
---

# design 拆分之後，畫圖步驟檔有沒有照該讀才讀（inject-8）

拆分：`ba1f1fc92`（2026-11-27），skills/fankeel-design/SKILL.md 由 22,193 變 12,531 bytes，畫圖步驟搬到 skills/fankeel-design/mockup.md。
量法：照 docs/90-agent/judgements/2026-11-29-inject-regression-eval.md 的使用者回答，不寫新 eval，改翻拆分之後每個 design 任務的真實對話紀錄（`scripts/conversation.js --session <id> --tools --format jsonl`），數主對話與 subagent 的 Read 有沒有讀 mockup.md。
兩個方向都要看：有畫面的任務要讀到（沒漏步驟，這才是拆分的退化風險），沒畫面的任務不讀（省到了）。

| 任務 | session | 畫面 | 判定依據 | 主對話讀 mockup.md | subagent 讀 | 結果 |
|---|---|---|---|---|---|---|
| task-20261127T143827 | 49beb448 | none | docs/90-agent/records/task-20261127T143827/design.md:3 | - | - | no transcript |
| task-20261127T172551 | 35d7b50a | screen | docs/90-agent/records/task-20261127T172551/design.md:54 | - | - | no transcript |
| task-20261127T211413 | dcd8776b | screen | docs/90-agent/records/task-20261127T211413/design.md:38 | - | - | no transcript |
| task-20261127T225042 | f063967d | screen | docs/90-agent/records/task-20261127T225042/design.md:28 | - | - | no transcript |
| task-20261128T100223 | 無 | none | docs/90-agent/records/task-20261128T100223/design.md:47 | - | - | no transcript（record.js 找不到 session id） |
| task-20261128T145612 | f04f976c | none | docs/90-agent/records/task-20261128T145612/design.md:3 | - | - | no transcript |
| task-20261129T022603 | 7f59036c | screen | docs/90-agent/records/task-20261129T022603/design.md:15（`mockup: one`，派了三次 fankeel-mockup） | 0 | 0 | 不合 |

task-20261129T022603 的 subagent 檔共 20 個，內容裡兩處出現「mockup.md」字樣，一處是 judgement 引文，一處是 `ls skills/fankeel-design` 的目錄列表，都不是 Read 工具讀檔。這一列是 `mockup: one`（只畫一張），SKILL.md:95 寫「Where it is, read mockup.md before step 2」，所以仍屬該讀的情形。

result: split leaks — task-20261129T022603

沒查到的：六個任務的對話紀錄已被清掉（`~/.claude/projects/` 只剩 `.desktop-released.json` 標記檔），其中 `none` 方向的任務全部在內，所以「沒畫面不讀」那一邊完全沒量到；`screen` 方向只量到一個任務，樣本只有一列。task-20261128T100223 查不到 session id。別的專案的 design 任務、fk 分支還沒併回的 design 任務也不在範圍內。
