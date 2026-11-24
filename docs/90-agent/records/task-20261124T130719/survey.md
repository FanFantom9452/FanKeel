> fankeel map — 3338 markdown files, 35 planned, not built, 853 retired, 1102 undeclared（HEAD 43701f3dd）

> fankeel survey — 4348 files, matching: judge.images, phone/attach, link_rule, gatesheet, a11y
> source: git
> skipped: 3 over the size cap, 1584 with no pattern for their extension
> declarations: lib/stages.js:886 LINK_RULE；station-ui/src/components/MobileSession.tsx:138 GateSheet；lib/probes/a11y.js:53 FOCUSABLE
> not matched as a declaration: judge.images、phone/attach

entries: 56 listed, 56 in TODO

- do now：ask 截圖｜事後查不回；audit 技能｜沒提 sweep；工作流從使用者出發｜待做；交棒｜away 被當 handoff；land clean 未登記行｜沒交代；範圍面板｜點擊間距 2px；a11y 探針｜modal 後也算；`/phone/attach`｜沒人呼叫；手機 /m 離開列｜305 寬破版；station 新 bundle｜沒重拍；手機 gate 面板｜選項在首屏下；盤點 gate｜只給 md 無頁；todo-writer｜寫到主 checkout

## Ready

- ask-4 ask 截圖｜事後查不回 — 兩份判決整份讀過；lib/profile.js:43 只有 judge.model，judge.images 沒做；judgepage 沒有圖片規則 — do now（抽圖用 open 旗標還是新 verb，判決留給 design 定）
- audit-14 audit 技能｜沒提 sweep — skills/fankeel-audit/SKILL.md:90 的 residue 段沒有 --sweep 與 --dry-run — do now
- design-19 工作流從使用者出發｜待做 — docs/02-architecture/users.md 沒有 ## Scale；direction.md 與 lib/situation.js 沒有 volume: — do now（第 0 步與任務一；任務二看 eval 再定）
- handoff-6 交棒｜away 被當 handoff — hooks/stop.js:99 沒有「已交棒」的說法；scripts/task.js:1440 的 --from-gate 照讀目前 stage 的 gate — do now
- land-20 land clean 未登記行｜沒交代 — scripts/land.js:359 會印 unregistered，skills/fankeel-land/SKILL.md 沒有一句交代 — do now
- mobile-1 範圍面板｜點擊間距 2px — station-ui/src/components/Mobile.tsx:335 的搜尋框仍在 DrawerHeader 裡，Mobile.css:47 沒加間距 — do now（build 要用 render 實量相鄰的是哪個鈕）
- pane-21 Pane｜Desktop 實機沒點過 — 單元測試都在；實機點擊沒有紀錄 — needs the user（要你在 Desktop 上親手點）
- render-11 a11y 探針｜modal 後也算 — lib/probes/a11y.js:72 的篩選只看 visible，沒排除 aria-hidden、inert、disabled — do now
- station-116 `/phone/attach`｜沒人呼叫 — station-ui 沒有呼叫端，MobileSession.test.tsx:343 還斷言不呼叫；lib/peers.js:175 仍放行 — do now
- station-ui-10 手機 /m 離開列｜305 寬破版 — Mobile.css:61 已自帶 overflow-wrap: anywhere，Mobile.test.tsx:469 守住 — do now（已修好，只要關檔）
- station-ui-12 station 新 bundle｜沒重拍 — 三份計畫已封存進 docs/99-archive，桌面頁在新 bundle 上沒有 render 判定 — do now（派 render reviewer 重拍）
- station-ui-21 k-ready 計畫｜第三項沒做 — agents/fankeel-brain.md:134 與 users.md:11、:53 已做；遠端 chip 實按沒做，計畫沒封存 — needs the user（Desktop 實按後才封存）
- station-ui-23 手機 gate 面板｜選項在首屏下 — MobileSession.tsx:138 的 GateSheet 仍把報告放在 MobileAsk 上方，選項沒釘住 — do now
- survey-8 盤點 gate｜只給 md 無頁 — lib/stages.js:891 的 linked() 只在 station.link 列到該 stage 時印頁面行 — do now
- todo-11 todo-writer｜寫到主 checkout — scripts/todo.js:145 只檢查內容，沒比對 made.file 在不在 --root 底下 — do now

## Needs a decision

