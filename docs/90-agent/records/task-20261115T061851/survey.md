# Survey：TODO 全表盤點（Ready 五項，加使用者併進的五項）

使用者問「之前 MOCKUP 設計的 圓盤呢?」並選了併進這次盤點，所以多查一項：Pane 的 route 雙環圓盤在 Desktop 從沒畫出來。主控的診斷我逐行核過，成立。這項還沒有 TODO 條目，列在 Ready 最後，build 時開條目並隨修正關掉。

上一個 gate 你選了 Stay in Survey 並加一項：Pane 花費區的「Subagent」卡改名「Foreground agent」（中文「前景 agent」），也選了 design 模型比較這輪一起做。兩項都已寫進下面的清單，所以這次 gate 只剩進不進 plan。

之後你又問 Pane 上的按鈕能不能加 hover。我先查了引擎的型別檔，結論是做得到：Client 的 `onPointer` 會送 `move`、`enter`、`leave`，而且沒按鍵的移動就是 hover。這項也排進這輪，和其他 Pane 項目同組。

上一個 gate 你又提了三件事，我派了三個 sonnet reader 各查一件，引用的行我都親自打開核過。第一，你要每個按鈕的樣子先定義好，不要點了看不出變化，所以 hover 那項擴成一張「每個可按目標的四種狀態表」（平常、滑過、按下、按完之後），並且我把路線加上 design 關來畫這張表：route 已改成 survey → design → plan → build → verify → land。第二，Open station 慢的原因查到了，與 React 無關（見下面 station 那兩條）。第三，React 版 station（v2）只做完第一段，沒有 session 頁，也沒有 TODO 在追剩下的頁。

現在 Pane 上能按的目標與按下的結果如下（`hooks/pane.ts:598-607`、`hooks/pane-svg.ts`）。標「看不出變化」的就是你說的問題，design 關要為每一列補上四種狀態：

| 目標 | 按下做什麼 | 按完 Pane 上看得出變化嗎 |
|---|---|---|
| 六個 tab（Overview、Agents、Tasks、Away、Notes、TODO） | 換 `state.tab` 並重畫 | 大多看得出；Overview 與 Tasks 列的都是任務（`hooks/pane-status.ts:546`），差很少；Away 的內容表是空的，看不出變化 |
| 計數卡（Agents、shells、Notes、TODO） | 跳到對應 tab | 看得出，但卡片本身沒有按下或選中的樣子 |
| 摺疊標頭 | 收合或展開那一區 | 看得出，箭頭也會轉向 |
| 語言按鈕 | 中英切換並寫進 profile | 看得出，全部字換掉 |
| Open station 按鈕 | 用瀏覽器開 `#/s/<id>` | 看不出，Pane 上什麼都沒變（`hooks/pane.ts:601-603`），瀏覽器要等一兩秒才出現 |
| route 圓盤、衝突圖、花費圖 | 沒有點擊區 | 不能按 |

> fankeel map — 2516 markdown files, 5 planned, not built, 595 retired, 732 undeclared（HEAD aebdb7b45）

> fankeel survey — 4205 files, matching: etimedout, logonce, rejected
> source: git
> skipped: 1 over the size cap, 1576 with no pattern for their extension
> declarations: hooks/pane.ts:87 function logOnce(...)

`ETIMEDOUT` 與 `rejected` 是字串不是宣告，所以掃描器沒列；我改用 grep 直接查了 `scripts/suite.js` 與兩個 agent 檔。

- do now：測試｜整套 git 逾時成片紅；Trovara 分支｜待讀；Pane tab 選單｜四處瑕疵未驗；slimmer、retro｜被拒會重提；station｜四項沒在瀏覽器看過；Pane route 雙環圓盤｜Desktop 沒畫出；Pane Spend 卡改名｜Subagent 改 Foreground agent；Pane 按鈕四種狀態｜每個目標定義平常、滑過、按下、按完；v2 剩下的頁｜開 TODO 追；測試｜整套太慢，等閒時重量；design 模型｜等用量重置比較

entries: 51 listed, 46 in TODO（多的五條是使用者併進、還沒建檔的：Pane route 雙環圓盤、Pane Spend 卡改名、Pane 按鈕四種狀態、station session 頁載入慢、v2 剩下的頁）

## Ready

