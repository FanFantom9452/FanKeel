---
label: station-ui
title: 工作頁關卡鈕｜無關卡仍可點
description: 現在：`station-ui/src/components/Work.tsx` 第 369 行，停住的 session 沒有開啟中的關卡也畫「回 {stage} 關卡」，點了只看到「這個 session 現在沒有停在關卡」空狀態。 缺什麼：沒決定 gateAt 為空時按鈕要不要改成「看關卡紀錄」。 不補會怎樣：按鈕字面承諾回到關卡，實際沒有關卡可回，和已修的還欠連結同一類誤導。
state: decision
accept: 68e78bff4355fe1fce26dc55dece1238fff43a944fc5384e7452e2ded4d820de
---

來源：build 階段, task-20261129T142248, station-ui/src/components/Work.tsx:369；空狀態在 station-ui/src/components/GatePage.tsx:811。mockup 有畫這顆鈕，所以現況是設計；測試 station-ui/src/components/Work.test.tsx:289-296 在 gateAt 為 null 時斷言這個連結。

## 要做的
- station-ui/src/components/Work.tsx 決定 gateAt 為空時按鈕字樣改「看關卡紀錄」或維持「回 {stage} 關卡」；選改則同步改 station-ui/src/components/Work.test.tsx

## 驗收
- user: station-ui/src/components/Work.tsx 「停住但沒有開啟關卡時，這顆按鈕該叫看關卡紀錄，還是維持回關卡」

## 不算完成
- touch: station-ui/src/components/GatePage.tsx