- land-19 land claude/*｜刪不乾淨 — skills/fankeel-land/SKILL.md:489 仍叫 agent 手動 git worktree remove；residue.js:611 的 removeWorktree 只有 sweep 用得到 — needs the user（本輪 gate 問）
- pane-30 Pane｜遠端 chip 沒反應 — hooks/pane.ts:910-939 已有被拒原因的 toast，剩 Desktop 實按 — needs the user（和 Desktop 實機那兩條一起點）
- station-ui-17 檔案頁語法色｜深色看不清 — FileViewer.tsx 仍用 defaultHighlightStyle — needs the user（gate 位置不夠，下次盤點問）
- station-ui-22 手機語音｜JUSSAY 怎麼裝沒定 — 麥克風鈕已畫，裝法沒定 — needs the user（本輪 gate 問）
- survey-9 survey｜漏看多台機器 — users.md:9 仍寫「a page on this machine」；工作流從使用者出發那條的 ## Scale 與 volume: 會蓋掉其中兩項 — needs the user（本輪 gate 問）

## Blocked

- audit-1 Trovara 文件｜等新機器再搬 — 沒有換機器的紀錄 — waiting on 使用者換新機器（重蓋日期）
- build-17 knip｜未用 export 檢查關著 — npm 最新 6.48.0，reader 實跑 trace-export clearBadge 仍是 no imports found，未用 export 642 個 — waiting on knip 認得 CJS namespace（重蓋日期，記下 6.48.0）
- cache-2 閒置 agent｜等改版後重量 — 指定的兩個 session 沒有 transcript；69d3790a 量到 0 次重寫，但沒確認它跑過扇出 — waiting on 本輪盤點 session 收工後用 --rewrites 重量
- cache-3 stage 等子｜逐個喚醒等重量 — 和上一條同一次重量 — waiting on 本輪盤點 session 收工後重量
- chartroom-1 chartroom｜改動還沒補回上游 — 上游 Chartroom HEAD 仍是 77bef70（2026-10-08） — waiting on 你決定把 chartroom 獨立拉出去（重蓋日期）
- foreign-1 別專案試跑｜Trovara 試跑中 — 今天 11-24，還沒到 11-26 — waiting on 11-26
- station-103 station｜等版面重新設計任務 — 等的手機版重做已 merge（146991d1d），條件達成 — needs the user（改回 Ready：要你在手機上做三步實測）
- test-19 測試｜整套太慢，等閒時重量 — tasklist 數到 node.exe 9 個，門檻是 9 以下 — waiting on 機器閒下來（重蓋日期）

## Watch

沒有一條的日期超過 60 天（最舊 2026-11-07），所以本輪不問要不要留。

- audit-10 測試｜serve 重啟測試偶發紅 — keep
- await-15 測試｜await 閘門頁偶發紅 — keep
- away-5 auto mode 硬停｜沒實測紀錄 — keep
- design-18 設計走查｜缺漏留言待量 — keep
- entry-1 多平台交付｜等第二平台再定 — keep
- entry-4 station 圖｜gate 標記未實測 — keep
- explain-2 講解影片｜等發版需要時再做 — keep
- flaky-1 測試｜reviewcheck 偶發紅 — keep
- flaky-3 測試｜inject 髒檔偶發紅 — keep
- flaky-4 測試｜task-worktree 偶發紅 — keep
- flaky-5 測試｜serve 整套下偶發紅 — keep
- flaky-6 station｜加入測試偶發紅 — keep
- model-3 主控 agent｜模型沒對照過 — keep
- notify-3 通知｜gate 開出時手機收不到 — keep
- pane-18 Pane｜monitor、workflow 沒列 — keep
- ponytail-1 Ponytail 借鏡｜兩項還沒收 — keep
- record-7 機器層設定｜換電腦時帶不走 — keep
- record-8 跨專案習慣｜記在單一專案 — keep
- render-2 渲染審查｜UI-TARS 還沒試成 — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔 — keep
- stall-1 整機卡頓｜同步監看暫存檔 — keep
- station-99 跨電腦讀檔｜沒指南沒實測 — keep
- survey-1 survey｜只認得內建的幾種語言 — keep
- survey-2 survey｜graphify 還不能接 — keep
- test-1 測試｜整套偶有重跑就好的紅 — keep
- test-14 測試｜整套才紅的兩個測試偶發 — keep
- test-8 測試｜三個失敗原因未查明 — keep
- tour-2 station 導覽｜已移除待重做 — keep

- modules: lib/profile.js — touched（加 judge.images）
- modules: hooks/gate.js — not touched — 判決說離開模式不用新程式
- modules: lib/render.js — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: lib/detail.js — not touched — 只借用 transcriptOf
- modules: lib/flows.js — not checked
- modules: lib/settingsuggest.js — not checked
- modules: lib/stage-registry.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/station.js — not checked
- modules: scripts/drive.js — not checked
- modules: scripts/flows.js — not checked
- modules: scripts/land.js — not touched — 只改 land skill 的文字
- modules: scripts/ledger.js — not checked
- modules: scripts/task.js — touched（--from-gate）
- modules: agents/fankeel-implementer.md — not checked
- modules: +22 more — not checked

planned, not built: 35 頁，都是 docs/90-agent/plans 底下的計畫；跟本輪有關的是 2026-11-19-station-redesign-k-ready.md 與 -l-bundle.md
not found: judge.images、phone/attach 都沒有宣告（前者還沒做，後者只是路由字串）
unknown: 69d3790a 有沒有跑過扇出；mobile-1 相鄰的是哪個 a.m-btn
skipped: 1584 個檔沒有宣告規則，具名的是 evidence 的 runs.jsonl、rows2.json、render 輸出與 plugin json，跟本輪無關，沒有派人讀；3 個檔超過大小上限，只留數字
users: docs/02-architecture/users.md
considerations: stops=architectural; away=n; neighbours=上面的 modules 行
branch: main
class: architectural — 判決規定截圖留存要加一個 profile 鍵和 judge.js 的新入口，那是別處依賴的介面
route: 6 stages: /model sonnet for the controller — sonnet runs at 0.4x opus, per token; at survey, 1 of 6（加了 design：判決把抽圖的入口形狀留給 design 定）

Blocked 的重蓋日期與 station-103 改回 Ready，要留給 build 用 todo.js amend 寫：survey 不改檔。

使用者頁的 guest 一列：哪個 session 正在等我、它問什麼 / 等你的 session、各自的任務與站點、gate 倒數浮窗 / 在任一頁的浮窗上點選項回答 gate。

reads:
docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md — 截圖留存的完整規格，以第二節為準
docs/90-agent/judgements/2026-11-23-ask-image-retention.md — 抽圖、文字描述、敏感資訊三段仍有效
docs/90-agent/todo/ask-4.md — A1 到 A14 驗收清單與第 0 步實測
docs/90-agent/judgements/2026-11-24-workflow-users-first.md — 工作流從使用者出發的判決全文
docs/90-agent/todo/design-19.md — 三步做法與兩個回頭重判的條件
docs/90-agent/todo/handoff-6.md — 交棒誤讀的四項修法
.fankeel/build/task-20261124T130719/context.md — 本輪查到的事實

```json gate
{
  "plain": {
    "done": "我逐條查了 TODO 的 56 條，每條都開過它指到的程式或紀錄。",
    "result": "13 條可以馬上做，其中「手機 /m 離開列」已經修好，只要關檔；8 條要你出手或決定，7 條還在等條件。",
    "decide": "你要決定是否照這 13 條進 design，並回答三條待決定的條目。",
    "risk": "Desktop 與手機實機的三條沒人點過；快取重量只找到一個沒確認跑過扇出的 session，所以還不能關。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 全表盤點，照這 13 條 do now 進 design 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Design (Recommended)", "description": "接受 architectural：在 design 定截圖抽圖入口，再 plan 13 條。guest：哪個 session 在等我 / 等你的 session、任務站點、倒數浮窗 / 在浮窗點選項" },
        { "label": "Stay in Survey", "description": "留在 survey 改清單或改使用者頁，例如把某條從 do now 拿掉，或改 guest 那一列。" },
        { "label": "暫停", "description": "先停在這裡，清單留在報告檔，下次接著從 design 開始。" }
      ]
    },
    {
      "header": "規模檢查",
      "question": "「survey｜漏看多台機器」要採哪幾項改法？",
      "multiSelect": false,
      "options": [
        { "label": "survey 加規模與 export 兩項 (Recommended)", "description": "survey 對畫面任務加一行規模，並列出被動模組的 export；多機事實與先問規模交給「工作流從使用者出發」那條做。" },
        { "label": "四項全做", "description": "四項都在本輪做：規模檢查、補多機事實、列 export、design 先問規模；會和「工作流從使用者出發」那條重疊。" },
        { "label": "只靠另一條", "description": "不改 survey skill，全交給「工作流從使用者出發」那條的 ## Scale 與 volume:，下一次 UI 任務再看有沒有漏。" }
      ]
    },
    {
      "header": "claude 清理",
      "question": "「land claude/*｜刪不乾淨」要怎麼改？",
      "multiSelect": false,
      "options": [
        { "label": "residue.js 加 --remove (Recommended)", "description": "含 junction 的樹也刪得掉：--remove <path> 走已有的 removeWorktree，land skill 改叫它，並等量刪字守住上限。" },
        { "label": "只改 land skill 措辭", "description": "不加旗標，land skill 改叫 agent 跑 residue.js --sweep；比較省事，但要先確認 sweep 會收這類樹。" },
        { "label": "先不改", "description": "維持手動 git worktree remove，殘留目錄繼續留著，等下次盤點再看。" }
      ]
    },
    {
      "header": "語音 JUSSAY",
      "question": "手機 /m 的麥克風鈕要怎麼接 JUSSAY？",
      "multiSelect": false,
      "options": [
        { "label": "偵測，沒裝就灰掉 (Recommended)", "description": "使用者知道有語音，也不會點了沒反應：station 偵測有沒有裝 JUSSAY，沒裝時鈕灰掉，點了提示怎麼安裝。" },
        { "label": "偵測，沒裝就隱藏", "description": "沒裝 JUSSAY 時不畫麥克風鈕；畫面比較乾淨，但使用者不知道有語音可用。" },
        { "label": "內建 JUSSAY", "description": "fankeel 自己帶 JUSSAY，不用另外裝；安裝包變大，要先查 JUSSAY 的授權與打包方式。" }
      ]
    }
  ],
  "next": "從 design 接著做：先定截圖留存的抽圖入口，再把 13 條 do now 排進 plan。"
}
```
