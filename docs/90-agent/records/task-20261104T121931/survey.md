fankeel map — 1557 markdown files, 7 planned, not built, 433 retired, 195 undeclared

fankeel survey — 3460 files, terms: rationale, controlRules, renderBrief, dispatch.floor
skipped: 1 over the size cap, 1525 with no pattern for their extension
declarations: lib/render.js:172 controlRulesFor, lib/render.js:843 renderBrief, lib/stages.js:750 controlRules

這個任務已有現成的地基，所以「先補 eval、再瘦身」大多是在既有東西上做加法。判決文件 `2026-11-04-review-findings-pstack-compose.md` 在主 checkout 才有，本 worktree 沒有，我讀的是主 checkout 的版本。

- skills/fankeel/SKILL.md — 1107 行、66,714 B；`## The stages` 從 :251，`## On /fankeel` 從 :654，`## Calibration` 從 :857，`## Subagents` 從 :904，可搬的敘事多在這幾段。
- tests/skill-size.test.js:13-30 — 位元組上限的測試已經存在（`fankeel: 66800` 等逐 skill 上限）。所以「有上限而且通過」只需把數字降到瘦身後的值，不必新寫測試。
- tests/skills.test.js:182,244-255 — 現有測試規定 `rationale.md` 必須與 SKILL.md 在同一資料夾、標題一致。把它們搬到 reference 會讓這些測試失敗，必須同改；這是計畫要先講明的耦合。
- skills/*/rationale.md — audit 8,890 B、build 16,853 B、plan 4,588 B，共 30,331 B；程式碼零載入（survey.js 只命中檔名），判決 S2 成立。
- 「One path, never a search」在 ask、audit、build、design、init、land、plan、retro-all、survey、verify 十個 SKILL.md 各一次；`context.js add` 在 audit、build、design、land、plan、verify 各一次、survey 兩次，另在 lib/render.js 有一處。
- lib/render.js:843 `renderBrief` 與 lib/stages.js:750 `controlRules` — 單一來源的落點：brief 已經渲染 stage 規則，樣板可由這裡一次渲染，SKILL.md 只留引用。
- skills/fankeel/SKILL.md:982,989 — 模型規則（sonnet 預設、architectural 至少 opus）；其他 skill 只講 `dispatch.floor`，S4 只需在別處把多餘重述改為引用。
- evals/ — 12 個案例，格式為 case.yaml + prompt.md + graders/*.md；docs/90-agent/reference/evals.md 記載 `node scripts/eval.js evals/<case> --model sonnet`。gate 形狀與 handoff 的案例確實沒有，也沒有存任何基準。
- docs/90-agent/reference/ — 已有 15 頁，搬進去的敘事可併入既有頁（registry.md、documents.md 等）或新增頁。

planned, not built: 7 頁（map 已列，與本任務無關）
not found: 無（四個詞都有命中）
unknown: 補查後只剩一項：eval 基準要真的呼叫 claude，我沒有跑，也不知道花費；scripts/eval.js 有 --max-budget-usd 可設上限。
skipped: 1,525 個無宣告模式的檔案（多為 md/json，與本題相關的已用 grep 與 sed 個別讀過）；未派 reader，因為範圍只有兩個目錄加一個 test，一次掃描夠用。
users: none — no front end
class: bounded — 流程（render.js 的 brief、既有大小測試、eval 執行器）都已在 repo 裡可讀；但動到十多個 SKILL.md、一個 lib 檔與兩個測試，所以 design 要保留。
route: unchanged

補查結果（回應你選的 Stay in Survey）：兩個外部任務都還沒 land。task-20261104T110310 的 registry（.fankeel/sessions/1b99770e-67ae-4fd0-b359-2450e21a8721.json）停在 build，雖然 main 上已有它的 design／plan 結論提交與 28cd6fdf；task-20261104T110354（a9d1cac3-b3c7-446b-a5d3-1fee17df2a37.json）也在 build。所以 design 階段可以做，但 skills/fankeel-design/SKILL.md、skills/fankeel/SKILL.md:374-411 與 skills/fankeel-land/SKILL.md:202 的修改必須排在 build 後段，等兩者 land 再 rebase。

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : skill 文字瘦身，主 SKILL.md 只留程序與 gate，敘事搬 reference，樣板單一來源","options":[{"label":"Go to Design (Recommended)","description":"進入 design。補查已確認兩個外部任務都還在 build，所以被卡住的檔案排在計畫最後。eval 基準的花費上限由 design 訂。"},{"label":"Stay in Survey","description":"還要我再查別的東西，請在回答裡說明要查什麼。"},{"label":"暫停","description":"先停在這裡，之後再接。"}],"multiSelect":false}],"next":"Go to Design：定 eval 案例、搬移清單與樣板落點，卡住的檔案排最後"}
```
reads:
docs/90-agent/judgements/2026-11-04-review-findings-pstack-compose.md — 判決全文（在主 checkout F:/ymlab/fankeel）：S1-S4、S8、D3 與「D 具體會改哪些檔」
tests/skills.test.js:182 — rationale.md 與 SKILL.md 同資料夾、同標題的測試，搬檔必須同改
tests/skill-size.test.js:13 — 既有逐 skill 位元組上限，瘦身後要降低
lib/render.js:843 — renderBrief，樣板單一來源的落點
lib/stages.js:750 — controlRules，同上
docs/90-agent/reference/evals.md — eval 執行方式與基準該存在哪裡
evals/route-typo/case.yaml — 新 eval 案例的格式範本
