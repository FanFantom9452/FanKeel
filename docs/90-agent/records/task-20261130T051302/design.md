# design — Pane 無站台按鈕可啟動 station

## Situation

who: 在 Claude Desktop（或終端）用 fankeel 的開發者，Pane 開在對話旁。
when: 這台電腦還沒有 station 在跑（剛開機、station 被關掉、或從沒打過 /fankeel），他想看監控站頁面。
現在: Pane 底列是一個按不到的虛線框「監控站沒開 · 輸入 /fankeel」，他得回對話框打 /fankeel，而那會開一個 fankeel 回合。

Q1. 監控站沒開時，底列能不能直接按一下就把它開起來？
Q2. 按下之後，現在是不是正在啟動、不能再按？
Q3. 啟動好了沒？好了能不能一按就跳到監控站頁？
Q4. 啟動失敗時，為什麼失敗、能不能再按一次？

data: 底列一列 32px；狀態只有 0/1 個 station；啟動最多約 5 秒（station.js serve --detach 的等待上限）。

volume: now 1 · year 1 · payload 0 B — docs/02-architecture/users.md:126 Pane overview 列 1 session / 0 B over the network；底列只讀本機 serve.json 一個檔
budget: 底列一列 32px，按下到顯示「啟動中…」不等任何網路，同一個 tick 重畫。

confirmed: 對，照這四題（Q1 能按就啟動、Q2 啟動中不能再按、Q3 好了一按就跳、Q4 失敗說原因可重按）；畫圖選「直接畫一張」。
mockup: one · phone no — 使用者：「直接畫一張」（手機版沒問：Pane 是 Desktop 側邊面板，沒有手機寬度）

## Use

- Pane 底列：When 這台電腦沒有 station 在跑, 在 Claude Desktop 用 fankeel 的開發者 wants to 按底列一下把監控站開起來再點開, so that 不必回對話框打 /fankeel。

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when | scenes |
|---|---|---|---|---|---|---|---|---|
| F1 | 開發者 | 沒開站台時從 Pane 開監控站 | 1 按「啟動監控站」 2 看到「啟動中…」 3 按「監控站」 | `pane-overview` Pane 總覽 | none / none / none | pane-foot | 底列變回實心「監控站」按鈕，按下開瀏覽器到站台頁 | none |
| F2 | 開發者 | 啟動失敗後重試 | 1 按「啟動監控站」 2 看到「沒啟動：原因」 3 再按一次 | `pane-overview` Pane 總覽 | none / none / none | pane-foot | 失敗字樣顯示在按鈕上，按鈕仍可按 | none |

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| 底列按鈕字樣 | 啟動監控站 | 沒啟動：station: did not start（裁到按鈕寬） | 1 列 |

## Approach

沒站台時，Pane 底列的虛線框換成可按的「啟動監控站」外框鈕；按下由 mod 用 `$.process.run(['node', <plugin>/scripts/station.js, 'serve', '--detach'])` 在背景起 station，等它回來的期間鈕寫「啟動中…」且按不了，起來後下一次重畫就是今天的實心「監控站」鈕（stationOf 重讀 serve.json），失敗則鈕上寫原因、可再按。

mockup: .fankeel/build/task-20261130T051302/mockup.html（舊底列與新四狀態並排；產生腳本 scratch/gen.mjs）

## 1. 底列的四個狀態

- R1 沒站台（seen.station 為 null）且沒在啟動、沒失敗：底列畫外框鈕「啟動監控站」（en: Start station），有 hit，按鍵 s，Act `{ press: 'start' }`。
- R2 按下後立刻（同一 tick invalidate）鈕寫「啟動中…」（en: Starting…），沒有 hit、按了也不會再跑一次（pressStart 在啟動中直接 return）。命令是 `['node', $.plugin.root + '/scripts/station.js', 'serve', '--detach']`，`timeoutMs: 10000`（station.js 自己等 5 秒），env 帶 `CLAUDE_CONFIG_DIR = machineDirOf(...)`，讓子程序寫的 serve.json 就是 stationOf 讀的那個；另設 `$.clock.after(12000)` 上限，到時仍在啟動就轉成 R4 失敗（逾時）。
- R3 `station.js serve --detach` exit 0 後 pressStart 自己呼叫 stationOf、先設 `state.seen.station` 再清啟動狀態並 invalidate（不等下一個 tick，免得閃回 idle）；exit 0 但 stationOf 仍是 null（沒紀錄或 url 不合 STATION_URL）算 R4 失敗「找不到站台紀錄」。拿到 url 時底列畫今天的實心「監控站」鈕，按下照舊 openStation 開瀏覽器。
- R4 exit 非 0、逾時或 `$.process.run` 丟錯：鈕寫「沒啟動：<stderr 第一行或錯誤>」（en: Not started: …，放不下時裁短，版本號先讓位），仍有 hit，再按就重跑 R2。
- R5 終端 surface：同樣四狀態，用 Button（啟動監控站 / 啟動中… 純文字 / 監控站 / 沒啟動：… 可按）。

## 2. 不變的

