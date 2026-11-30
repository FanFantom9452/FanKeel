> map.js ran: 4346 markdown files, 94 planned, not built, 1063 retired, 1628 undeclared (HEAD b7384ee02)

> survey.js pane stalled waitingOn pendingWork — 4957 files; source: git; skipped: 3 over the size cap, 1744 with no pattern for their extension; excluded: archive/plan/decision/report roles

結論：三個地方（Stop hook、Pane、監控站）各自算 session 狀態，三種狀態裡只有「卡住」各處都有；「在等背景」和「做完」三處都沒有。

- lib/stop.js:157 — 交棒中有沒看過的 stuck 就安靜放行（狀態 a）
- lib/stop.js:159 — 有待回的背景工作就安靜放行（狀態 b）；hook 分不出是哪一條回了 null
- hooks/stop.js:116-150 — 交棒分支推三次後記 stuck；`askReplyReason`（lib/askreply.js:56）是現成的「回覆缺指定行就擋一次」
- hooks/pane-status.ts:130 — Pane 總覽的區塊順序 `OVERVIEW`；:1144 `awayBrief` 只印「離開中 N 分／卡住」
- hooks/pane-svg.ts:298 — 桌面版 Pane 畫 away 區塊的地方，新區塊要在這加分支
- station-ui/src/components/Mobile.tsx:96 — 手機列 `stateOf` 只有 等你／在跑／停下來／卡住
- station-ui/src/components/Now.tsx:78 — 現在頁 `runsOf` 只有 gate／run／quiet 三種圖示，沒有文字
- lib/mobile.js:101 — 監控站列的資料：gate、背景工作（lib/phone.js:147，有 `since` 可算等了多久）、away
- lib/panestate.js:1-7 — Pane 是 TS mod，不能 require lib/，同一份形狀寫兩次

- modules: skills/fankeel-ask/SKILL.md — not touched — 只講判官回覆，`askReplyReason` 不改
- modules: skills/fankeel-phone/SKILL.md — not checked
- modules: docs/01-guide/profile.md — not touched — 只提 `phone.hold`
- modules: scripts/station.js — touched — exports: none（伺服器入口，供 `/station/pane/<id>.json` 與列資料）
- modules: skills/fankeel-survey/SKILL.md — not touched — 只把 stop.js 當指令提到
- modules: docs/01-guide/tailscale-setup.md — not touched — 手機連線說明

planned, not built: none 與本題相關
doc differs: docs/01-guide/what-runs.md:19 說 stop.js 放行時什麼都不說，與判決要的提示行相反；改完要更新（目前與 lib/stop.js:19 `NUDGE_LIMIT = 3` 一致）
not found: 三處都沒有「做完」狀態；沒有任何開著的 TODO 已經要求這個狀態顯示
unknown: 「做完」要怎麼判定（task 收工？一輪結束且沒有待回工作？）；6/17 次交棒最後一段是英文，固定中文首行要不要跟 `model.lang`
skipped: 1744 個無宣告樣式的檔（多為 md 與資產），由四位讀者按主題讀過相關的；hooks/pane-agents.ts、lib/live.js 沒開
users: docs/02-architecture/users.md
scale: | Pane overview | 1 session | 1 session | 0 B over the network — the mod reads this machine's files |
considerations: stops=architectural; away=n; neighbours=none
branch: fk/5fa3f83c（worktree .fankeel/worktrees/5fa3f83c）
class: architectural — 結果是「使用者在對話最後一行、Pane、監控站三處看到同一個狀態」，要在 Stop hook、Pane mod 和監控站之間定一個共用的狀態定義，是三個子系統都依賴的介面
route: 6 stages: survey → design → plan → build → verify → land（task.js route，從 5 站升級）

reads:
lib/stop.js — 152-169 兩個安靜放行的條件，狀態 a、b 的判定點
hooks/stop.js — 116-150 擋下與放行的分支
lib/askreply.js — 56-82 現成的「缺行就擋」寫法
hooks/pane-status.ts — 130、1144、1229-1235 總覽區塊怎麼組
hooks/pane-svg.ts — 298 桌面版 Pane 的區塊畫法
station-ui/src/components/Mobile.tsx — 96、112 手機列的狀態詞
lib/mobile.js — 75-111 監控站列的資料來源
docs/90-agent/judgements/2026-11-30-handover-stops.md — 63-110 判決與兩行固定格式

```json gate
{
  "plain": {
    "done": "我讀了 Stop hook、Pane 和監控站三處程式，查了這些程式的由來，並把任務升成六站。",
    "result": "三處各自算狀態，「在等背景」和「做完」三處都沒有；Stop hook 在這兩種情況放行時一句話都不說。",
    "decide": "你要決定是否照 architectural 走，因為三處得共用一個狀態定義，所以多了 plan 這一站。",
    "risk": "「做完」怎麼判定還沒定；手機外掛的 skill 我沒讀；Pane 的 agent 區塊程式沒開。"
  },
  "questions": [
    {
      "header": "→Design",
      "question": "Survey -> Design | fankeel : 交棒暫停／在等／做完三種狀態，照 architectural 六站往下走？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Design (Recommended)",
          "description": "照六站走：design 先定三種狀態的共用定義，把 Pane 和監控站列的新舊畫面並排給你看，再寫 plan。也等於確認現有的使用者地圖 users.md。"
        },
        {
          "label": "Stay in Survey",
          "description": "改回 bounded 五站，不寫 plan 檔。但三處的狀態可能各自長歪，這次正是這樣才分不出來。"
        },
        {
          "label": "暫停",
          "description": "停在 survey，報告留著，之後再接著做。"
        }
      ]
    }
  ],
  "next": "等你在 survey gate 決定：照 architectural 六站進 design，或改回五站"
}
```
