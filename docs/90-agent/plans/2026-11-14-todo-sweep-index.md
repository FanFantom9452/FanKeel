---
status: design-intent
last_verified: 2026-11-14
---

# TODO 全表盤點 11-14 — plan 索引

**Spec:** [2026-11-14-todo-sweep-index.md](2026-11-14-todo-sweep-index.md)
**Planned at:** ce8a70565

這一輪沒有 design 階段（路線是 survey、plan、build、verify、land），所以設計就寫在本檔的 `## 1.` 到 `## 9.`：每節的條列是該組要兌現的承諾，抄自 `docs/90-agent/todo/` 裡對應條目的「完成條件」與使用者在 survey gate 的回答（`.fankeel/build/task-20261113T200112/survey-answer.md`）。每份組 plan 的 `**Spec:**` 都指回本檔，所以一組的 lint 會列出別組的承諾，那幾行是預期的，只有自己那一節的承諾不得漏。

使用者在 survey gate 選了：11 條 do now 全做；「設計階段與Mockup」（design-17）的四步驟併進這一輪，含 skill 大小上限的調整；「land 紀錄｜原狀存檔續跑」（land-17）只開設計任務、不進這輪 build；「station｜四項沒在瀏覽器看過」（station-96）在 verify 用 Chrome 跑 render.js 截四格給使用者簽收。後兩件都不是 build 的任務，見最後一節。

