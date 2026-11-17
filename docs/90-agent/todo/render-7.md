---
label: render
title: 測試站｜沒人負責啟動
description: 現在：render 要連 28890 測試站，但沒有任何一步負責啟動它 缺什麼：render.json 的啟動設定與派工前的連線檢查 不補會怎樣：頁面 task 寫完卻記不了 done，A 卡了 4 小時 25 分
state: done
done:
  at: 2026-11-18
  sha: 0a96a905f
  disposition: done
  session: 857d9661-8e92-4a05-a400-e6303b65d18e
---

判決：docs/90-agent/judgements/2026-11-17-two-live-sessions-cause.md（scripts/render.js 只開瀏覽器；.fankeel/render.json 沒有 start 欄位；lib/shots.js:286 沒有 ship 不收；auto-mode classifier 兩次拒絕 node tests/fixtures/focus-station.js）。

修法（判決 docs/90-agent/judgements/2026-11-17-six-fixes-design.md，第 3 項 a，另有兩處修正）：
- render.json 加一份 origin 清單，每個 origin 各帶自己的 `start`，不用單一的 `{start, port}`。現有 60 個 URL 分在 28888、28889、28890、28891 四個 port。lib/shots.js:50 的 parseTargets 目前不檢查未知欄位。
- render.js 加一個只做檢查的子指令，放在 build Setup 裡 neighbours 之後執行。它印出哪個 origin 連不上，以及那個 origin 宣告的啟動指令。輪詢重用 lib/pageload.js 的 pollUp。
- 由主控用自己的背景 Bash 明著跑宣告的啟動指令。被擋就在 skills/fankeel-build/SKILL.md:184 那個提問點當場問使用者，並印出使用者可以自己加的那條窄 allow 規則。fankeel 不寫 settings（docs/90-agent/reference/subagents.md:877）。
- **render.js 不代為啟動 server**：腳本裡面再啟動的行程 classifier 看不到，等於換一條路去跑它已經拒絕過的指令。判決的翻盤條件是：使用者明說宣告過的 server 由 fankeel 自動開、不要問。那樣才改由 render.js 依 render.json 啟動（先例 lib/serve.js:133），而且啟動指令必須印在 preflight 的輸出上。
- **使用者離開時（2026-11-17 使用者選定）**：
  - 用窄的 allow 規則讓啟動自動化，例如 `Bash(node tests/fixtures/focus-station.js:*)`。allow 規則在 classifier 之前就生效，主 session 在使用者不在時也能啟動。preflight 印出每個宣告的啟動指令對應的規則，由使用者加進 settings，或叫主控在他同意後加。
  - `task.js away`（交棒）那一刻先跑一次 preflight。還沒放行、或連不上的 server，就當成離開前的最後一題當場問，不排進收工清單。
- 不要動 tests/fixtures/focus-station.js，A 有未提交的修改。也要改 skills/fankeel-verify/SKILL.md 和 agents/fankeel-render-reviewer.md。

完成條件：build 開工時，preflight 列出連不上的 origin 和它宣告的啟動指令；使用者在場時，啟動被擋會當場問，不會排進收工清單；`task.js away` 時先跑 preflight，未放行的 server 在離開前就問；preflight 印出對應的 allow 規則；有測試鎖住 preflight 的輸出和 render.json 的 origin 清單解析。

## 完成紀錄

render.js preflight 檢查測試站有沒有起來，離開前會先跑它。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-857d9661)

- commit 0850a99cf
- commit 0f6c032d4
- commit 0a96a905f
