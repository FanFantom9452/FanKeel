> fankeel map — 3490 markdown files, 52 planned, not built, 887 retired, 1163 undeclared（HEAD 749816a41）

> fankeel survey — 4631 files, matching: todo, pane, notify, guard
> source: git
> skipped: 3 over the size cap, 1585 with no pattern for their extension

這輪盤點建議做 21 條：你上一輪答的三題（搜尋時限、任務卡、手機推播）都改成 do now；其中 5 條已經做完，只要關閉。你說 Pane 沒顯示這輪要做哪些，原因是修正只在原始碼：Pane 的修正在 0.256.0，但 fankeel-dist 和你裝的外掛都還是 0.255.0（.claude-plugin/plugin.json:3），裝好的 hooks/pane.ts 裡沒有那段判斷。所以「survey 開著卻空白」和「本輪 TODO 點不開」不是只關閉，要先發版、更新外掛，再用這輪盤點實看。

這輪要做的 21 條，分三種：

只關閉（程式已做完，查過後在條目寫完成紀錄）：
1. 評測不問哪裡難用：評測已會請使用者回饋，跟分數放在一起。
2. mockup 比對沒有 script：比對 mockup 和真畫面的 script 已經有了。
3. find 放行全碟：guard 已擋沒加深度限制的全碟 find；確認文件那句後關閉。
4. 閒置 agent 等重量、stage 等子逐個喚醒：量過一次，快取沒有被重寫，兩條一起關。

拍圖確認後關閉：
5. Pane TODO 其餘畫面：拍空白、極端、備註等狀態，render 審查給 ship 才關。
6. 頁首大字溢出：拍大字壓力圖確認會換行。
7. 手機離開列 305 寬破版：拍 305 和 412 寬確認不破版。

要動手：
8. Pane 看不到這輪清單、本輪 TODO 點不開：把 0.256.0 發版到 dist、更新外掛，再用這輪盤點實看。
9. 一次只收一題：讓 /fankeel-ask 一個對話收多題，開放題在 plan 先定。
10. 濃縮不保留使用者糾正：先量一次濃縮過的對話，掉了就把「使用者的糾正」加進保留清單。
11. 規則去重：處理已找到的 19 對重複規則，再讓 slimmer 比對記憶和外掛規則。
12. 外部模型量測：bench 加一條外部 runner，用假 runner 測，profile 預設關。
13. land 沒收自己開的程序：補驗 task.js down 和沒有 worktree 的路徑。
14. tune 巢狀請求整頁回滾：驗不過時只回滾那一塊，done 一次收多個 id。
15. 禁用寫法表：加 task 層、retro 目標和 lenses 的拒絕。
16. 別專案試跑一週：寫 Trovara 週報，修正條目裡寫錯的專案名稱。
17. 全樹搜尋沒有時限：guard 拒絕沒加 timeout 的全樹搜尋，監看程序收逾時孤兒（你選的）。
18. 任務卡：先修 task.js down 不寫卡的 bug，寫格式定義；架構圖等 board 圖落地再做（你選的）。
19. 手機推播：/m 做成 PWA，用 Web Push 只送題目文字（你選的）。

（第 4 條算兩條、第 8 條算兩條，所以一共 21 條。）

你上一輪也決定了：遠端 chip 的 Desktop 點擊改成 Watch，等 Claude 官方支援從外部啟用目前 session 的 RC 再說；手機三步實測也改成 Watch，由你自己用一段時間再測。

- do now：ask｜一次只收一題；全樹搜尋指令｜沒有時限；任務卡｜格式、架構圖、分層；通知｜gate 開出時手機收不到；濃縮｜不保留使用者糾正；規則文字去重｜只比整份記憶檔；評測｜不問哪裡難用；外部模型量測｜只認 Claude；guard｜find -name 放行全碟；land｜自己開的程序沒收；mockup 比對｜沒有 script；Pane TODO｜其餘畫面沒畫；Pane TODO｜survey 開著卻空白；Pane 本輪 TODO｜點不開；`Shell.tsx`｜大字溢出；手機 /m 離開列｜305 寬破版；tune done｜巢狀請求整頁回滾；禁用寫法表｜自己先開 task 層；閒置 agent｜等改版後重量；stage 等子｜逐個喚醒等重量；別專案試跑｜Trovara 試跑中

entries: 64 listed, 64 in TODO

## Ready