任務類別是 `architectural`，`dispatchFor`（`lib/profile.js:455`）把下限抬到 `opus`、effort `high`，所以每個任務的 Dispatch 行是 `implementer, opus, high`，這是下限本身，不必另寫理由。

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `tests/skill-size.test.js` | A | C, F, G | `CAPS` 改成：`'fankeel-plan': 22800`、`'fankeel-build': 44600`、`'fankeel-verify': 19500`、`'fankeel-design': 19400`、`'fankeel-ask': 9400`，其餘不動；各組的 skill 改動必須落在這些上限內，超過就在該組任務裡縮字，不得再改這個檔 |
| `lib/seen.js` | C | D | `normalize(raw: string) → { kind: 'github' \| 'video' \| 'account' \| 'article', key: string, display: string, at: string \| null }`（`key` 去 `https://`、`github.com/`、`.git`、結尾 `/`、`/tree/…`、`/issues/…`；repo 鍵、主機與帳號轉小寫，YouTube ID 與文章路徑保留大小寫；裸的 `owner/name@sha` 判為 `github`；`at` 是 `@sha` 7 到 40 位十六進位或 `@YYYY-MM-DD`）；`parseSources(line: string) → Array<同上>`（逗號加空白分隔，空字串回 `[]`） |
| `sources:` | C | D | 判決 frontmatter 一行 `sources: <display>, <display>`，值是 `normalize` 的 `display`（repo 寫 `owner/name@sha`，其餘是去掉 `https://` 的網址，可帶 `@日期`）；brief 首行同名同格式，`judge.js record` 經 `parseSources` 抄進 frontmatter |
| `superseded_by:` | D | D | 舊判決 frontmatter 一行 `superseded_by: <新判決相對路徑>`，由 `judge.js record --supersedes <舊判決路徑>` 蓋上；`why.js` 在該列尾印 `（已被 <新判決檔名> 修正）` |
| `docs/90-agent/judgements/2026-11-13-parallel-sessions-overlap.md` | none | D | 只讀：`:76` 修正了 collide 判決；C 的回填不碰這份 |
| `.fankeel/projects.json` | B | B | `{ "projects": [ { "name": string, "path": string, "purpose": string, "kind": string, "remote": string \| null } ] }`，放在登記簿所在資料夾的 `.fankeel/`；`path` 可為該資料夾以外的絕對路徑；`lib/projects.js` 的 `readProjects(registryRoot) → Array \| null`（沒有檔時回 `null`） |
| `lib/docs.js` | B | C, D | B 只改 `projectRootsFor`（`lib/docs.js:312-344`）；C、D 只讀 `frontmatter(text)`（`lib/docs.js:412`）、`bucketFor`、`isGenerated`，形狀不變 |
| `scripts/task.js` | B | G, I | B 只改 `cmdStart`（`scripts/task.js:583-792`）；G 只讀 `:938` 對 `renderFileRefusal` 的呼叫，I 只讀 `down`（`:1422`）與 `land`（`:1825`）的 waiter 行，都不變 |
| `scripts/ledger.js` | F | G | F 改 `lint` 與 `writeBrief`；G 只讀 `renderNote`（`scripts/ledger.js:556-561`）呼叫 `renderFileRefusal`，F 不改這段 |
| design.md 流程表 | G | F | 表頭 `\| # \| role \| most frequent task \| steps \| entry screen \| screens on the flow (new / merged / removed) \| largest block \| done when \|`，`#` 欄是 `F1`、`F2`…，緊接在 `## Use` 之後 |
| `**Flows:**` | F | G | plan 中畫面任務的一行 `**Flows:** F1, F3`（沒有畫面的任務不寫）；`ledger.js lint` 對 design.md 流程表裡沒有任何任務認領的列印 `flow F3 (<most frequent task>): no task claims it` |
| `stuck:` | G | G | render-reviewer 走查每條流程回一行 `walk F<n>: ok` 或 `stuck: F<n> <卡住的步驟> — <看到什麼>`；`lib/shots.js` 新增 `stuckLines(text) → string[]`，`renderFileRefusal` 讀到 `stuck:` 行就拒絕 `ledger.js complete --render` 與 `task.js stage --render` |
| `lib/registry.js` | none | E | 只讀：`spendOf(data, stage) → { requests, models, subagents? } \| null`（`lib/registry.js:684`），本輪沒有組改它 |
| `lib/refs.js` | none | H | 只讀：`resolveRef(root, fromRel, ref)`（`lib/refs.js:30`）與 `quoteBeside(text, from)`（`lib/refs.js:54`），本輪沒有組改它 |

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A 上限 | [2026-11-14-todo-sweep-a-caps.md](2026-11-14-todo-sweep-a-caps.md) | §1 | `tests/skill-size.test.js` | 20 | `tests/skill-size.test.js` | none |
| B 專案清單與工作區 | [2026-11-14-todo-sweep-b-projects.md](2026-11-14-todo-sweep-b-projects.md) | §2 | `lib/projects.js`、`scripts/task.js`、`lib/docs.js`、`scripts/weekly.js`、`lib/station.js`、`docs/01-guide/concepts.md`、`tests/projects.test.js`、`tests/workspace-hint.test.js` | 650 | `.fankeel/projects.json`、`lib/projects.js` | none |
| C 來源索引 | [2026-11-14-todo-sweep-c-seen.md](2026-11-14-todo-sweep-c-seen.md) | §3 | `lib/seen.js`、`scripts/seen.js`、`.fankeel/seen.json`、`docs/90-agent/reference/seen.md`、`docs/90-agent/reference/tiktok-sources.md`、`docs/README.md`、`skills/fankeel-ask/SKILL.md`、`docs/90-agent/judgements/`、`tests/seen.test.js` | 750 | `lib/seen.js`、`sources:` | A |
| D 判決工具 | [2026-11-14-todo-sweep-d-judge.md](2026-11-14-todo-sweep-d-judge.md) | §4 | `scripts/judge.js`、`scripts/why.js`、`docs/90-agent/judgements/2026-11-13-parallel-sessions-collide.md`、`tests/judge.test.js`、`tests/why.test.js` | 350 | `superseded_by:` | C |
| E 主控花費 | [2026-11-14-todo-sweep-e-spend.md](2026-11-14-todo-sweep-e-spend.md) | §5 | `hooks/pane-status.ts`、`hooks/pane-agents.ts`、`hooks/pane.ts`、`hooks/leave.js`、`scripts/spend.js`、`tests/pane-main-spend.test.js`、`tests/spend-by-model.test.js` | 500 | none | none |
| F 計畫 lint | [2026-11-14-todo-sweep-f-planlint.md](2026-11-14-todo-sweep-f-planlint.md) | §6 | `scripts/ledger.js`、`lib/plantasks.js`、`skills/fankeel-plan/SKILL.md`、`tests/ledger-lint.test.js`、`tests/plan-stamp.test.js`、`tests/plan-flows.test.js` | 500 | `**Flows:**` | A |
| G 設計走查 | [2026-11-14-todo-sweep-g-walk.md](2026-11-14-todo-sweep-g-walk.md) | §7 | `skills/fankeel-design/SKILL.md`、`skills/fankeel-build/SKILL.md`、`skills/fankeel-verify/SKILL.md`、`agents/fankeel-render-reviewer.md`、`lib/shots.js`、`tests/render-walk.test.js`、`tests/fixtures/broken-flow/` | 450 | design.md 流程表、`stuck:` | A |
| H reader 與安全 lens | [2026-11-14-todo-sweep-h-cite.md](2026-11-14-todo-sweep-h-cite.md) | §8 | `scripts/cite-check.js`、`agents/fankeel-reader.md`、`agents/fankeel-reviewer.md`、`tests/cite-check.test.js`、`tests/fixtures/cite-check/`、`tests/reviewer-lens.test.js` | 400 | none | none |
| I 小修三件 | [2026-11-14-todo-sweep-i-small.md](2026-11-14-todo-sweep-i-small.md) | §9 | `assets/station/station.js`、`assets/station/days-page.js`、`assets/tune/overlay.js`、`tests/ime-guard.test.js`、`tests/wait.test.js`、`tests/skills.test.js`、`tests/wait-join.test.js`、`docs/90-agent/reports/2026-11-14-gate-first-try-check.md` | 350 | none | none |

