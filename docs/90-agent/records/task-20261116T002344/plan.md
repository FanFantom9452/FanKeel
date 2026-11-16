docs/90-agent/plans/2026-11-16-neighbour-notify-index.md — 10 tasks，分四組（已 commit：c513917a9..5bda2a2ca）

計畫超過一份 3 個任務的上限，所以拆成一份索引和四份組計畫。設計的 A 與 B 共用 `lib/registry.js`，所以兩塊的程式放進同一組 `reg`。規則文字、決策頁和版本號放進 `rules` 組，排在最後跑，因為 `scripts/version.js` 會改寫每個 skill 的 `version:` 行。

reg 組（`2026-11-16-neighbour-notify-reg.md`）：
1. registry 的 `neighbourIn`、`waitLine`、`notifyLines`，加上 `waitersOn` 帶出 `host` — `lib/registry.js:1210-1505`、`tests/neighbour-notify-lib.test.js`
2. `task.js next` 印 `wait:` 行，`land` 與 `down --force` 印 `notify:` 行，並附使用者指定的完成測試 — `scripts/task.js:1247-1934`、`tests/neighbour-notify.test.js`、`tests/task-waiters.test.js`
3. `hooks/stop.js` 遇到「等鄰座卻沒登記」的暫停時擋一次 — `hooks/stop.js`、`lib/stop.js`、`tests/stop-neighbour.test.js`

wait-commit 組（`2026-11-16-neighbour-notify-commit.md`）：
4. `wait.js` 只在被等者的 commit 進來時醒 — `scripts/wait.js`、`tests/wait-trailer.test.js`

station 組（`2026-11-16-neighbour-notify-station.md`）：
5. 站頁資料帶出 `waiting` 與 `waitedBy` — `lib/station.js:470-1200`、`lib/mobile.js:93-103`、`tests/station-waiting-data.test.js`
6. 桌面總覽畫等待標示 — `assets/station/live-page.js`、`live-page.css`、`tests/station-waiting-desktop.test.js`
7. 手機首頁畫等待標示 — `assets/station/mobile.js`（兩段行號範圍）、`mobile.css`、`tests/station-waiting-mobile.test.js`

rules 組（`2026-11-16-neighbour-notify-rules.md`）：
8. 在 controller 規則加暫停規則，並改 fankeel skill 的 gate 表與 Stand down 列 — `lib/stages.js`、`skills/fankeel/SKILL.md`、`tests/neighbour-rules.test.js`
9. build skill 與 land skill 引用同一條規則，land 照 `notify:` 行送訊息 — `skills/fankeel-build/SKILL.md`、`skills/fankeel-land/SKILL.md`
10. 寫決策頁，並發版 0.231.0 — `docs/03-decisions/2026-11-16-neighbour-notify.md`、`docs/03-decisions/2026-11-13-neighbour-waiter.md`、`package.json`

build order：reg 和 wait-commit 同時跑，station 等 reg 做完，rules 等前三組全部做完。10 個任務都由 implementer 用 sonnet 實作（這是 floor），畫面的兩個任務另請 render reviewer 拿 mockup 對照。

constraints: 8、8、13、12 行，各組計畫自己跑 map.js 產生
lint: 索引 clean，station 組 clean；reg、wait-commit、rules 三組各有 1 行 `flow F1`，它屬於 station 組，那邊已經認領
reviewer: 四位 fankeel-reviewer 審過，3 位回 clean。rules 組的 reviewer 提出 1 項：Stand down 列沒寫明「先送完 notify 才問 gate」。我判定這不算缺口，因為 `down` 是收尾的最後一步，後面沒有 gate（`skills/fankeel/SKILL.md:420`）。另外，planner 回報的 2 個缺口已在 review 前補上：`tests/task-waiters.test.js:100` 的斷言改為 reg 組擁有並更新；`lib/mobile.js` 的 `rowOf()` 原本不帶新欄位，改由 station 組第 5 項補上。
neighbours: `task.js intends` 記下 28 條路徑，沒有任何鄰座重疊（none）。

有三件事沒查證，需要你知道：
- wait-commit 組選了比設計更嚴的規則：第三方 session 的 commit 也不會叫醒等待者。這是照待辦 wait-2 的寫法，有測試鎖住。
- rules 組改 skill 文字後，位元組只剩幾個的餘量（fankeel skill 38894/38900）。鄰座若先改這些 skill，這組的修改就會超出上限，計畫已寫明先量再改。
- 版本號照你的指示在任務 10 升，沒有等合併回 main 後再升。

reads:
docs/90-agent/plans/2026-11-16-neighbour-notify-index.md — 共用介面與組別、build order
docs/90-agent/plans/2026-11-16-neighbour-notify-reg.md — 第一批要跑的組，含完成測試
docs/90-agent/plans/2026-11-16-neighbour-notify-commit.md — 與 reg 同時跑的組
docs/90-agent/plans/2026-11-16-neighbour-notify-station.md — 等 reg 的組，畫面任務
docs/90-agent/plans/2026-11-16-neighbour-notify-rules.md — 最後一組，含發版

```json gate
{
  "plain": {
    "done": "我把 design 拆成一份索引和四份組計畫，共 10 個任務，每組各請一位 reviewer 審過，已 commit。",
    "result": "reg 組和 wait-commit 組可以同時開工，station 組等 reg 做完；rules 組寫規則、決策頁並發版，因為發版會改每個 skill，所以排最後。",
    "decide": "你要決定是否核准這份計畫並進 build，以及交棒後是否一律走 Recommended。",
    "risk": "我沒有跑任何新測試；rules 組改 skill 後的位元組餘量只剩幾個，鄰座若先改這些 skill，這組就會超出上限。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : 鄰座等待通知，核准這 10 個任務開始 build？",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "核准計畫並開始 build。之後每一站都直接走 Recommended，不再停下來問；reg 和 wait-commit 兩組先同時跑。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "核准計畫並開始 build，但之後每一站的 gate 照常停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "留在 plan 改計畫，例如讓第三方 session 的 commit 也能叫醒等待者，或調整分組。"
        },
        {
          "label": "暫停 Plan",
          "description": "停在 plan，next 會設為「plan 待核准後進 build」。"
        }
      ]
    }
  ],
  "next": "plan 待核准後進 build"
}
```
