---
label: render
title: render｜截圖缺四種使用者狀態
description: 現在：`scripts/render.js:131` 起，render.json 的 page 與命令列已能宣告 `contrast`（prefers-contrast，67f71fb5b），其餘使用者狀態還沒接。 缺什麼：forced-colors、色覺缺陷、語系、觸控四項，照 contrast 的做法做成可選鍵，用 CDP 原生指令套上。 不補會怎樣：強制色彩、色弱、別的語言或觸控下才壞的畫面，render reviewer 一張都拍不到。
state: done
link: scripts/render.js
done:
  at: 2026-11-27
  sha: 05e6a9ea1
  disposition: done
  session: d6c0d3de-5efe-476e-b96c-26443c430ed2
---

來源：2026-11-26 /fankeel-ask 判官對 pierridotite/mobile-agent-testers 的答覆，見 [判決](../judgements/2026-11-26-mobile-agent-testers.md)，pick B 的第三項。也不借它對截圖套濾鏡的作法，改用瀏覽器原生模擬。

借自：它把裝置狀態當作試用者的一部分（personas.json、scripts/matrix.py:7、:40-48、scripts/web/browser.py:84-92）；判決只借狀態，不借人物設定。

要做成：判官憑記憶列了 CDP 指令名稱，這次沒驗：Emulation.setEmulatedVisionDeficiency、setEmulatedMedia 的 prefers-contrast 與 forced-colors、Emulation.setTouchEmulationEnabled、Emulation.setLocaleOverride。先對照 Chrome 的 CDP 文件確認，再接進 render.js；沒宣告的 page 行為不變，零依賴照舊。值不值得每頁都拍，看被驗的專案，所以是可選鍵，不是預設。

完成條件：.fankeel/render.json 一頁宣告其中一種狀態，拍出來的檔名或 manifest 標得出那個狀態；測試確認對應的 CDP 指令被送出；沒宣告的頁送出的指令和現在一樣。

## 判決裡的限制

- 判決選 B（2026-11-26-mobile-agent-testers.md:32、2026-11-26-mobile-agent-testers.md:67）：A「採用／整合」不採用——它是要開成公開 GitHub repo、在 Actions 上跑的範本，要 Python 與 Playwright，沒有 Windows 本機路徑，和 fankeel 零依賴、raw CDP 不合，先前 11 份外部工具判決也沒有一份裝了東西，最接近的 tester-army/e2e 結論是「推薦、不依賴」（2026-11-26-mobile-agent-testers.md:156、2026-11-26-mobile-agent-testers.md:31、2026-11-26-mobile-agent-testers.md:70）；C「噱頭，不理」也不採用，因為下面三個缺口是真的（2026-11-26-mobile-agent-testers.md:33、2026-11-26-mobile-agent-testers.md:71）。
- 為什麼：它的機制是真的，但才 10 天、172 個 commit 有 155 個是同一人，「bug」是模型說了算、沒有驗證也沒有 pass/fail 關卡；LocalSend 那次 103 份回報分成 46 組，作者打開確認的只有 8 個，29 個只有一支手機看到（2026-11-26-mobile-agent-testers.md:68、2026-11-26-mobile-agent-testers.md:69）。
- 同一判決借三件，各開一條：控件名稱進 `lib/probes/a11y.js`（render-13）、200% 字級進 `lib/probes/stress.js`（render-14）、使用者狀態鍵進 `scripts/render.js` 與 `.fankeel/render.json`（render-15）（2026-11-26-mobile-agent-testers.md:111）。第四件「限時自由試用、找到的要能用失敗的 expect 重現才算」只當試驗、落在 `agents/fankeel-render-reviewer.md`，沒有開 TODO（2026-11-26-mobile-agent-testers.md:112、2026-11-26-mobile-agent-testers.md:186）。
- 會翻盤：要是 fankeel 驗的專案出貨原生 Android／iOS App，改成單獨在那個 App 的 repo 跑它、報告當線索、不當證據（2026-11-26-mobile-agent-testers.md:73、2026-11-26-mobile-agent-testers.md:213）；要是 `lib/probes`、`scripts/`、`lib/` 以外兩樣（控件名稱檢查與 200% 字級）都已經有，整份判決改 C，三條一起重看（2026-11-26-mobile-agent-testers.md:74）。
- 不借：錄製再重播（act 檔加 expect 已能不靠模型重跑，2026-11-26-mobile-agent-testers.md:196）、去重／嚴重度／版本比較（2026-11-26-mobile-agent-testers.md:197）、上次截圖後的事件（`lib/pageload.js` 已逐張保留，2026-11-26-mobile-agent-testers.md:198）、人物設定與只限 Android 的爬蟲（2026-11-26-mobile-agent-testers.md:199、2026-11-26-mobile-agent-testers.md:200）。
- 讀它的 repo 只讀檔，不跑它的 script、不裝它的依賴（2026-11-26-mobile-agent-testers.md:38）；它在 seen 裡原本沒有紀錄（2026-11-26-mobile-agent-testers.md:37）；授權 MIT，移植做法或程式要保留版權聲明（2026-11-26-mobile-agent-testers.md:208）。它的 a11y、濾鏡、爬蟲是什麼見 2026-11-26-mobile-agent-testers.md:127。
- 判官修正了 brief 的背景（2026-11-26-mobile-agent-testers.md:159）：`scripts/drive.js` 是每階段開一個 `claude -p`、`scripts/phone.js` 是把 session 交給手機，都不操作畫面，畫面驅動是 `render.js --act`；`tests/mobile-*.js` 跑在沒有排版引擎的替身裡，看不到截斷、重疊和實際點擊大小（2026-11-26-mobile-agent-testers.md:162）。之後的階段別再照錯的背景寫。

2026-11-26 2026-11-26：prefers-contrast 已由 67f71fb5b 接上（render.json 的 contrast 鍵與 --contrast），本條只剩 forced-colors、色覺缺陷、語系、觸控。

## 完成紀錄

render.js 讀 contrast 鍵與 --contrast，先做了高對比這一種狀態，其餘狀態另開一條。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-d6c0d3de)

- commit 67f71fb5b
- commit 05e6a9ea1
