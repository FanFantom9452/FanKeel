map: 2099 markdown files, 5 planned, not built, 514 retired, 479 undeclared (HEAD d6e8a0107)
scanner: 這是 TODO 全表盤點，不是找程式碼，所以沒有跑 survey.js 的詞掃描；改成逐條讀 docs/90-agent/todo 的條目檔，並派 6 個 fankeel-reader（sonnet）各管一組 6 到 9 條去對照程式碼與 git log。

- do now：預答快照可被改 session 記錄；兩層 worktree 時 gate 找錯檔；週報 305px 標題被蓋住；英文設定封存頁橫向溢出；knip unused exports 未開

entries: 43 listed, 43 in TODO

結論：43 條全部讀過。五條可以在這個 session 直接做，三條要使用者裁定（見 gate 的追加問題），其餘 35 條是等外部事件或使用者條件，沒有一條 Watch 的戳記超過 60 天（最舊 2026-11-07），所以沒有「要不要保留」的問題。

## Ready
- guard-16 預答快照可被改 session 記錄 — lib/registry.js:821-832、875 讀回快照時沒有完整性檢查，與 preanswer-1 不重複 — do now
- land-16 實走一次 worktree land — 觸發條件（下一個 bounded 以上任務進 land）尚未被確認發生，reader 沒跑 git log — waiting on 下一個 bounded 以上任務進到 land
- phone-qr-1 iPhone 掃配對 QR — assets/station/mobile.js:1800-1830 已有 jsQR 備援，條目自己說要等 phone-qr-2 — waiting on phone-qr-2 在真 iPhone 驗過
- phone-qr-2 在真的 iPhone 上驗證配對 QR — 程式已進，session 只能跑單元測試、碰不到相機與 Safari 授權 — needs the user（這次沒有名額，留給下次巡檢）
- preanswer-1 預答不認 Back to Build 排首 — hooks/gate.js:190-196、289-301 仍成立，tests/gate-preanswer.test.js:77、110 沒涵蓋 — needs the user（迴圈上限未定）
- station-93 週報 305px 標題被蓋住 — assets/station/station.css:2012-2023，之後沒有 commit 動過，未渲染確認 — do now
- station-94 英文設定封存頁橫向溢出 — assets/station/settings-detail.js:752、764 的 v9-page 無對應 CSS，要跑 layout 探針找原因 — do now
- verify-8 schema 視圖：ERD 切換與 diff — 倉庫沒有 alembic，git log 無 alembic/versions 的 commit — waiting on 第一個動到 alembic/versions 的任務
- worktree-2 兩層 worktree 時 gate 找錯檔 — scripts/task.js:685-695 在 .claude/worktrees 內仍照開 fk worktree，沒有修 — do now

## Needs a decision
- away-8 退回 build 的 gate 無預答 — lib/registry.js:857-861 仍只切當前站之後的路線，測試未寫 — needs the user
- sessions-4 sessions --waits 等待報表 — scripts/sessions.js 沒有 waits，條目是刻意擱置 — waiting on 使用者要用時再開

## Blocked
- audit-1 Trovara 的 docs 搬到 preset — docs/99-archive/2026-09-27-todo-clear-design.md:8，等使用者換新機器；docs-move.js 已在 — waiting on 使用者新機器測試
- build-17 knip unused exports 未開 — npm view knip version 回 6.45.0，條目最後量的是 6.44.2，有新版可試；reader 沒跑 npx — do now（只重量 clearBadge 再蓋日期，仍追不到就維持關著）
- chartroom-1 chartroom 改動補回上游 — Chartroom 上游 HEAD 仍 77bef70，lib/chartroom 11-10 還在改 — waiting on 使用者判定 chartroom 好用且要獨立
- docs-1 流程圖由腳本生成並防漂移 — git log 沒有流程圖生成的跡象 — waiting on 使用者在另一個專案做出流程圖生成
- foreign-1 在別的專案跑一週，數崩壞 — F:/ymlab/RH 沒有 .fankeel — waiting on 在別的專案滿一週
- security-1 Security lens 交本地模型篩 — F:/ymlab/sec-test 最後 commit 2026-09-02，未重讀其文件 — waiting on 另一專案定出共用弱點清單
- test-19 整套：拆最長檔，再量並行數 — 現有 16 個 node.exe、多個 session 在跑 — waiting on 機器安靜（node.exe 個位數）

