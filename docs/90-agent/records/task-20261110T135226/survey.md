# Survey：anthropics/skills 借鑑第 2、3 件落檔

map: 已重建 .fankeel/map.md（落後 HEAD 28 個 commit）。
scanner: `survey.js eval writer cold-reader`，source: git，skipped: 1 個超過大小上限、1561 個副檔名無宣告樣式（皆非本任務要讀的檔，只回報數字）。

- docs/90-agent/reference/evals.md:1-125 — 現有 14 案說明頁，已有 `## Replay cases`（第 3 件收案規則的落點，新增 `## Intake rule` 一節）
- docs/90-agent/reference/evals.md:56-70 — replay 兩案「治具由 tests/eval-replay-*.test.js 免費驗，只有 reviewer 的回答花錢」，正是第 3 件要推廣的做法
- tests/eval-replay-{guard,nothing}-{fixture,graders}.test.js — 四個測試，證實治具與 grader 本身正確，不含「拿掉規則後模型會失敗」的對照
- skills/fankeel-explain/SKILL.md:51-53 — 唯一在 skill 內以名字派 `fankeel-writer` 的步驟（使用者要 guide 頁或 README 時由主 session 派）
- agents/fankeel-brain.md:84-85 — build 與 audit 的 brain 派 writer 之處（lib/stages.js:810、812 的清單），不是 skill
- agents/fankeel-writer.md:1-60 — writer 不能派工，所以冷讀者只能由派它的一方派
- tests/skill-size.test.js:20-37 — byte 上限：fankeel-explain 現 4695，上限 4700，只剩 5 bytes

planned, not built: none
not found: cold-reader（沒有任何既有的冷讀者機制）
unknown: 第 2 件放哪一處（見下方 gate）
skipped: 1 個超過大小上限的檔與 1561 個無樣式檔，不影響這兩件；數字只回報
users: none — no front end
considerations: stops=none; away=n; neighbours=none
class: bounded — 兩件都是改既有說明頁與既有派工步驟，結果是「新案必須先證明能分辨有無規則」「writer 交出的頁面已被冷讀者驗過」
route: unchanged

結論：第 3 件寫進 evals.md 即可，不碰 skill 上限。第 2 件沒有單一「派 writer 的 skill 步驟」：build 與 audit 的 brain 靠 agents/fankeel-brain.md 派，主 session 靠 fankeel-explain 派。fankeel-explain 只剩 5 bytes，加一段必須調高 tests/skill-size.test.js 的上限（該檔註解說明調高即是決定）；fankeel-brain.md 無 byte 上限，且涵蓋 build 與 audit 兩處派工。我建議第 2 件寫進 fankeel-brain.md 的 writer 派工句，並在 fankeel-explain 加一句指向它。

reads:
docs/90-agent/reference/evals.md — 第 3 件的落點（Replay cases 節之後）
agents/fankeel-brain.md — 第 2 件的主要落點（第 80-100 行）
skills/fankeel-explain/SKILL.md — 第 51-53 行，次要落點，注意 4700 bytes 上限
tests/skill-size.test.js — 若動 skill 需同步調 CAPS
docs/90-agent/judgements/2026-11-10-anthropics-skills-borrow.md — 判決原文（第 2、3 件的措辭）

```json gate
{"plain":{"done":"讀了 evals.md、writer 與 brain 的 agent 檔、explain 與各 skill 的大小上限，找出第 2 件冷讀者測試該放的位置。","result":"第 3 件寫進 evals.md 新增一節即可；第 2 件沒有單一派 writer 的 skill 步驟，brain 的 agent 檔（無 byte 上限）最合適。","decide":"第 2 件放 agents/fankeel-brain.md（建議），還是放 fankeel-explain 並調高 skill-size 上限。","risk":"沒有實際跑過任何 eval；replay 兩案缺少拿掉規則的對照，只能在文件裡標明，不能補證據。"},"questions":[{"header":"Survey→Build","question":"Survey -> Build | fankeel : 借鑑第 2、3 件，冷讀者測試要放在哪裡？","options":[{"label":"Go to Build (Recommended)","description":"第 3 件進 evals.md；第 2 件進 agents/fankeel-brain.md（build 與 audit 都適用，無 byte 上限），不必調 skill 上限。"},{"label":"Stay in Survey","description":"改放 fankeel-explain：只剩 5 bytes，須調高 skill-size 上限，且不涵蓋 build 與 audit 的 writer。"},{"label":"暫停","description":"先不動手，保留判決檔與 docs/README.md 索引列待提交。"}]}],"next":"build：evals.md 加收案規則，brain 檔加冷讀者測試"}
```
