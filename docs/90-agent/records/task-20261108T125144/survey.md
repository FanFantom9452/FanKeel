fankeel survey（範圍已由啟動 session 定好，只查三個 skill 的容量與佔用）

scanner: `survey.js "Classify, out loud" "Ask→Criterion"` — 3751 files, source: git；documentation 只命中 skills/fankeel-survey/SKILL.md:303。skipped: 1 個超過大小上限、1535 個無對應宣告樣式（多為 json 等不認得的類型），這次只動三份 markdown，不影響覆蓋，故只報不派讀者。

- skills/fankeel-survey/SKILL.md:303 — `### 5. Classify, out loud` 確實在此，加六行的位置。
- skills/fankeel-design/SKILL.md:194-199 — Ask→Criterion 表四列（add validation、fix the bug、make it faster、refactor X），新增一列接在最後。
- skills/fankeel-ask/SKILL.md:51 — 「Write the brief first」是四步驟的第 1 步，開放式問題的段落加在這一步內。
- tests/skill-size.test.js:17-34 — 每個 skill 各有 byte 上限（CAPS），超過就紅。
- skills/registry.json — 只記七個階段的注入塊（`prompt_bytes`/`prompt_byte_budget`），不含這三個 SKILL.md；survey 注入塊 2467/2470，只剩 3 bytes，確認不能動 lib/stages.js。

**byte 餘量（本次最重要的發現）：** 三個 skill 幾乎都沒有餘量，照原計畫加字一定先讓 skill-size.test.js 變紅。
- fankeel-survey：檔案 25159，上限 25200，餘 41 bytes；六行約需 600–800 bytes。
- fankeel-design：檔案 16733，上限 16750，餘 17 bytes；一列約需 200–300 bytes。
- fankeel-ask：檔案 8280，上限 8300，餘 20 bytes；一段約需 500–700 bytes。
測試檔註解寫明「長大要在同一個改動裡調高上限」，所以做法是在 build 把三個上限各調高到新大小再進位到百（約 26000／17100／9000），並在註解寫明理由；或先從各檔刪等量舊字。我建議調高上限，因為使用者已決定這三處要加。

**佔用：** 有。另一個 live session「TODO 全表盤點 11-08」（a14cabe8-4598-4d7a-a2dd-b32479f93a46，停在 build）的 touched 清單包含 skills/fankeel-survey/SKILL.md、tests/skill-size.test.js、lib/stages.js、skills/fankeel/SKILL.md、tests/skills.test.js。它是「touched」而不是明示獨占，但同一個檔、同一行 CAPS 都可能衝突。對策：本任務在自己的 worktree（fk/bc723f14）改，cherry-pick 到主樹時若 CAPS 行或 survey 第 5 步附近衝突就手動合併；land 前先看對方是否已落地，並以主樹最新的上限數字為準再加。版本號與 TODO 條目也是共用檔，release 要在 merge 後再升。

unknown: none。使用者選了 Stay in Survey，我去讀了鄰居的改動：它對 survey SKILL.md 的唯一一段（source 說明段落）和把 CAPS 調到 25200 已經在 commit 1b83a7198 落到 main，本 worktree 的底（e38c77598）已包含，所以那 41 bytes 的餘量是它落地後的數字。它的計畫（docs/90-agent/plans/2026-11-08-patrol2-c-skill.md）沒有後續任務再動 survey SKILL.md 或這三個 CAPS，所以衝突風險比前面寫的低，只剩該 session 若再改 skill-size.test.js 的其他行。
planned, not built: none
not found: none
skipped: 見上，只報不派讀者
users: none — no front end（純文字 skill 改動）
considerations: stops=none; away=n; neighbours=a14cabe8 的 session（touched 清單，見上）
class: bounded — 三處文字改動、各落在已存在的段落，沒有新子系統或介面變動；風險只在 byte 上限與鄰居 session 的檔案衝突。
route: unchanged

reads:
- tests/skill-size.test.js — CAPS 要調高的位置與理由註解
- skills/fankeel-survey/SKILL.md — 第 303 行起的第 5 步，加六行
- skills/fankeel-design/SKILL.md — 第 194-199 行的表，加一列
- skills/fankeel-ask/SKILL.md — 第 51 行起的第 1 步，加開放式段落
- docs/90-agent/judgements/2026-11-08-ambition-articles-borrow.md — 依據（pick A）
- F:/ymlab/fankeel/.fankeel/build/task-20261108T033020/survey.md — 「對跨領域思考的回應」一節

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 鄰居改動已在 main，衝突風險低，進入 design？","options":[{"label":"Go to Design (Recommended)","description":"鄰居對 survey SKILL.md 的改動已落地；build 調高三個 byte 上限後加三處文字。"},{"label":"Stay in Survey","description":"仍要我再查別的（例如其他 live session）；請在回覆指明要查什麼。"},{"label":"暫停","description":"先停在 survey，之後再繼續。"}]}],"next":"鄰居改動已落地，進 design 調高三個 skill 上限並加三處文字"}
```