- R6 有站台時的實心「監控站」鈕、開啟中…、語言鈕都不變；啟動不帶 `--open`，不自己開瀏覽器。
- R7 不改 scripts/station.js、lib/serve.js、station-ui。

## Files

| file | change | dispatch |
|---|---|---|
| hooks/pane.ts | State 加 starting/startFail；pressStart；pressed() 接 `start`；piece() 終端 Button；StatusInput 傳下去 | implementer, sonnet |
| hooks/pane-svg.ts | Act 加 `{ press: 'start' }`；footSvg 無站台分支改成三種外框鈕 | 同一個 implementer |
| hooks/pane-status.ts | 無站台列：start/starting/failed 的 seg（press: 'start'） | 同一個 implementer |
| hooks/pane-lang.ts | foot.start / foot.starting / foot.startFail（zh/en/both） | 同一個 implementer |
| tests/pane-start-press.test.js | 新：rig 假 process.run，斷言 idle 有 start hit → 按下 starting 無 hit、第二按不跑 → serve.json 出現後是 station hit；失敗時顯示原因、可重按 | 同一個 implementer |
| tests/pane-foot-labels.test.js | 虛線框 /fankeel 的斷言改成啟動鈕 | 同一個 implementer |
| docs/01-guide/what-runs.md | 第 50 行補「沒開時按下會啟動」 | 同一個 implementer |

costliest: 失敗原因上按鈕（裁字、讓版本號）— 不做的話使用者只看到「沒啟動，再按一次」，原因只在滑過提示裡，Desktop 不一定顯示。
proves it done: tests/pane-start-press.test.js — 今天無站台底列沒有任何 hit、也沒有 `start` act，所以第一條斷言就失敗；做完後 idle→starting→live 與 failed→重按 全過。
against the map: docs/01-guide/what-runs.md:50 描述底部兩顆按鈕，要跟著改；沒有衝突的現行頁。
unverified: Desktop 引擎上 `$.process.run` 能不能跑 `node`（openStation 已在 Desktop 用它開瀏覽器，hooks.json 也假設 node 在 PATH），要真機按一次才算。
spec: .fankeel/build/task-20261130T051302/design.md

## Design review

- 啟動中… 沒有上限，process.run 不回就卡住 → fixed（R2 加 12 秒 `$.clock.after` 與 timeoutMs 10000）
- plugin 路徑沒說來源 → fixed（R2 寫明 `$.plugin.root`，pane.ts:1432 已用它讀 package.json）
- 子程序的 config dir 可能跟 stationOf 讀的不同 → fixed（R2 env 帶 CLAUDE_CONFIG_DIR = machineDirOf）
- exit 0 但沒紀錄時沒交代 → fixed（R3 算失敗「找不到站台紀錄」）
- 清啟動狀態前沒先設 seen.station，會閃一下 idle → fixed（R3 寫明順序）

- design-review: 5 items, 5 fixed

```json gate
{
  "plain": {
    "done": "做了什麼：我畫了舊底列和新四種狀態的對照頁，寫好做法，並請一個 reviewer 挑錯，5 個問題都已改進 design。",
    "result": "結果：沒站台時底列變成可按的「啟動監控站」，按下顯示「啟動中…」，起來後變回今天的「監控站」鈕，失敗會寫原因並可重按。",
    "decide": "要你決定：要不要照這個做法進 build，以及失敗時原因要不要直接寫在按鈕上。",
    "risk": "還沒驗過或有風險：Desktop 上 mod 能不能用 node 跑 station.js 還沒真機按過，因為測試只能用假引擎。"
  },
  "questions": [
    {
      "header": "Design→Build",
      "short": "照這個做法進 build",
      "question": "Design -> Build | fankeel : Pane 無站台按鈕可啟動 station，照對照頁的四狀態做法進 build？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)", "description": "核准對照頁四狀態與 design.md R1–R7，改 hooks/pane*.ts 並新增 pane-start-press 測試。不刪任何檔。之後每關走建議。" },
        { "label": "Go to Build — 每站照問", "description": "核准同一個做法進 build，之後每一關仍停下來問你。" },
        { "label": "Stay in Design", "description": "留在 design 改對照頁或做法；沒有其他未決的事。" },
        { "label": "暫停 Design", "description": "先停，next 記成「design 待 gate：Pane 啟動站台按鈕」。" }
      ]
    },
    {
      "header": "失敗字樣",
      "short": "失敗原因寫在哪",
      "question": "fankeel : Pane 無站台按鈕，啟動失敗時，原因要直接寫在按鈕上，還是只寫「沒啟動，再按一次」？",
      "multiSelect": false,
      "options": [
        { "label": "原因寫在按鈕上 (Recommended)", "description": "對照頁失敗那格的「長」列：「沒啟動：station: did not start」，版本號先讓位，放不下就裁短。" },
        { "label": "只寫再按一次", "description": "按鈕寫「沒啟動，再按一次」，原因放滑過提示；Desktop 不一定顯示提示。" }
      ]
    }
  ],
  "next": "design 待 gate：Pane 啟動站台按鈕"
}
```

gate answer: 失敗字樣 — 你選了「原因寫在按鈕上」（R4 照長列）。
