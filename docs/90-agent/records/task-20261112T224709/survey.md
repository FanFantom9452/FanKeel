# Survey — TODO 全表盤點

結論先講：38 條開著的 TODO 我都逐條查過了，其中三條這次可以做（bench 停止訊息補測試、照文件核對一次 worktree land、在真瀏覽器驗任務卡與鑽入）。另有一條 Ready 的工作其實已經落地，只剩真 iPhone 驗證，所以要移到 Blocked。其餘 Blocked 的七條條件都還沒成立，要改蓋今天的日期；Watch 的 27 條都不到六十天，全部保留。沒有條目需要你當場決定。

> fankeel map — 2265 markdown files, 5 planned, not built, 551 retired, 564 undeclared（HEAD b5318a9ba）

> fankeel survey — 4096 files, matching: callerror, diagram.js, mobile.js, jsqr
> source: git
> skipped: 1 over the size cap, 1552 with no pattern for their extension
> declarations: lib/bench.js:355 function callError(r)；assets/station/diagram.js 的函式 296 個（列出 25 個）

- do now：bench 停止訊息沒測試；實走一次 worktree land；任務卡與鑽入沒在真瀏覽器看過

entries: 38 listed, 38 in TODO（`todo.js list` 最後一行是 38 open）

## Ready