- flaky-8 測試｜整套 git 逾時成片紅：grep `scripts/suite.js` 沒有任何 ETIMEDOUT 或機器卡住的判斷，仍成立 — do now
- foreign-2 Trovara 分支｜待讀：`git -C F:/ymlab/SBIR/ProjectWorkspace/Trovara branch -a` 有 99 行，HEAD 在 feat/role-workbench，還沒有報告 — do now
- pane-21 Pane tab 選單｜四處瑕疵未驗：`hooks/pane.ts:998` 的 ui.message 仍不查 e.element，`paneSvg` 鍵仍由 `:1030` 與 `:1098` 共用，`hooks/pane-tabs.ts:2` 註解仍寫 left press；四處程式修正本輪做，Desktop 實機點六個 tab 要使用者在 verify 親手點 — do now
- retro-2 slimmer、retro｜被拒會重提：`agents/fankeel-retro.md:92` 的 `rejected:` 是 retro 自己篩候選，不是使用者拒絕的紀錄；只有 `scripts/docs-audit.js:523` 的 audit 有紀錄，仍成立 — do now
- station-96 station｜四項沒在瀏覽器看過：`.fankeel/render.json:49-50` 已有兩個鑽入格，但最近三份 verify.md 都沒拍到它們 — do now（verify 用 Chrome 跑這兩格）
- （新）Pane route 雙環圓盤｜Desktop 沒畫出：`hooks/pane-status.ts:521` 把 `mainRow`（:229，block 也是 task，5779d8667 於 11-14 加入）接在 task 區塊最後；`hooks/pane-svg.ts:930-934` 只從區塊尾端往上找 route 列，最後一列是 main 列不是 route 列，所以 from 停在 rest.length，`draw()` 收到空陣列，在 :877 不畫 Svg，route 只剩文字列。11-15 的雙環 commit 74e509e3a 晚於 main 列，但 `tests/pane-svg.test.js` 的 paneParts 測試都沒給 main，所以沒抓到。修法：在區塊裡找出 route 列不論位置，前面的列照留，圓盤取代 route 列，後面的 main 列接在圓盤下；補一條帶 main 列的測試。屬 bug 修正，發 patch 版；與 Pane tab 選單排同一組 — do now
- （新）Pane Spend 卡改名｜Subagent 改 Foreground agent：`hooks/pane-agents.ts:295` 的 `spendCats` 只在 `calls.async`（:261 從 toolUseResult.isAsync 讀進）為 true 時把 agent 算成 background，其餘算 foreground，所以標「Subagent」的卡只數前景 agent，可是背景 agent 也是 subagent，兩張卡讀起來會重疊。改 `hooks/pane-lang.ts:41` 的中文 `spend.foreground`（現為 subagent）成「前景 agent」、`:133` 的英文（現為 Subagent）成「Foreground agent」；`hooks/pane*.ts` 沒有別處寫死這個字串。與 Pane 圓盤、Pane tab 選單同組 — do now
- （新）Pane 按鈕四種狀態｜每個目標定義平常、滑過、按下、按完：上表每個目標在 design 關畫出四種狀態，Open station 按下後 Pane 要先有回饋（例如「開啟中」），Away tab 與計數卡要補選中樣子。hover 做得到的依據：引擎型別檔 `.claude-plugin/types/claude-code/index.d.ts:1499` 的 `ClientPointerType` 有 `down`、`move`、`up`、`enter`、`leave`，`:1483-1484` 說沒按鍵的 `move`、`enter`、`leave` 就是 hover。可是 `hooks/pane-tabs.ts:12` 的 Hit 層只聽 `down`。所以做法是讓 Hit 層記住游標停在哪個 target，像現有的焦點底線一樣把它畫亮（tab、計數卡、摺疊標頭、語言與 station 按鈕都走這一層）。另一條路是 Svg 的 `isInteractive: true`（`:12298`，沙箱框裡 CSS `:hover` 會動），但透明的 Hit 層蓋在 Svg 上面，游標很可能到不了 Svg，我沒驗。引擎沒有換游標形狀的屬性（型別檔裡 cursor 只指輸入框游標），所以游標不會變成手指。`:1483` 的 `button` 欄位也讓 Pane tab 選單那項的「只收左鍵」能真的檢查。Desktop 上的實際樣子要你親手滑過才算驗過。與 Pane 其他三項同組 — do now
- （新）station session 頁載入慢：Open station 開的是舊版頁 `http://127.0.0.1:28888/#/s/<id>`（`hooks/pane-status.ts:371`），不是 React 的 /v2。這頁要先等 9.6 MB 的 `station/station-data.js`（`assets/station/index.html:33` 用 document.write 擋住後面的腳本），伺服器每次請求都重算它（`scripts/station.js:645-654`），快取只留 2 秒（`:473`）。reader 用 curl 量到重算時 1.0 到 1.8 秒、有快取時 0.1 秒，session 自己的 `detail/<id>.js` 再 1.6 秒；瀏覽器解析 9.6 MB 的時間沒量。所以慢在資料，換成 React 也一樣要載這份資料，修法在資料路徑（快取更久、session 頁只載它要的那份）。這動到每一頁共用的資料，我建議開成自己的任務 — needs the user
- （新）v2 剩下的頁｜開 TODO 追：`docs/03-decisions/2026-11-12-station-react-v2.md:23` 說第一段只有外殼、⌘K、首頁與閘門抽屜，其餘頁之後各一輪；`station-ui/src/App.tsx` 只有這幾個元件，session 連結全指回舊頁（`station-ui/src/components/Home.tsx:92`），grep 所有未完成的 TODO 沒有一條在追剩下的頁。本輪只開一條 TODO 把 session 頁排第一，不做頁面 — do now

