# Survey：TODO 全表盤點（2026-11-11）

fankeel map — F:\ymlab\fankeel\.fankeel\map.md
  2141 markdown files, 5 planned, not built, 518 retired, 510 undeclared

fankeel survey — 3940 files, everything declared
source: git
skipped: 1 over the size cap, 1535 with no pattern for their extension

結論：41 條 open 全部逐條查過，其中 3 條本輪可直接做，3 條要使用者決定，其餘是等條件或續放 Watch。因為沒有任何 Watch 的 stamp 超過 60 天（最舊 2026-11-07），所以這次不問 Watch 要不要留。

- do now：英文設定封存頁橫向溢出；build 階段以最快速度平行處理；knip unused exports 未開

entries: 41 listed, 41 in TODO

## Ready

- station-94 英文設定封存頁橫向溢出 — 讀 assets/station/settings-page.css 的 git log：2026-11-10 之後只有 de6b97ac1（help tip），沒碰 v9-page 溢出，所以仍成立；do now（用 render.js --layout 找撐寬的區塊並補回歸測試）。
- speed-6 build 階段以最快速度平行處理 — 查 docs/90-agent/judgements：只有 2026-10-18-plan-parallelism.md 簡報與 2026-11-09-parallel-session-contention.md，仍沒有實測報告；do now（量近期 task 的組數與牆鐘，寫報告）。
- away-9 離開後自動工作流不被誤攔截 — 讀條目：要判官走近 200 個 session，用量大，而 quota-4 顯示使用者正在意額度；needs the user（現在做或降為 Watch）。
- land-16 實走一次 worktree land — 查 .fankeel/worktrees 有 8846548c 等四個殘留目錄，git log 有 ab09201f1 等 merge，但條目要的是「照文件順序逐步記錄」，沒有這份紀錄；waiting on 本任務若開 worktree 時的 land。
- phone-qr-1 iPhone 掃配對 QR — 程式已在 158e47ef6、57f1da3cd 落地，條目自己寫「phone-qr-2 做完前不關」；waiting on 真 iPhone 驗證（phone-qr-2）。
- phone-qr-2 在真的 iPhone 上驗證配對 QR — 需要實機與使用者的手，session 無法代做；needs the user。
- verify-8 schema 視圖：ERD 切換與 diff — timing 是第一個動 alembic/versions 的任務；git log 自 11-09 起碰 alembic 的檔數為 0；waiting on 第一個動 alembic/versions 的任務。

## Needs a decision

- sessions-4 sessions --waits 等待報表 — 讀條目：算法已寫好，擱置理由是非 .md 變動要升版並重跑測試，這理由仍成立；needs the user（續擱、現在做或關閉）。

## Blocked

- audit-1 Trovara 的 docs 搬到 preset — after: 新機器測試，沒有新機器的證據，docs-move.js 自 499df36f 後未改；waiting on 使用者換新機器。
- build-17 knip unused exports 未開 — npm view knip version 現為 6.45.1，條目最後只量過 6.45.0；我用 npx 重量被權限分類器拒絕，沒量到；do now（plan 階段用 6.45.1 重跑 --trace-export clearBadge，仍 no imports found 就重蓋日期）。
- chartroom-1 chartroom 改動補回上游 — F:/ymlab/Latex/production/Chartroom 的 HEAD 仍是 77bef70，與條目所寫相同，使用者 11-09 決定不動外部 repo；waiting on fankeel 這份用順後獨立拉出。
- docs-1 流程圖由腳本生成並防漂移 — 條目靠使用者在另一個專案先做出流程圖，目前沒有可見的產出；waiting on 使用者的另一個專案。
- foreign-1 在別的專案跑一週，數崩壞 — F:/ymlab/RH 存在，但是否已裝好 Lumos X、Remote X 與同步 NAS 資料我沒查；waiting on RH 專案跑滿一週。
- security-1 Security lens 交本地模型篩 — F:/ymlab/sec-test 最後一次 commit 是 2026-09-02（9bc8d8e），與 10-16 的盤點相同，沒有定案清單；waiting on AI CODING SECURITY 定案。
- test-19 整套：拆最長檔，再量並行數 — 條件要 node.exe 個位數，tasklist 現有 12 個（含本 session）；waiting on 機器閒下來。

## Watch

