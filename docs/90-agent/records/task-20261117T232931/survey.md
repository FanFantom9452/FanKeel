# Survey：TODO 全表盤點

> fankeel map — 2859 markdown files, 10 planned, not built, 686 retired, 901 undeclared（HEAD 7666bca9b）

> fankeel survey — 4137 files, matching: todo, patrol
> source: git
> skipped: 2 over the size cap, 1576 with no pattern for their extension
> excluded: 686 archive, 7 plan, 130 decision, 1192 report files

結論先講：56 條未關的 TODO 全部查過，照你五輪的回答，要在這個任務裡動手的現在有 20 條（其中 5 條是關掉 entry，1 條是把別專案試跑改成本地 Trovara），另外 Pane 底部那幾列與花費頁的帳號名要重新設計。上一輪 12 條你保留 10 條、關掉 2 條。這一輪再問 12 條 Watch，最後一輪剩 2 條 Watch 與兩條決定題（login 欄位、進行中帳號）。檢查由 5 個 `fankeel-reader`（sonnet）分組完成，我親手打開了引用的每一個 path:line 再收下。

- do now：ask entry｜正式任務接不走；ask entry｜可能觸發自動壓縮；docs｜七條引用行號漂移；guard｜遞迴搜尋還有漏洞；design｜`design.skill`未注入；suite 鎖｜EPERM 直接丟出；任務交件聯鎖｜五處防護缺口；報告寫法｜白話版待並排比較；profile｜`land.push` 仍擋；交棒｜親手做步驟說法不一；收工｜沒整合紀錄也放行；計畫歸檔｜有延後步驟沒例外；TODO 寫手｜碰到問題當下就記；閒置 agent｜續派重寫快取；別專案試跑｜等 RH 環境備妥；iPhone 配對｜等真機驗證才關；iPhone 配對｜真機還沒掃過 QR；資安審查｜清單等另一專案定案；Agent Teams｜判定暫不採用；外部事件叫醒｜五前提未成立

新增（不在 TODO 裡）：花費頁的帳號預設名只寫幾點，要改成寫星期幾幾點重置。station-ui/src/lib/spend.ts:75 的 `accountsOf` 把沒取名的帳號叫成 `a.hm + ' 帳號'`（例如「12:00 帳號」），同一行的 `reset` 其實已經算出 `週${WD[a.wd]} ${a.hm} 重置`，所以改成「週四 12:00 重置的帳號」這種寫法只要用現成的星期。現有 TODO 沒有一條管這件事：進行中帳號｜與花費頁不同講的是顯示哪一個帳號，limits login 欄位｜沒人讀講的是 login 欄位。這是前端字樣，跟 Pane 底部一起進 design 畫給你看。

entries: 56 listed, 56 in TODO

## Ready

- ask-2 ask entry｜正式任務接不走 — scripts/task.js:594 與 :1582 仍只認 `stage === 'init'` — do now
- ask-3 ask entry｜可能觸發自動壓縮 — hooks/inject.js:116 與 hooks/compact.ts:27-30 的 `isActive` 只排除 init，所以 ask entry 會被當成在跑的任務 — do now
- docs-19 docs｜七條引用行號漂移 — `node scripts/docs-check.js` 仍印 registry.md:36、:38、subagents.md:88、:602、todo/model-3.md:12 的 moved 行，另多出 registry.md:33、:34 — do now
- guard-18 guard｜遞迴搜尋還有漏洞 — lib/guard.js:1224 `recursiveSearchReason` 仍在，四種寫法沒有逐一實測 — do now
- pane-21 Pane｜Desktop 實機沒點過 — 只讀了 entry，要有人在真 Desktop 上點六個 tab — needs the user（下一輪問）
- profile-7 design｜`design.skill`未注入 — skills/fankeel-design/SKILL.md:144 仍寫 injected，lib、hooks、scripts 只有 lib/profile.js 定義與解析這個鍵 — do now
- prose-1 報告寫法｜白話版待並排比較 — 你選了兩版並排比：build 做並排頁，你在 verify 挑一邊 — do now
- suite-9 suite 鎖｜EPERM 直接丟出 — lib/suitelock.js:158 `if (e.code !== 'EEXIST') throw e;` 仍在（:122 是 linkSync 的回退，不是這一處） — do now

## Needs a decision

