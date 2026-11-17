# Survey：TODO 全表盤點

> fankeel map — 2815 markdown files, 10 planned, not built, 663 retired, 890 undeclared（HEAD 0308b3fb6）

> fankeel survey — 4108 files, matching: handback, busy, stale, bench
> source: git
> skipped: 2 over the size cap, 1576 with no pattern for their extension

結論先說：你要重新設計 Pane，所以我把路線加上 design，三條 Pane 的 bug（計數、收合、打不開）併進這次重新設計，不另外修。你的其他三個答案已記下：stage.agents 退回 survey,build,verify；suite 紅了改成紅的檔各自單獨重跑，兩條合成一條；title 鉤子那條接受現況並關閉。這三條因此都改成 do now，加上原本的小修，共 25 條。

Pane 上一次任務才改過（Band 已刪掉，Pane 接手總覽，見 5ce39390e 與 9a261889d），可是你這次沒說要改成什麼，所以 design 第一件事是問你 Pane 現在哪裡不好用、要它回答什麼問題。

- do now：等待通知｜主控誤當最終報告；await｜誤讀證據 workflow；舊 await｜已交報告仍喊逾時；await busy｜自己寫檔也算忙；叫醒的 agent｜第二份報告丟失；commit.js｜成功仍回 2；guard｜限制遞迴搜尋；plugin｜更新時清舊版本；profile｜鍵對規則對照表；land SKILL｜超過位元組上限；docs｜station參考頁照舊頁寫；ask｜不開右側面板；Pane 計數｜卡住的算 running；Pane｜Agents 樹不能逐層收合；Pane｜Agents 畫面打不開；測試站｜沒人負責啟動；測試｜整套新冒負載紅燈；suite｜文件狀態測試分層；測試｜bench 分片移出快版；測試｜git 倉庫改複製樣板；測試｜擺場景改行程內呼叫；suite｜紅了整套重跑；suite --check｜負載擋 land；title 鉤子｜派工送兩次；額度｜站 agent 新設定待驗收

entries: 73 listed, 73 in TODO

## Ready

- agent-3 等待通知｜主控誤當最終報告 — scripts/await.js:293 的 `already awaiting` 仍只有一行，沒有列出 agent；條目寫明與 await-28、handback-1 一起做 — do now
- await-27 await｜誤讀證據 workflow — lib/handoff.js:815 `workflowOf` 取整份檔最後一行 `workflow:`，不略過程式碼區塊 — do now
- await-28 舊 await｜已交報告仍喊逾時 — lib/handoff.js:1097 只認等待開始之後的交回，之前交回、之後停下的情況沒涵蓋 — do now
- await-29 await busy｜自己寫檔也算忙 — lib/handoff.js:1189 `moved()` 沒排除 agent 自己的檔 — do now
- handback-1 叫醒的 agent｜第二份報告丟失 — hooks/relay-cap.js:35 只檢查長度；條目在等的 576fac653 已進 main — do now
- commit-9 commit.js｜成功仍回 2 — scripts/commit.js:505 之後沒有修正，先寫重現測試 — do now
- guard-17 guard｜限制遞迴搜尋 — lib/guard.js 沒有遞迴搜尋規則 — do now
- plugin-1 plugin｜更新時清舊版本 — scripts/ 只清 worktree，沒清 plugin 快取 — do now
- profile-5 profile｜鍵對規則對照表 — tests/hook-reads-profile.test.js 不存在，對照表沒寫 — do now
- skill-1 land SKILL｜超過位元組上限 — 檔案 33309 bytes，tests/skill-size.test.js:21 上限 33400（e2a55522d）；只剩關閉 — do now
- docs-18 docs｜station參考頁照舊頁寫 — station.md 仍寫舊名（`kpiHtml` 等），station-ui/src 找不到；1731 行要分段重寫；條目檔還沒 commit — do now
- entry-9 ask｜不開右側面板 — 沒有只為 ask 開的入口 — do now
- pane-21 Pane｜Desktop 實機沒點過 — 仍要真人在 Desktop 點；Pane 這次重新設計，所以等新版做完再點 — needs the user
- pane-26 Pane 計數｜卡住的算 running — hooks/pane-status.ts:551 仍把 `end === null` 全算 running，lib/agentends.js:17 `KEEP = 200`；併入 Pane 重新設計 — do now
- pane-27 Pane｜Agents 樹不能逐層收合 — 上次的 commit 只記了 TODO，hooks/pane-status.ts:559 仍是單層；併入 Pane 重新設計 — do now
- pane-28 Pane｜Agents 畫面打不開 — hooks/pane-status.ts:561 仍不設上限；併入 Pane 重新設計 — do now
- prose-1 報告寫法｜白話版待並排比較 — 仍要你看並排頁選一邊 — needs the user
- render-7 測試站｜沒人負責啟動 — .fankeel/render.json 沒有啟動欄位，scripts/render.js 沒有事前檢查 — do now
- flaky-9 測試｜整套新冒負載紅燈 — tests/inject.test.js 等檔沒有計時修正，原因要逐一重現 — do now
- suite-8 suite｜文件狀態測試分層 — .fankeel/suite.json 只有 nightly 一層 — do now
- test-24 測試｜bench 分片移出快版 — 10 個 tests/bench-role-*.test.js 都沒有 `@slow` — do now
- test-25 測試｜git 倉庫改複製樣板 — 沒有樣板倉庫的 helper；量大，先做前 15 檔 — do now
- test-26 測試｜擺場景改行程內呼叫 — 沒有行程內擺場景；與 test-25 同為加速路線的一步，但做法不同，不算重複 — do now

