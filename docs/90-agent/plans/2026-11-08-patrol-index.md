---
status: design-intent
last_verified: 2026-11-08
---

# TODO 全表盤點 11-08 — plan 索引

**Spec:** [../records/task-20261107T175528/survey.md](../records/task-20261107T175528/survey.md)

Survey 判定 13 條 Ready 這輪做（使用者在場，要動手的步驟在 build 當場做），外加 survey 留下的 knip 6.44.2 重量。照 fankeel-plan 的拆組規則依檔案切成九組，各組是一份一般 plan，`ledger.js --plan <組檔>` 原樣可用。每組只改自己 files 欄列的檔；需要動到別組的檔，就寫成依賴，不是共改。

| group | plan file | spec sections | files | interface it exposes | depends on |
|---|---|---|---|---|---|
| A 桌面站骨架屏 | [2026-11-08-patrol-a-skeleton.md](2026-11-08-patrol-a-skeleton.md) | Ready：桌面站載入補骨架屏 | `assets/station/session-body.js`、`assets/station/session-talk.js`、`assets/station/session-talk.css`、`assets/station/station.js`、`assets/station/i18n.js`、桌面站樣式表（非 `mobile.css`）及新測試檔；只讀 `assets/station/mobile.css` 的 skeleton 規則 | 載入態輸出的 skeleton class 名稱（由本組定，寫在本組 plan 的 Interfaces）；`i18n.js` 新增的 key 只由本組加 | B（只讀 `mobile.css`，等 B 改完間距再讀） |
| B 手機頁：間距、主按鈕、轉發 gate 頁 | [2026-11-08-patrol-b-mobile.md](2026-11-08-patrol-b-mobile.md) | Ready：手機間距刪非 4 倍數值、手機主按鈕與數字脈絡檢查、station 轉發 gate 頁 | `assets/station/mobile.css`、`assets/station/mobile.js`、`scripts/station.js`（新路由與 `remote.policy`）、它們的 `lib/` 輔助檔及新測試檔 | 新路由：已配對裝置 GET `/<route>/<session>/<path under .fankeel/build>` 回 HTML 與樣式表 200，未配對 403；手機把 `http://127.0.0.1:<port>/…/.fankeel/build/…` 連結改寫成該路由 | none |
| C gate 版面重新設計 | [2026-11-08-patrol-c-gate.md](2026-11-08-patrol-c-gate.md) | Ready：所有 gate 的排版要重新調整 | `assets/station/gate-frame.css`、`assets/station/gate-frame.js`、`assets/station/gate-tab.js`、gate 規則文字所在的 `lib/stages.js` 段落、`lib/handoff.js` 的 `gateProblem`、`docs/02-architecture/pipeline.md` 的 gate 段落及新測試檔 | gate-check 仍通過；AskUserQuestion 形狀與 station gate 頁共用的層次規則寫成一份文件，並在 `docs/README.md` 加索引列 | none（`gate-frame.js` 有自己的字串表，不需 `i18n.js`） |
| D board 好用 | [2026-11-08-patrol-d-board.md](2026-11-08-patrol-d-board.md) | Ready：.board 很難用，要調整 | `assets/station/board-edit.js`、`assets/station/board-edit.css`、`assets/station/diagram.js`、`assets/station/diagram.css`、`scripts/board.js` 與其 `lib/` 檔及新測試檔 | `board.js check` 對樣本 `.fankeel/build/task-20261105T235415/design-flow.board` 結束碼 0、無 label 重疊警告 | none |
| E CLI 2.1.319 花費 | [2026-11-08-patrol-e-spend.md](2026-11-08-patrol-e-spend.md) | Ready：CLI 2.1.319 花費顯示 $0 | station 花費讀取的 `lib/` 檔、記 usage 的 hook（不含 `hooks/gate.js`）、registry 欄位寫入處及新測試檔 | registry entry 多一個 usage 欄位（名稱與形狀由本組定），station 沒有 transcript 時用它計價 | none |
| F 拆最長測試檔 | [2026-11-08-patrol-f-split.md](2026-11-08-patrol-f-split.md) | Ready：整套：拆最長檔，再量並行數 | `tests/bench-projects.test.js` 拆成多檔、`scripts/suite.js`（如需） | 拆出的檔名；整套牆鐘與最長檔秒數寫回條目 | none |
| G 整套裡紅的三個 station 測試 | [2026-11-08-patrol-g-station-tests.md](2026-11-08-patrol-g-station-tests.md) | Ready：整套裡三個 station 測試會紅 | `tests/station-focus-page.test.js`、`tests/station-focus-route.test.js`、`tests/station-serve-docs-settings.test.js` | 只改測試：病根是 `scripts/station.js:331` 的 `serve()` 預設用 `process.cwd()` 掃整個 repo，改成測試切到 fixture 目錄 | none |
| H 主 skill 瘦身設計 | [2026-11-08-patrol-h-skill-design.md](2026-11-08-patrol-h-skill-design.md) | Ready：主 skill 瘦身詳細設計 | 新設計文件（design bucket）一份；不改 `skills/fankeel/SKILL.md` | 設計文件路徑；judgement 每條規則一行「搬／留」 | none |
| I 實測與重量 | [2026-11-08-patrol-i-probes.md](2026-11-08-patrol-i-probes.md) | Ready：確認 auto mode 硬停實測、iPhone 掃配對 QR、在真的 iPhone 上驗證配對 QR；survey 的 knip 6.44.2 重量 | records 目錄下的新紀錄、`docs/90-agent/todo/build-17.md` 本文 | 紀錄路徑；iPhone 兩條是 `user` 任務 | B（iPhone 掃 QR 要等手機頁改完） |

build order: B、C、D、E、F、G 先並行；A 等 B（讀 `mobile.css`）；H 等 C（讀 `lib/stages.js`）；I 的程式外步驟可先跑，iPhone 的 `user` 任務等 B（讀 `mobile.js`），放在 I 的最後。H 的設計檔放 plan bucket（`docs/90-agent/plans/2026-11-08-skill-slim-detail-design.md`，`docs.json` 沒有 design bucket），它的 `docs/README.md` 索引列在 land 補。

沒排進來的：實走一次 worktree land（要等下一個 worktree bounded 任務的 land）；Windows 殘留的 `fankeel-eval-*` 暫存目錄 survey 沒查，不在本輪。
