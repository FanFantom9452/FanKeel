---
status: design-intent
task: task-20261104T121931
source_of_truth: docs/90-agent/judgements/2026-11-04-review-findings-pstack-compose.md
---

# Skill 文字瘦身：主 SKILL.md 只留程序與 gate，敘事搬 reference，樣板單一來源

依據判決 `docs/90-agent/judgements/2026-11-04-review-findings-pstack-compose.md` 的 S1、S2、S3、S4、S8、D3，以及 Summary「D 具體會改哪些檔」。路線、hook、registry、`lib/stages.js` 的 CLASSES 都不動。

**方案一句話**：先補兩個 eval 案例並存基準，接著把重複十次的樣板收成 `lib/stages.js` 裡的一個常數，由 `lib/render.js` 渲染進注入區塊和 brain brief；然後把 skill 裡的敘事、量測和 rationale 搬進 `docs/90-agent/reference/`，調低位元組上限，最後再跑一次 eval 比對。

## 1. Eval 先行（D3）

- 新增 `evals/gate-shape/`：在 `build,verify` 路線上做 typo 修正，結束時必須呼叫 `AskUserQuestion`。grader 用 `tool_used` 加 `input_match`，檢查 header 含 `→` 或 `Verify→`、第一個選項 label 以 `Go to`／`Wrap up` 開頭、至少三個選項，而且有一個選項含 `暫停` 或 `pause`。
- 新增 `evals/handoff/`：scaffold 一個 registry，裡面放一筆帶 `handoff` 戳記的 entry。prompt 是 `/fankeel`。grader 檢查 `AskUserQuestion` 的第一個選項 label 含 `Adopt`，且沒有未經詢問就執行的 `task.js adopt`。
- 基準：全部 14 個案例各用 `node scripts/eval.js <case> --model sonnet --runs 1 --max-budget-usd 1 --json …` 跑一次，結果存成 `docs/90-agent/reports/2026-11-04-skill-slim-eval-before.json`，旁邊附一份 `.md` 摘要（每案通過與否、花費）。
- 瘦身後用同樣的指令再跑一次，存成 `…-eval-after.json` 與 `.md`。原本通過、之後變成失敗的案例，不能 land。

## 2. 樣板單一來源（S3）

- 「One path／No fallback／A missing script」三段合成 `lib/stages.js` 的 `PLUGIN_PATH` 一個常數，這是唯一的定義。`lib/render.js` 把它渲染進 `renderBrainBrief`；`skills/fankeel/SKILL.md` 有一段 `## Script paths`，內容由測試斷言和 `PLUGIN_PATH` 逐字相同（摺疊空白後比對）。不放進每站注入區塊，也不放進 INIT 區塊：前者 land 已用到 2396/2400（`BLOCK_CAP`）；後者只在 `/fankeel` 且沒有 active entry 時注入，而且要提高 `tests/render.test.js:583` 明文不准事後提高的上限。這是 plan 站 reviewer 指出後，使用者做的選擇。
- 十個 SKILL.md（ask、audit、build、design、init、land、plan、retro-all、survey、verify）刪除這三段，只留一句：「`<plugin>` 是本檔往上兩層；規則全文見 fankeel skill 的 `## Script paths`。」。直入 `/fankeel-ask`、`/fankeel-init`、`/fankeel-retro-all` 沒有注入（`hooks/inject.js:39-40` 只認 `/fankeel`），所以指向句自己說 `<plugin>` 在哪裡
- `scripts/skills-check.js` 原本檢查「十份內文一致」，改成「任何 SKILL.md 都不得含 `One path, never a search`」。`tests/skills-cli.test.js:115-175` 一併改寫。
- `context.js add` 段落從七個 stage skill 刪除。`lib/render.js:761` 那一行改帶完整的指令形 `"<fact>" --at <path:line> --session <id>`。in-session 的 stage 則已由 `task.js stage` 印出提示。`agents/*.md` 不在範圍內。
- build brief 最接近 `BRIEF_MAX`（9500，`lib/render.js:784`），所以 `PLUGIN_PATH` 在 brief 裡必須 ≤ 300 字元；`tests/brief.test.js` 要照樣綠燈。

