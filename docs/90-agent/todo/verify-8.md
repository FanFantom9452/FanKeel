---
label: verify
title: schema 視圖：ERD 切換與 diff
description: schema 唯讀 ERD（可逐 schema 切換）加 verify gate 紅線 diff；快照只讀 git，不連資料庫
state: done
link: skills/fankeel-verify/SKILL.md
timing: after: 第一個動到 alembic/versions 的 fankeel 任務
done:
  at: 2026-11-12
  sha: 2b0bceacd
  disposition: done
  session: 605f7e5a-5c45-454d-8d83-d94b819655f8
---

來源：docs/90-agent/judgements/2026-11-08-db-design-visual-diff.md §六、§十一。完整標題：schema 紅線：verify gate 列出任務改了哪些表。優先度低，使用者原話「如果有天」，第一個動到 alembic/versions 的任務就是自然時機。

範圍更新：使用者在 2026-11-09 判斷之後決定超出該判斷：範圍是唯讀 ERD（可逐 schema 切換）加上 diff／紅線。判斷書的「不做 ERD」已被此決定取代；它的快照來源、安全線與紅線設計仍然成立。

範圍，依序：(1) verify gate 的紅線／diff，如下方「要做」所寫。(2) 整個 schema 的 ERD，取自同一份 git 快照，一次一個 schema，附切換器，使用 board 現有的視圖。(3) 圖層要新增的能力（判斷書 §四）：帶欄位列的 table／record 形狀（lib/chartroom/core/fields.js:8-12、37-58；geometry/shapes.js:72-128）；邊可接到某一欄（port，即 Phase 4 那項）；以及在 Trovara 最大 schema 上量測佈局（route.js:15、23 的 A* 超過 maxExpand 會退化）。

要做：(1) .fankeel/profile 新鍵 schema.snapshot: <path>，未設則整個功能靜默。(2) lib/schema-redline.js（暫名）：讀 git show <base>:<path> 與工作樹檔，解析 JSON Lines 快照（一行一欄，另有一行檔頭帶 revision；只接受 schema、table、column、type、nullable、pk、fk 這幾個鍵，其餘丟棄），產出新增／移除／變更的表、欄、型別、FK，以及 stale 旗標。(3) skills/fankeel-verify/SKILL.md 加一段：把文字紅線放進 gate 報告，並用現有 renderBoard 畫被碰到的表。(4) 測試：兩份快照 fixture 的 diff、落後判定、board 輸出通過 board.js check。

完成條件：任務動到 migration 目錄時，verify gate 顯示哪些表與欄變了；快照落後最新 migration 時標「落後」；fankeel 全程沒有開任何資料庫連線。

不做：任何資料庫連線、SQL 查詢、資料瀏覽或編輯、產生 migration，這些仍交給 DBeaver；也不從 migration Python 推 schema。

Trovara 側另案，不在本 repo 做：backend 的 gen_data_dictionary.py 要加 --jsonl 輸出（約 30 行）。這是在 Trovara 上試用的前置條件。

方向：使用者希望 fankeel 後期可以是一整套完整的東西（「後期可以是一個一整套完整的東西」），這一項是那個方向的其中一塊。

## 完成紀錄

verify 的 gate 頁有 schema 紅線、diff 與 ERD 切換；真瀏覽器渲染另開條目追。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-12-605f7e5a)

- commit ad8681f2b
- commit dedf34340
- commit 439f5ecac
- commit b0ec41abc
- commit bc1fd43f5
- commit 42a83b4ac
- commit 2bb0dcd23
- commit 2b0bceacd
- commit 326a05379