- archive-plan-1 計畫歸檔｜有延後步驟沒例外 — lib/stages.js:418 歸檔規則沒有例外；你選了有延後的親手步驟就不歸檔 — do now
- cache-1 閒置 agent｜續派重寫快取 — 你選了閒置超過 5 分鐘就改派新的 agent 並給交接檔路徑 — do now
- down-land-1 收工｜沒整合紀錄也放行 — scripts/task.js:1517-1545 `cmdDown` 只查等待者；你選了印一行提醒、照樣放行 — do now
- entry-6 任務交件聯鎖｜五處防護缺口 — scripts/suite.js:468-474 `recordTaskBaseline` 直接覆寫基準，第一條確認；五條都是缺防護，沒有真正的替代方案，所以改列 do now
- entry-7 limits login 欄位｜沒人讀 — hooks/pane.ts:203、:217 寫入，lib/quota.js 不讀 — needs the user（下一輪問）
- entry-8 進行中帳號｜與花費頁不同 — lib/station.js:596 `accountFor` 沒變 — needs the user（下一輪問）
- handover-hands-1 交棒｜親手做步驟說法不一 — lib/stages.js:689 `HANDOVER_ASK` 沒提親手做的步驟；你選了只改說法，讓文字符合現在的行為 — do now
- profile-6 profile｜`land.push` 仍擋 — lib/guard.js:1067 仍印 no profile key lets a push run after the handover；你說 profile 允許就以 profile 為準，所以改成 `land.push` 為 true 時交棒後放行 push，並加測試 — do now
- station-103 station｜又變得難用 — station-ui/src/lib/poll.js:11 `POLL_MS = 3000`，你選了重新設計版面，要另開一個任務 — waiting on station 版面重新設計的任務
- todo-10 TODO 寫手｜碰到問題當下就記 — agents/ 沒有 todo 寫手，scripts/record.js:219 只查 id；你選了換站檢查 found: 區塊與新增寫手 agent 兩者都做 — do now

## Blocked

- audit-1 Trovara 文件｜等新機器再搬 — 條件是使用者換新機器 — 你勾了保留 — waiting on 新機器
- build-17 knip｜未用 export 檢查關著 — `npm view knip version` 仍是 6.45.1，knip.json:4 仍排除 exports — 你勾了保留 — waiting on knip 新版
- chartroom-1 chartroom｜改動還沒補回上游 — lib/chartroom 自 11-14 沒有新 commit — 你勾了保留 — waiting on 使用者判定可以拆出
- foreign-1 別專案試跑｜等 RH 環境備妥 — F:/ymlab/RH 只有 AGENTS.md 與 CLAUDE.md — 你說 RH 那個先刪、先拿本地 Trovara 測試，所以 entry 改寫成在本地 Trovara 試跑一週 — do now
- phone-qr-1 iPhone 配對｜等真機驗證才關 — phone-qr-2 仍是 watch — 你沒勾保留，關掉 — do now
- security-1 資安審查｜清單等另一專案定案 — F:/ymlab/sec-test 最後 commit 仍是 2026-09-02 — 你沒勾保留，關掉 — do now
- test-19 測試｜整套太慢，等閒時重量 — `tasklist` 數到 18 個 node.exe，門檻是個位數 — 你勾了保留 — waiting on 機器閒下來

## Watch

