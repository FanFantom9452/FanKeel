# 第二次驗證：延後送出的兩個丟答案缺陷已修，可以進 land

結論：補修（d8263ad4..1dd76067）的兩個修正都成立，而且各有一個會失敗的測試守著；快速測試全過，docs-check 沒有指向這次改動的頁面。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session eaa7d23f-79c5-46b8-b53a-2b40ad703ec9 --fast
suite: 6332 pass, 0 fail @ 137f46fc

$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
（只印出說明文字，沒有列出任何失效項目）
```

變異驗證（派 2 個 sonnet 的 fankeel-mutator，各改一處、跑 `node --test tests/station-mobile-compact-flow.test.js`、還原）：套用 2、殺死 2、存活 0。

```
mobile.js:1857 刪掉 send(prev);          → 11 pass 0 fail 變 9 pass 2 fail（被殺）
mobile.js:1867 拿掉 if (st.ui.undo) 守衛 → 11 pass 0 fail 變 9 pass 2 fail（被殺）
還原後 git diff --stat -- assets/station/mobile.js 為空，兩行都回到原文（我自己再讀過一次）
```

- 保留期間離線不再丟答案 — held。守衛會失敗：拿掉後測試轉紅。
- 連答第二個 gate 不再覆寫第一個答案 — held。先送前一答案那行刪掉後測試轉紅；`answer()` 在保留新答案前先清掉前一個計時器並送出，我讀過 1855–1858 行。
- 被拒（409）與失敗後答題面板重開並帶原因 — held。補的是覆蓋，早先已用註解掉 `st.ui.gate = g.id` 紅綠驗證過。
- 401 重新配對路徑沒有單獨測試 — 屬實但不構成缺陷。401 走 `pairUi` 把 `st.ui` 換掉（1565、1805 行），與離線（1570 行）是同一種「`st.ui` 被取代」，同一個守衛涵蓋，且計時器結尾只對現有 `st.ui` 賦值。這是覆蓋缺口，不是行為缺口，我記為已知。
- build 沒派 reviewer — 屬實；這次由兩個變異加我逐行讀過取代，改動只有 5 行。
- docs: none
- fixed here: none（沒有 fixer 動作，無 commit 檔）
- adversary: nothing（變異兩個皆被殺，我自己讀過 diff 與 401 路徑，沒有挑出被擊倒的主張。未另派 adversary，這是一個 5 行補修，已如實說明。）

沒檢查到的：沒有在真機上跑手機頁，只有測試用的假 DOM；401 重新配對時保留中答案的實際走向沒有測試。

reads:
assets/station/mobile.js — answer() 約 1845–1885 行，守衛與先送前一答案
tests/station-mobile-compact-flow.test.js — 177 行之後新增的三組測試

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 修改 mobile 手機頁畫面設計","options":[{"label":"Go to Land (Recommended)","description":"兩個丟答案缺陷已修，變異 2 個皆被殺，快速測試 6332 通過、docs-check 乾淨，可以收尾。"},{"label":"Back to Build","description":"補 401 重新配對路徑的單獨測試，或派 reviewer 審這次修正。"},{"label":"暫停","description":"先停在這裡，之後再決定。"}],"multiSelect":false}],"next":"進 land 收尾 mobile 手機頁改版"}
```