## Needs a decision

（無）

## Blocked

- test-19 測試｜整套太慢，等閒時重量：`tasklist` 現在 node.exe 只有 6 個，符合「個位數」，條件成立，改列 Ready，與 flaky-8 共用同三次整套量測 — do now
- design-16 design 模型｜等用量重置比較：`skills/fankeel-design/SKILL.md:83` 已有 `## Use`、render-reviewer 已有走查，`limits.js` 七天用量 36%（11-12 是 91%），兩個條件都成立；你在上一個 gate 選了這輪一起做，改列 Ready — do now
- audit-1 Trovara 文件｜等新機器再搬：等的是使用者換新機器，沒有換機的跡象，重蓋日期 — waiting on 使用者換新機器
- build-17 knip｜未用 export 檢查關著：`npm view knip version` 仍是 6.45.1，與 11-11 量過的同一版，重蓋日期 — waiting on knip 新版
- chartroom-1 chartroom｜改動還沒補回上游：使用者 11-09 決定先不動上游，沒有新決定，重蓋日期 — waiting on 要獨立拉出 chartroom 時
- foreign-1 別專案試跑｜等 RH 環境備妥：`F:/ymlab/RH` 已 clone（最後 commit 11-01），但沒有 `.fankeel/`，還沒跑過一週，重蓋日期 — waiting on RH 跑滿一週
- phone-qr-1 iPhone 配對｜等真機驗證才關：它等的「iPhone 配對｜真機還沒掃過 QR」仍在 Watch，重蓋日期 — waiting on 真機掃 QR
- security-1 資安審查｜清單等另一專案定案：`git -C F:/ymlab/sec-test log -1` 仍是 2026-09-02，沒查 GitHub 遠端，重蓋日期 — waiting on AI CODING SECURITY 定案

## Watch

orient 報 0 stale（全部的時間戳都不到 60 天），所以每條都保留，不問使用者。

- agent-2 Agent Teams｜判定暫不採用 — keep
- audit-10 測試｜serve 重啟測試偶發紅 — keep
- await-15 測試｜await 閘門頁偶發紅 — keep
- away-5 auto mode 硬停｜沒實測紀錄 — keep
- away-6 外部事件叫醒｜五前提未成立 — keep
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
- phone-qr-2 iPhone 配對｜真機還沒掃過 QR — keep
- ponytail-1 Ponytail 借鏡｜兩項還沒收 — keep
- quota-4 額度｜站 agent 新設定待驗收 — keep
- record-7 機器層設定｜換電腦時帶不走 — keep
- record-8 跨專案習慣｜記在單一專案 — keep
- render-2 渲染審查｜UI-TARS 還沒試成 — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔 — keep
- stall-1 整機卡頓｜同步監看暫存檔 — keep
- station-99 跨電腦讀檔｜沒指南沒實測 — keep
- survey-1 survey｜只認得內建的幾種語言 — keep
- survey-2 survey｜graphify 還不能接 — keep
- test-1 測試｜整套偶有重跑就好的紅 — keep
- test-8 測試｜三個失敗原因未查明 — keep
- test-14 測試｜整套才紅的兩個測試偶發 — keep
- tour-2 station 導覽｜已移除待重做 — keep
- verify-10 專案 lint｜verify 前先跑 — keep

## Neighbours

- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/troubleshooting.md — not touched — flaky-8 若改 suite.js 結果行才要補，plan 決定
- modules: skills/fankeel-build/SKILL.md — not touched — 這五項不改 build 規則
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: docs/01-guide/profile.md — not touched — 不加設定
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-retro-all/SKILL.md — not checked
- modules: scripts/docs-health.js — not touched — 只讀 audit.json 的健康度
- modules: scripts/onboard.js — not touched — 與這五項無關
- modules: agents/fankeel-init-scout.md — not touched — 與這五項無關
- modules: docs/01-guide/scanners.md — not checked
- modules: skills/fankeel-audit/SKILL.md — not checked
- modules: skills/fankeel-init/SKILL.md — not touched — 與這五項無關
- modules: docs/01-guide/profile.md（pane-svg.ts、pane-status.ts 的鄰居）— not touched — 圓盤修正不加設定
- modules: assets/station/mobile.js — not touched — station-96 只拍圖

planned, not built: docs/90-agent/plans/2026-11-03-patrol-a-worktree.md、docs/90-agent/plans/2026-11-03-patrol-index.md、docs/90-agent/reference/improvement-brief.md（另兩頁在 bench 範例裡）
not found: ETIMEDOUT、rejected 不是宣告，掃描器沒列；grep 已補查
unknown: 量整套時 node 行程數可能已回升，到 build 時要重數一次；security-1 沒查 GitHub 遠端
skipped: 1576 個沒有宣告模式的檔多是 json 與設定，與這幾項無關，只報數量不派 reader；1 個超過大小上限
users: none — Pane 是 Desktop 外掛面板，沒有 render.json 的角色頁；design 關直接畫 Pane 狀態表
considerations: stops=none; away=n; neighbours=上列 15 條
class: architectural — 盤點走固定五關路線，foreign-2 要讀另一個 repo 並開新 TODO
route: survey → plan → build → verify → land 改為 survey → design → plan → build → verify → land（`task.js route` 的輸出），因為 Pane 每個按鈕的四種狀態要先畫出來給你看，design-16 的三張比較也在 design 關做

reads:
docs/90-agent/todo/flaky-8.md — 完成條件：三次整套 ETIMEDOUT 都少於 10 條
hooks/pane-svg.ts — :930-934 只從尾端找 route 列，圓盤修正處
hooks/pane-tabs.ts — Hit 層，hover 與左鍵檢查都改這裡
hooks/pane.ts — :998 ui.message、:1030 與 :1098 共用 paneSvg 鍵
docs/90-agent/todo/retro-2.md — 沿用 scripts/docs-audit.js:523 的 rejectRun
docs/90-agent/todo/station-96.md — 兩個鑽入格的歷程
docs/90-agent/todo/foreign-2.md — Trovara 報告的完成條件
docs/90-agent/todo/design-16.md — 三張並排比較的設定

```json gate
{
  "plain": {
    "done": "我逐條查了 TODO 的 46 條，又查了你上次問的按鈕狀態、Open station 為什麼慢、React 版做到哪。",
    "result": "十一條排進這輪，Pane 四項先在 design 關定出每個按鈕的四種狀態；station 慢是因為 9.6 MB 資料每次重算，與 React 無關。",
    "decide": "你要決定是否進 design，以及 station 載入慢這輪修還是另開任務。",
    "risk": "瀏覽器解析 9.6 MB 的時間沒量；整套量測要機器閒；Desktop 的 tab 與 hover 要你親手試，游標也不會變成手指。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 全表盤點：Ready 五項，要照這份清單進 design 嗎？",
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 關先畫 Pane 每個按鈕的四種狀態與 design 模型三張比較給你挑，再進 plan 排報告列的十一條。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 改清單，例如拿掉某條，或改 Pane 按鈕要定義的目標。"
        },
        {
          "label": "暫停",
          "description": "停在這裡，清單與量到的數字都留在這份報告，下次從 design 接著做。"
        }
      ]
    },
    {
      "header": "station 變慢",
      "question": "Open station 慢在 9.6 MB 的資料每次請求都重算（1 到 1.8 秒），要怎麼處理？",
      "options": [
        {
          "label": "另開任務 (Recommended)",
          "description": "開一條 TODO 改資料路徑（快取更久、session 頁只載自己的資料），這輪不動；它影響每一頁，值得自己的 design 與 verify。"
        },
        {
          "label": "這輪一起修",
          "description": "加進這輪的 plan，與 Pane 項目分開一組；本輪會變長，verify 要多量載入時間。"
        },
        {
          "label": "等 v2 session 頁",
          "description": "先不修，等 React 版做 session 頁時一起改資料載法。"
        }
      ]
    }
  ],
  "next": "下次從 design 接著做：先畫 Pane 按鈕四種狀態與三張模型比較。"
}
```
