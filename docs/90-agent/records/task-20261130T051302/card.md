# 任務卡：Pane 無站台時的按鈕可點：點了背景啟動 station，顯示啟動中，起來後可點開，失敗可重試

狀態：停在 land
停下原因：沒寫原因
最後一題：Verify→Land→Go to Land (Recommended)

總耗時：6h1m　拆出任務：無

## 要求

Pane 無站台時的按鈕可點：點了背景啟動 station，顯示啟動中，起來後可點開，失敗可重試

## 做到了沒

- R1｜沒做｜沒站台（seen.station 為 null）且沒在啟動、沒失敗：底列畫外框鈕「啟動監控站」（en: Start station），有 hit，按鍵 s，Act `{ press: 'start' }`。｜無
- R2｜沒做｜按下後立刻（同一 tick invalidate）鈕寫「啟動中…」（en: Starting…），沒有 hit、按了也不會再跑一次（pressStart 在啟動中直接 return）。命令是 `['node', $.plugin.root + '/scripts/station.js', 'serve', '--detach']`，`timeoutMs: 10000`（station.js 自己等 5 秒），env 帶 `CLAUDE_CONFIG_DIR = machineDirOf(...)`，讓子程序寫的 serve.json 就是 stationOf 讀的那個；另設 `$.clock.after(12000)` 上限，到時仍在啟動就轉成 R4 失敗（逾時）。｜無
- R3｜沒做｜`station.js serve --detach` exit 0 後 pressStart 自己呼叫 stationOf、先設 `state.seen.station` 再清啟動狀態並 invalidate（不等下一個 tick，免得閃回 idle）；exit 0 但 stationOf 仍是 null（沒紀錄或 url 不合 STATION_URL）算 R4 失敗「找不到站台紀錄」。拿到 url 時底列畫今天的實心「監控站」鈕，按下照舊 openStation 開瀏覽器。｜無
- R4｜沒做｜exit 非 0、逾時或 `$.process.run` 丟錯：鈕寫「沒啟動：<stderr 第一行或錯誤>」（en: Not started: …，放不下時裁短，版本號先讓位），仍有 hit，再按就重跑 R2。｜無
- R5｜沒做｜終端 surface：同樣四狀態，用 Button（啟動監控站 / 啟動中… 純文字 / 監控站 / 沒啟動：… 可按）。｜無
- R6｜沒做｜有站台時的實心「監控站」鈕、開啟中…、語言鈕都不變；啟動不帶 `--open`，不自己開瀏覽器。｜無
- R7｜沒做｜不改 scripts/station.js、lib/serve.js、station-ui。｜無

## 還欠