build order: A、B、E、H、I 同時開始；C、F、G 等 A；D 等 C。

新測試一律放進該組 owns 列出的新檔，不往別組擁有的測試檔加案例。TODO 條目的關閉與 `TODO.md` 的重產在 land 做，不是任何任務的 Modify。I 組的報告要在 `docs/README.md` 加一列，那個檔歸 C，所以這一列由 land 補上（文字在 I 組 Task 3 第 6 步）。C 組 Task 2 有 30 個 Modify 檔，超過 `FILE_CAP`（3）：回填要在約 27 份判決的 frontmatter 各加一行，lint 不收資料夾，只能逐檔列，這一行 lint 是刻意留下的。

## 1. skill 大小上限

- `tests/skill-size.test.js` 的 `CAPS` 先調成共用介面列出的五個值，註解寫明「11-14 todo-sweep：plan 版本章、設計走查、sources: 規則」，其餘上限不動，測試照舊全綠。

## 2. 專案清單與工作區模式

- 登記簿所在資料夾的 `.fankeel/` 可放一份專案清單，每列有 name、path（可為該資料夾以外的絕對路徑）、一句用途、分類、remote（可空）。
- 清單存在時 `task.js start --project <清單上的名字>` 解析到該列的 path，資料夾以外的專案不再印 `outside` 後被丟掉，有測試。
- `--project <清單和磁碟都沒有的名字>` 以非零結束並印出最接近的名字，有測試。
- 沒有清單檔時既有測試不改一行全數通過。
- 舊紀錄讀到找不到的 project 時照舊警告退回、不失敗，有測試。
- weekly 與 station 在清單存在時讀清單、不存在時照舊掃描，有測試。
- guide 有一節並列兩種起點：預設「進專案資料夾開」與選用「在幾個專案共用的上層資料夾放一本登記簿」，各寫何時用、怎麼開始、怎麼退回，並寫明上層資料夾不必是 git repo。
- `task.js start` 在任務的 project 解析到一個自己有 `.fankeel/sessions` 的資料夾、而目前登記簿是它的上層時，印一行點名兩本登記簿與「兩邊的 session 互相看不到」，有測試；登記簿就在專案資料夾時不印，有測試。

## 3. 看過的外部來源索引

- 設計照 `docs/90-agent/judgements/2026-11-13-analysed-sources-index.md` 的 Summary 第三節與要改的檔表，`lib/seen.js` 與 `scripts/seen.js`（`gen [--check]`、`find`、`add`、`note`、`candidates`、`backfill`）照共用介面的形狀。
- `node scripts/seen.js find github.com/mattpocock/skills` 與 `find youtu.be/ZZ19zhYnDKY` 都印出對應判決與日期。
- `seen.js gen --check` 綠且在測試裡；生成頁 `docs/90-agent/reference/seen.md` 是 `status: generated`，分四節：GitHub 專案、影片、帳號頻道清單、文章網頁。
- docs-audit 不把 seen.md 當過期頁。
- `tiktok-sources.md` 已刪，四列事實都在 seen.md 上，`docs/README.md` 的列改指 seen.md。
- `skills/fankeel-ask/SKILL.md` 加一條 `sources:` 規則：抓 TikTok 或 YouTube 帳號前先跑 `seen.js find`，只抓涵蓋到之後的。

## 4. 判決工具：sources 與修正記號

- `judge.js record` 把 brief 首行的 `sources:` 經 `lib/seen.js` 正規化後抄進判決 frontmatter。
- `judge.js` 對 `record:` 首行的 brief 印出正確標題（`firstLine()` 跳過 `record:` 與 `sources:`）。
- `why.js` 改用 `lib/seen.js` 的正規化，任何網址寫法都命中同一份判決。
- 對 collide 判決跑一次帶 `--supersedes` 的 record 後，why.js 命中 collide 的列印出「已被 overlap 修正」記號；不帶參數時舊檔 front matter 不變。

## 5. 主控花費

