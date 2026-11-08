# TODO 全表盤點 — survey

結論：44 條開著的條目我全部逐條看過。九條可以現在做（do now），一條要使用者本人（需要真的 iPhone），三條在等明確的事件，其餘是 Watch 與 Blocked，條件都還沒到，維持原狀。其中 `chartroom-1` 的等待條件（本輪 board 改動 land）已成立，從 Blocked 升為 do now。沒有任何 Watch 的 stamp 超過 60 天（最早是 11-07），所以這輪沒有「要不要保留」的問題。

map：1885 個 markdown，5 份 planned not built，485 份 retired，358 份 undeclared（`.fankeel/map.md`，HEAD 354573f25）。todo.js list 的最後一行是 44 open。

entries: 44 listed, 44 in TODO

## 本輪挑中的 9 條（你問的「抓了哪些」）

你的回覆指出：gate 上看不到我挑了哪些條目，這是對的，上一版 gate 只用 id 概括。這 9 條依標題是：ask 判決即時顯示在 station、commit 重跑會重複 trailer、mergeOf 異常 started 失敗、手機 gate 送出列蓋選項、chartroom 改動補回上游、migrate.js 跨機搬移專案、跨機搬移手冊、verify 變異者用 worktree、整套：拆最長檔再量並行數。你另外提的「盤點清單在 gate station 頁顯示，用輸出規則」是一個新需求，不在這 9 條之內；我沒有改程式，這一版 gate 改問是否把它記成新 TODO，由 plan 階段一起排。

## Ready
- ask-1：ask 判決即時顯示在 station — 只讀條目本文，未開碼；仍是未做的功能 — do now
- commit-7：commit 重跑會重複 trailer — 開了 scripts/commit.js:252-256，withTrailers 只在訊息尾端已是 trailer 區塊時才不另起空行，並不檢查 Fankeel-Task 是否已存在，缺口屬實 — do now
- commit-8：mergeOf 異常 started 失敗 — 開了 lib/taskcard.js:20-27，stamp 不合格式時 mergeOf 退回 sessionId 的 grep，找不到就回 null，缺口屬實但機率低；第一步是找真實呼叫者，找不到就寫明後關掉 — do now
- land-16：實走一次 worktree land — 條目本身的 timing 是「下一個 bounded 任務進到 land」，這輪是 patrol 路線，不是 worktree 任務 — waiting on 下一個走 fk/ worktree 的 bounded 任務進 land
- phone-qr-1：iPhone 掃配對 QR — 程式已在 158e47ef6 與 57f1da3cd 落地（見 phone-qr-2 本文），只差實機驗證才能關 — waiting on phone-qr-2
- phone-qr-2：在真的 iPhone 上驗證配對 QR — 需要使用者拿 iPhone Safari 對著配對 QR 掃，agent 做不到 — needs the user
- record-3：migrate.js 跨機搬移專案 — `ls scripts/migrate.js` 不存在，確認尚未動工；設計在 judgements/2026-11-08-whole-project-migrate.md — do now
- record-4：跨機搬移手冊 — 純文件，依同一份判決寫；與 record-3 同批做可避免寫成與實作不符 — do now
- station-83：手機 gate 送出列蓋選項 — 讀了條目；assets/station/mobile.js 的 gate 最近有改（10f349e47、131af6f3b），沒有重現過 680 高度，條件靠條目自述 — do now
- test-19：整套：拆最長檔，再量並行數 — tests/bench-projects.test.js 仍在，條目的量測尚未做 — do now
- verify-7：verify 變異者用 worktree — 開了 skills/fankeel-verify/SKILL.md:290-294，仍寫 adversary 不能與其他東西並行；第一刀是先驗 worktree 內 node --test 跑不跑得動 — do now

## Blocked
- audit-1：Trovara docs 搬到 preset — 等的是使用者換到新機器，不是程式（條目本文 + docs/99-archive/2026-09-27-todo-clear-design.md:8） — waiting on 使用者換新機器測試
- build-17：knip unused exports — 今天跑 `npm view knip version` 是 6.44.2，與 11-08 量過的同一版，沒有新版；未重跑 trace-export，所以沿用 11-08 結果 — waiting on knip 新版，restamp 為今天
- chartroom-1：chartroom 改動補回上游 — 等待條件「本輪 board 改動 land」已成立（git log：4110d28e4、07229b7cb 等 board 提交已在 main，0.180.0 已發）；上游 F:/ymlab/Latex/production/Chartroom 這輪未重看 — do now（升為 Ready）
- docs-1：流程圖由腳本生成 — 等使用者在另一個專案先做出流程圖，沒有新紀錄 — waiting on 使用者另一個專案的流程圖
- foreign-1：在別的專案跑一週 — docs/90-agent/reports 下沒有 foreign-week 報告，一週尚未跑完 — waiting on RH 專案跑滿一週
- security-1：Security lens 交本地模型篩 — 10-16 查過 sec-test 沒有定案清單；這輪未重查上游 — waiting on AI CODING SECURITY 定案，restamp
- spend-6：主對話 1h cache write 佔 29% — timing 是 `on: 11-10`，今天 11-09，明天才到期 — waiting on 11-10 重量