- ask-4 ask 截圖｜事後查不回 — 讀過 lib/profile.js:47（`judge.images` 已有 ask/local/git 三值）和 commit d2becad0a 等六個；A1–A14 都已落地，只缺貼一張真截圖的實跑 — waiting on 使用者在 /fankeel-ask 貼一張截圖實跑
- ask-5 ask｜一次只收一題 — 讀過 skills/fankeel-ask/SKILL.md:36，scripts/judge.js 沒有一次收多題的程式；判決 :216-223 還有開放題，要在 plan 先定 — do now
- ask-6 ask｜一批判決沒有對照頁 — lib/judgepage.js 沒有批次對照頁；這條排在一次收多題之後 — waiting on 一次收多題（ask｜一次只收一題）落地
- compact-9 濃縮｜不保留使用者糾正 — hooks/compact.ts:48 的保留清單沒有使用者糾正；第一步先量一次已濃縮的對話 — do now
- dedup-1 規則文字去重｜只比整份記憶檔 — scripts/memory-check.js:198 段落比對已在 d0eff0b21 落地；`--rules` 列出 19 對、0 對判過，slimmer 的記憶對外掛那一步還沒做 — do now（只做剩下兩項）
- eval-4 評測｜不問哪裡難用 — lib/eval.js:21 已有 FEEDBACK_ASK，commit 7008ed0ac 已落地 — do now（只關閉）
- foreign-model-3 外部模型量測｜只認 Claude — lib/bench.js:537 的 ROLE_ARMS 只認 Claude，scripts/bench.js 沒有外部 runner；用假 runner 可以測，profile 預設關 — do now
- guard-20 guard｜find -name 放行全碟 — lib/guard.js:1443 已擋沒有 -maxdepth 的全碟 find（2ba06157b）；剩 agent 文件那句和主對話覆蓋要確認 — do now（確認後關閉）
- land-21 land｜自己開的程序沒收 — be8d689d5 已讓 land 收掉整棵程序樹；剩 task.js down 和沒有 worktree 的路徑要驗 — do now
- mockup-2 mockup 比對｜沒有 script — scripts/mockup-match.js 已存在（1078e57c3），render reviewer 和 verify 都會跑 — do now（只關閉）
- notify-3 通知｜gate 開出時手機收不到 — dist 的 lib、scripts、hooks、station-ui 都沒有推播程式；鎖屏的 iPhone 只能靠 APNs/FCM 叫醒 — do now（你選 Web Push 只送題目；這等於撤回 10-26 拿掉 ntfy 的決定）
- pane-21 Pane｜Desktop 實機沒點過 — 前四項已修，第五項要在真的 Claude Desktop 點六個分頁，session 做不到 — waiting on 使用者在 Desktop 實機點一次
- pane-33 Pane TODO｜其餘畫面沒畫 — .fankeel/render.json:30 已有 empty 狀態，182118e20 已落地；還沒有 render reviewer 給 ship — do now（拍圖確認後關閉）
- pane-34 Pane TODO｜survey 開著卻空白 — tests/pane-todo.test.js:157 和 :168 兩個例子都在（182118e20） — do now（修正只在 0.256.0 原始碼，要發版到 dist、更新外掛，再用這輪盤點實看）
- pane-35 Pane 本輪 TODO｜點不開 — hooks/pane-survey.ts:70 改成用開頭的 id 對（e3a35ec6f），但已安裝的 0.255.0 沒有這段 — do now（同上，發版後實看）
- station-117 `Shell.tsx`｜大字溢出 — 701cdea87 已讓頁首在大字時換行；還沒拍大字壓力圖 — do now（拍圖後關閉）
- station-ui-10 手機 /m 離開列｜305 寬破版 — Mobile.css:63 已加 `overflow-wrap: anywhere` — do now（拍 305/412 寬後關閉）
- station-ui-12 station 新 bundle｜沒重拍 — assets/station-v2 在 d2a8f95b8 重建，但 28888 還在跑舊的 dist — waiting on 外掛更新加 station 重啟（這輪發版後就能拍）
- station-ui-21 k-ready 計畫｜第三項沒做 — agents/fankeel-brain.md:134 和 users.md 的部分都已做；剩 Desktop 上點遠端 chip 和歸檔計畫 — waiting on Claude 官方支援從外部啟用目前 session 的 RC（你決定改成 Watch，計畫先歸檔）
- station-ui-24 盤點五頁面｜render 沒到 ship — GatePage.tsx:317 已有 gate-todos；鄰座 session 未追蹤的 station-gate 測試正在做；要等新 bundle 才能拍 — waiting on station 新 bundle（station-ui-12）上線
- survey-8 盤點 gate｜只給 md 無頁 — lib/stages.js:887 只在 survey 回 `page:` 行時才印連結；這台的 `gate.station` 是 off — waiting on 一次 `gate.station` 打開的盤點實跑
- tune-11 tune done｜巢狀請求整頁回滾 — scripts/tune.js:508-511 驗不過時把整頁寫回 `before`；done 一次只收一個 id — do now
- verify-11 禁用寫法表｜自己先開 task 層 — scripts/ban-check.js 和 suite.json 的 bans 已在 ead75cb5b 落地；task 層、retro 目標和 lenses 的拒絕還沒做 — do now（只做這三項）

