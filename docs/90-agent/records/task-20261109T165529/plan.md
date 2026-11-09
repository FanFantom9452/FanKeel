# TODO 全表盤點 — plan

docs/90-agent/plans/2026-11-10-todo-patrol-3-index.md — 28 tasks（A station 17、B rules 11），兩組同時 build，沒有共用要寫的檔案。

## A station — docs/90-agent/plans/2026-11-10-todo-patrol-3-a-station.md

1. Browser probe helper — tests/station-probe.js
2. 盤點報告把 do now 標題列在條目上方（gate-28）— lib/handoff.js, skills/fankeel-survey/SKILL.md
3. gate 頁不展開就看得到 do now 標題（gate-28）— assets/station/gate-tab.js
4. 讀不到檔案的文案補原因與下一步（station-84）— focus-page.js, gate-tab.js, i18n.js
5. cmp 送出失敗文案與 TODO 上限文案（station-87、todo-8）— station.js, dispatch-table.js, i18n.js
6. 答案改變時清掉送出失敗訊息（station-85）— float.js
7. 沒有剪貼簿時複製按鈕說明原因（station-86）— remote-card.js
8. 手機送出列不再蓋住選項（station-83）— mobile.css
9. live 頁 1600x1000 不溢出（station-layout-1）— live-page.css
10. 背景 shell 區塊不溢出（station-layout-2）— nav.js, gate-frame.css
11. 淡色文字提高對比（station-a11y-1）— live-page.css, sessions-page.css, station.css
12. diagram 切換與設定說明 4.5:1（station-a11y-1）— diagram.css, settings-page.css
13. 連結與 checkbox 24px 下限（station-a11y-1）— projects-page.css, sessions-page.css, weekly-page.css
14. 手機 chip 的 focus ring（station-a11y-3）— mobile.css
15. 桌面連結、day plot、docs 搜尋的 focus（station-a11y-3）— projects-page.css, days-page.css, docs-page.css
16. SVG 節點的 outline（station-a11y-3）— diagram.css, board-edit.css
17. header 305px 不再橫向捲動（station-a11y-3）— station.css

## B rules — docs/90-agent/plans/2026-11-10-todo-patrol-3-b-rules.md

1. 判決頁網址不跳出 registry root（judge-7）— lib/gatepage.js, scripts/judge.js
2. pack/unpack 核心（record-3）— lib/migrate-pack.js
3. migrate.js pack、unpack 與 Synology 預檢（record-3）— scripts/migrate.js
4. 突變抽樣器與報告（test-22）— scripts/mutation-sample.js
5. 跑 30 個突變並歸檔報告（test-22）— docs/90-agent/reports/2026-11-10-test-mutation-sample.md
6. --act 的 expect 步驟（test-23）— lib/act.js, scripts/render.js
7. 三條 station 流程真瀏覽器測試（test-23）— tests/helpers/station-flow.js
8. 拿掉 200 字上限（todo-8）— lib/todo.js, scripts/todo-check.js, 兩個 station-todo 測試
9. 規則文字改白話、文件拿掉上限（todo-8）— docs/90-agent/reference/todo.md, skills/fankeel/SKILL.md
10. 比較結果印出判定（spend-6）— lib/spend-verdict.js, scripts/usage-compare.js
11. 量 11-03..11-09 並記錄結論（spend-6）— docs/90-agent/todo/spend-6.md

constraints: 12 + 13 lines, from map.md
lint: clean (both)
reviewer: 10 gaps, fixed
struck: station-a11y-3 手機格子其餘 3、2、2 項，在任何 render 檔都查不到
dispatch: implementer sonnet 23、sonnet high 3、in-session 2
intends: 記到 A 組 52 個路徑（每次呼叫覆蓋上一次）；A、B 兩次比對都是 none
未做：沒有跑測試，也沒有實作任何條目

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : TODO 全表盤點，這份計畫可以開工嗎？","multiSelect":false,"options":[{"label":"Go to Build (Recommended)","description":"開工做 28 個任務：station 文案、版面、a11y 共 17 個；TODO 上限、migrate、測試抽樣、花費比較等 11 個。計畫全文在「計畫」tab。抽樣只出報告，不刪測試。"},{"label":"Stay in Plan","description":"沒有未決的計畫問題。若不接受劃掉手機格子其餘 7 項，或要調整範圍，選這個。"},{"label":"暫停","description":"不開工，計畫留在檔案裡；next 會設成「批准計畫後開始 build」。"}]}],"plain":{"done":"我把要做的 16 條 TODO 拆成 28 個任務，分成 station 和規則兩份計畫。","result":"兩份計畫都通過 lint，reviewer 找到的 10 個缺口也補上了。","decide":"你決定這 28 個任務要不要開工。","risk":"測試還沒跑，程式也還沒改。手機格子有 7 個問題因為查不到來源，所以我劃掉了。"},"next":"批准計畫後開始 build"}
```