## Needs a decision

- archive-plan-1 計畫歸檔｜有延後步驟沒例外 — lib/stages.js:418 歸檔規則仍沒有例外 — needs the user
- cache-1 閒置 agent｜續派重寫快取 — scripts/await.js 續派前沒有閒置時間檢查 — needs the user
- down-land-1 收工｜沒整合紀錄也放行 — scripts/task.js:1517 `cmdDown` 只看等待者；land-stay-1 的修正只改了 `cmdLand` — needs the user
- entry-6 任務交件聯鎖｜五處防護缺口 — scripts/suite.js:429 只有讀不到紀錄的防護，五處缺口都還在 — needs the user
- entry-7 limits login 欄位｜沒人讀 — hooks/pane.ts:203 仍寫入，只有 lib/live.js 的 `sightOf` 讀；Pane 重新設計時可一起定 — needs the user
- entry-8 進行中帳號｜與花費頁不同 — lib/station.js:596 仍不讀 registry；1528be991 有沒有涵蓋未查 — needs the user
- handover-hands-1 交棒｜親手做步驟說法不一 — 11-16 以來沒有相關修正 — needs the user
- suite-6 suite｜紅了整套重跑 — lib/suite.js:330 `retryOnce` 仍只重跑一個檔；你選紅的檔各自單獨重跑 — do now
- suite-7 suite --check｜負載擋 land — 與 suite-6 同一個改動，合成一條做 — do now
- title-6 title 鉤子｜派工送兩次 — hooks/title.js:24 自 f90ba86f7 起 auto 模式不加標題；你選接受現況並關閉 — do now
- todo-10 TODO 寫手｜碰到問題當下就記 — 沒有程式可查 — needs the user

## Blocked

- audit-1 Trovara 文件｜等新機器再搬 — 沒有換機跡象 — waiting on 新機器
- build-17 knip｜未用 export 檢查關著 — `npm view knip version` 仍是 6.45.1 — waiting on knip 新版
- chartroom-1 chartroom｜改動還沒補回上游 — lib/chartroom 只有本地 commit — waiting on 你決定拆出去
- foreign-1 別專案試跑｜等 RH 環境備妥 — F:/ymlab/RH 仍沒有 `.fankeel/` — waiting on RH 跑滿一週
- phone-qr-1 iPhone 配對｜等真機驗證才關 — phone-qr-2 未發生 — waiting on 真 iPhone 掃 QR
- security-1 資安審查｜清單等另一專案定案 — sec-test 最後 commit 仍是 2026-09-02 — waiting on 另一專案定案
- test-19 測試｜整套太慢，等閒時重量 — 我量到 node.exe 10 個，條件是個位數；上次標 do now 是錯的 — waiting on node.exe 少於 10 個

