> fankeel map — 2244 markdown files, 5 planned, not built, 543 retired, 554 undeclared（snapshot of HEAD 08a68b12e）

> fankeel survey — 4075 files, matching: which task, orient, todo
> source: git
> skipped: 1 over the size cap, 1552 with no pattern for their extension

這次盤點走完了 TODO 的 50 筆開放條目，其中 10 筆可以在這個 session 直接做，另有使用者新加的一項併入範圍。我派了 5 個 fankeel-reader（sonnet），每個看一個分類，我再親自打開它們引用的程式行核對。

- do now：交棒後停點全走推薦；三頁補上本批新增的欄位；brief prefix 印到別組內容；station 看得到 Pane 完整資訊；cache 重寫倍數進 retro；v2 補陳舊程式碼偵測；ERD 只看改到的表缺相鄰表；record show 卡片路徑缺測試；手繪圖 19 對 18+4；gatereport、erd 缺 spy

加入範圍（使用者在盤點中途要求，不另開 TODO 條目）：以後 `/fankeel` 開場問「哪個任務」之前，先把 TODO 條目分組列在畫面上。現在 `lib/stages.js:160` 只要求「Run orient, show its output」，而 `scripts/orient.js:535` 的 Needs a decision 只印最新三筆、Blocked 與 Watch 只印時機不印條目，所以畫面上看不到完整分組。

entries: 50 listed, 50 in TODO

## Ready

- away-12 交棒後停點全走推薦 — 查 git f6e7078b9，只修了 inject.js 的佇列，盤點表與模擬 build→land 都還沒做 — do now
- docs-16 三頁補上本批新增的欄位 — grep `docs/90-agent/reference/drive.md` 的 handoverAt 為 0 筆，三處缺口都還在 — do now
- land-16 實走一次 worktree land — 讀條目，它要等下一個 bounded 以上的任務走到 land — waiting on 下一個 bounded 任務走到 land
- ledger-1 brief prefix 印到別組內容 — 讀 `scripts/ledger.js:489`，`prefix()` 讀 plan 但 context 取最新的 active task，疑似來源，沒有回歸測試 — do now（先重現）
- pane-20 station 看得到 Pane 完整資訊 — grep `assets/station/session-page.js` 沒有任何東西寫 `.fankeel/pane/<session>.json` — do now
- phone-qr-1 iPhone 掃配對 QR — 讀條目 2026-11-06 紀錄，jsQR 已落地（158e47ef6），只剩真 iPhone 驗證 — waiting on 使用者用真 iPhone 掃一次
- retro-1 cache 重寫倍數進 retro — grep `lib/usage.js` 沒有 REWRITE_AT，只加總 cache 寫入 — do now
- station-96 任務卡與鑽入沒在真瀏覽器看過 — 讀條目，要人在真瀏覽器按 Esc、拖曳 pele、看 412 寬的麵包屑 — waiting on 使用者在真瀏覽器看一次
- station-97 v2 補陳舊程式碼偵測 — `scripts/station.js:610` 只檢查 `/` 與 `/f/`，`:631` 的 `/v2` 沒有 — do now
- verify-9 ERD 只看改到的表缺相鄰表 — `lib/erd.js:92` 沒有匯出 `foreignKeys` — do now

## Needs a decision

- audit-6 render.json 補四類格 — 讀 `.fankeel/render.json`，沒有任務卡分頁與流程圖頁，ERD 頁沒有 light 與 412 — needs the user
- audit-7 bench --cap 迴圈缺測試 — `scripts/bench.js:149` 的迴圈沒有測試，只有純函式 `capStop` 有 — needs the user
- audit-8 record show 卡片路徑缺測試 — `scripts/record.js:752` 印「任務卡：」那行沒有測試 — do now
- audit-9 手繪圖 19 對 18+4 — 數 `<!-- flow:hand -->` 共 18 個（design.md 8、layout.md 1、pipeline.md 9），條目的數字要改 — do now
- audit-12 gatereport、erd 缺 spy — erd.test.js 與 gatereport.test.js 沒有 net spy，`tests/schema-redline.test.js:192` 有現成寫法 — do now

## Blocked

