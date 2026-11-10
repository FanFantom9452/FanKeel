---
label: station
title: 其他讀不到文案與弱色
description: task 4 review: det.gateShotUnreadable (gate-tab.js:120, i18n.js:447) 仍是舊兩段式文案；task 11 review: weekly-page.css:46 .wk-t td.r.z 仍用 --faint。
state: done
done:
  at: 2026-11-10
  sha: 756d77755
  disposition: done
  session: d5f2863c-5018-46fd-97cc-986b32035bff
---

Found in patrol 3 build group 2 reviews and left out because the plan's Files blocks did not name them. First: det.gateShotUnreadable at assets/station/gate-tab.js:120 and assets/station/i18n.js:447 still says only that the directory is there but will not open, with no cause or next step, unlike det.planUnreadable which was fixed in task 4. Second: assets/station/weekly-page.css:46 .wk-t td.r.z is the sibling of the two zero-value cells moved from --faint to --muted in task 11 and stays at 2.06:1 on the light panel. Fix both the same way and extend the two new tests.

## 完成紀錄

weekly 的零值格對比拉到 4.5:1，截圖目錄讀不到時的文案會說下一步怎麼做。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-10-d5f2863c)

- commit 9492a8f47
- commit 756d77755