- agent-2 Agent Teams｜判定暫不採用 — lib、hooks 沒有 AGENT_TEAMS — 你沒勾保留，關掉 — do now
- audit-10 測試｜serve 重啟測試偶發紅 — 02c71c72d 修正早於 entry，之後沒有新的紅 — 你勾了保留 — keep
- await-15 測試｜await 閘門頁偶發紅 — tests/await.test.js 只有改標題的 commit — 你勾了保留 — keep
- away-5 auto mode 硬停｜沒實測紀錄 — git 沒有實測紀錄 — 你勾了保留 — keep
- away-6 外部事件叫醒｜五前提未成立 — 沒有相關 commit — 你沒勾保留，關掉 — do now
- design-18 設計走查｜缺漏留言待量 — 沒有數 11-14 之後的畫面任務 — keep
- entry-1 多平台交付｜等第二平台再定 — 沒有 Gemini 或 Codex 宿主的 commit — keep
- entry-4 station 圖｜gate 標記未實測 — 11-12 排到有人在場的 verify，結果沒寫回 — keep
- explain-2 講解影片｜等發版需要時再做 — keep
- flaky-1 測試｜reviewcheck 偶發紅 — 11-01 之後沒有改動 — 你勾了保留 — keep
- flaky-3 測試｜inject 髒檔偶發紅 — 567200c94 改的是另一個測試 — 你勾了保留 — keep
- flaky-4 測試｜task-worktree 偶發紅 — 11-01 之後沒有改動 — 你勾了保留 — keep
- flaky-5 測試｜serve 整套下偶發紅 — 與 audit-10 同檔但測的是 probe 與 health，不是重複 — 你勾了保留 — keep
- flaky-6 station｜加入測試偶發紅 — 11-01 之後沒有改動 — 你勾了保留 — keep
- model-3 主控 agent｜模型沒對照過 — lib/stages.js:856 仍是 design、plan 用 opus — 你勾了保留 — keep
- notify-3 通知｜gate 開出時手機收不到 — 沒有 lib/notify.js — keep
- pane-18 Pane｜monitor、workflow 沒列 — 引擎還沒有 tasks 的 API — keep
- phone-qr-2 iPhone 配對｜真機還沒掃過 QR — jsQR 已在，真機沒試 — 你沒勾保留，關掉 — do now
- ponytail-1 Ponytail 借鏡｜兩項還沒收 — 最後紀錄 10-25 — keep
- record-7 機器層設定｜換電腦時帶不走 — lib/migrate-pack.js 沒有 profile 部分 — keep
- record-8 跨專案習慣｜記在單一專案 — keep
- render-2 渲染審查｜UI-TARS 還沒試成 — keep
- stage-agents-10 權限｜auto 模式偶爾擋下寫檔 — 等 2.1.316 重測 — 你勾了保留 — keep
- stall-1 整機卡頓｜同步監看暫存檔 — 583d8630c 的 watchdog 已涵蓋手動快照步驟，內文該改寫 — 你勾了保留，內文的手動快照步驟已由 watchdog 涵蓋，之後再改寫 — keep
- station-99 跨電腦讀檔｜沒指南沒實測 — keep
- survey-1 survey｜只認得內建的幾種語言 — keep
- survey-2 survey｜graphify 還不能接 — keep
- test-1 測試｜整套偶有重跑就好的紅 — tests/todo-check-folder.test.js:230 仍複製 git.exe — 你勾了保留 — keep
- test-8 測試｜三個失敗原因未查明 — 最後紀錄 10-18 — 你勾了保留 — keep
- test-14 測試｜整套才紅的兩個測試偶發 — 可能與 flaky-9 重疊，沒打開 flaky-9 — 你勾了保留 — keep
- tour-2 station 導覽｜已移除待重做 — keep

- modules: scripts/task.js — touched
- modules: hooks/inject.js — touched
- modules: lib/guard.js — touched
- modules: lib/suitelock.js — touched
- modules: scripts/suite.js — touched
- modules: scripts/ledger.js — touched
- modules: agents/fankeel-brain.md — not checked
- modules: agents/fankeel-judge.md — not checked
- modules: agents/fankeel-render-reviewer.md — not checked
- modules: docs/01-guide/concepts.md — not checked
- modules: docs/01-guide/design.md — not checked
- modules: docs/01-guide/development.md — not checked
- modules: docs/01-guide/getting-started.md — not checked
- modules: docs/01-guide/profile.md — not checked
- modules: docs/01-guide/scanners.md — not checked
- modules: docs/01-guide/station.md — not checked
- modules: docs/01-guide/tailscale-setup.md — not checked
- modules: docs/01-guide/troubleshooting.md — not checked
- modules: docs/01-guide/what-runs.md — not checked
- modules: skills/fankeel-ask/SKILL.md — not checked
- modules: skills/fankeel-build/SKILL.md — not checked
- modules: skills/fankeel-init/SKILL.md — not checked
- modules: skills/fankeel-land/SKILL.md — not checked
- modules: skills/fankeel-plan/SKILL.md — not checked
- modules: skills/fankeel-survey/SKILL.md — not checked
- modules: skills/fankeel-verify/SKILL.md — not checked
- modules: +24 more — not checked

planned, not built: patrol-a-worktree 與 patrol-index（2026-11-03）、handover-land 的五份計畫（2026-11-16）、improvement-brief.md、bench 的兩份 truncate 計畫；這次盤點不依它們設計。
not found: none
unknown: 沒有讀 11-01 之後任何一次整套的 suite.tap，所以「整套再紅一次」的 Watch 是否已觸發沒有查證；guard-18 的四種寫法沒有逐一實測。
skipped: 1576 個沒有宣告樣式的檔與 2 個超大檔沒打開，因為這次盤點只看各 entry 引用的位置，不需要掃描它們。
users: docs/02-architecture/users.md（last_verified 2026-11-18，這次沒有再對照程式）
considerations: stops=none; away=n; neighbours=none
branch: main（base main，ahead 0，behind 0）
class: architectural — patrol 路線，加上 design，因為 Pane 的 TODO 數與底部文字是前端改動，要先畫給你看。
route: now: survey → design → plan → build → verify → land（task.js route 輸出）