- pane 出現主控列並顯示其模型與金額，沿用 `agentSpend`（`hooks/pane-agents.ts:143`）與 `spendLabel`。
- script 檢視（`scripts/spend.js`）列出已結束 task 的主控花費，依 model 加 effort 分組，兩個分別用兩種主控跑的 task 可以直接並排比較。

## 6. 計畫的版本章與流程認領

- 計畫表頭加 `**Planned at:** <sha>`，`ledger.js lint` 對缺這一行的表頭報錯，有測試。
- 計畫寫好後某任務 Files 裡的檔案被改過（`git diff --stat <sha>..HEAD` 非空），`ledger.js brief` 產生的該任務 brief 開頭多一行提醒，有測試。
- plan 的畫面任務用 `**Flows:**` 認領流程編號，design.md 有三條流程而只認領兩條時 lint 印出第三條，有測試。
- `skills/fankeel-plan/SKILL.md` 寫進 `**Planned at:**` 與 `**Flows:**` 兩條規則，大小在新上限內。

## 7. 設計走查

- design.md 的流程表每列加編號與「看到什麼算完成」欄，列需求點名的每條流程（`skills/fankeel-design/SKILL.md:82-91`）。
- render-reviewer 輸入加 design.md 流程表，逐列走每條流程，卡住回 `stuck:`；並併入三點：品味寫 Notes 不擋、走查加「能返回或取消」欄、檢查文案一致與鍵盤操作。
- build 交審查時帶 design.md（`skills/fankeel-build/SKILL.md:427-431`），verify 證據表每條流程一列（`skills/fankeel-verify/SKILL.md:265-270`）。
- 首件先驗、其餘平行畫寫成 design skill 的規則（`skills/fankeel-design/SKILL.md:98,176-177`）。
- 種一條斷流程的測試頁，審查回 `stuck:` 且 `ledger.js complete --render` 拒絕完成，有測試。

## 8. reader 引用核對與安全 lens

- `scripts/cite-check.js` 讀 reader 回報文字，沿用 `lib/refs.js` 的 path:line 與引句比對，印出幾條引用、幾條對上、哪幾條對不上，對不上 exit 1。
- 植入測試：一份回報含三種錯（行號超過檔尾、引句不在該行、引的檔在所蓋 sha 之後被改過）加三條正確引用，腳本恰好點名那三條並 exit 1；全對的回報 exit 0。
- 另取 20 份真實回報當固定測資，誤報超過 2 條即失敗。
- `agents/fankeel-reader.md` 的 Return 加一句：每條引用附逐字引句與讀檔時的 short sha。
- 安全 lens 結尾一定有 `looked:` 與 `not looked:` 兩行，單字 none 不算答案（`agents/fankeel-reviewer.md:146`），有測試釘住 agent 檔。

## 9. 小修三件

- `assets/station/station.js`、`assets/station/days-page.js`、`assets/tune/overlay.js` 三處文字框的 Enter 處理都加 `e.isComposing || e.keyCode === 229` 就 return，各有測試，比照 `tests/board-edit-client.test.js:158`。
- 另有掃原始碼的測試，文字框 Enter 處理少了防護就紅。
- `tests/skills.test.js` 斷言 `skills/fankeel-land/SKILL.md` 的紅燈停那行含 `wait.js --for`。
- `tests/wait.test.js` 加 `is gone` 案例：鄰座 active 但行程已不在，exit 0。
- 接合測試：用真正跑出來的 wait.js 寫下的 waitingFor 餵給 `task.js` 會印 waiter 的那幾處（`show` 不印，改用 `down` 的拒絕與 inject hook），斷言印出「有 1 個 session 在等你」；三個 waiter 測試各自在把對應程式改壞時轉紅。
- gate 首次通過率：手對 `sessions.js --intercepts --since 2026-11-13` 裡連續 30 個 stage gate 被退的那 8 筆，逐筆判定是格式退件還是非格式退件（重問、沒有報告這類），寫成報告，並寫明扣掉非格式退件後是否達到 24/30。

## 不進 build 的兩件

「land 紀錄｜原狀存檔續跑」（land-17）照使用者選的「先開設計任務」，land 時在條目寫下和平行 session 鎖問題併在一起設計的決定，不開 build 任務。「station｜四項沒在瀏覽器看過」（station-96）在 verify 用 Chrome 跑 render.js 把 `.fankeel/render.json:47` 的四格截圖，交使用者看圖簽收。design-17 驗收的第三點（三個有畫面的任務後，事先列得出的缺漏留言從 9／94 降到一半以下）要等之後的任務才量得到，land 時另開一條 watch 條目。
