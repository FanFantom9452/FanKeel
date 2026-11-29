---
label: design
title: design｜相反 9 條照判決落地
description: 現在：9 條相反規則已判定，1 條改新、1 條分場景、1 條只改參考檔、6 條照舊。缺什麼：規則檔和參考檔照判決改好，分場景與排除原因登記到場景卡與索引。不補會怎樣：畫面照舊用停用的送出鈕，判決只停在紙上。
state: done
done:
  at: 2026-11-28
  sha: b4ee587d5
  disposition: done
  session: 35d7b50a-c1fe-43a6-89aa-d06dd6699b12
---

來源：[2026-11-26-nine-contrary-rules.md](../judgements/2026-11-26-nine-contrary-rules.md)；決定題 design-26。
現在就能做：skills/fankeel-design/rules/data-extremes.md:31 換成判決給的忙碌態那一行，saas.md:39 括號改成 pending-request busy state；docs/90-agent/reference/ui-guide.md:276 加 FAQ 可多開的註記（不改原句，連結留在行尾）。先查有沒有測試釘住這幾行，以及 [designmotionhq] 標籤要不要登記到 tests/design-rules.test.js 的 TAGS。
之後做：「先改畫面再同步」的 Draw／Review 兩行寫進 design-24 的 edit-save 場景卡；6 條照舊的排除原因登記到 design-23 的來源去向索引。
完成條件：data-extremes.md、saas.md、ui-guide.md 已照判決改好且 suite 綠；design-24、design-23 的內文各記一行指向本判決。
判決的邊界（不動、不重判）：2026-11-26-nine-contrary-rules.md:33、2026-11-26-nine-contrary-rules.md:38、2026-11-26-nine-contrary-rules.md:47、2026-11-26-nine-contrary-rules.md:48、2026-11-26-nine-contrary-rules.md:79、2026-11-26-nine-contrary-rules.md:80、2026-11-26-nine-contrary-rules.md:91、2026-11-26-nine-contrary-rules.md:118、2026-11-26-nine-contrary-rules.md:119、2026-11-26-nine-contrary-rules.md:125、2026-11-26-nine-contrary-rules.md:135、2026-11-26-nine-contrary-rules.md:143、2026-11-26-nine-contrary-rules.md:154、2026-11-26-nine-contrary-rules.md:160、2026-11-26-nine-contrary-rules.md:166、2026-11-26-nine-contrary-rules.md:177、2026-11-26-nine-contrary-rules.md:178、2026-11-26-nine-contrary-rules.md:181。

2026-11-27 逐條（判決 :72–:80，九條全出自 designmotionhq 一個帳號，單一來源推不翻有出處的規則，判決 :81）： - :521 改新。data-extremes.md:31 新行原文：`- A submit control goes busy while its request is pending: it keeps its width and focus, shows a spinner, and ignores a second press, so one press cannot send twice; it is not greyed out as disabled. [impeccable] [designmotionhq]`。保留否定句「it is not greyed out as disabled」（:136）。理由：universal.md:21 本來就把 disabled 與 loading 畫成兩種狀態。saas.md:39 不同時改字，兩行會互相矛盾（:137）。 - :522 照舊（換頁清勾選）。排除原因：單一帳號、無理由，推不翻 [cloudscape]；saas.md:21「Select all N results」已接住跨頁需求；看不見的勾選會讓批次刪除動到畫面外的列。翻轉條件（:86）：產品主要工作是跨頁挑一組東西時改分場景，勾選留著並常駐顯示「已選 N 筆」可檢視可清除。 - :523 照舊（1 秒與 10 秒）。排除原因：300ms 與 3 秒帶「~」、無出處、三段重疊；「1 秒內不加東西」已涵蓋 300ms 內不閃。 - :524 照舊（不是真的相反）。排除原因：80／100ms 是開始反應的快慢，150–250ms 與 100–160ms 是轉場長度；p-03 與 p-14 自相矛盾。 - :528 照舊（不是真的相反）。排除原因：operate.md:28 的 1.3 倍比旁邊的數字且是「至少」，2 倍比內文；landing.md:25 已讓說服頁用更大的字。 - :532 照舊，參考檔不改（彩色標籤）。排除原因：灰圖示是 Linear 單一產品風格，理由只有美感；operate.md:18、a11y.md:24 已允許顏色標狀態再加一個線索。 - :533 只改參考檔。ui-guide.md:276 註記原文：「（fankeel 註：FAQ 不照「一次只開一項」，可同時開多題；一步接一步的流程才單開，依 designmotionhq p-62#3）」，放在「（count=1）來源：」之前，避免中文字黏在網址後被吃進連結（:174）。理由：原理由只支持折疊；單開會讓第一題自己收起、頁面跳動、無法對照。若測試會因行內加註變紅，註記改放索引（:192）。 - :313 分場景，ui-guide.md:303 不動；來源自己排除付款與刪除。edit-save 卡（Draw 上限 12 行、Review 上限 8 行，:120）Draw 行原文：`- A small action that can be undone (a like, a toggle, a reorder, a rename) changes the screen on the press and syncs in the background; a refusal rolls it back and says what failed, never silently. A payment, an order, a delete or a form submit never shows success before the server answers. [designmotionhq]`；Review 行原文：`- Does a like, toggle, reorder or rename change on the press, with a drawn rolled-back state that says what failed? Does any payment, order, delete or submit show success before the server answers? Fail if so. [designmotionhq]`。退回只留索引的條件（:87）：Draw 12 行已被兩個以上來源的候選佔滿，就在索引標「參考：超出上限」。 - :353 照舊（通知動畫不拉長不彈跳）。排除原因：同帳號 p-03 說不要彈跳；motion.md:15、:17；catalog/exclude.json:1288 把彈跳緩動列為要避開。

## 驗收證據

2026-11-30 實跑輸出（design-35.txt，35 行）：

```text
$ node --test tests/design-rules.test.js
TAP version 13
# Subtest: the modules exist and tag every rule from the known sources
ok 1 - the modules exist and tag every rule from the known sources
  ---
  duration_ms: 3.5646
  type: 'test'
  ...
# Subtest: no module sets line-height or letter-spacing, and none draws from an excluded source
ok 2 - no module sets line-height or letter-spacing, and none draws from an excluded source
  ---
  duration_ms: 5.9517
  type: 'test'
  ...
# Subtest: across the guide and every module, the only CJK line-heights are the guide's two
ok 3 - across the guide and every module, the only CJK line-heights are the guide's two
  ---
  duration_ms: 1.0021
  type: 'test'
  ...
# Subtest: the guide, the agent and the design skill say CJK type wins and name the modules
ok 4 - the guide, the agent and the design skill say CJK type wins and name the modules
  ---
  duration_ms: 1.4599
  type: 'test'
  ...
1..4
# tests 4
# suites 0
# pass 4
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 89.7203
```

## 完成紀錄

相反的 9 條規則照判決寫進規則檔，有測試釘住。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit b4ee587d5
- commit 7777b0c77
- commit 9b0056592