- bench-1 bench 停止訊息沒測試：我打開了 scripts/bench.js:160-161，「call N of M: <callError>」這行停止訊息還在。tests/benchcap.test.js:52-55 把整個步驟換成假的，從來沒走到這一行，所以把它換成 null 不會有測試轉紅。 — do now
- land-16 實走一次 worktree land：條件裡的事件已經發生，因為 605f7e5a 這個 worktree 任務在 11-13 已經 land 了（docs/90-agent/records/2026-11.md:1535，merge a15381dfe）。可是它是照 queued.sh（收工清單）收尾的，沒有人拿它對照 skills/fankeel-land/SKILL.md 的 worktree 順序。另外 `.fankeel/worktrees/605f7e5a` 與 `48f63efa` 兩個目錄還在，fk/* 分支卻已經不見了，看起來 `land.js clean` 沒有收乾淨。要做的是讀它的 land.md 與 queued.sh，對照文件，把不一致的地方改掉。 — do now
- phone-qr-1 iPhone 掃配對 QR：條目本文記著程式碼 11-06 已落地（158e47ef6、57f1da3cd），只剩真 iPhone 驗證，而這件事已經由 Watch 的「在真的 iPhone 上驗證配對 QR」追蹤。所以這條要移到 Blocked，寫 `after:` 那一條做完。 — waiting on 真 iPhone 配對驗證完成
- station-96 任務卡與鑽入沒在真瀏覽器看過：assets/station/diagram.js 從 11-10 以來只多了 8ee73a551 與 4743bb429 兩個 commit，本條也沒有任何截圖紀錄寫回來。Chrome 的完整路徑已經設定在 `FANKEEL_BROWSER`。 — do now

## Needs a decision

（沒有條目）

## Blocked

- audit-1 Trovara 的 docs 搬到 preset：它等的是你換到新機器，這件事本機查不到，所以要改蓋今天的日期。 — waiting on 使用者換新機器測試
- build-17 knip unused exports 未開：今天跑 `npm view knip version` 是 6.45.1，跟 11-11 量過的是同一版，沒有新版可以試。 — waiting on knip 認得 CJS namespace 的新版
- chartroom-1 chartroom 改動補回上游：上游 Chartroom 的 HEAD 還是 77bef70（2026-10-08），你 11-09 決定先不動外部 repo。 — waiting on 決定把 chartroom 獨立拉出去
- design-16 三種設定並排畫同一張示意頁：規則那一半已經做完（skills/fankeel-design/SKILL.md:83 與 agents/fankeel-mockup.md:40 都有 `## Use`），每週額度有沒有重置我沒有查。 — waiting on 每週用量重置
- foreign-1 在別的專案跑一週，數崩壞：F:/ymlab/RH 存在（HEAD 5a84ff6f，11-01），但裡面沒有 `.fankeel`，所以那一週還沒開始。 — waiting on RH 用 fankeel 跑滿一週
- security-1 Security lens 交本地模型篩：F:/ymlab/sec-test 最後一次 commit 仍是 9bc8d8e（2026-09-02），GitHub 上的版本我沒有查。 — waiting on AI CODING SECURITY 定出共用清單
- test-19 整套：拆最長檔，再量並行數：今天機器上有 15 個 node.exe 在跑，條件要求降到個位數，所以還不能重量。 — waiting on 機器閒下來

## Watch

這 27 條我都讀了 timing 與 stamp。最舊的是 11-07，沒有一條滿六十天；quota-4 等的日期是 11-18，也還沒到。

- agent-2 Agent Teams 能不能進 fankeel（stamp 11-09） — keep
- audit-10 serve.test 377-411 不穩（11-12） — keep
- await-15 await 測試偶發紅（11-07） — keep
- away-5 確認 auto mode 硬停實測（11-08） — keep
- away-6 外部事件叫醒、無人值守開工（11-09） — keep
- entry-1 多目標交付要不要 compiler（11-07） — keep
- entry-4 station 圖需要真瀏覽器驗證（11-07） — keep
- explain-2 發版時做講解影片（11-07） — keep
- flaky-1 reviewcheck 偶發失敗（11-07） — keep
- flaky-3 inject 髒檔測試偶發失敗（11-07） — keep
- flaky-4 task-worktree 偶發失敗（11-07） — keep
- flaky-5 serve 測試整套負載下偶發失敗（11-07） — keep
- flaky-6 station 加入測試偶發失敗（11-07） — keep
- model-3 brain 該用 opus 還是 sonnet（11-07） — keep
- notify-3 通知做回來，不走第三方（11-12） — keep
- pane-18 monitor 與 workflow 清單（11-07） — keep
- phone-qr-2 在真的 iPhone 上驗證配對 QR（11-11） — keep
- ponytail-1 Ponytail 5.3.2 比較與借鏡（11-07） — keep
- quota-4 plan、audit 交站 agent 驗收（11-11，等 11-18） — keep
- render-2 本地模型篩渲染審查（11-07） — keep
- stage-agents-10 allow 規則下 no verdict 再現（11-07） — keep
- survey-1 Unlisted language patterns（11-07） — keep
- survey-2 graphify 接為查詢工具（11-07） — keep
- test-1 station-cli 測試偶爾逾時（11-07） — keep
- test-8 並行測試撞 Windows 認可上限（11-07） — keep
- test-14 全套才紅的兩個測試（11-07） — keep
- tour-2 station 導覽之後做回來（11-12） — keep

- modules: assets/station/mobile.js — not touched — 只有 phone-qr-1 牽涉它，而那條是移到 Blocked，不改程式
- modules: docs/01-guide/development.md — touched — land-16 核對 worktree 順序時，這頁和 land skill 要一起改

planned, not built: docs/90-agent/plans/2026-11-03-patrol-a-worktree.md、2026-11-03-patrol-index.md、docs/90-agent/reference/improvement-brief.md（兩頁 bench 夾具略過）
not found: none（callError、diagram.js、mobile.js、jsqr 都有找到）
unknown: 每週額度有沒有重置；station-96 的 Esc 與平移還原需要腳本操作瀏覽器，render 工具做不做得到還沒確認
skipped: 1552 個檔沒有宣告樣式，列出來的是 JSON、設定與 license 這一類，跟四條 Ready 的程式碼都無關，所以沒有派 reader；另外 1 個檔超過大小上限，只回報數字
users: docs/02-architecture/users.md。它已經過時，因為 Frame 一節寫 package.json 沒有 dependencies，也沒有提到 /v2；實際上 station-ui/package.json 有 react 19.3.1 與 vite 8.3.8，並且掛在 /v2（lib/remote.js:29）。plan 要排一個 task 更新它
considerations: stops=none; away=n; neighbours=none
class: architectural — 盤點走的固定路線就是 survey,plan,build,verify,land
route: unchanged

reads:
scripts/bench.js — 160-161 行的停止訊息就是要補測試的那一行
tests/benchcap.test.js — 52-55 行的假步驟繞過了上面那一行
skills/fankeel-land/SKILL.md — 要拿來對照 worktree land 順序的文件
.fankeel/build/task-20261111T232250/land.md — 605f7e5a 實際怎麼 land 的
.fankeel/build/task-20261111T232250/queued.sh — 它實際跑的收工指令
assets/station/diagram.js — 任務卡與鑽入的程式碼
docs/02-architecture/users.md — 要補上 /v2 與 station-ui 的使用者地圖

```json gate
{
  "plain": {
    "done": "我逐條查了 TODO 的 38 條：打開它們連到的程式碼，讀了 git log、registry 與上游版本。",
    "result": "這次可以做三條：bench 停止訊息補測試、照文件核對一次 worktree land、在真瀏覽器驗任務卡；另外一條要移到 Blocked，其餘都蓋日期或保留。",
    "decide": "你要決定的是：是否照這三條做 plan，並一起更新已經過時的使用者地圖。",
    "risk": "我沒查每週額度有沒有重置；任務卡的 Esc 與平移還原要用腳本操作真瀏覽器，現有工具做不做得到還沒確認。"
  },
  "questions": [
    {
      "header": "Survey→Plan",
      "question": "Survey -> Plan | fankeel : TODO 全表盤點，照這三條做 plan 嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "plan 排四件：bench 測試、對照 land、驗任務卡、補 users.md；並確認 guest：哪個 session 要我 / 等 gate 的 session / 浮窗選項（1 步）。"
        },
        {
          "label": "Stay in Survey",
          "description": "留在 survey 改某條的處置或使用者地圖，例如把 worktree land 那條留到下一個 worktree 任務。"
        },
        {
          "label": "暫停",
          "description": "這次先不做，不動任何檔案；盤點結果留在 survey.md，下次從 plan 接著做。"
        }
      ]
    }
  ],
  "next": "TODO 全表盤點：從 plan 接著做，處理三條 do now 與 users.md 的 /v2"
}
```
