# Mobile /m render 重判（TODO render-8）

上一輪：`.fankeel/build/task-20261118T051205/render-mobile.txt`，reviewer 判 fix、polish，build agent 自行改判 ship。這一份是 B2 落地後另派 render reviewer 的獨立判決，HEAD 31ee8767d。

重判的處置是 recapture：11 格裡有 5 格沒有截圖，無法完整審查。所以 plan G 的 Task 1 與 Task 3 並未完成，要先重拍那 5 格才能結案。

## 上一輪四項

| # | 項目 | 重判 | 處置 |
|---|---|---|---|
| 1 | focus-visible：已有樣式的按鈕被判沒有指示 | 已消失（6 格 ok 都沒有此 finding，5 格失敗未查） | focus-visible 已消失 |
| 2 | tap-spacing 4px（進度分頁） | 仍在，m-home 與 m-offline | 駁回 — 使用者在 survey 決定留給 station 版面重新設計的任務（`docs/90-agent/todo/station-ui-4.md`、`docs/90-agent/todo/station-103.md`） |
| 3 | tap-spacing `a.m-tab` 0px（底部分頁列） | 已消失 | 已修（`Mobile.css:15` 的 `.m-tabs` 加 `column-gap: 8px`，commit 31ee8767d） |
| 4 | tap-target `input.sr-only` 1x1（加照片） | 6 格 ok 裡已消失，但未確認 | 已修但待確認：m-attach 沒拍到，照片 input 未出現在任何一格 |

## 重判

reviewer 回傳原文（由 build brain 濃縮，origins 28888-28891 皆起）：

```text
disposition: recapture
quality: rework (no review possible: 5 of 11 cells have no shot)

(render reviewer return, condensed by the build brain; HEAD 31ee8767d, origins 28888-28891 up)
Failing cells (fixture or selector drift, not CSS; not diagnosed): m-attach (ready selector button.m-row:has([title="本機任務：手機尚未接手"]) never appeared, 404 /station/phone.json?id=lab-gate-1 on 28889); m-undo (click #gate-card input[type="radio"] matched nothing); m-away (button.cr-x[data-key="sc:lab-away-1"] never appeared); m-away-long (button.cr-x[data-key="sc:lab-away-long"]); m-gate-plan on 28890 ([data-block="m-gate-plain"] never appeared; selector says plain, cell says plan).
Previous round's four items, from the 6 ok cells (m-home, m-offline, m-rc, m-ask, m-ask-sheet, m-ask-empty):
1 focus-visible: gone (no such finding in any ok cell; the 5 failed cells unchecked).
2 tap-spacing 4px: still there on m-home and m-offline: tap-spacing button#m-tab-blocked.m-seg-tab|button#m-tab-quota.m-seg-tab: 4px apart, needs 8; and button#m-tab-quota.m-seg-tab|button#m-tab-progress.m-seg-tab: 4px apart. Recorded only (user left it to the station redesign: docs/90-agent/todo/station-ui-4.md, station-103.md).
3 a.m-tab|a.m-tab 0px: gone; emitted CSS has .m-tabs{column-gap:8px}.
4 input.sr-only 1x1: gone in the 6 cells; the photo input input[data-action="pick"] was in no ok cell (m-attach failed), so unconfirmed.
New findings: m-ask-sheet a11y 2x tap-target input 20x20 needs 44x44 (plain radios name="q0"); m-ask-sheet layout overflow m-gate-sheet y and overlap m-phone|m-gate-sheet (may be intended, sheet over blurred page); --stress on all 6 ok cells: overflow page, overflow m-phone x, m-ask-sheet also overflow m-gate-sheet x.
Reviewer's fixes: recapture the 5 failed cells; radios 44px hit area in m-ask-sheet; stress overflow of m-phone x; tab spacing 4px recorded.

Desktop recapture (28888, rebuilt bundle): layout clean, no English leftovers; sessions compare table and live never rendered data in the shot (skeletons, "0 個 session"), so 'N 時 M 分' unverified. button.relative 70x32 tap-target and the dk-q focus-visible flag are most likely probe limits (44px ::before hit area; ancestor .dk-box:has(input:focus-visible) outline are not seen by the probe).
Projects page: "卡住最久 0 天" comes from Projects.tsx:252 (no zero case; the chip at :151 says 今天起卡住 for 0). The doubled path F:\ymlab/F:/ymlab/Jussay-ASR is data/fixture (Projects.tsx prints r.pkey raw at :164, :181).
```

## 新項目

以下都是本輪新發現，not fixed in this round。

- m-ask-sheet 的單選鈕（`name="q0"`）是 20x20，要 44x44：not fixed in this round。
- `--stress` 下 6 格都有 overflow m-phone x（m-ask-sheet 另有 overflow m-gate-sheet x）：not fixed in this round。
- 5 格 fixture 或 selector 漂移，不是 CSS，未診斷：m-attach、m-undo、m-away、m-away-long、m-gate-plan（selector 寫 plain，格子是 plan）。not fixed in this round。
- Projects 頁「卡住最久 0 天」來自 `Projects.tsx:252`，沒有 0 的分支（`:151` 的 chip 對 0 顯示「今天起卡住」）：not fixed in this round。