## 3. 主 SKILL.md 瘦身（S1、S4、S8）

- 保留：`:251-448` 的路線與 gate 程序、`:654-785` 的入口與提問、不變量、安全邊界、`:1074` 以後的 scope guard。
- 搬走：registry 欄位逐條說明 → `reference/registry.md`；文件角色表與三種 shape → `reference/documents.md`；Calibration 四條 ALWAYS 的成因表、Subagents 的量測與宿主行為 → `reference/subagents.md`；帶日期的軼事（如 Seventeen questions）跟著它說明的段落一起搬。
- 寫死的版本號（2.1.302／2.1.314、TokenBar v1.4.1）如果是在描述觀察日，就留下並註明日期；如果是在描述 repo 狀態，就改成指令。
- dispatch 模型規則只在主 skill 寫一句（`dispatch.floor`，預設 sonnet，architectural 至少 opus）。stage skill 一律只引用 `dispatch.floor`。verify 的 confirmer 用 opus 是刻意的，保留。
- `tests/skill-size.test.js` 中 `fankeel` 的上限從 66800 降到實測 44100（主 skill 保留清單約 31.4k、Subagents 段約 9.3k，30000 做不到；壓到 30000 延到 TODO 主 SKILL.md 壓到 30000 的詳細設計）。

## 4. Stage skill 與 rationale（S2、S8）

- 三份 `skills/{fankeel-audit,fankeel-build,fankeel-plan}/rationale.md` 整份搬到 `docs/90-agent/reference/rationale-{audit,build,plan}.md`。`tests/skills.test.js:182,244-255` 的同資料夾耦合要一起改，改成檢查 reference 裡的檔案存在、標題一致；`docs/02-architecture/pipeline.md:1123` 的連結也要改。
- 七個 stage SKILL.md 裡的量測與日期軼事搬到對應的 reference 頁。`land:202` 的「eighteen places」改成「version.js 找到的每一處」。
- 每個 stage skill 的 CAPS 降到瘦身後實測值往上取整到 100。

## 5. 排序與外部依賴

- `skills/fankeel-design/SKILL.md` 要等 task-20261104T110354 land 才能動。`skills/fankeel/SKILL.md:374-411` 與 `skills/fankeel-land/SKILL.md:202` 要等 task-20261104T110310 land，之後 rebase 再動。這三處排在 build 最後一組。
- 發版：feature，升 minor。
- 不納入：判決 D 列的 `agents/fankeel-brain.md` build 專段（:29、:36、:128-130、:138-140）改由 `lib/render.js` 渲染——build brief 離 `BRIEF_MAX` 最近，使用者在 design 選擇記成 TODO。

## 完成的判準

- `tests/skill-size.test.js` 中 `fankeel ≤ 44100`：現在失敗（66,714 B），完成後通過（原訂 30000：主 skill 保留清單約 31.4k、Subagents 段約 9.3k，做不到，延到 TODO 主 SKILL.md 壓到 30000 的詳細設計）。
- 新的 skills-check 測試：現在十個 SKILL.md 含有樣板、會失敗；完成後零命中、通過。新的 render 測試：注入區塊與 brain brief 都恰好含 `PLUGIN_PATH` 一次。
- `docs/90-agent/reports/` 下前後兩份 eval 結果都存在，沒有任何案例由通過變成失敗。
- `npm test` 全綠。

## 未驗證

- 一次完整 eval 的實際花費（每次 run 上限 $1，14 案）。
- 搬進 reference 的敘事會被 docs-check 用 reference 角色檢查 symbol 和路徑。帶日期的軼事如果引用了已刪除的程式碼，會被標成 drift，需要在 audit 站處理。