## Watch
- agent-2 Agent Teams 能不能進 fankeel — 三個條件未見成立，沒重查官方文件 — keep
- await-15 await 測試偶發紅 — tests/await.test.js:551 仍在，沒有新紅 — keep
- away-5 確認 auto mode 硬停實測 — 仍只有單元測試，沒有真實硬停 — keep
- away-6 外部事件叫醒、無人值守開工 — 五個前提未見成立 — keep
- design-2 design class 其餘是架構任務 — lib/stages.js:502-512 仍只有三個 class，無新前端任務 — keep
- entry-1 多目標交付要不要 compiler — git log 無 gemini/codex，未查 issue — keep
- entry-4 station 圖需要真瀏覽器驗證 — .fankeel/build 沒有新的標記答案 — keep
- explain-2 發版時做講解影片 — 無發版或展示需求 — keep
- flaky-1 reviewcheck 偶發失敗 — merge-suite.tap 的失敗不含它 — keep
- flaky-3 inject 髒檔測試偶發失敗 — 同上 tap 沒有它 — keep
- flaky-4 task-worktree 偶發失敗 — 同上 tap 沒有它 — keep
- flaky-5 serve 測試整套負載下偶發失敗 — task-20261110T150029/merge-suite.tap:25625 在 11-11 02:28 全套跑時紅了 serve.test.js:209（state 'starting'、url null）；觸發條件已成立 — needs the user
- flaky-6 station 加入測試偶發失敗 — tap 無命中 — keep
- model-3 brain 該用 opus 還是 sonnet — lib/stages.js:773 現況未變，A/B 未跑 — keep
- notify-3 通知做回來，不走第三方 — lib/notify*.js 不存在，也無第三方以外的送達路徑 — keep
- pane-18 monitor 與 workflow 清單 — hooks/pane.ts 沒有 background_tasks 或 tasks.list，未查引擎本體 — keep
- ponytail-1 Ponytail 5.3.2 比較與借鏡 — 候選 1、2 已落地，沒有再發 — keep
- render-2 本地模型篩渲染審查 — 無 sonnet 成本瓶頸或離線需求的證據 — keep
- stage-agents-10 allow 規則下 no verdict 再現 — git log 十月中以後沒有 no verdict；沒查安裝的 CC 版本 — keep
- survey-1 Unlisted language patterns — scripts/survey.js:96-133 仍十種語言 — keep
- survey-2 graphify 接為查詢工具 — 無專案大到 grep 加 read 不夠 — keep
- test-1 station-cli 測試偶爾逾時 — 最後記錄 10-21 後沒再紅 — keep
- test-8 並行測試撞 Windows 認可上限 — build 目錄無 VirtualAlloc 或 0xC0000409 — keep
- test-14 全套才紅的兩個測試 — tap 無命中 — keep
- tour-2 station 導覽之後做回來 — 使用者 11-02 刻意移出，無展示需求 — keep

planned, not built: 5 頁 design-intent（未逐頁展開，本任務與它們無關）
not found: none
unknown: 各 reader 沒查到的：.fankeel/sessions 登錄、安裝中的 Claude Code 版本、git log -S（D 組 Bash 被擋）、knip 6.45.0 實測、station 兩個版面問題的實際渲染
skipped: 沒有跑檔案掃描，所以沒有 skipped 計數；不讀的是 docs/99-archive 與 514 頁 retired
users: none — 這是 TODO 巡檢，沒有新增或改動角色
considerations: stops=none; away=n; neighbours=none
class: bounded — 巡檢逐條處理既有條目；結果是「五條 ready 條目修好或重量完」，每條都在既有流程內
route: unchanged（survey,plan,build,verify,land）

