---
label: station-ui
title: 專案頁 chip｜Blocked 夾雜
description: 現在：`station-ui/src/components/Projects.tsx:159` 的 chip 顯示「Blocked 今天起」或「Blocked N 天」，中英夾雜，也看不出是誰卡了誰。 缺什麼：一句全中文、語意清楚的文案，例如「卡住 N 天」「今天起卡住」。 不補會怎樣：專案列表的待處理欄讀不懂，與其他 chip（關卡、到期）的中文風格不一致。
state: ready
---

來源：task-20261118T051205 audit, station 重做, station-ui/src/components/Projects.tsx:159
要做成：把 chip 文案改成全中文（如「卡住 N 天」「今天起卡住」），同步改 Projects 的測試。
完成條件：Projects.tsx 不再出現「Blocked」字樣，Projects 測試通過並斷言新文案。
