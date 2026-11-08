# Survey：TODO 全表盤點

map: 1870 markdown files, 5 planned, not built, 484 retired, 350 undeclared（map 生成於 ccc8b71d5，落後 HEAD 一個 docs commit，不影響本次）
scanner: `survey.js todo` — 3857 files, source: git, skipped: 1 over the size cap、1629 no pattern for their extension（皆為非程式檔或超大檔，只回報數量，未派 reader）

entries: 44 listed, 44 in TODO

查證方式：44 條逐條讀了 `docs/90-agent/todo/<id>.md` 的標頭與最後的有日期紀錄；另以指令親自對照了 station-82、commit-6、brief-10、station-81、land.js 與 uninstall.js。其餘條目的「現況」取自條目自己最後一筆日期紀錄，沒有重跑測試或重查上游。Watch 條目的 stamp 最早為 2026-09-26，距今未滿 60 天，所以沒有過期的 Watch，閘門不需要 keep/drop 問題。

## Ready
- station-82 — 查 `.fankeel/.gitignore` 沒有 `cards/`，`git status` 仍列 `?? .fankeel/cards/` — do now（這也是「無主」的 `.fankeel/cards/` 的來歷）
- commit-6 — `scripts/land.js:62` 只在 merge 寫 `Fankeel-Task:`，`scripts/commit.js` 一般 commit 無此行 — do now
- brief-10 — `tests/brief.test.js:420` 仍以 `text.length` 比 `BRIEF_MAX`，與其他條用 `sizeAtReference` 不一致 — do now
- station-81 — `docs/90-agent/reference/station.md:1525-1527` 已寫 `GET /station/page/…`、`gate.page` 與 `lib/gatepage.js`；只剩 `hookusage.js` 在 2.1.319 的實測 — do now（縮小為實測那一項）
- test-21 — 讀條目：`mobile.js` 細節按鈕仍無 click 測試 — do now
- verify-7 — 讀條目與 `skills/fankeel-verify/SKILL.md:292-293`：變異者仍在共用樹 — do now
- record-4 — 搬移手冊只是文件，`docs/90-agent/reference/registry.md` 無此節 — do now
- record-3 — `scripts/migrate.js` 不存在；要新寫腳本，範圍大 — needs the user
- ask-1 — 判決要即時顯示在 station，條目自己分兩步，涉及 station 設計 — needs the user
- land-16 — 要等下一個 bounded 以上任務進 land — waiting on 下一個 bounded 任務的 land
- phone-qr-1 — 程式碼已於 158e47ef6、57f1da3cd 落地，關閉繫於 phone-qr-2 — waiting on phone-qr-2
- phone-qr-2 — 需要真的 iPhone 掃碼 — needs the user
- test-19 — 條目記三次量測都被機器上其他 node 行程干擾，需無其他 session 的機器 — waiting on 空閒機器重量

## Blocked
- audit-1 — `on` 新機器的 Trovara；`scripts/docs-move.js` 仍在 — waiting on 新機器上的 Trovara
- build-17 — 條目載 knip 6.44.2（11-08 重跑）仍不認 CJS namespace — waiting on knip 新版
- chartroom-1 — 上游 `F:/ymlab/Latex` 的 chartroom 補回，條目 11-08 才記 — waiting on 上游補回
- docs-1 — 使用者 10-05 決定先等另一個專案做出流程圖 — waiting on 該專案
- foreign-1 — 11-01 改為 RH 專案跑一週，要先 clone 設環境 — waiting on RH 設好
- security-1 — sec-test 專案 09-02 後無更新 — waiting on AI CODING SECURITY 定案
- spend-6 — 11-03 量測 28%→18%→15% 分母不同，維持 blocked — waiting on 下一次一週後重量

