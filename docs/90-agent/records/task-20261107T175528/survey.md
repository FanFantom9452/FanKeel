# Survey：TODO 全表盤點 11-08

> fankeel map — 1810 markdown files, 5 planned, not built, 466 retired, 325 undeclared（HEAD 7bc46d4dc）
> fankeel survey — 3775 files, everything declared；skipped: 1 over the size cap, 1620 with no pattern for their extension

結論：42 條全部查過。上一輪（11-07）剛清完九組，這輪沒有新事件讓 Blocked 或 Watch 解鎖，只有 knip 出了新版 6.44.2，但我的 `npx knip@6.44.2` 被權限分類器擋下，所以沒量到，留給 plan 在 build 裡重量。

entries: 42 listed, 42 in TODO

## Ready（14）
- away-5 確認 auto mode 硬停實測 — 讀 todo 本文，records/task-20261104T200130 尚未開；do now（先找紀錄，找不到再實跑）
- design-10 桌面站載入補骨架屏 — 本文列出 session-body.js:414 等位置，上輪新開、未動；do now
- design-11 手機間距刪非 4 倍數值 — 讀本文，mobile.css 未動；do now
- design-12 手機主按鈕與數字脈絡檢查 — 讀本文，mobile.js 未動；do now（數 `.cta` 可讀碼，趨勢要在手機看）
- gate-25 所有 gate 的排版要重新調整 — 讀本文，完成標準是使用者看過新版面；do now（使用者在場，一起做）
- land-16 實走一次 worktree land — 需要下一個 bounded 任務 land 時走；waiting on 下一個 worktree bounded 的 land
- phone-html-2 station 轉發 gate 頁 — 讀本文，scripts/station.js 路由未做；do now
- phone-qr-1 iPhone 掃配對 QR — 程式已在 158e47ef6、57f1da3cd 落地，只差真機；do now（使用者在場，一起做）
- phone-qr-2 在真的 iPhone 上驗證配對 QR — 需要使用者的 iPhone；do now（使用者在場，一起做）
- skills-8 主 skill 瘦身詳細設計 — 讀本文，上輪才開；do now（architectural，走 design 產出設計文件）
- station-75 .board 很難用 — 完成標準是使用者重畫樣本覺得好用；do now（使用者在場，一起做）
- station-77 CLI 2.1.319 花費顯示 $0 — `claude --version` 仍是 2.1.319，上輪使用者延後實機確認；do now（使用者在場，一起做）
- test-19 整套：拆最長檔 — tests/bench-projects.test.js 仍在，上輪量過並行數無收穫，剩拆檔；do now（只拆 bench-projects）
- test-20 整套裡三個 station 測試會紅 — 上輪 docs-health 那條在 land 整套仍紅，tests/station-serve-docs-settings.test.js 仍在；do now

## Blocked（6）
- audit-1 Trovara 的 docs 搬到 preset — after 條件是換到新機器，查無新機器訊息；waiting on 使用者換新機器
- build-17 knip unused exports 未開 — `npm view knip version` 為 6.44.2（上次量的是 6.44.1）；`--trace-export` 因權限被擋未量；waiting on knip 認得 CJS namespace，plan 先重量
- docs-1 流程圖由腳本生成並防漂移 — 另一個專案的流程圖無新紀錄；waiting on 使用者在另一專案做出來
- foreign-1 在別的專案跑一週 — RH 環境未備妥的紀錄無更新；waiting on RH 跑滿一週
- security-1 Security lens 交本地模型篩 — 條件是另一專案定案，無新資料；waiting on AI CODING SECURITY 定案
- spend-6 主對話 1h cache write 佔 29% — `on: 11-10`，今天 11-08 還沒到；waiting on 11-10

