---
status: current
last_verified: 2026-11-10
source_of_truth: hand-kept, one row per TikTok account extracted
---

# 已經抓過的 TikTok UX 帳號

抓一個帳號要花好幾個小時的瀏覽器和閱讀時間，所以開始抓 TikTok 之前先查這張表。已經在表上的帳號，只抓「涵蓋到」那天之後的新貼文，合併進原本的檔案；新帳號抓完後在這裡加一列。

| 帳號 | 抓的時間 | 涵蓋到 | 讀了什麼 | 成品與判決 |
|---|---|---|---|---|
| @ux_snacks | 2026-11-04 至 11-08 | 2026-10-26 的貼文（184 篇裡讀 183 篇，最早 2026-05-03） | 圖文貼文的輪播圖，整理出 368 條規則 | [ui-guide.md](ui-guide.md)、[deep-extract](../judgements/2026-11-08-ux-snacks-deep-extract.md)、[design-capability](../judgements/2026-11-09-ux-snacks-design-capability.md) |
| @uxerflow | 2026-11-08 至 11-09 | 帳號標示 353 篇，抓到 327 篇（清單到底，26 篇沒露出） | 只有貼文說明文字 | [uxerflow-ux](../judgements/2026-11-08-uxerflow-ux.md)、[uxerflow-frontend](../judgements/2026-11-09-uxerflow-frontend.md) |
| @ux_dose | 2026-11-09 | 全部 100 篇公開輪播 | 輪播圖；帳號多為轉貼別人的內容 | [ux-dose-extract](../judgements/2026-11-09-ux-dose-extract.md) |
| @janm_ux | 2026-11-08 | 一支影片 | 影片裡介紹的三個 Claude 設計 skill | [janm-ux-design-skills](../judgements/2026-11-08-janm-ux-design-skills.md) |

四個帳號的統整與分類在 [tiktok-ux-by-project-type](../judgements/2026-11-10-tiktok-ux-by-project-type.md)，落地成 `skills/fankeel-design/rules/` 的 `universal.md`、`landing.md`、`app.md`（0.194.0）。

原始語料不在版控裡：@ux_snacks 在 `.fankeel/tmp/ux_snacks/`，@uxerflow 與 @ux_dose 在 `.fankeel/build/ask/`，@ux_dose 的貼文清單在 `.playwright-mcp/ux_dose-corpus.json`。
