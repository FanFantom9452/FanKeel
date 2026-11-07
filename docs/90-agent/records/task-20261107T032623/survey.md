# TODO 全表盤點 — survey

結論：47 條都逐條看過。今天稍早已跑過一輪盤點（0.177.0、b104272aa 重蓋過 Blocked 與 Watch 的日期），之後 main 只多了一個文件 commit，所以所有 Watch／Blocked 的日期都是今天，沒有任何一條過了六十天，也沒有 Blocked 的條件被滿足。可以直接做的是 Ready 裡仍然成立的那批；需要使用者裁定的有三條，會在 gate 一併問。

fankeel map — F:\ymlab\fankeel\.fankeel\map.md：1785 markdown files, 5 planned, not built, 456 retired, 319 undeclared（HEAD 38eeb472f）。

survey.js 沒跑：這輪不是要新造東西，而是逐條核對既有 TODO；改以 grep 對照每條所指的檔案（見各行）。這點我沒做的是依 skill 規定「建立前先跑 survey.js」，因為沒有要建立的新物件。

entries: 47 listed, 47 in TODO

## Ready

- await-23 — 讀 scripts/await.js 無 `park`、hooks/agent-end.js 無對應攔截，仍成立；do now
- away-5 — 查 records/task-20261104T200130/{design,plan}.md:51、:34 仍寫「真實 auto mode 是否擋住分類器，未驗」；要在真的 auto mode 下實跑，needs the user（本輪問題名額已滿，留待下輪）
- brain-2 — agents/fankeel-brain.md 的 `On a build stage` 仍在，lib/render.js 有 BRIEF_MAX；do now
- design-9 — guide.md 仍在 .fankeel/tmp/ux_snacks/guide.md（未進版控）；放哪裡預設放 docs/90-agent/reference/；do now
- eval-3 — scripts/eval.js 已有 `--runs`，但沒有基準 json 與 compare，條目其餘部分仍成立；do now
- gate-25 — 是整套 gate 版面重新設計，需先有使用者看過的樣式；needs the user（名額已滿，留待下輪）
- guard-8 — lib/guard.js:464 的註解說明 `$VAR` 路徑 rm 仍算 delete，仍成立；do now
- land-14 — 沒有基準比對，suite.js blocker 仍只看紅綠；do now
- land-16 — 要等下一個 bounded 任務進 land 才能實走；waiting on 下一個 bounded 任務的 land
- phone-qr-1 — 程式已落地（158e47ef6、57f1da3cd），驗證由 phone-qr-2 追；waiting on phone-qr-2
- phone-qr-2 — 要真的 iPhone 掃碼；needs the user（名額已滿，留待下輪）
- station-75 — .board 要調整，屬使用者看了才能定的設計；needs the user（名額已滿，留待下輪）
- station-77 — CLI 2.1.319 花費顯示 $0，查用量來源；do now
- test-19 — 量並行數再拆最長檔；do now
- test-20 — 三條 station 計時測試整套裡紅、單跑綠，仍成立；do now

## Needs a decision

- away-3 — lib/registry.js:728、:809 的 leave() 仍每次重寫 leavingAt；needs the user（gate 第 2 題）
- guard-5 — lib/guard.js:478-479 有 `LEAD_CD` 與 `DIRCHANGE` 兩條處理 cd 的規則，是 bug 而非決定，先查是 cd 前綴還是 git 動詞；do now
- phone-html-1 — 手機開 gate 的 HTML 頁，範圍過大；needs the user（gate 第 3 題）
- skills-6 — 主 skill 壓到 30000 需先討論哪些規則改由程式碼承載；needs the user（gate 第 4 題）

## Blocked

- audit-1 — 等新機器測試 Trovara，沒有出現；waiting on 新機器
- build-1 — knip 現在最新是 6.44.1，條目最後一次重測是 6.41.0，可重量一次；do now（只量，仍關著）
- docs-1 — 使用者另一個專案的流程圖生成還沒做出來；waiting on 該專案
- foreign-1 — 跑一週的專案改為 RH，要先 clone 並裝好環境；waiting on RH 環境與一週的使用
- security-1 — F:/ymlab/sec-test 最後 commit 2026-09-02，仍無共用清單；waiting on AI CODING SECURITY
- spend-6 — timing 是 `on: 11-10`，今天 11-07 未到；waiting on 11-10

## Watch（日期皆為今天，無過期，全部 keep）

