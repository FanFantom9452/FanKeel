---
label: render
title: render｜字只放大到 125%
description: 現在：`lib/probes/stress.js:3-4` 只有一個字級，root font 20px，約等於 125%。 缺什麼：再加一級 200%（root font 32px），和現在這級一樣只回報新出現的溢出、裁切、重疊。 不補會怎樣：大字把版面撐破這類問題看不到，而那是判決裡證據最強的一類。
state: done
link: lib/probes/stress.js
done:
  at: 2026-11-26
  sha: 039f4c29c
  disposition: done
  session: 9bca5922-e4c1-4323-ba35-e616b0147a98
---

來源：2026-11-26 /fankeel-ask 判官對 pierridotite/mobile-agent-testers 的答覆，見 [判決](../judgements/2026-11-26-mobile-agent-testers.md)，pick B 的第二項。

借自：它的 personas.json 裡 font scale 2.0 的試用者；LocalSend 那次 103 份回報、46 組裡作者親手確認的 8 個問題裡，好幾個是大字撐破版面，包括唯一的 blocker（它的 docs/runs/localsend-20.md 第 66、69、82 行）。

要做成：lib/probes/stress.js 在現有一級之外跑第二級 200%，結果分級標示，哪一級才出現的問題就記在哪一級。WCAG 1.4.4 的放大到 200% 不失內容是這一級的依據。

完成條件：測試有一頁在 125% 不破、200% 才溢出的 fixture，報告只在 200% 那級列出；現有 125% 的測試照過。

## 判決裡的限制

- 判決選 B（2026-11-26-mobile-agent-testers.md:32、2026-11-26-mobile-agent-testers.md:67）：A「採用／整合」不採用——它是要開成公開 GitHub repo、在 Actions 上跑的範本，要 Python 與 Playwright，沒有 Windows 本機路徑，和 fankeel 零依賴、raw CDP 不合，先前 11 份外部工具判決也沒有一份裝了東西，最接近的 tester-army/e2e 結論是「推薦、不依賴」（2026-11-26-mobile-agent-testers.md:156、2026-11-26-mobile-agent-testers.md:31、2026-11-26-mobile-agent-testers.md:70）；C「噱頭，不理」也不採用，因為下面三個缺口是真的（2026-11-26-mobile-agent-testers.md:33、2026-11-26-mobile-agent-testers.md:71）。
- 為什麼：它的機制是真的，但才 10 天、172 個 commit 有 155 個是同一人，「bug」是模型說了算、沒有驗證也沒有 pass/fail 關卡；LocalSend 那次 103 份回報分成 46 組，作者打開確認的只有 8 個，29 個只有一支手機看到（2026-11-26-mobile-agent-testers.md:68、2026-11-26-mobile-agent-testers.md:69）。
- 同一判決借三件，各開一條：控件名稱進 `lib/probes/a11y.js`（render-13）、200% 字級進 `lib/probes/stress.js`（render-14）、使用者狀態鍵進 `scripts/render.js` 與 `.fankeel/render.json`（render-15）（2026-11-26-mobile-agent-testers.md:111）。第四件「限時自由試用、找到的要能用失敗的 expect 重現才算」只當試驗、落在 `agents/fankeel-render-reviewer.md`，沒有開 TODO（2026-11-26-mobile-agent-testers.md:112、2026-11-26-mobile-agent-testers.md:186）。
- 會翻盤：要是 fankeel 驗的專案出貨原生 Android／iOS App，改成單獨在那個 App 的 repo 跑它、報告當線索、不當證據（2026-11-26-mobile-agent-testers.md:73、2026-11-26-mobile-agent-testers.md:213）；要是 `lib/probes`、`scripts/`、`lib/` 以外兩樣（控件名稱檢查與 200% 字級）都已經有，整份判決改 C，三條一起重看（2026-11-26-mobile-agent-testers.md:74）。
- 不借：錄製再重播（act 檔加 expect 已能不靠模型重跑，2026-11-26-mobile-agent-testers.md:196）、去重／嚴重度／版本比較（2026-11-26-mobile-agent-testers.md:197）、上次截圖後的事件（`lib/pageload.js` 已逐張保留，2026-11-26-mobile-agent-testers.md:198）、人物設定與只限 Android 的爬蟲（2026-11-26-mobile-agent-testers.md:199、2026-11-26-mobile-agent-testers.md:200）。
- 讀它的 repo 只讀檔，不跑它的 script、不裝它的依賴（2026-11-26-mobile-agent-testers.md:38）；它在 seen 裡原本沒有紀錄（2026-11-26-mobile-agent-testers.md:37）；授權 MIT，移植做法或程式要保留版權聲明（2026-11-26-mobile-agent-testers.md:208）。它的 a11y、濾鏡、爬蟲是什麼見 2026-11-26-mobile-agent-testers.md:127。
- 判官修正了 brief 的背景（2026-11-26-mobile-agent-testers.md:159）：`scripts/drive.js` 是每階段開一個 `claude -p`、`scripts/phone.js` 是把 session 交給手機，都不操作畫面，畫面驅動是 `render.js --act`；`tests/mobile-*.js` 跑在沒有排版引擎的替身裡，看不到截斷、重疊和實際點擊大小（2026-11-26-mobile-agent-testers.md:162）。之後的階段別再照錯的背景寫。