- 你｜R1 沒做，決定要做還是劃掉：沒站台（seen.station 為 null）且沒在啟動、沒失敗：底列畫外框鈕…｜[關卡](#/work/d4f709ef/gate)
- 你｜R2 沒做，決定要做還是劃掉：按下後立刻（同一 tick invalidate）鈕寫「啟動中…」（en: St…｜[關卡](#/work/d4f709ef/gate)
- 你｜R3 沒做，決定要做還是劃掉：`station.js serve --detach` exit 0 後 pre…｜[關卡](#/work/d4f709ef/gate)
- 你｜R4 沒做，決定要做還是劃掉：exit 非 0、逾時或 `$.process.run` 丟錯：鈕寫「沒啟動：<…｜[關卡](#/work/d4f709ef/gate)
- 你｜R5 沒做，決定要做還是劃掉：終端 surface：同樣四狀態，用 Button（啟動監控站 / 啟動中… 純…｜[關卡](#/work/d4f709ef/gate)
- 你｜R6 沒做，決定要做還是劃掉：有站台時的實心「監控站」鈕、開啟中…、語言鈕都不變；啟動不帶 `--open`，…｜[關卡](#/work/d4f709ef/gate)
- 你｜R7 沒做，決定要做還是劃掉：不改 scripts/station.js、lib/serve.js、stati…｜[關卡](#/work/d4f709ef/gate)
- agent｜land.md 還沒寫｜無
- 你｜停在 land：沒寫原因｜[關卡](#/work/d4f709ef/gate)

## 決定

- survey：Survey -> Design | fankeel : Pane 無站台按鈕可啟動 station，接受 bounded 分類進 design？ → Go to Design (Recommended)
- build：Build -> Verify | fankeel : Pane 無站台啟動鈕已做完並審過，進 verify？ → Go to Verify (Recommended)
- verify：Verify -> Land | fankeel : Pane 啟動鈕新測試全過，完整 suite 沒跑完，進 land？ → Go to Land (Recommended)
- design：fankeel : Pane 無站台按鈕，情境是「Pane 開著、station 沒在跑、想看監控站」，要回答 Q1 能按就啟動、Q2 啟動中不能再按、Q3 好了一按就跳、Q4 失敗說原因可重按。這樣對嗎？ → 對，照這四題 (Recommended)
- design：fankeel : Pane 無站台按鈕，這次會動到畫面（Pane 底列，虛線提示改成可按的啟動按鈕與其狀態，屬於區塊內部修改）。動工前要先畫圖嗎？ → 直接畫一張 (Recommended)
- design：Design -> Build | fankeel : Pane 無站台按鈕可啟動 station，照對照頁的四狀態做法進 build？ → 未回
- design：fankeel : Pane 無站台按鈕，啟動失敗時，原因要直接寫在按鈕上，還是只寫「沒啟動，再按一次」？ → 未回
- design：Design -> Build | fankeel : Pane 無站台按鈕可啟動 station，照對照頁的四狀態做法進 build？ → Go to Build — 交棒，之後全部走 Recommended (Recommended)
- design：fankeel : Pane 無站台按鈕，啟動失敗時，原因要直接寫在按鈕上，還是只寫「沒啟動，再按一次」？ → 原因寫在按鈕上 (Recommended)

## 各站

| 站 | 日期 | 耗時 | 花費 | 報告 |
|---|---|---|---|---|
| survey | 2026-11-30 | 7m | 2k tok | [survey.md](survey.md) |
| design | 2026-11-30 | 14m | 9k tok | [design.md](design.md) |
| build | 2026-11-30 | 41m | 52k tok | [build.md](build.md) |
| verify | 2026-11-30 | 18m | 10k tok | [verify.md](verify.md) |
| land | 2026-11-30 | 4h41m | — | land.md（還沒寫） |

收尾距離：領先 0、落後 0、沒推 4112

設計重來：0 次（停留）

## 攔截

- 共 32 次
- guard merge：6 次
- stop idle-stage：5 次
- budget other：4 次
- guard delete：4 次
- guard other：3 次
- gate preanswer：2 次
- guard launch：2 次
- guard read-only-agent：2 次
- gate gate19-format：1 次
- gate unchanged：1 次
- guard controlled-stage：1 次
- wrap-up away-wrap-up：1 次

## Commit

- `bc6d9561a` feat: Pane foot starts the station when none runs
- `285f37367` docs: Pane foot pages describe the start button
- `4f6ae5d58` test: render pages for the Pane start button states
- `558bf33df` test: render pages for the Pane start button states
- `d6e44fc70` docs: users.md pane line refs after start button

## 檔案

- .fankeel/
  - `render.json`
- docs/
  - 01-guide/
    - `profile.md`
    - `what-runs.md`
  - 02-architecture/
    - `users.md`
- hooks/
  - `pane-lang.ts`
  - `pane-status.ts`
  - `pane-svg.ts`
  - `pane.ts`
- tests/
  - `pane-foot-labels.test.js`
  - `pane-start-press.test.js`
  - `pane-status.test.js`
  - `pane-v3-overview.test.js`
  - `pane.test.js`
