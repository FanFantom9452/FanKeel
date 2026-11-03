# TODO 全表盤點 — survey

fankeel map：1474 份 markdown，6 份 planned not built，426 份 retired，143 份 undeclared（`.fankeel/map.md`）。這是一次盤點，不是找新東西，所以沒有跑 survey.js 的詞掃描；範圍就是 `docs/90-agent/todo/` 的 31 條開著的條目。

結論：31 條裡只有 1 條現在能做（`spend-6`，今天到期的重量已經量出來了），1 條是使用者今天新開的獨立任務（`design-5`），其餘 29 條都在等外部事件或日期，沒有一條的條件已滿足。

entries: 31 listed, 31 in TODO（`node scripts/todo.js list` 最後一行 `31 open`）

## Ready

- design-5 — 讀了 `docs/90-agent/todo/design-5.md` 全文與連結的 `skills/fankeel-design/SKILL.md`；使用者今天親口說要開成「盤點之後獨立的一個任務」，內容要做網路研究加跑另一個專案，不能在本次 bounded 路線裡做完 — needs the user（只問要不要另開）

## Blocked

- spend-6 — 到期日 `on: 11-03` 就是今天；我跑了 `node scripts/usage-compare.js --before 2026-10-13..2026-10-19 --after 2026-10-27..2026-11-02`：1h cache write 佔比 28% → 15%，總花費 $2705.11 → $921.11，但 session 數 4307 → 89，分母又變了，只能寫「佔比降了、不歸因」 — do now（把量測寫回條目，並依 compact-8 的分工決定剩下的離開前壓縮與回報長度上限是否結案）
- station-70 — `on: 11-07` 還沒到，今天 11-03 — waiting on 2026-11-07
- audit-1 — 條件是使用者換到新機器測試，我沒有看到新機器的任何證據；`scripts/docs-move.js` 仍在 — waiting on 新機器上的 Trovara
- build-1 — `npm view knip version` 今天回 6.44.1，與條目 11-01 記的相同，沒有新版 — waiting on knip 認得 CJS namespace 取用的新版
- docs-1 — 使用者 2026-10-05 決定先擋住，等另一個專案把流程圖生成做出來；該專案無新動靜的證據 — waiting on 另一個專案的流程圖生成
- foreign-1 — 條目 11-01 記跑一週的專案已改為 RH，環境還沒備妥；`git log` 沒有新紀錄 — waiting on RH 環境備妥並跑滿一週
- model-4 — 官方 fast mode 說明我今天沒有重讀，最後一次重讀是條目內的 10-16；條目 11-01 已重新蓋章 — waiting on 上游讓 Sonnet 支援 fast（今天未重驗）
- security-1 — 查了 `F:/ymlab/sec-test`，最後一次 commit 仍是 2026-09-02，沒有共用漏洞清單；GitHub 上的分支沒查 — waiting on AI CODING SECURITY 定出共用清單

## Watch（全部蓋章 11-01 或 11-02，沒有一條超過 60 天，所以沒有 stale 的要問）

- await-15 — 全套再紅才動；今天沒有新的紅燈紀錄 — keep
- design-2 — 事件是下一個前端任務出現；`design-5` 其實就是它，但 design-5 講的是 mockup 品質，不是 `lib/stages.js` 的 CLASSES — keep
- entry-1 — 事件是第二個 host 的使用者或 issue；沒有 — keep
- entry-4 — 事件是有人在真 gate 頁標記 node 並送出；沒有 — keep
- explain-2 — 事件是發版或對外展示；沒有 — keep
- flaky-1 — 整套再紅一次才動；沒有新紅燈 — keep
- flaky-3 — 同上 — keep
- flaky-4 — 同上 — keep
- flaky-5 — 同上 — keep
- flaky-6 — 同上 — keep
- model-3 — 事件是 brain 來回或缺陷明顯偏高；沒有量到 — keep
- notify-3 — 事件是使用者要手機通知且有非第三方送法；沒有 — keep
- pane-18 — 事件是 `$.tasks.list()` 出現；沒有重測 — keep
- ponytail-1 — 事件是 reviewer 難以指認或解除安裝出事故；沒有 — keep
- render-2 — 事件是 sonnet 渲染審查花費成瓶頸；今天量到 subagent 佔 59%，但不是渲染審查專屬，未達事件 — keep
- stage-agents-10 — 事件是 no verdict 再發生；沒有新紀錄 — keep
- survey-1 — 事件是出現第十一種語言；沒有 — keep
- survey-2 — 事件是大專案 grep 找不到跨檔關係；沒有 — keep
- test-1 — 整套再紅一次才動 — keep
- test-8 — 事件是 VirtualAlloc failed 等再現；沒有 — keep
- test-14 — 這兩個測試之一再紅才動 — keep
- tour-2 — 事件是使用者要對外展示或錄導覽；昨天才移除，沒有 — keep

## 分組

do now: spend-6
needs the user: design-5
waiting on: station-70（11-07）、audit-1、build-1、docs-1、foreign-1、model-4、security-1
keep（Watch）: 其餘 21 條

planned, not built: 6 份 design-intent 頁（本次盤點不依賴）
not found: 無（沒有跑詞掃描）
unknown: model-4 的上游今天沒重驗；security-1 的 GitHub 分支沒查
skipped: 沒有跑 survey.js，所以沒有 skipped 行；flaky/test 系列的紅燈紀錄只讀了條目正文，沒有重跑整套測試
class: bounded — 路線已是 survey,plan,build,verify,land；唯一的工作是把一份量測寫回 `spend-6` 並結案或更新
route: unchanged

reads:
docs/90-agent/todo/spend-6.md — 要寫入今天的量測，並決定結案或更新
docs/90-agent/judgements/2026-11-02-cc-2-1-300-316.md — compact-8 的分工，決定 spend-6 剩下什麼
docs/01-guide/profile.md — 已寫進的 compact.at 分工

```json gate
{"questions":[{"header":"Survey→Plan","question":"Survey -> Plan | fankeel : TODO 全表盤點","options":[{"label":"Go to Plan (Recommended)","description":"接受盤點：31 條只有「主對話 1h cache write 佔 29%」現在能做，到期的量測已量出 1h cache write 28% → 15%，下一步計畫把量測寫回該條目並決定結案，其餘 29 條維持原狀。"},{"label":"Stay in Survey","description":"我漏看了某一條，請你指出哪一條要重查，我再重讀它的連結與紀錄。"},{"label":"暫停","description":"先停在盤點，不進計畫，之後再回來。"}]},{"header":"前端設計","question":"「前端設計：角色分畫面少點擊」要怎麼處理？","options":[{"label":"另開獨立任務 (Recommended)","description":"這輪盤點收尾後，從 design 另開新任務：要做網路研究、改 design skill 與 mockup agent、再到另一個專案實跑，不適合塞進本次 bounded 路線。"},{"label":"併進這次計畫","description":"把它的第一步（定案做法）也列進本次 plan；路線要升到 design，工作量遠大於前者。"},{"label":"維持 ready","description":"先不開任務，條目留在 Ready，下次盤點再問。"}]}],"next":"計畫 cache write 量測回填與結案，前端設計另開任務"}
```