## Watch（全部 keep）
- altitude-1 — 需 10 個任務觀察 — keep
- away-5 — 11-08 使用者降為 Watch，等真實 auto mode 遇到硬停 — keep
- await-15 — 全套再紅才動 — keep
- design-2 — 等下一個前端 architectural 任務 — keep
- entry-1 — 等第二個 host 的使用者 — keep
- entry-4 — 等有人在真 gate 標記 node — keep
- explain-2 — 先放 Watch，發版時再看 — keep
- flaky-1 — 整套才紅一次，單跑與連跑三次皆綠 — keep
- flaky-3 — inject 髒檔測試整套才紅一次，未再現 — keep
- flaky-4 — task-worktree 測試整套才紅一次，未再現 — keep
- flaky-5 — serve 測試整套負載下紅過三次，單跑 13/13 綠 — keep
- flaky-6 — station-serve 測試 10-22 紅一次，單檔連跑 8 次綠 — keep
- model-3 — 10-05 使用者裁定放 Watch — keep
- notify-3 — 等不靠第三方的送法 — keep
- pane-18 — 等引擎開背景清單 API — keep
- ponytail-1 — 10-25 盤點，候選留 Watch — keep
- render-2 — 等 sonnet 花費成瓶頸或離線 — keep
- stage-agents-10 — 等 CC 2.1.316 重跑；no verdict 再現才動 — keep
- survey-1 — 等第十一種語言 — keep
- survey-2 — 等程式碼大到 grep 不夠 — keep
- test-1 — station-cli 測試整套偶逾時，未再現 — keep
- test-8 — 三項無 stderr 的失敗未證實，單跑未再失敗 — keep
- test-14 — 只在整套負載下紅過一次 — keep
- tour-2 — 等使用者要對外展示 station — keep

## do now / needs the user / waiting on
do now: station-82, commit-6, brief-10, station-81, test-21, verify-7, record-4
needs the user: record-3, ask-1, phone-qr-2
waiting on: land-16, phone-qr-1, test-19, audit-1, build-17, chartroom-1, docs-1, foreign-1, security-1, spend-6

planned, not built: 5 頁 design-intent（map 已列，與本任務無關）
not found: 無（`todo` 有匹配）
unknown: init 變更的處置方式（見閘門）；docs/README.md 那 4 列誰的、要不要一起提交
skipped: 1629 個無 pattern 檔與 1 個超大檔，皆非程式檔，只回報數量
users: none — 專案無 front end 的使用者地圖需求（此為盤點任務）
considerations: stops=none; away=n; neighbours=none
class: bounded — 條目都是既有流程內的小修與文件，沒有新子系統或介面變更
route: unchanged

reads:
docs/90-agent/todo/station-82.md — do now 第一項，要加 `.fankeel/.gitignore` 一行
docs/90-agent/todo/commit-6.md — commit trailer 缺口
docs/90-agent/todo/brief-10.md — 測試改用 sizeAtReference
docs/90-agent/todo/station-81.md — 只剩 hookusage 實測
docs/90-agent/todo/test-21.md — 補 click 測試
docs/90-agent/todo/verify-7.md — 變異者改用 worktree
docs/90-agent/todo/record-4.md — 搬移手冊

```json gate
{
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，fankeel-init 留在工作樹的未提交變更要怎麼處理？",
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "init 的變更先單獨一個 chore commit，再把 7 條 do now 排進 plan；別人加的 README 4 列與無主路徑不碰。"
        },
        {
          "label": "Stay in Survey",
          "description": "init 變更的範圍要改（如 README 4 列併入、或拆兩個 commit），說明後我重寫處置再問。"
        },
        {
          "label": "進 Plan，init 變更先不提交",
          "description": "照樣進 plan，init 變更留在工作樹；build 的 diff 會混著這些檔，land 時要排除。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，什麼都不提交；工作樹維持現狀，之後再 /fankeel 繼續。"
        }
      ]
    }
  ],
  "next": "等使用者決定 init 未提交變更的處置，再進 plan 排 7 條 do now"
}
```