- audit-1 Trovara 的 docs 搬到 preset — Trovara 的 docs.json 仍是 phased — waiting on 使用者換新機器測試
- build-17 knip unused exports 未開 — package.json 沒有 knip，11-11 用 6.45.1 重跑仍失敗 — waiting on knip 認得 CJS namespace
- chartroom-1 chartroom 改動補回上游 — 上游 HEAD 仍是 77bef70 — waiting on 使用者決定拆出 chartroom
- design-16 三種設定並排畫同一張示意頁 — 規則已落地（889e6dc45），條目記 11-12 用量 91% — waiting on 每週用量重置
- foreign-1 在別的專案跑一週，數崩壞 — 專案 11-01 移到 RH，尚無完整一週 — waiting on RH 環境跑滿一週
- security-1 Security lens 交本地模型篩 — sec-test 最後 commit 仍是 2026-09-02 — waiting on AI CODING SECURITY 定案
- test-19 整套：拆最長檔，再量並行數 — 現在機器上有 13 個 node.exe — waiting on 機器閒置時重量

## Watch

- agent-2 Agent Teams 能不能進 fankeel — 官方文件狀態無法從 repo 查 — keep
- audit-10 serve.test 377-411 不穩 — 11-11 的 02c71c72d 後沒有新紅 — keep
- await-15 await 測試偶發紅 — 沒有新紅紀錄 — keep
- away-5 確認 auto mode 硬停實測 — 沒有實測紀錄 — keep
- away-6 外部事件叫醒、無人值守開工 — 五個前提都沒動 — keep
- entry-1 多目標交付要不要 compiler — 沒有第二個 host 的使用者 — keep
- entry-4 station 圖需要真瀏覽器驗證 — 第二步沒有紀錄 — keep
- explain-2 發版時做講解影片 — 沒有對外展示 — keep
- flaky-1 reviewcheck 偶發失敗 — 測試檔 11-07 後沒變 — keep
- flaky-3 inject 髒檔測試偶發失敗 — 測試檔 11-07 後沒變 — keep
- flaky-4 task-worktree 偶發失敗 — 只有 9b7ae79d5 行為修改 — keep
- flaky-5 serve 測試整套負載下偶發失敗 — 有兩個修正但沒有綁到這個症狀 — keep
- flaky-6 station 加入測試偶發失敗 — 測試檔 11-07 後沒變 — keep
- model-3 brain 該用 opus 還是 sonnet — 沒有對照數據 — keep
- notify-3 通知做回來，不走第三方 — 11-12 重新確認留 Watch — keep
- pane-18 monitor 與 workflow 清單 — 沒有對應 API — keep
- phone-qr-2 在真的 iPhone 上驗證配對 QR — 實體事件，repo 查不到 — keep
- ponytail-1 Ponytail 5.3.2 比較與借鏡 — 沒有事故 — keep
- quota-4 plan、audit 交站 agent 驗收 — 時機是 2026-11-18，還沒到 — keep
- render-2 本地模型篩渲染審查 — 沒有瓶頸 — keep
- stage-agents-10 allow 規則下 no verdict 再現 — 沒有重現紀錄 — keep
- station-95 UI 元件庫參考清單 — `docs/03-decisions/2026-11-12-station-react-v2.md` 已選 React+Vite+shadcn，事件已發生 — needs the user
- survey-1 Unlisted language patterns — 沒有第 11 種語言 — keep
- survey-2 graphify 接為查詢工具 — 專案仍可 grep — keep
- test-1 station-cli 測試偶爾逾時 — 11-07 後沒有修正也沒有新紅 — keep
- test-8 並行測試撞 Windows 認可上限 — 沒有新的錯誤碼 — keep
- test-14 全套才紅的兩個測試 — 修正已落地，沒有新紅 — keep
- tour-2 station 導覽之後做回來 — 11-12 決定留 Watch — keep

- `scripts/orient.js:535` — Needs a decision 只印最新三筆
- `lib/stages.js:160` — 開場規則只說顯示 orient 輸出
- `skills/fankeel/SKILL.md:370` — 開場問任務的完整規則

- modules: scripts/ledger.js — touched
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/scanners.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not touched — 只引用 orient 的命令
- modules: skills/fankeel-audit/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-design/SKILL.md — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-retro-all/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: agents/fankeel-implementer.md — not checked
- modules: agents/fankeel-mover.md — not checked
- modules: agents/fankeel-mutator.md — not checked
- modules: agents/fankeel-researcher.md — not checked
- modules: agents/fankeel-writer.md — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: lib/detail.js — not checked
- modules: lib/flows.js — not checked
- modules: lib/profile.js — not checked
- modules: lib/render.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/station.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/flows.js — not checked
- modules: scripts/land.js — not checked
- modules: scripts/task.js — not checked