- agent-2 Agent Teams 能不能進 fankeel — 事件未發生（stamp 11-09，離 60 天很遠）；keep。
- await-15 await 測試偶發紅 — 無新紅燈紀錄；keep。
- away-5 確認 auto mode 硬停實測 — 使用者 11-08 已定降為 Watch；keep。
- away-6 外部事件叫醒、無人值守開工 — 五個前提未成立；keep。
- design-2 design class 其餘是架構任務 — 下一個前端任務尚未出現；keep。
- entry-1 多目標交付要不要 compiler — 沒有第二個 host 的使用者；keep。
- entry-4 station 圖需要真瀏覽器驗證 — 沒有真 gate 上標記 node 的紀錄；keep。
- explain-2 發版時做講解影片 — 沒有展示需求；keep。
- flaky-1 reviewcheck 偶發失敗 — 沒查近期全套 TAP；keep。
- flaky-3 inject 髒檔測試偶發失敗 — 同上；keep。
- flaky-4 task-worktree 偶發失敗 — 同上；keep。
- flaky-5 serve 測試整套負載下偶發失敗 — 同上；keep。
- flaky-6 station 加入測試偶發失敗 — 同上；keep。
- model-3 brain 該用 opus 還是 sonnet — 尚無來回次數偏高的訊號；keep。
- notify-3 通知做回來，不走第三方 — 使用者未提出需求；keep。
- pane-18 monitor 與 workflow 清單 — grep hooks/pane.ts 沒有 tasks.list 或 background_tasks，引擎 API 仍未出現；keep。
- ponytail-1 Ponytail 5.3.2 比較與借鏡 — 沒有 reviewer 回報或解除安裝事故；keep。
- quota-4 plan、audit 交站 agent 驗收 — 日期門檻 2026-11-18 未到，今天剛蓋 stamp；keep。
- render-2 本地模型篩渲染審查 — sonnet 花費未成瓶頸；keep。
- stage-agents-10 allow 規則下 no verdict 再現 — 沒有新的 no verdict 紀錄；keep。
- survey-1 Unlisted language patterns — 本輪掃描 skipped 的 1535 個無 pattern 檔未涉及需要的第十一種語言；keep。
- survey-2 graphify 接為查詢工具 — 沒有大到 grep 找不到關係的專案；keep。
- test-1 station-cli 測試偶爾逾時 — 沒有新失敗；keep。
- test-8 並行測試撞 Windows 認可上限 — 沒有 VirtualAlloc failed 新紀錄；keep。
- test-14 全套才紅的兩個測試 — 沒有再紅；keep。
- tour-2 station 導覽之後做回來 — 使用者未提出對外展示；keep。

planned, not built: 5 頁 design-intent（map 計數，本輪未逐頁展開，與 TODO 條目無關）
not found: 無（本輪是 TODO 盤點，不是詞彙掃描）
unknown: 各 flaky 與 test 類 Watch 沒有逐條比對近期全套 TAP；foreign-1 的 RH 專案準備狀況未查；knip 6.45.1 未重量（npx 被權限分類器拒絕）
skipped: 1535 個無 pattern 檔是 .md 與資源檔，不影響 TODO 盤點，只報數；1 個超過大小上限，只報數
users: docs/02-architecture/users.md（本輪未改）
considerations: stops=none; away=n; neighbours=none
class: bounded — 這輪的結果是「每條 TODO 都有處置，可做的做完」，路線已是 survey,plan,build,verify,land
route: unchanged

reads:
docs/90-agent/todo/station-94.md — do now 條目的範圍與完成條件
docs/90-agent/todo/speed-6.md — 實測報告的範圍
docs/90-agent/todo/build-17.md — knip 重量的指令與判斷標準
docs/90-agent/todo/land-16.md — 若本任務開 worktree，照此記錄
assets/station/settings-page.css — 溢出的修正位置

```json gate
{
  "plain": {
    "done": "把 41 條 open 的 TODO 逐條查過，每條都寫了查了什麼與處置。",
    "result": "3 條本輪可直接做（英文設定封存頁溢出、build 平行度實測、knip 重量），3 條要你決定，其餘等條件或續放 Watch。",
    "decide": "要不要進 plan 做那 3 條，以及下面三題各自怎麼處置。",
    "risk": "各 flaky 測試沒比對近期全套 TAP，knip 6.45.1 因權限被拒沒量到，「在別的專案跑一週」那條的 RH 專案準備狀況沒查。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，是否接受這份盤點並進入 plan？",
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "接受 bounded 類別與上面 41 條的處置，plan 排入三條 do now：英文設定封存頁溢出、build 平行度實測、knip 用 6.45.1 重量；其他條目維持原狀。"},
        {"label": "Stay in Survey", "description": "盤點有誤就留在這裡，我會依你指出的條目重查再重寫報告。"},
        {"label": "暫停", "description": "先停在這裡，什麼都不動；之後可從 survey 報告接著走。"}
      ]
    },
    {
      "header": "離開後攔截",
      "question": "離開後自動工作流不被誤攔截（要判官掃近 200 個 session），現在做嗎？",
      "options": [
        {"label": "降為 Watch (Recommended)", "description": "因為你正在意額度燒得快，這個分析量大；改成 Watch，等額度驗收（11-18）之後再看，條目內容不變。"},
        {"label": "排入本輪 plan", "description": "plan 多一項判官分析，花費會明顯增加，但可一次把攔截清單做出來。"},
        {"label": "維持 Ready", "description": "不動它，下一次盤點再問。"}
      ]
    },
    {
      "header": "等待報表",
      "question": "sessions --waits 等待報表目前擱置，怎麼處置？",
      "options": [
        {"label": "續擱 (Recommended)", "description": "擱置理由（非 .md 變動要升版、重跑測試）仍成立，維持 decision 狀態，下次盤點再看。"},
        {"label": "排入本輪 plan", "description": "照條目寫好的四步算法做，會多一次升版與全套測試。"},
        {"label": "關閉", "description": "不做了，用 todo.js done 結案並寫明理由。"}
      ]
    },
    {
      "header": "iPhone 驗證",
      "question": "在真的 iPhone 上驗證配對 QR，要怎麼安排？",
      "options": [
        {"label": "維持 Ready (Recommended)", "description": "這件事只有你拿著 iPhone 掃才算數，我無法代做；你有空時掃一次，我再回頭關掉兩條配對 QR 條目。"},
        {"label": "降為 Watch", "description": "短期不會驗，改成 Watch，事件是你拿到 iPhone 可驗時。"}
      ]
    }
  ],
  "next": "盤點完成，等你決定是否進 plan 做三條 do now（英文設定封存頁溢出、build 平行度實測、knip 重量）"
}
```
