---
status: current
last_verified: 2026-11-29
---

# 縮減後的 design 每輪注入，分段還能省多少（inject-10）

量法：`.fankeel/build/task-20261129T020731/scratch/segment-measure.js`（不入庫）讀 lib/stages.js 的 design 規則與 `when` 行，每行依開頭字對到它服務的步驟（情境、方向、畫圖、gate；對不到的行算每步都要，只會讓省的變少），再用 lib/render.js `blockSizes` 量整塊。門檻照 docs/90-agent/judgements/2026-11-29-inject-cut-or-segment.md:199：分段每輪至少要省縮減後整塊的一成（約 200 字）。

| | 縮減前（1065eb90b） | 縮減後（fe5f0e899） |
|---|---|---|
| design 整塊（bytes） | 2709 | 2709 |
| 上限（bytes） | 2990（同一把尺） | header 360 + ALWAYS 880 + 站規則 1750 = 2990 |

兩個數字相同：這次縮減沒有動到 design 站的規則與 `when` 行（`git diff 1065eb90b fe5f0e899 -- lib/stages.js` 裡的刪改不在 design 段），量測情境的 header 也短，沒碰到新加的名稱上限。縮減前的量法是在 1065eb90b 的 `git archive` 副本上跑 `render`，把外掛根路徑換成參考路徑後數 UTF-8 bytes。

## 每行對到的步驟

| bytes | 步驟 | 來源 | 開頭 |
|---|---|---|---|
| 60 | situation | rules | `## Situation` confirmed, then the approach; wai… |
| 92 | approach | rules | Cut whatever the stated ask does not require. Re…（2026-11-29 已刪，改由模板的 `costliest:` 行承接，此表是刪前的量測） |
| 110 | approach+gate | rules | Name what would prove it done — the test that fa… |
| 98 | approach | rules | Check the approach against .fankeel/map.md befor… |
| 134 | approach+gate | rules | Two or more rows sharing no file and feeding not… |
| 75 | situation+approach+mockup+gate | rules | Read the fankeel-design skill on entry: user map… |
| 135 | gate | rules | Output: the approach in one sentence, the files … |
| 90 | mockup | when design.mockup | Mockup first: one page at `design.mockup`'s mode… |

## 每一步能少送多少

| 步驟 | 少送（bytes） |
|---|---|
| situation | 659 |
| approach | 285 |
| mockup | 629 |
| gate | 340 |

最少的一步省 285，是整塊 2709 的 10.5%。

decision: inject-10 open — saves 285 of 2709 (10.5%)

只過門檻一點點（一成是 271）；步驟對應是用開頭字猜的，換一種對法就可能掉到門檻下。

沒量到的：每站實際幾輪完整注入（只有 11-06 的一筆舊數字）；token 與快取後的花費；`when` 行裡的範本代號沒有展開（每個約多 60 字元，算在每步都要的那邊之外）。