planned, not built: docs/90-agent/plans/2026-11-03-patrol-a-worktree.md, docs/90-agent/plans/2026-11-03-patrol-index.md, docs/90-agent/reference/improvement-brief.md（另兩頁在 bench/ 範例裡）
not found: none
unknown: ledger-1 的病因未重現；可能有未合併的 fk/ 分支已修某些條目，沒查；整套 .tap 紀錄沒讀，所以 Watch 的偶發紅只憑 git log 判斷
skipped: 1552 個沒有宣告樣式的檔（多為 md 與 json，TODO 條目已由 reader 直接讀）與 1 個過大的檔，只報數量
users: 本次未檢查 docs 下的 users.md，盤點不改使用者地圖
considerations: stops=none; away=n; neighbours=none
class: patrol 固定路線 — 十項各自是既有流程的小改動，加上開場分組列表
route: unchanged

reads:
docs/90-agent/todo/ — 每個 do now 條目的完整內容
scripts/orient.js — 開場分組列表要改的 todo 區塊
lib/stages.js — 開場 INIT 規則
scripts/station.js — v2 的陳舊偵測
lib/erd.js — foreignKeys 匯出
scripts/ledger.js — prefix() 取錯 context 的疑點
scripts/record.js — show 的任務卡路徑

```json gate
{
  "plain": {
    "done": "我派 5 個 reader 走完 TODO 的 50 筆條目，並親自核對它們引用的程式行。",
    "result": "10 筆可以現在做，另外加上使用者要的開場分組列表；其餘 37 筆在等外部事件，3 筆要你決定。",
    "decide": "你要決定是否照這份清單進 plan，以及 render.json 補格、bench 測試、元件庫清單三件事怎麼處理。",
    "risk": "整套測試紀錄沒讀，所以偶發紅的判斷只靠 git log；ledger 的病因也還沒重現。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，照這份 10 項加開場分組列表進 plan 嗎？",
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "plan 會把 10 筆 do now 條目和開場分組列表寫成任務；等待中的 37 筆維持原狀，只重新蓋今天的日期。"},
        {"label": "Stay in Survey", "description": "留在盤點，改哪些條目算 do now，或補查 fk/ 分支與整套測試紀錄。"},
        {"label": "暫停", "description": "先停在這裡，報告留著，之後從 Go to Plan 接著做。"}
      ]
    },
    {
      "header": "render格",
      "question": "render.json 補四類格（任務卡分頁、流程圖、ERD 的 light 與 412）要怎麼處理？",
      "options": [
        {"label": "四類都補並重拍 (Recommended)", "description": "四類格都加進 render.json，由 render reviewer 重拍，拿到 ship 才結案。"},
        {"label": "只補 ERD 兩格", "description": "只加 ERD 的 light 與 412；任務卡與流程圖可能已被 f-board 頁涵蓋。"},
        {"label": "不補，條目關掉", "description": "verify 用別的方式檢查這些畫面，條目直接移除。"}
      ]
    },
    {
      "header": "bench 測試",
      "question": "bench --cap 的上限迴圈沒有測試，要怎麼補？",
      "options": [
        {"label": "抽到 lib 再測 (Recommended)", "description": "把 scripts/bench.js 的迴圈判斷抽進 lib，寫單元測試，不需要假的 claude。"},
        {"label": "用假 claude 測", "description": "保留原結構，用替身 claude 執行檔帶 --cap 跑整段。"},
        {"label": "接受現狀", "description": "capStop 已有測試，迴圈本身不補，條目關掉。"}
      ]
    },
    {
      "header": "元件庫清單",
      "question": "UI 元件庫參考清單的事件已發生（station v2 選了 React+Vite+shadcn），這筆要怎麼處理？",
      "options": [
        {"label": "關掉條目 (Recommended)", "description": "決策文件已記下選型，清單的任務完成，條目移除。"},
        {"label": "留作 v2 參考", "description": "v2 後續階段可能還用得到 Sonner、Vaul、cmdk 等，條目留在 Watch 並重新蓋日期。"}
      ]
    }
  ],
  "next": "盤點完成：10 項加開場分組列表待進 plan，另有 render 補格、bench 測試、元件庫清單三題待答。"
}
```