- await-15 — 事件是「整套再紅」，今天之後沒有新紅燈紀錄；keep
- flaky-1 — 事件是「整套再紅」，今天之後沒有新紅燈紀錄；keep
- flaky-3 — 事件是「整套再紅」，今天之後沒有新紅燈紀錄；keep
- flaky-4 — 事件是「整套再紅」，今天之後沒有新紅燈紀錄；keep
- flaky-5 — 事件是「整套再紅」，今天之後沒有新紅燈紀錄；keep
- flaky-6 — 事件是「整套再紅」，今天之後沒有新紅燈紀錄；keep
- test-1 — 事件是「整套再紅」，今天之後沒有新紅燈紀錄；keep
- test-8 — 事件是「整套再紅」，今天之後沒有新紅燈紀錄；keep
- test-14 — 事件是「整套再紅」，今天之後沒有新紅燈紀錄；keep
- design-2 — 等下一個前端任務；keep
- entry-1 — 等第二個 host 的使用者；keep
- entry-4 — 等有人在真 gate 頁標記 node；keep
- explain-2 — 等對外展示或錄影需求；keep
- tour-2 — 導覽被拿掉而非放棄，等對外展示或錄導覽的需求；keep
- model-3 — 等 brain 來回次數明顯偏高；keep
- notify-3 — 等使用者要手機通知且有非第三方送法；keep
- pane-18 — 等引擎開放背景清單；keep
- ponytail-1 — 等 reviewer 難以指認或有殘留事故；keep
- render-2 — 等渲染審查花費或離線需求；keep
- stage-agents-10 — 等 no verdict 再發生；keep
- survey-1 — 等第十一種語言；keep
- survey-2 — 等大到 grep 找不到跨檔關係的專案；keep

## 其餘

- decision 條目：away-3、phone-html-1、skills-6、guard-5 見上。
- 可直接做的一批偏多（10 條），plan 階段會依相依與大小切成幾組，不會全塞進一輪。

planned, not built: 5 頁 design-intent（未逐頁列出）
not found: none
unknown: away-5 的實測紀錄只在 design／plan 裡看到「未驗」，是否在別處另有紀錄我沒有全盤搜過
skipped: 沒有讀各條目指向的所有 judgement 與 record 的全文，只核對了條目正文與一處程式碼；也沒有派 reader
users: none — 這輪是 TODO 盤點，不涉及新的前端
considerations: stops=none; away=n; neighbours=none
class: bounded — 逐條修補既有程式與文件，沒有新子系統
route: unchanged

reads:
docs/90-agent/todo/await-23.md — 第一批 do now 的起點，要重寫 parked 與 agent-end 攔截
docs/90-agent/todo/land-14.md — suite 基準比對的完成條件
docs/90-agent/todo/test-20.md — 三條整套裡紅的 station 計時測試
docs/90-agent/todo/guard-5.md — cd 前綴誤判，對照 lib/guard.js:478
docs/90-agent/todo/brain-2.md — build 專段搬到 lib/render.js 的前提量測
docs/90-agent/reports/patrols/2026-11-07-todo-patrol-2.md — 今天稍早那輪的處置，避免重做

```json gate
{"questions":[{"header":"Survey→Plan","question":"Survey -> Plan | fankeel : TODO 全表盤點 — 47 條已逐條看過，要進 Plan 嗎？","multiSelect":false,"options":[{"label":"Go to Plan (Recommended)","description":"接受 bounded 分類與路線 survey,plan,build,verify,land。plan 會從 do now 的 10 條切出本輪要做的幾組，knip 那條只重量不關。"},{"label":"Stay in Survey","description":"還想先看某幾條的判斷，例如 Watch 全部 keep 是否合理，再回來。"},{"label":"暫停","description":"先停在這裡，之後再回來；TODO 與 registry 都不動。"}]},{"header":"away-3","question":"第二次說要離開時，leavingAt 怎麼處理？","multiSelect":false,"options":[{"label":"保留原時間 (Recommended)","description":"leave() 看到 leavingAt 已存在就只更新預答，band 與手機的分鐘數連續累計；決定頁補一句，tests/away-leave.test.js 鎖住。"},{"label":"照現在重寫","description":"每次說離開都歸零重算；只需在決定頁補一句並加測試鎖住現況。"},{"label":"先不決定","description":"維持 decision 狀態，下輪再問。"}]},{"header":"手機關卡頁","question":"手機要怎麼開 gate 產生的 HTML 頁？","multiSelect":false,"options":[{"label":"維持只看截圖 (Recommended)","description":"手機的關卡分頁只顯示 mockup 截圖 PNG，不為 loopback 的即時頁另開通道；條目改記為不做並結案。"},{"label":"經 station 轉發","description":"由 station 代為提供 HTML，手機透過已配對的連線開；要拆成一個新任務。"},{"label":"先不決定","description":"維持 decision 狀態，下輪再問。"}]},{"header":"skills-6","question":"主 skill 要不要往 30000 再壓？","multiSelect":false,"options":[{"label":"維持 44100 上限 (Recommended)","description":"保留清單約 31.4k 已是規則本體，再壓得刪規則；條目結案並記下理由，之後有具體可改由程式碼承載的規則再開新條。"},{"label":"另開詳細設計任務","description":"依 judgement 2026-11-04-slim-core-concepts.md 逐條討論哪些規則改由程式碼承載，做成 architectural 任務。"},{"label":"先不決定","description":"維持 decision 狀態，下輪再問。"}]}],"next":"確認 47 條處置後進 Plan，從 10 條 do now 切出本輪要做的幾組。"}
```