reads:
station-ui/src/lib/spend.ts — 75 行帳號預設名只用 a.hm
hooks/pane-status.ts — todoBlock 與 775 行只在 station 開著時畫 TODO
hooks/pane.ts — 826 行沒有 station 就不讀 TODO
docs/90-agent/todo/entry-6.md — 五條防護的完整描述
scripts/suite.js — --task-baseline 與 --task 的防護位置（約 468 行）
lib/guard.js — recursiveSearchReason（1224 行）
scripts/task.js — ask entry 接手（594、1582 行）
hooks/compact.ts — isActive（27-30 行）
lib/suitelock.js — acquire 的 EEXIST 判斷（158 行）
skills/fankeel-design/SKILL.md — design.skill 那句（144 行）

```json gate
{
  "plain": {
    "done": "我照你的勾選保留 10 條 Watch，關掉 Agent Teams 與外部事件叫醒兩條。",
    "result": "要動手的現在有 20 條，加上 Pane 底部與帳號名兩件前端改動；這一輪再問 12 條 Watch。",
    "decide": "你要在三題裡勾出要保留的 Watch，或直接進 design。",
    "risk": "Watch 只查了 git 與程式，沒有實際試這些事件；分支是 main。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : TODO 全表盤點，討論完第三批 12 條 Watch 就進 design 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "design 先畫 Pane 底部與帳號名，之後 plan 排 20 條；沒問到的 2 條 Watch 與兩條決定題照舊保留。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 問最後一輪：2 條 Watch，以及 login 欄位、進行中帳號兩條決定題。"
        },
        {
          "label": "暫停",
          "description": "清單和你的回答先存著，什麼都不做；之後回來從 design 接著走。"
        }
      ]
    },
    {
      "header": "畫面與展示",
      "question": "畫面與展示第五批：勾選要保留的，沒勾的關掉。",
      "multiSelect": true,
      "options": [
        {
          "label": "設計走查效果待量",
          "description": "11-14 加了設計走查，要等三個有畫面的任務做完，看缺漏留言是否降到一半。建議保留。"
        },
        {
          "label": "station 圖 gate 標記",
          "description": "mermaid 圖可拖拉已拍到，還沒人在真 gate 頁標記 node 並送出。建議保留。"
        },
        {
          "label": "講解影片",
          "description": "3Blue1Brown 風格的講解影片，等發版或對外展示需要時再做。"
        },
        {
          "label": "station 導覽重做",
          "description": "11-02 導覽頁整組刪掉，等你要對外展示 station 或錄導覽時再做。"
        }
      ]
    },
    {
      "header": "工具與通知",
      "question": "工具與通知第六批：勾選要保留的，沒勾的關掉。",
      "multiSelect": true,
      "options": [
        {
          "label": "手機收不到 gate 通知",
          "description": "拔掉 ntfy.sh 後沒有手機推播，等有不靠第三方的送法。建議保留。"
        },
        {
          "label": "Pane 沒列 monitor",
          "description": "Pane 只列背景 shell，要等引擎提供 tasks 清單才列得出 monitor 與 workflow。"
        },
        {
          "label": "UI-TARS 渲染篩選",
          "description": "想用本機模型先篩截圖，moondream 不夠用、UI-TARS 下載被擋。等花費成瓶頸。"
        },
        {
          "label": "Ponytail 兩項借鏡",
          "description": "符號地圖與成對基準兩項沒做，等 reviewer 回報難以逐條指認再說。"
        }
      ]
    },
    {
      "header": "搬家與掃描",
      "question": "搬家與掃描第七批：勾選要保留的，沒勾的關掉。",
      "multiSelect": true,
      "options": [
        {
          "label": "機器層設定帶不走",
          "description": "搬家 ZIP 不含機器層 profile，換電腦要手動重設。等要換電腦時做。建議保留。"
        },
        {
          "label": "跨專案習慣",
          "description": "記憶依資料夾分開，別的專案讀不到通用習慣；等再發生一次就搬到使用者層。"
        },
        {
          "label": "跨電腦讀檔指南",
          "description": "Tailscale 加 VS Code 遠端讀別台的檔，沒寫指南也沒試過。"
        },
        {
          "label": "survey 只認內建語言",
          "description": "掃描只認十種語言，等某個 repo 需要第十一種。"
        }
      ]
    }
  ],
  "next": "TODO 盤點：20 條動手加兩件前端改動，這一輪問第三批 12 條 Watch。"
}
```
