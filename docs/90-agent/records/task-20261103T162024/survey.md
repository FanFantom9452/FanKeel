fankeel map — 1498 markdown files, 6 planned, not built, 429 retired, 161 undeclared（來自 `node map.js` 摘要；本次是 TODO 全表盤點，沒有掃描詞，所以沒有跑 `survey.js`，也沒有派 reader，全部自己讀）。

結論：31 條全部逐條查過，只有 `agent-1` 現在可以做；沒有需要使用者決定的條目，沒有超過 60 天的 Watch。其餘不是在等日期或上游，就是在等事件發生。

entries: 31 listed, 31 in TODO

## Ready
- agent-1 — 開 agents/fankeel-reader.md、fankeel-judge.md 並 grep：兩者都沒有 WebSearch/WebFetch，agents/ 也沒有 fankeel-researcher，所以仍成立 — do now

## Blocked
- audit-1 — 讀 Trovara 的 .fankeel/docs.json，仍是 `preset: "phased"`，沒搬；條件是使用者換新機器 — waiting on 使用者換到新機器
- build-1 — `npm view knip version` 仍是 6.44.1，與 11-01 重跑的同一版，沒有新版可試 — waiting on knip 認得 CJS namespace
- docs-1 — 使用者要先在另一個專案做流程圖，沒有新紀錄 — waiting on 另一個專案的流程圖
- foreign-1 — 條目寫跑一週的專案已改為 RH；F:/ymlab/RH 存在，但環境（Lumos X、Remote X、NAS 同步）沒有證據已備妥 — waiting on RH 環境備妥並跑滿一週
- model-4 — 使用者在 gate 答覆：fast mode 取消，Claude 現在不讓我們用 fast mode 了；上游條件已不成立，這條不再等 — do now（以不做結案，理由寫進條目與 model-choice.md）
- security-1 — `git -C F:/ymlab/sec-test log -1` 仍是 2026-09-02，沒有新 commit — waiting on AI CODING SECURITY 定案
- spend-6 — timing `on: 11-10`，今天 11-04 未到 — waiting on 11-10
- station-70 — timing `on: 11-07`，今天 11-04 未到 — waiting on 11-07

## Watch（事件沒發生，全部 keep；stamp 都是 11-01 或 11-02，沒有滿 60 天的）
- await-15 — 讀條目：10-25 後 127 次壓測不再紅，之後沒有新紀錄 — keep
- design-2 — CLASSES 仍只有三個（條目 10-09 查過），沒有新前端任務 — keep
- entry-1 — 沒有第二個 host 的使用者或 issue — keep
- entry-4 — 11-02 使用者選 Watch，等真 gate 上有人標記 — keep
- explain-2 — 沒有發版或展示需要影片 — keep
- flaky-1 — 讀條目：10-16 三次整套全綠，沒有失敗輸出可修 — keep
- flaky-3 — 同上 — keep
- flaky-4 — 同上 — keep
- flaky-5 — 同上 — keep
- flaky-6 — 同上；斷言訊息已加印 joined 與 roots.json — keep
- model-3 — 使用者 10-05 裁定放 Watch，沒有 brain 來回偏高的訊號 — keep
- notify-3 — scripts 與 lib 沒有 notify，仍無不靠第三方的送法 — keep
- pane-18 — hooks/pane.ts 沒有 background_tasks 或 tasks.list，引擎 API 未出現 — keep
- ponytail-1 — 條目 10-25 盤點已落地兩項，其餘仍無對應事故 — keep
- render-2 — 沒有 sonnet 花費瓶頸或離線需求 — keep
- stage-agents-10 — 近期沒有 no verdict 紀錄 — keep
- survey-1 — 沒有第十一種語言的專案 — keep
- survey-2 — 沒有大到 grep 找不到關係的專案 — keep
- test-1 — 讀 records/2026-11.md:88：11-02 整套 6342 過、4 紅，其中兩個是負載下逾時、單獨重跑通過。這算「整套再紅一次」的事件，但紀錄沒說是哪兩條也沒留 TAP，所以沒新證據可查 — keep，建議之後整套再紅時先存 suite.tap
- test-8 — 沒有 VirtualAlloc failed 紀錄 — keep
- test-14 — 同 test-1，沒有新 TAP — keep
- tour-2 — scripts/ 已無 tour 腳本，與條目一致，沒有對外展示需求 — keep

do now: agent-1、model-4（以使用者答覆取消結案）
needs the user: none
waiting on: audit-1（新機器）、build-1（knip 上游）、docs-1（另一個專案）、foreign-1（RH 環境）、security-1（AI CODING SECURITY）、spend-6（11-10）、station-70（11-07）

planned, not built: 6 頁 `design-intent`（摘要只計數，本次沒逐頁讀；與 TODO 條目無關）
not found: none（本次沒有掃描詞）
unknown: none（model-4 已由使用者答覆取消）
skipped: 沒跑 survey.js 掃描，因為這是條目盤點，不是找程式碼；沒有 skipped 行要回答
users: docs/02-architecture/users.md 已存在；本次沒有對照程式碼重驗，也沒改
class: patrol 預設路線（survey,plan,build,verify,land）— 這一輪只有 agent-1 一件要做，維持不變
route: unchanged

reads:
agents/fankeel-reader.md — agent-1 要接進 researcher 的現況（無 WebSearch/WebFetch）
agents/fankeel-judge.md — 同上，judge 退回 general-purpose 之處
docs/90-agent/todo/agent-1.md — 五點契約與完成標準
skills/fankeel-survey/SKILL.md — survey 退回 general-purpose 研究之處要改指名 researcher
skills/fankeel-design/SKILL.md — 同上，design 的研究

```json gate
{"questions":[{"header":"Survey→Plan","question":"Survey -> Plan | fankeel : TODO 全表盤點","options":[{"label":"Go to Plan (Recommended)","description":"接受修正後的盤點：計畫排兩件，新增「專門做網路研究的 agent」，以及把「fast 只給 sonnet 子 agent」依你的答覆以取消結案。"},{"label":"Stay in Survey","description":"盤點仍有要重查的條目，先留在 survey。"},{"label":"暫停","description":"先不往下，盤點結果留在 survey.md，之後再接。"}],"multiSelect":false}],"next":"Plan 階段排網路研究 agent，並取消結案 fast 條目"}
```
