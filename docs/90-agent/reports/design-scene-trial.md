---
status: current
last_verified: 2026-11-30
---

# 場景卡試跑（design-32）

量法：`.fankeel/build/task-20261129T142248/scratch/scene-trial.js`（不入庫）在 2026-11-29T17:54:09.696Z 跑。取 `.fankeel/build/task-2026112[4-9]*` 裡最後一個 `mockup:` 行不是 `none` 的 design.md，依任務 id 由新到舊取 5 份（要 5 份）。
「空著」＝沒有流程表、流程表沒有 `scenes` 欄，或某列 `scenes` 空白；「填錯」＝某列有 `lib/designtraits.js` `SCENES` 以外的詞，或步驟字眼命中 `SCENE_WORDS` 卻沒填那個詞（`lib/plantasks.js` `sceneFindings` 的同一套檢查，不含要 users.md 的 `kind:` 推導）。重畫次數＝`lib/redocount.js` `redoCount`（任務卡「設計重來」同一個數）。
scenes 欄落地 8e1957021（2026-11-26T18:57:48Z），四張卡落地 b3ef33254（2026-11-27T20:20:32Z）。翻盤條件照 docs/90-agent/todo/design-32.md:16 與 docs/90-agent/judgements/2026-11-26-design-extract-census.md:136-137。

## scenes 填對

| design.md | 開工（UTC） | scenes 欄已上線 | 四張卡已上線 | mockup 行 | 判定 | 原因 |
|---|---|---|---|---|---|---|
| task-20261129T142248 | 2026-11-29T14:22:48Z | 是 | 是 | sketches 4 layout · phone no — 使用者：「先看四個方向；只畫桌面；只看排版」 | 填對 | 2 列都是詞表詞，步驟字眼沒有漏填 |
| task-20261127T211413 | 2026-11-27T21:14:13Z | 是 | 是 | sketches 4 layout · phone no — 使用者：「先看四個方向；只畫桌面；只看排版」 | 填對 | 2 列都是詞表詞，步驟字眼沒有漏填 |
| task-20261127T172551 | 2026-11-27T17:25:51Z | 是 | 否 | sketches 4 layout · phone no — 使用者：「先看四個方向；只畫桌面」（任務卡；Pane 不畫，用真程式出圖） | 填對 | 2 列都是詞表詞，步驟字眼沒有漏填 |
| task-20261127T011637 | 2026-11-27T01:16:37Z | 是 | 否 | sketches 4 detail · phone no — 四張草圖用同一份 prompt 給四個模型（Fable/Opus/Sonnet/Haiku），和 0.261.2 基準對照 | 空著 | 沒有流程表 |
| task-20261126T183809 | 2026-11-26T18:38:09Z | 否 | 否 | sketches 4 detail · phone no — 使用者：「靜態草圖；每張畫桌面首屏，加一個主要操作畫面」；四張草圖改成同一份 prompt 給四個模型（Fable/Opus/Sonnet/Haiku），用來比較模型差異 | 空著 | 沒有流程表 |

空著或填錯：2/5 份。只算 scenes 欄上線後開工的：1/4 份。

## 重畫次數

| design.md | session 檔 | 設計重來 | 卡上線前／後 |
|---|---|---|---|
| task-20261129T142248 | 75b346b5-ee60-4607-b2d0-6813056b6048.json | 0 次（停留） | 後 |
| task-20261127T211413 | dcd8776b-55b5-4194-9ffb-5c9a7a807f21.json | 0 次（退回） | 後 |
| task-20261127T172551 | 35d7b50a-c1fe-43a6-89aa-d06dd6699b12.json | 0 次（退回） | 前 |
| task-20261127T011637 | 20e8a5f8-8952-46ed-9fc3-d05ac8782b31.json | 0 次（退回） | 前 |
| task-20261126T183809 | 5ada5eaf-c628-48dc-9718-7624e79bd7ec.json | 0 次（停留） | 前 |

卡上線前平均 0.00 次（3 份，數法 moves、stays），上線後平均 0.00 次（2 份，數法 stays、moves），沒降。task-20261129T142248 是本任務，數到 2026-11-29T17:54:09.696Z 為止。

## 兩個要一併記下的數字

| 卡 | Draw 行 | Review 行 |
|---|---|---|
| search-filter | 12 | 7 |
| edit-save | 12 | 7 |
| wait-feedback | 10 | 7 |
| destructive | 10 | 6 |

上限 Draw 12、Review 8（skills/fankeel-design/scenes/README.md `## 卡片規則`）；判決時「4 張卡已超過 12 行上限」（census :134），現在超過的：沒有。
待決：docs/90-agent/reference/design-sources.md 表上含「待決」的列 3 列（判決時表上 7 列加表外 2 處，合計 9，census :134）。

## 人讀複核

判準：skills/fankeel-design/scenes/README.md `## 詞表` 的「流程步驟出現什麼就填」欄；只看流程表的 most frequent task、steps、done when 三格。

| design.md | flow | scenes | 人讀 | 依據（流程表原文） |
|---|---|---|---|---|
| task-20261129T142248 | F1 | none | 相符 | 「打開一個任務的任務卡，看每個承諾做到了沒」：只讀、沒有詞表時刻 |
| task-20261129T142248 | F2 | none | 相符 | 「看還欠什麼、誰要動，點進去處理」：點一項跳到關卡或 TODO，沒有等伺服器或刪除 |
| task-20261127T211413 | F1 | none | 判不出：送出是否收不回、是否等伺服器，流程表沒寫 | 「開 gate 頁 → 打開報告摺疊 → 讀 → 選選項 → 送出」，done when「送出後回答卡進入已送出」 |
| task-20261127T211413 | F2 | none | 相符 | 「打開報告摺疊 → 點「跳到」…→ 點 path:line」：摺疊與換分頁不是第二層容器 |
| task-20261127T172551 | F1 | none | 相符 | 「看這個 session 需不需要我」：只讀 |
| task-20261127T172551 | F2 | none | 相符 | 「點架構圖上一塊」後右側出現說明：只讀 |
| task-20261127T011637 | — | — | 欄位上線前開工，不複核 | 沒有流程表 |
| task-20261126T183809 | — | — | 欄位上線前開工，不複核 | 沒有流程表 |

人讀後空著或填錯：2/5（機械判定 2/5）。人讀沒有把任何一份填對改判成填錯；一列判不出，不算進填錯。

## 結論

- 翻盤條件一（5 份有 2 份以上 scenes 空著或填錯 → 退回只擴充現有模組）：2/5，觸發
- 翻盤條件二（重畫次數沒降 → 停在 4 張）：觸發
- 走哪條：退回只擴充現有模組

## 給使用者

- 結論：照上面 `走哪條` 那行；要你確認照這條路走，再關 design-32（驗收是 `user:`）。
- 份數的兩種算法：5 份全算（2/5，條件一觸發，退回只擴充現有模組），與只算 scenes 欄上線（8e1957021）後開工的（1/4，條件一不觸發，條件二觸發，停在 4 張），結論不同；由你選哪種算數。
- 重畫次數「後」組只有 2 份且含本任務（task-20261129T142248 量時仍在進行），在 `## 重畫次數` 表下；份數少於 2 時這條比較只當參考。
