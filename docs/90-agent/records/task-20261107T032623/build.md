# Build 收尾：TODO 全表盤點（patrol-2，九個計畫組）

- docs/90-agent/reference/station.md、subagents.md — `docs-moved.js` 自動改正 25 處行號（commit 檔 build-close-commit.md，等 controller 提交）
- 其餘各組成果見 build-a-g1 … build-u-g1 各組報告；九份計畫皆已跑完，使用者任務（plan D Task 5、plan E Task 3/4/5）已完成。

done: 九份組計畫的任務皆已執行，兩項刻意未完成：plan F Task 10（失敗）與 plan G Task 7（使用者延後）。索引計畫本身沒有 ledger（`ledger.js show` 回 none yet），各組帳本在各自的 plan 檔下。
docs-check: 修了 25 處 moved，剩 4 處未動（歷史決定頁的 `skills/fankeel/SKILL.md` 行號 past-end 兩處、`docs/README.md:421` 的 `scripts/tour-record.js` gone、一處同類），皆是早於本輪的歷史引用，依規則記為 ruling 而不改；另有 2 個 long-sentence 與 2 個 bare-code 在舊的 decision／todo 頁，非本輪。

## 套件結果（`suite.js --fast`，HEAD 7b18f073，Chrome 路徑已確認存在）
6942 過、6 敗。逐一對照：

- 本輪造成的紅燈（4 個，要在 verify 前或 verify 時修）：
  1. `tests/away-decision.test.js:11`「decision page opens…」— plan H 把 `docs/03-decisions/2026-11-05-away-entrance.md` 的 `last_verified` 改成 2026-11-07，測試仍釘 2026-11-05；測試要改日期。
  2. `tests/title-rule.test.js:10`（lib/render.js 標題規則）— plan C 為了讓 brief 不超過 `BRIEF_MAX` 縮短固定文字，把 `hooks/title.js` 字樣整個拿掉（基準 fc7d66b17 的 lib/render.js 有 1 處，現在 0 處）。
  3. `no frontmatter key nothing reads carries a repository path` — 使用者任務新開的 `design-11.md`、`design-12.md` 的 `description:` 內含 `assets/station/mobile.css`／`mobile.js` 路徑；要改寫 description。
  4. `tests/sources-doc.test.js:13` — plan E 新增 `docs/90-agent/reports/2026-11-07-eval-baseline.md`，`docs/sources.md` 缺它的一列。
- 與本輪無關或未能證實：
  5. 「the index says as many pages as docs/ has」（reference 頁數超過 WORDS 可命名的 32）— 本輪只動了既有 reference 頁、沒有新增，推斷早就紅；沒有在基準 worktree 實跑。
  6. `GET /station/docs-health …` 為 `ECONNREFUSED 127.0.0.1:11041`（連線失敗，疑似負載下的連線問題）；單獨跑 `tests/docs-health*.test.js` 找不到檔案，沒能重現，本輪沒碰 docs-health。

沒能檢查的：沒有在基準 sha 實際跑這三個「原本就紅」的測試（無法開 worktree），第 232 與 title-rule 兩項是靠讀基準檔案推定；`bench-projects` 約 410 秒問題見下。

## 帶進 gate 的未結項
- plan F Task 10 失敗：`tests/bench-projects.test.js` 在套件裡約 410 秒，三次量測都是 405–419 秒；沒設 concurrency、沒改文件，test-19 保持開啟。
- plan G Task 7 使用者決定「留待下輪」，station-77 保持開啟。
- 各組的審查缺口：a 組、f 組部分 red-when 為讀碼而非實跑；b 組有一次 `git checkout -- <file>` 與 c 組一次裸 `git stash`，都已還原且 stash 為空。
- test-20（整套連跑三次與關閉）留給控制者。

reads:
- .fankeel/build/task-20261107T032623/suite.tap — 六個紅燈的完整訊息
- .fankeel/build/task-20261107T032623/build-f-g2.md — bench-projects 與下一步要拆的檔案

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點 — 九組都跑完，套件 6 敗（4 個是本輪造成）。往 verify 嗎？","options":[{"label":"Go to Verify (Recommended)","description":"進 verify。四個本輪紅燈（away-decision 日期、title-rule 的 hooks/title.js 字樣、兩個新 TODO 條目的 description 路徑、sources.md 缺 eval-baseline 列）一併交給 verify 修；bench-projects 410 秒的 TODO 與延後的手機頁任務仍開。"},{"label":"Stay in Build","description":"留在 build 先把四個本輪紅燈修掉再進 verify；代價是多一輪 fixer 與一次 suite。"},{"label":"暫停","description":"先停在這裡，之後再決定是否修紅燈或進 verify。"}],"multiSelect":false}],"next":"Build 完成，套件 6 敗（4 個本輪造成），選 Go to Verify 繼續；bench-projects 與延後任務仍開。"}
```
