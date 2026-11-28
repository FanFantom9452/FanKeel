# group I start — notes

1. init-5「要做」4（使用者文件）還沒有組做：`docs/01-guide/development.md:40-47` 的 suite 段落歸 A 組 owns。要做 2–3（`agents/fankeel-init-scout.md`、`skills/fankeel-init/SKILL.md`）現在是本組的 Task 3。落地後的後續：在 development.md 的 suite 段落補一段，說 `onboard.js` 會從 lint、typecheck、check:* 列出 `suite task` 草稿，核可後跑 `onboard.js --root <project> --write-task`，只併入 `task` 一鍵。A 組可以順手做，否則由 land 開一條 TODO。
   先前這裡寫「改這兩個檔要重跑 `stage-registry.js`」是錯的：`skills/registry.json` 只列 stage skill，沒有 fankeel-init 也沒有 init-scout（已 grep），不碰 D 組的檔。
2. init-5 完成條件 4（Trovara 真實驗收）不排成 task：新的 scout 文字要落地、`plugin update` 之後 Trovara 的 `/fankeel-init` 才讀得到，而「Trovara 下一個 build 任務的紀錄有 task 檢查判定」本來就在別的 session。所以 init-5 落地時不關，落地後由使用者做：
   - 在 Trovara 重跑 `/fankeel-init`，scout 的 drafts 應有 `suite task frontend — npm run lint — frontend/package.json:15`、`npm run typecheck — frontend/package.json:9`、`npm run check:tokens — frontend/package.json:10`；
   - 核可後 init 跑 `node <plugin>/scripts/onboard.js --root <Trovara> --write-task`，印 `suite task: wrote 3 entries to .fankeel/suite.json; no other key changed`，`git -C <Trovara> diff .fankeel/suite.json` 只多 `task` 鍵；
   - Trovara 下一個 build 任務的 `suite.js --task-baseline` 不再印 `task-check: no task tier`，交件紀錄有 task 檢查判定（補 11-16 的條件 7，records/2026-11.md:1855）；
   - 然後 `node scripts/todo.js done init-5 --sha <Task 2 的 sha>`。
3. Task 3 的文字測試放在 `tests/onboard.test.js`，因為本組 owns 裡沒有 `tests/init-ci.test.js`；它自然的家是 init-ci。`skills/fankeel-init/SKILL.md` 改完是 14498 位元組，cap 14500（`tests/skill-size.test.js:27`），之後任何人加字都要先抬 cap。
4. Python 的 ruff、mypy：init-5 說「第一版要不要列成『找到設定、指令請填』由 design 定」，但本輪 design.md 沒有涵蓋。Task 2 只讀 package.json；Trovara 後端那兩條（`uv run --extra dev ruff check src`、`uv run --extra dev mypy src`）不會出現在草稿裡。
5. `scripts/suite.js` 歸 H 組。Task 2 的第二個測試會 spawn `scripts/suite.js --task-baseline`，斷言輸出有 `task-check baseline: 3 entries`、沒有 `task-check: no task tier`（`scripts/suite.js:497`、`:526`）。H 組保留這兩行原字（session 已確認）。
6. init-5 判決說落地時要把影片 O_zcc6Xl12g 記進 seen（`seen.js`）；也要補 11-16 records 的條件 7（`docs/90-agent/records/2026-11.md:1855`）。這兩件都不在本組 owns，留給 land。