## Watch（事件都還沒到，全部 keep）
- agent-2：Agent Teams — 本文與判決，事件未發生 — keep
- altitude-1：altitude 文字效果 — 需 10 個任務或 ask 累積，無證據可評 — keep
- await-15：await 偶發紅 — 無新紅燈紀錄 — keep
- away-5：auto mode 硬停 — 11-08 才降為 Watch — keep
- away-6：外部事件叫醒 — 今天剛開，五前提未成立 — keep
- design-2：design class 其餘 — 下一個前端任務未到 — keep
- entry-1：多目標交付 compiler — 無第二個 host 使用者 — keep
- entry-4：station 圖真瀏覽器驗證 — 無人在真 gate 標記 — keep
- explain-2：講解影片 — 無發版展示需求 — keep
- flaky-1：reviewcheck 偶發 — 無新紅燈 — keep
- flaky-3：inject 髒檔測試 — 無新紅燈 — keep
- flaky-4：task-worktree 偶發 — 無新紅燈 — keep
- flaky-5：serve 測試偶發 — 無新紅燈 — keep
- flaky-6：station 加入測試偶發 — 無新紅燈 — keep
- model-3：brain 用 opus 或 sonnet — 無偏高訊號 — keep
- notify-3：通知做回來 — 使用者未提出 — keep
- pane-18：monitor 與 workflow 清單 — 引擎 API 未出現 — keep
- ponytail-1：Ponytail 借鏡 — 候選 1、2 已落地，其餘未觸發 — keep
- render-2：本地模型篩渲染審查 — sonnet 花費未成瓶頸 — keep
- stage-agents-10：allow 規則下 no verdict — 無再現 — keep
- survey-1：第十一種語言 — 無需求 — keep
- survey-2：graphify — 無大專案需求 — keep
- test-1：station-cli 逾時 — 無新紅燈 — keep
- test-8：並行測試撞認可上限 — 無新紅燈 — keep
- test-14：全套才紅的兩個測試 — 無新紅燈 — keep
- tour-2：station 導覽 — 使用者未提出對外展示 — keep

## 其餘欄位

- scripts/commit.js:252 — withTrailers 無重複檢查
- lib/taskcard.js:20 — mergeOf 在 started 不合格式時回 null
- skills/fankeel-verify/SKILL.md:292 — adversary 不能並行的原文

planned, not built: 5 份（map 摘要），與本輪條目無關，未逐份讀
not found: none（patrol 不做程式碼 term 掃描，未跑 survey.js；map.js 已跑）
unknown: station-83 的 680 高度現象我沒有在畫面上重現；chartroom-1 的上游現況與 security-1 的上游沒有重看；未重跑 knip trace-export
skipped: 38 條 Watch／Blocked 本文只讀到前約 1500 字（含 done 的 150 多條已結案條目未讀，因 patrol 只看 open）；沒有派 reader，全部自己讀
users: none — patrol 不改前端
considerations: stops=none; away=n; neighbours=none
class: bounded — patrol 路線 survey,plan,build,verify,land，九條 do now 都是各自獨立的已知小改動
route: unchanged

```json gate
{"questions":[{"header":"Survey→Plan","question":"Survey -> Plan | fankeel : TODO 全表盤點，挑中的 9 條與新需求怎麼處理？","multiSelect":false,"options":[{"label":"Go to Plan (Recommended)","description":"9 條標題見報告頂部，進計畫；並把「gate 頁顯示盤點清單」記成新 TODO。"},{"label":"Stay in Survey","description":"你要增減 9 條，或要我把盤點清單的輸出規則先設計出來再進計畫。"},{"label":"暫停","description":"盤點先存著，這輪不進計畫，下次 patrol 再接。"}]}],"next":"已補列 9 條標題，等你核可進 plan"}
```
