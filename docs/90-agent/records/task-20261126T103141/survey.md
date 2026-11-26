# survey — design 審查者與 design 閘門

> fankeel map：3499 份 markdown，52 份 planned, not built，887 份 retired，1169 份 undeclared；HEAD a37f7e93a。

> survey.js gate-check adversar design-review checklist：source: git；skipped: 3 份超過大小上限、1577 份副檔名沒有樣式；檔名相符 scripts/gate-check.js 與 tests/gate-check*.test.js 三份；宣告 lib/stagegate.js:62 `ADVERSARY`、:75 `adversaryLine`。

- skills/fankeel-design/SKILL.md:296-301 — 第 8 步的 1–4 項（佔位、前後一致、範圍、歧義）全是作者自審，沒有派任何人。
- skills/fankeel-design/SKILL.md:304 — 第 8 步第 7 項（Upstream）才派一位 `fankeel:fankeel-reader` 做 cold read（不看對話、只讀文字的覆讀），而且只在 `upstream.js sources` 印出 judgement 或 words 行時才派；使用者說的「第 7 步」其實是這一項。沒有 upstream 的設計就沒有可以併的那一輪。
- scripts/gate-check.js:39 — 用 `mine.stage === 'verify'` 認出 verify 閘門，再用 `adversaryLine(file)` 找 `- adversary: ...` 行，缺就拒絕。
- lib/stagegate.js:62-100 — `ADVERSARY` 正規式容許半形與全形冒號；`gateErrors()` 把同一條檢查交給 hooks/gate.js:835 與 hooks/gate-write.js:80。
- hooks/gate.js:696 — hook 只在該站由 stage agent 執行（`controlled`）時才讀閘門，`gateErrors` 也只在這時跑。
- .fankeel/profile.json:6 — 這個專案的 `stage.agents` 是 survey、build、verify，沒有 design，所以 design 在主 session 裡跑。只改 gate-check.js 的話，這裡的 design 閘門永遠不會被擋。
- lib/flows.js:115-120 — `GATE_CHECKS` 要對得上 `gateErrors` 原始碼裡的字串，否則 `flow('gate')` 會丟錯，所以加檢查時這裡也要跟著改。
- design 報告位置：`.fankeel/build/task-<started>/design.md`（SKILL.md:282-288、:306）。結果行可以照 `- adversary:` 的格式寫成 `- design-review: <審查者回了什麼，或 nothing>`。
- tests/gate-check-review.test.js:20-37 — 可以照抄的測試範本：先建 session 紀錄，再寫一份報告，然後呼叫 `main([...])` 檢查拒絕訊息；:80 另外測了「只有 verify 會被要求」。
- docs/90-agent/reference/enforcement.md:38-44 — design.0 到 design.6 這幾列，是從 lib/stages.js:265-271 的 design 規則產生的，tests/enforcement.test.js 會比對。第 8 步只有 design.5 提到（「self-review」幾個字），所以落地後會改的是 design.5 這一列；要讓表上多一列，就得新增一條 stage 規則。
- agents/fankeel-reviewer.md:1-30 — 這個審查者是唯讀的（sonnet、medium），已經負責 plan、build、verify、audit 四種審查，但還沒有讀設計文字的用法。它適合擔任這次的審查者，只要再加一段契約。

planned, not built: 與本題相關的沒有找到
not found: `design-review`、`checklist` 在 lib、scripts、hooks 裡都沒有對應的宣告
unknown: 主 session 跑 design 時，hooks/gate.js 是不是有別的路徑讀 design.md（:801 的 `readGate` 只在 `own && staged` 時跑）——要擋這種閘門，該掛在哪裡還要再確認
skipped: 1577 份副檔名沒有樣式的檔案，這題用不到；我直接讀了目標行號，沒有派 reader
users: none — 這是 fankeel 自己的閘門，使用者就是跑 design 的人
scale: none — no screen
considerations: stops=none; away=n; neighbours=另一個 ask session，碰的是 .fankeel/build/ask/，沒有重疊
branch: main（session 紀錄）；這個 worktree 在 claude/intelligent-lichterman-33e12f
class: bounded — 改一份 skill、一份 agent 檔、stagegate 與 gate-check、flows、enforcement 表和測試，範圍在一個子系統裡
route: unchanged

reads:
skills/fankeel-design/SKILL.md — 第 8 步 :296-310，要改寫的就是這裡
lib/stagegate.js — :55-100，`adversaryLine` 與 `gateErrors`，新檢查的範本
scripts/gate-check.js — :39，stage agent 的檢查入口
hooks/gate.js — :684-700、:830-840，判斷 controlled 的地方與主 session 的路徑
lib/flows.js — :112-120，`GATE_CHECKS` 必須同步
tests/gate-check-review.test.js — 測試範本
agents/fankeel-reviewer.md — 要加設計文字審查的契約
docs/90-agent/judgements/2026-11-26-spec-kit.md — :229-266，要抄的與不要抄的規則

```json gate
{"plain":{"done":"我讀了 design 第 8 步、gate-check.js、stagegate.js、gate hook、相關測試、enforcement 表和審查者的 agent 檔。","result":"需要改的地方都找到了。但這個專案的 design 不是由 stage agent 跑，所以只改 gate-check.js 擋不到這裡的 design 閘門。","decide":"你要決定 design 能不能照「派唯讀審查者，閘門缺結果行就拒絕」這個方向往下做。","risk":"主 session 跑 design 時，hook 會不會讀 design.md 還沒確認，因為 hooks/gate.js:696 只在 stage agent 時讀閘門，所以 design 要先查清楚檢查該掛在哪裡。"},"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : design reviewer for fankeel-design step 8，照這個範圍進 design 嗎？","options":[{"label":"Go to Design (Recommended)","description":"design 會照這份 survey 設計審查者契約和結果行格式，並決定主 session 跑 design 時檢查掛在哪個 hook。"},{"label":"Stay in Survey","description":"先留在 survey，再派一位 reader 查清楚主 session 的 design 閘門有沒有讀 design.md，查完再進 design。"},{"label":"暫停","description":"先停在這裡，報告會留著，之後從 design 接著做。"}]}],"next":"從 design 接續：先確認主 session 的 design 閘門要掛在哪個 hook，再寫審查者契約。"}
```
