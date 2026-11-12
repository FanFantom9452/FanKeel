# Survey：35 條 TODO 逐條判斷

結論：35 條裡現在能做的有 9 條，要使用者在 design 定的有 7 條，其餘 19 條的觸發條件還沒發生，做不了。判斷依據是我開了每條 todo 檔的正文，並對其中 8 條重新讀程式碼或實跑確認，不是只看標題。最出乎意料的是 speed-7 在程式裡已經修好，speed-8 修了大半，兩條只剩補測試與收尾。

map: 2170 markdown files, 6 planned, not built, 524 retired, 520 undeclared (HEAD 59c2b9942)
scanner: `survey.js schema-redline taskcard` -> source: git; skipped: 1 over the size cap, 1535 no pattern; 無 schema-redline 檔，lib/taskcard.js 與 lib/intercepts.js 存在

- do now：away-10；away-11；speed-9；plan-3；speed-7；speed-8；stage-agents-10；record-5（先問一題）；verify-8（先選切片）

entries: 35 listed, 44 in TODO（另 9 條是使用者排除的 audit-1、build-17、chartroom-1、foreign-1、security-1、test-19、land-16、phone-qr-1、phone-qr-2）

## 現在能做（do now）
- away-10：lib/registry.js:912 仍是 STOPPED_LIST_MAX = 20，lib/queued.js:41 的 MAX_NOTES = 5 仍在，交棒清單與 later 備註仍會被截；do now。
- away-11：scripts/drive.js:199-206 答案後只呼叫 gateClose 與 task stage，grep 不到 handover；tests/drive.test.js 沒有交棒案例；do now。
- speed-9：lib/plantasks.js:50 的 ticked(text, true) 仍取全部反引號內容，:164 的 conflict() 仍以字面值判相依；do now。
- plan-3：plan skill 與 ledger 都沒有組大小上限；do now，但上限用任務數還是行數要在 design 選。
- speed-7：實跑 preanswerHit，`git merge-base ...; git cherry -v ...; git worktree list; git status --short` 回 null，`git merge br` 回 merge；已由 563a0809c 修好，只缺一條照報告原指令串的測試；do now（補測試後結案）。
- speed-8：實跑結果：agent worktree 內的 `git reset --hard` 與 `.fankeel/build/.../scratch` 的 rm 回 null，主樹 reset 與 `git branch -D` 仍回 delete；只剩絕對路徑的 Windows Temp 下 rm 仍回 delete，所以要補 implementer 的 scratch 規定與測試；do now。
- stage-agents-10：本機 `claude --version` 是 2.1.322，已超過條目要的 2.1.316，可以現在重跑 no verdict 的再現條件；do now（結果可能是結案）。
- record-5：前置的攔截日誌已隨 0.210.0 進來，lib/taskcard.js、lib/intercepts.js 存在；可做，但要使用者先答卡片要不要寫幾點幾分；needs the user。
- verify-8：沒有 lib/schema-redline.js，也沒有 schema.snapshot 設定；紅線與 diff（要做 1 到 4）不靠圖層、可做；ERD 的欄位列、port 與大 schema 佈局量測是 architectural 級；needs the user（選切片）。

## 要使用者在 design 定
- design-2：lib/stages.js 的 CLASSES 仍只有三個，條目自己寫「等下一個前端任務」；要使用者決定「mockup 夠用，結案」或「等前端任務」；needs the user。
- docs-1：使用者 2026-10-05 擋住，理由是「另一個專案做出來再回頭看」；沒有人說那個專案做了；needs the user（解除擋住，或維持）。
- notify-3：lib 內沒有任何推播 sender（tests/notify-gone-lib.test.js 鎖著）；設計與測試能做，但完成條件是真 iPhone 鎖屏收到，而你排除了真機配對；needs the user（接受只做到本機測試綠）。
- tour-2：條目寫的事件是「使用者要對外展示或錄導覽」，沒發生；你把它放進來，等於要在 design 先定這頁回答什麼；needs the user。
- ponytail-1：候選 1、2 已落地，3 留 Watch，只剩候選 4（成對 benchmark，L）未決；needs the user（挑或不挑）。
- model-3：同題對照要花兩份 brain 的錢，條目 2026-10-05 裁定無急迫性；needs the user（付費實驗要不要開）。
- entry-4：第二步要有人在真 gate 頁標記 node 並送出；只有使用者能做；needs the user。

