---
label: docs
title: station 文件｜引用行號過期
description: 現在：`docs/90-agent/reference/station.md` 約一百三十行仍引用已刪的 Live.tsx、List.tsx，與搬動過的 Session、Shell、Sessions 行號，docs-check 報 moved/gone，起於第 705 行。 缺什麼：這些引用沒有改指現在的檔案與行號。 不補會怎樣：docs-check 持續報紅，讀者照引用找不到程式。
state: ready
---

來源：task-20261118T051205 audit, TODO 全表盤點 / station 重做, docs/90-agent/reference/station.md:705
要做成：把 station.md 中指向 Live.tsx、List.tsx 與搬動後 Session/Shell/Sessions 的引用，改成現在的檔案與行號，或刪掉已無對應的句子。
完成條件：docs-check 對 station.md 不再報 moved 或 gone。