reads:
docs/90-agent/todo/worktree-2.md — 要做的修法兩擇一，先讀它與 scripts/task.js:640-700
docs/90-agent/todo/guard-16.md — 凍結快照處 lib/registry.js:821-875 與 hooks/guard.js
docs/90-agent/todo/station-93.md — 305px 標題，樣式在 assets/station/station.css:2012-2023
docs/90-agent/todo/station-94.md — 英文設定封存頁溢出，assets/station/settings-detail.js:752
docs/90-agent/todo/build-17.md — 只重量 knip 6.45.0 的 clearBadge

```json gate
{
  "plain": {
    "done": "我讀完 43 條 TODO，派 6 個 reader 逐條對照程式碼與 git log，並開了各 reader 引用的行來取信。",
    "result": "五條可以直接做（快照被改、兩層 worktree、週報 305px、英文設定溢出、knip 重量），三條要使用者裁定，其餘 35 條等外部條件，沒有過期的 Watch。",
    "decide": "是否進 Plan 把五條 do now 排進這次任務，以及三個要裁定的問題：退回 build 要不要預答、Back to Build 的迴圈上限、serve 偶發紅要不要追。",
    "risk": "station 兩個版面問題沒有實際渲染；knip 6.45.0 沒有實測；有一組 reader 的 git log 被擋，所以那組沒查是否已被別的 commit 修掉。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，把五條 do now 排進計畫？",
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "接受 bounded 分類與五條 do now，下一站排任務；下面三題的答案會一起帶進去。"},
        {"label": "Stay in Survey", "description": "對清單有異議（例如要把某條 keep 改成 do now）時留在這裡，我再改報告。"},
        {"label": "暫停", "description": "先不往下，報告留在原處，之後從 Survey 的 gate 接續。"}
      ],
      "multiSelect": false
    },
    {
      "header": "退回預答",
      "question": "退回 build 的 gate 無預答：「這站起每一站」要不要包含回頭會再進的站？",
      "options": [
        {"label": "包含 (Recommended)", "description": "awayAnswers 也替退回會再進的 build 預答，改 lib/registry.js:857-861 並補測試。"},
        {"label": "不包含", "description": "維持現狀，退回的站停下來等人；把這個決定寫進 docs/03-decisions/2026-11-05-away-entrance.md，並鎖一個測試。"},
        {"label": "先不決定", "description": "條目維持 needs the user，下次巡檢再問。"}
      ],
      "multiSelect": false
    },
    {
      "header": "退回迴圈",
      "question": "預答不認 Back to Build 排首：預答最多讓流程退回 build 幾次？",
      "options": [
        {"label": "最多 1 次 (Recommended)", "description": "hooks/gate.js:196 現在把 Back to Build 排首的 gate 當成非 gate；改成認它，但同一站最多預答退回一次，第二次停下，避免無人值守時無限迴圈。"},
        {"label": "最多 2 次", "description": "容許一次修了還是不過再退一次，代價是無人值守時多跑一輪 build 與 verify。"},
        {"label": "先不決定", "description": "條目維持 needs the user，下次巡檢再問。"}
      ],
      "multiSelect": false
    },
    {
      "header": "serve 偶發",
      "question": "serve 測試整套負載下偶發失敗的觸發條件已成立（11-11 02:28 全套紅了一次），要不要追？",
      "options": [
        {"label": "排進計畫去追 (Recommended)", "description": "多一個 build 任務：讀 merge-suite.tap:25625 的錯誤，找 serve.test.js:209 停在 starting 的原因。"},
        {"label": "只重蓋戳記", "description": "記下這次再現但不修，維持 Watch，下次整套再紅再說；不增加任務。"},
        {"label": "先不決定", "description": "條目維持 needs the user，下次巡檢再問。"}
      ],
      "multiSelect": false
    }
  ],
  "next": "TODO 全表盤點的 Survey 已完成，等使用者核可進 Plan 或暫停。"
}
```