## Needs a decision

- guard-21 全樹搜尋指令｜沒有時限 — lib/guard.js:281-293 只有 git 自己的 timeout，搜尋指令沒有時限 — do now（你選擋下加回收：guard 拒絕沒加 timeout 的全樹搜尋，監看程序收逾時孤兒）
- land-23 任務卡｜格式、架構圖、分層 — lib/taskcard.js:294-311 還是固定六段；scripts/task.js:1761 的 down 不寫卡，這是 bug；條目引的 land.js:296 已過時 — do now（你選先修 bug 與格式表，架構圖等 board 圖落地）
- pane-30 Pane｜遠端 chip 沒反應 — hooks/pane.ts:1040 已照使用者 11-25 選的做（c75c90ac3），不再是決定 — waiting on Claude 官方支援從外部啟用目前 session 的 RC（你決定遠端 chip 改成 Watch）

## Blocked

- audit-1 Trovara 文件｜等新機器再搬 — Trovara/.fankeel/docs.json 還是 phased，沒有新機器紀錄 — waiting on 新機器測試（重蓋今天日期）
- build-17 knip｜未用 export 檢查關著 — `npm view knip version` 是 6.48.0，和 11-24 一樣 — waiting on knip 認得 CJS namespace 的新版（重蓋日期）
- cache-2 閒置 agent｜等改版後重量 — conversation.js --rewrites 量 11-24 那個有 22 個子 agent 的 session：36 份紀錄，沒有一份到 1.5 倍；lib/children.js:58 — do now（條件已到，量測後關閉）
- cache-3 stage 等子｜逐個喚醒等重量 — 和 cache-2 用同一次量測 — do now（和 cache-2 一起關）
- chartroom-1 chartroom｜改動還沒補回上游 — Chartroom 上游 HEAD 還是 77bef70，使用者還沒說要抽出 — waiting on 使用者決定抽出（重蓋日期）
- foreign-1 別專案試跑｜Trovara 試跑中 — 11-26 到了；條目的 --project 名稱寫錯（實際是 F--ymlab-SBIR-ProjectWorkspace），換對後有 14 份紀錄 — do now（寫週報並修正名稱）
- station-103 station｜等版面重新設計任務 — 手機版已在 146991d1d 合併，剩手機三步實測 — waiting on 你自己用一段時間實測（你決定改成 Watch）
- test-19 測試｜整套太慢，等閒時重量 — tasklist 顯示 10 個 node.exe，門檻是 9 個以下 — waiting on 閒置的機器（重蓋日期）

## Watch

- audit-10 測試｜serve 重啟測試偶發紅 — 11-10 之後的 git log 沒有相關 commit — keep
- await-15 測試｜await 閘門頁偶發紅 — 沒有相關 commit — keep
- away-5 auto mode 硬停｜沒實測紀錄 — 沒有實測紀錄 — keep
- away-14 離開時｜MCP 伺服器詢問沒人接 — 沒有相關 commit — keep
- design-18 設計走查｜缺漏留言待量 — 11-14 蓋的章，還沒量 — keep
- entry-1 多平台交付｜等第二平台再定 — 還沒有第二平台的使用者 — keep
- entry-4 station 圖｜gate 標記未實測 — 真 gate 上還沒人標記 — keep
- explain-2 講解影片｜等發版需要時再做 — 還沒有需要 — keep
- flaky-1 測試｜reviewcheck 偶發紅 — 10-16 的紀錄是連續三次全綠 — keep
- flaky-3 測試｜inject 髒檔偶發紅 — 同上，沒再紅 — keep
- flaky-4 測試｜task-worktree 偶發紅 — 同上，沒再紅 — keep
- flaky-5 測試｜serve 整套下偶發紅 — 沒有再紅的 commit — keep
- flaky-6 station｜加入測試偶發紅 — 沒有再紅的 commit — keep
- foreign-model-4 別家訂閱工具｜Codex 觀望 — OpenAI 條款沒變 — keep
- foreign-model-5 Gemini 訂閱｜不准程式接 — Google 條款沒變 — keep
- model-3 主控 agent｜模型沒對照過 — 沒有換模型的訊號 — keep
- pane-18 Pane｜monitor、workflow 沒列 — 引擎還沒開背景清單 API — keep
- ponytail-1 Ponytail 借鏡｜兩項還沒收 — 前兩項已落地（5728c7a6、bf34b68d），只等下一個借鏡 — keep
- record-7 機器層設定｜換電腦時帶不走 — 還沒換電腦 — keep
- record-8 跨專案習慣｜記在單一專案 — 還沒有第二個專案要用 — keep
- render-2 渲染審查｜UI-TARS 還沒試成 — 沒有新進展 — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔 — 11-02 的紀錄要在 CC 2.1.316 重跑，我沒查目前版本 — keep
- stall-1 整機卡頓｜同步監看暫存檔 — 監看在 583d8630c 落地，之後沒有新的卡頓報告 — keep
- station-99 跨電腦讀檔｜沒指南沒實測 — 沒有相關進展 — keep
- survey-1 survey｜只認得內建的幾種語言 — 沒有相關進展 — keep
- survey-2 survey｜graphify 還不能接 — 沒有相關進展 — keep
- test-1 測試｜整套偶有重跑就好的紅 — 最後紀錄 10-21；flaky-9 的 commit 可能有關 — keep
- test-8 測試｜三個失敗原因未查明 — 最後紀錄 10-18 — keep
- test-14 測試｜整套才紅的兩個測試偶發 — 沒有相關進展 — keep
- tour-2 station 導覽｜已移除待重做 — 11-12 決定留在 Watch — keep

- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: agents/fankeel-mockup.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-design/SKILL.md — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/guard.js — not checked
- modules: hooks/inject.js — not checked
- modules: hooks/stop.js — not checked
- modules: hooks/touch.js — not checked
- modules: hooks/wrap-up.js — not checked
- modules: lib/dirty.js — not checked
- modules: lib/drift.js — not checked
- modules: lib/render.js — not checked
- modules: lib/stop.js — not checked
- modules: lib/suite.js — not checked
- modules: lib/taskcard.js — not checked
- modules: +15 more — not checked

planned, not built: 52 頁（map.md 列出），這輪的條目沒有一條是照 design-intent 頁做的
not found: none
unknown: 一次收多題的開放題（判決 :216-223）要在 plan 定；cache 量測只看了一個 session
skipped: 1585 個沒有宣告樣式的檔案和 3 個超過大小上限的檔案；這輪逐條讀條目和它引的檔，不靠掃描
users: docs/02-architecture/users.md
scale: none — 這輪沒有新畫面，只關閉和拍圖
considerations: stops=none; away=n; neighbours=docs/02-architecture/users.md
branch: main，鄰座 session 的未追蹤檔（hooks/pane-band.ts、多個 tests/station-*.test.js）也在這棵樹上
class: architectural — 盤點固定走 survey,plan,build,verify,land
route: unchanged

reads:
docs/90-agent/judgements/2026-11-25-orca-parallel-agents.md — 一次收多題和手機推播的判決，開放題在 :183-223
docs/90-agent/judgements/2026-11-23-ask-image-retention.md — 判決 107：ask 截圖留存，這輪只等實跑、不重做
docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md — 判決 108：取代 107 的 judge.images 三值設定
docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md — 濃縮保留使用者糾正和評測回饋的出處
docs/90-agent/judgements/2026-11-25-semantic-dedup-rules.md — 規則去重剩下兩項（判過的重複對、slimmer 比對）
docs/90-agent/judgements/2026-11-25-other-model-experiment.md — 外部模型 bench runner 的範圍，profile 預設關
docs/90-agent/judgements/2026-11-25-other-cli-subscription.md — Codex、Gemini 留 Watch，只做開源模型
docs/90-agent/todo/verify-11.md — 禁用寫法表剩下三項的完成條件

```json gate
{
  "plain": {
    "done": "我照你的要求，把這輪要做的 21 條用白話列在報告最上面。",
    "result": "7 條只關閉或拍圖確認，12 條要動手；遠端 chip 和手機實測照你說的改成 Watch。",
    "decide": "你要看完那份清單，再決定這 21 條要不要整批進 plan。",
    "risk": "一次收多題還有開放題要在 plan 定；鄰座 session 也在改 station 測試，所以 build 時可能撞檔。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點 11-26，照報告上那份 21 條清單進 plan 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "照清單 21 條進 plan：先關閉和拍圖的 7 條，再做要動手的 12 條。Pane 那兩條先發版再實看。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey，從清單挑掉或加回某幾條，例如先把一次收多題拿出這輪。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡，報告留著。下次回來從這份清單接著做。"
        }
      ]
    }
  ],
  "next": "TODO 盤點清單已列好，回來看完 21 條再選要不要進 plan"
}
```