## Watch

- quota-4 額度｜站 agent 新設定待驗收 — 11-17 量到 plan 總花費 $6.26，超過門檻；你選退回 survey,build,verify，改 profile 後關閉 — do now
- agent-2 Agent Teams｜判定暫不採用 — 沒有新變化 — keep
- audit-10 測試｜serve 重啟測試偶發紅 — 最新 suite.tap 沒紅 — keep
- await-15 測試｜await 閘門頁偶發紅 — 沒紅 — keep
- away-5 auto mode 硬停｜沒實測紀錄 — 沒有實測 — keep
- away-6 外部事件叫醒｜五前提未成立 — 前提未成立 — keep
- design-18 設計走查｜缺漏留言待量 — 之後只有一個有畫面的任務 — keep
- entry-1 多平台交付｜等第二平台再定 — 沒有第二平台 — keep
- entry-4 station 圖｜gate 標記未實測 — 對象是文件的 mermaid，不受改版影響 — keep
- explain-2 講解影片｜等發版需要時再做 — 沒人要 — keep
- flaky-1 測試｜reviewcheck 偶發紅 — 沒紅 — keep
- flaky-3 測試｜inject 髒檔偶發紅 — 沒紅 — keep
- flaky-4 測試｜task-worktree 偶發紅 — 這支沒紅，紅的是 land.test.js — keep
- flaky-5 測試｜serve 整套下偶發紅 — 沒紅 — keep
- flaky-6 station｜加入測試偶發紅 — 測試仍在 tests/station-serve.test.js:385，沒紅 — keep
- model-3 主控 agent｜模型沒對照過 — 沒有對照資料 — keep
- notify-3 通知｜gate 開出時手機收不到 — 沒有推播工作 — keep
- pane-18 Pane｜monitor、workflow 沒列 — 官方 API 沒變；Pane 重新設計時 design 會看它 — keep
- phone-qr-2 iPhone 配對｜真機還沒掃過 QR — 沒有真機紀錄 — keep
- ponytail-1 Ponytail 借鏡｜兩項還沒收 — 沒有事故 — keep
- record-7 機器層設定｜換電腦時帶不走 — 沒換電腦 — keep
- record-8 跨專案習慣｜記在單一專案 — 沒新事例 — keep
- render-2 渲染審查｜UI-TARS 還沒試成 — 花費沒成瓶頸 — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔 — 沒有新的 no verdict — keep
- stall-1 整機卡頓｜同步監看暫存檔 — 沒有整機卡頓 — keep
- station-99 跨電腦讀檔｜沒指南沒實測 — 沒試 Tailscale — keep
- survey-1 survey｜只認得內建的幾種語言 — 沒有新語言 — keep
- survey-2 survey｜graphify 還不能接 — 沒需要 — keep
- test-1 測試｜整套偶有重跑就好的紅 — 沒紅 — keep
- test-8 測試｜三個失敗原因未查明 — 沒再出現 — keep
- test-14 測試｜整套才紅的兩個測試偶發 — 沒紅 — keep
- tour-2 station 導覽｜已移除待重做 — 沒有展示需求 — keep

Watch 最舊的戳記是 2026-11-07，只過了 11 天，沒有一條滿 60 天，所以這次不問要不要留。其餘 needs the user 的條目留到下次巡查。