## Watch（22，無一條滿 60 天）
- await-15 await 測試偶發紅 — 沒有新紅燈紀錄；keep
- design-2 design class 其餘是架構任務 — 沒有新前端任務；keep
- entry-1 多目標交付要不要 compiler — 沒有第二個 host 的使用者；keep
- entry-4 station 圖需要真瀏覽器驗證 — 沒有真 gate 標記；keep
- explain-2 發版時做講解影片 — 沒有需求；keep
- flaky-1 reviewcheck 偶發失敗 — 整套沒再紅過此檔；keep
- flaky-3 inject 髒檔測試偶發失敗 — 同上；keep
- flaky-4 task-worktree 偶發失敗 — 同上；keep
- flaky-5 serve 測試整套負載下偶發失敗 — 同上；keep
- flaky-6 station 加入測試偶發失敗 — 同上；keep
- model-3 brain 該用 opus 還是 sonnet — 沒有偏高訊號；keep
- notify-3 通知做回來 — 沒有使用者要求；keep
- pane-18 monitor 與工作清單 — 引擎 API 未出現；keep
- ponytail-1 Ponytail 5.3.2 比較與借鏡 — 沒有事故；keep
- render-2 本地模型篩渲染審查 — 沒有花費瓶頸；keep
- stage-agents-10 allow 規則下 no verdict 再現 — 沒有再現；keep
- survey-1 Unlisted language patterns — 沒有第十一種語言；keep
- survey-2 graphify 接為查詢工具 — 沒有大專案；keep
- test-1 station-cli 測試偶爾逾時 — 沒有新紅燈；keep
- test-8 並行測試撞 Windows 認可上限 — 沒再見三種錯誤碼；keep
- test-14 全套才紅的兩個測試 — 沒再紅；keep
- tour-2 station 導覽之後做回來 — 使用者沒提對外展示；keep

planned, not built: 5 頁 design-intent（map 所列），與本任務無關
not found: 無（本輪是盤點，未用新名詞）
unknown: knip 6.44.2 是否認得 CJS namespace（未量）；Windows 殘留的 `fankeel-eval-*` 暫存目錄上輪也沒查
skipped: 1620 個無 pattern 的檔多為文件與資產，數字照報不開；1 個過大檔不開
users: none — 這輪只動 TODO 與已有的 station 頁，未新增畫面角色
considerations: stops=none; away=n; neighbours=none
class: bounded — 逐條動既有流程，沒有新子系統（skills-8 另走 architectural 設計）
route: unchanged

do now：away-5、design-10、design-11、design-12、phone-html-2、skills-8、test-19、test-20，加上使用者說「我人在 可以做」後從 needs the user 轉成的 gate-25、station-75、station-77、phone-qr-1、phone-qr-2（需要使用者動手的步驟在 build 當場請他做）。
needs the user：無。
waiting on：land-16、audit-1、build-17、docs-1、foreign-1、security-1、spend-6。

reads:
docs/90-agent/todo/skills-8.md — 唯一的 architectural 條目，要先讀 judgement
docs/90-agent/reference/ui-guide.md — design-10／11／12 的守則來源
tests/station-serve-docs-settings.test.js:64 — test-20 仍紅的那一條
tests/bench-projects.test.js — test-19 要拆的最長檔
scripts/station.js — phone-html-2 的路由與 remote.policy

```json gate
{
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點 11-08，十三條 do now 進 plan？",
      "options": [
        {"label": "Go to Plan (Recommended)", "description": "接受 bounded 分類與 route 不變；plan 排入 Ready 全部十四條中除了「實走一次 worktree land」以外的十三條，含需要你動手的 gate 排版、board 可用性、iPhone 掃 QR 與花費 $0，你在場時當場做。同時重量 knip 6.44.2。"},
        {"label": "Stay in Survey", "description": "對 do now 名單有異議，例如不要做主 skill 瘦身設計或手機頁轉發，改完名單再回 plan。"},
        {"label": "暫停", "description": "先不往下走，任務保留在 survey 階段，之後再接。"}
      ]
    }
  ],
  "next": "盤點完成，42 條逐條有處置，使用者在場，十三條 do now 等進 plan。"
}
```