## 觸發條件沒發生，做不了
- flaky-1、flaky-3、flaky-4、flaky-5、flaky-6、await-15、test-1、test-8、test-14：九條都是整套才偶發紅，沒有留存的失敗輸出，單檔連跑全綠，沒有可修的對象；waiting on 整套再紅一次並存下 TAP；keep。
- agent-2：三個擋住的條件（開關是整 session、隊友 transcript 路徑沒文件、審查獨立性）都沒變；waiting on 官方文件變更；keep。
- pane-18：grep 只在 hooks/stop.js:87 與 lib/phone.js:6 看到 background_tasks 快照，沒有 $.tasks.list；waiting on 引擎開放 API；keep。
- entry-1：沒有第二個 host 的使用者或 issue；keep。
- survey-1：沒有專案帶第十一種語言；keep。
- survey-2：需要真實大專案實測 token 並確認 Windows hook 觸發；waiting on 大專案與 graphify issue #140；keep。
- render-2：UI-TARS 在 ollama pull 被擋，且 sonnet 花費或離線尚未成為瓶頸；keep。
- quota-4：觸發是 2026-11-18 之後（今天 11-12）或 plan 10 筆、audit 4 筆；waiting on 2026-11-18；keep。
- away-5：沒有人在真實 auto mode 遇到硬停；keep。
- away-6：五個前提都未成立；keep。
- explain-2：沒有發版或展示需要影片；keep。

planned, not built: 6 頁 design-intent，本批無一直接相關
not found: schema-redline（無檔，符合 verify-8 尚未開工）
unknown: stage-agents-10 的 no verdict 在 2.1.322 是否還在；quota-4 的 plan／audit 筆數沒數；flaky 九條最近有沒有新紅燈沒查 suite 紀錄
skipped: 1 over the size cap 與 1535 個無 pattern 檔皆為文件與資料，本批不需開啟
users: none — 本批是 fankeel 內部腳本、守門與文件，沒有新增畫面（record-5 與 verify-8 若做 station 入口，再於 design 補）
considerations: stops=none; away=n; neighbours=none
class: architectural — 九條 do now 皆落在已有程式的流程內，但 record-5 加 station 入口與 verify-8 加 schema 模組是新子系統，從重
route: unchanged（全七站）

reads:
- docs/90-agent/todo/record-5.md — 卡片留存範圍與要問的時間欄
- docs/90-agent/todo/verify-8.md — ERD 與紅線切片
- lib/plantasks.js:50 — speed-9 的取值與 conflict()
- lib/guard.js:545 — speed-7、speed-8 的硬停分類
- scripts/drive.js:199 — away-11 缺交棒呼叫處
- lib/registry.js:912 — away-10 的上限常數
- docs/90-agent/todo/plan-3.md — 組大小上限的完成條件

```json gate
{
  "plain": {
    "done": "我逐條開了 35 個 todo 檔，並對八條在程式裡重新確認：實跑守門分類器、數常數、grep drive.js 與本機 claude 版本。",
    "result": "9 條現在能做，7 條要你在 design 決定，19 條因為觸發條件沒發生所以做不了。「唯讀 git 查詢不當成 merge」那條其實已修好，只缺測試。",
    "decide": "是否照這個切分進 design：先做 9 條 do now，7 條要你定的在 design 逐條問。",
    "risk": "沒查 flaky 九條最近有沒有新紅燈、額度那條的筆數與 no verdict 在新版是否還發生；這些在 design 與 build 才驗。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 大批次：設計類、小決定、修正與 Watch 共 35 條，照這個切分往 design 嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "接受 architectural 全七站；design 先做 9 條能做的，再逐條問你 7 條，其餘 19 條維持 Watch。"
        },
        {
          "label": "Stay in Survey",
          "description": "你想改切分：例如把偶發紅九條或流程圖那條列進做的範圍，或把某條 do now 退回 Watch；我重寫這份報告再問一次。"
        },
        {
          "label": "暫停",
          "description": "先停在 survey，報告留在 .fankeel/build/task-20261111T232250/survey.md，之後再接。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Survey 判斷 35 條：9 條現在能做、7 條 design 問你、19 條等觸發"
}
```