- modules: skills/fankeel-build/SKILL.md — not checked
- modules: hooks/agent-end.js — not checked
- modules: hooks/brief.js — not checked
- modules: hooks/budget.js — not checked
- modules: hooks/dispatch-gate.js — not checked
- modules: hooks/gate-write.js — not checked
- modules: hooks/gate.js — not checked
- modules: hooks/guard.js — touched
- modules: hooks/inject.js — not checked
- modules: hooks/resume.js — not checked
- modules: lib/gatereport.js — not checked
- modules: lib/landlog.js — not checked
- modules: lib/migrate-pack.js — not checked
- modules: lib/plain.js — not checked
- modules: lib/render.js — not checked
- modules: lib/scratch.js — not checked
- modules: lib/shelf.js — not checked
- modules: lib/stagegate.js — not checked
- modules: lib/stages.js — not checked
- modules: lib/station.js — not checked
- modules: +36 more — not checked

planned, not built: 10 頁（與上次巡查相同，這次的條目都不依它們）
not found: none
unknown: 你要 Pane 改成什麼（design 先問）；commit.js 回 2 還沒重現；flaky-9 的原因；entry-8 是否已由 1528be991 涵蓋
skipped: 1576 個沒有宣告樣式的檔（多為 JSON、HTML），2 個超過大小上限；這次的條目各自指名檔案，所以沒有派人讀
users: docs/02-architecture/users.md（上次任務已改成由 Pane 接手總覽；重新設計時 design 要更新它）
considerations: stops=none; away=n; neighbours=none
branch: main
class: architectural — Pane 重新設計是前端結構的改動，不是既有流程上的小修
route: fankeel — route: survey → design → plan → build → verify → land（audit 省略，因為巡查路線本來就不含 audit，verify 會逐條核對）

reads:
.fankeel/build/task-20261117T162222/survey-answer.md — 你這次的四個答案
hooks/pane-status.ts — Pane 的區塊、計數與 Agents 樹
hooks/pane.ts — Pane 寫入的欄位（含沒人讀的 login）
docs/02-architecture/users.md — 角色地圖，Pane 重新設計後要更新
docs/90-agent/todo/pane-27.md — Agents 樹收合的要求
docs/90-agent/todo/pane-28.md — Agents 畫面打不開的重現
docs/90-agent/todo/quota-4.md — 站 agent 設定退回的依據
.fankeel/build/task-20261117T162222/survey.md — 其餘 do now 的查證位置

```json gate
{
  "plain": {
    "done": "我照你的答案把路線加上 design，三條 Pane 的 bug 併進這次重新設計，另外三個答案也記下了。",
    "result": "這次做 25 條：Pane 重新設計先進 design，站 agent 設定退回、suite 單檔重跑、title 鉤子關閉，其餘是小修。",
    "decide": "要不要照這個範圍進 design，以及其餘小修跟 Pane 一起做還是先做。",
    "risk": "你還沒說 Pane 要改成什麼，所以 design 的範圍未知；reader 只讀不跑，commit.js 回 2 還沒重現；分支是 main。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 全表盤點，帶 Pane 重新設計與 24 條小修進 design？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 先問你 Pane 現在哪裡不好用、要它回答什麼，再畫版面給你看；計數、收合、打不開三條 bug 在新版一起解掉。"
        },
        {
          "label": "Stay in Survey",
          "description": "如果你要先說清楚 Pane 要改成什麼，或要縮小小修的範圍，留在 survey 重寫清單。"
        },
        {
          "label": "暫停",
          "description": "清單、你的四個答案與新路線都已存下，下次從這份 survey 接著進 design。"
        }
      ]
    },
    {
      "header": "小修排序",
      "question": "Pane 以外的小修（await 四條、測試加速、suite 重跑等）要怎麼排？",
      "multiSelect": false,
      "options": [
        {
          "label": "跟 Pane 同一個任務做 (Recommended)",
          "description": "小修不用等 design，plan 會把它們排在 Pane 前面先做，所以一次 land 全部。"
        },
        {
          "label": "這次只做 Pane",
          "description": "小修留在 TODO 等下一次巡查，所以這次的 plan 和 verify 較小。"
        },
        {
          "label": "小修先 land，Pane 另開任務",
          "description": "這個任務改成只做小修，Pane 重新設計另起一個 /fankeel 任務。"
        }
      ]
    }
  ],
  "next": "接著進 design：先問你 Pane 要改成什麼，再排其餘小修。"
}
```
