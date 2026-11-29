---
label: render
title: render｜a11y 沒查控件名稱
description: 現在：`lib/probes/a11y.js:2-10` 的六項檢查（reflow、焦點框、對比、點擊目標大小與間距、reduced-motion）沒有一項看控件的無障礙名稱。 缺什麼：第七項檢查——按鈕、連結等可操作元素算不出名稱（沒有文字、aria-label、aria-labelledby、title、img alt）就列為問題。 不補會怎樣：只有圖示的按鈕報讀軟體唸不出來，verify 的 render reviewer 照樣判過。
state: done
link: lib/probes/a11y.js
done:
  at: 2026-11-26
  sha: 49f5e5f81
  disposition: done
  session: 9bca5922-e4c1-4323-ba35-e616b0147a98
---

來源：2026-11-26 /fankeel-ask 判官對 pierridotite/mobile-agent-testers 的答覆，見 [判決](../judgements/2026-11-26-mobile-agent-testers.md)，pick B 的第一項。

借自：它的 scripts/a11y.py:71-74，沒有名稱的控件算一筆，框蓋過畫面四成以上的跳過（多半是容器，不是按鈕）。它同一處也查 48dp/44pt/24px 的點擊目標，那部分不借：fankeel 已有 44px 加 8px 間距、比它嚴。

要做成：lib/probes/a11y.js 加第七項，在頁面裡對 focusable 與 role=button/link 等元素算 accessible name；aria-hidden、inert、:disabled 照 render-11 的規則排除；算不出來的列進 unmeasured，不當作通過。

完成條件：tests/render-a11y.test.js 有一頁只有 svg 圖示的 <button> 被報出、一頁帶 aria-label 的同款不被報出；檔頭註解的「six checks」改成七項。

## 判決裡的限制

- 判決選 B（2026-11-26-mobile-agent-testers.md:32、2026-11-26-mobile-agent-testers.md:67）：A「採用／整合」不採用——它是要開成公開 GitHub repo、在 Actions 上跑的範本，要 Python 與 Playwright，沒有 Windows 本機路徑，和 fankeel 零依賴、raw CDP 不合，先前 11 份外部工具判決也沒有一份裝了東西，最接近的 tester-army/e2e 結論是「推薦、不依賴」（2026-11-26-mobile-agent-testers.md:156、2026-11-26-mobile-agent-testers.md:31、2026-11-26-mobile-agent-testers.md:70）；C「噱頭，不理」也不採用，因為下面三個缺口是真的（2026-11-26-mobile-agent-testers.md:33、2026-11-26-mobile-agent-testers.md:71）。
- 為什麼：它的機制是真的，但才 10 天、172 個 commit 有 155 個是同一人，「bug」是模型說了算、沒有驗證也沒有 pass/fail 關卡；LocalSend 那次 103 份回報分成 46 組，作者打開確認的只有 8 個，29 個只有一支手機看到（2026-11-26-mobile-agent-testers.md:68、2026-11-26-mobile-agent-testers.md:69）。
- 同一判決借三件，各開一條：控件名稱進 `lib/probes/a11y.js`（render-13）、200% 字級進 `lib/probes/stress.js`（render-14）、使用者狀態鍵進 `scripts/render.js` 與 `.fankeel/render.json`（render-15）（2026-11-26-mobile-agent-testers.md:111）。第四件「限時自由試用、找到的要能用失敗的 expect 重現才算」只當試驗、落在 `agents/fankeel-render-reviewer.md`，沒有開 TODO（2026-11-26-mobile-agent-testers.md:112、2026-11-26-mobile-agent-testers.md:186）。
- 會翻盤：要是 fankeel 驗的專案出貨原生 Android／iOS App，改成單獨在那個 App 的 repo 跑它、報告當線索、不當證據（2026-11-26-mobile-agent-testers.md:73、2026-11-26-mobile-agent-testers.md:213）；要是 `lib/probes`、`scripts/`、`lib/` 以外兩樣（控件名稱檢查與 200% 字級）都已經有，整份判決改 C，三條一起重看（2026-11-26-mobile-agent-testers.md:74）。
- 不借：錄製再重播（act 檔加 expect 已能不靠模型重跑，2026-11-26-mobile-agent-testers.md:196）、去重／嚴重度／版本比較（2026-11-26-mobile-agent-testers.md:197）、上次截圖後的事件（`lib/pageload.js` 已逐張保留，2026-11-26-mobile-agent-testers.md:198）、人物設定與只限 Android 的爬蟲（2026-11-26-mobile-agent-testers.md:199、2026-11-26-mobile-agent-testers.md:200）。
- 讀它的 repo 只讀檔，不跑它的 script、不裝它的依賴（2026-11-26-mobile-agent-testers.md:38）；它在 seen 裡原本沒有紀錄（2026-11-26-mobile-agent-testers.md:37）；授權 MIT，移植做法或程式要保留版權聲明（2026-11-26-mobile-agent-testers.md:208）。它的 a11y、濾鏡、爬蟲是什麼見 2026-11-26-mobile-agent-testers.md:127。
- 判官修正了 brief 的背景（2026-11-26-mobile-agent-testers.md:159）：`scripts/drive.js` 是每階段開一個 `claude -p`、`scripts/phone.js` 是把 session 交給手機，都不操作畫面，畫面驅動是 `render.js --act`；`tests/mobile-*.js` 跑在沒有排版引擎的替身裡，看不到截斷、重疊和實際點擊大小（2026-11-26-mobile-agent-testers.md:162）。之後的階段別再照錯的背景寫。

## 驗收證據

2026-11-30 實跑輸出（render-13.txt，83 行，末 40 行）：

```text
  ...
# Subtest: contrast just over the line passes and just under fails, 4.5 for text and 3 for large text
ok 8 - contrast just over the line passes and just under fails, 4.5 for text and 3 for large text
  ---
  duration_ms: 0.1678
  type: 'test'
  ...
# Subtest: unmeasured items come through classify as notes, not errors
ok 9 - unmeasured items come through classify as notes, not errors
  ---
  duration_ms: 0.1491
  type: 'test'
  ...
# Subtest: in a browser: a clean page has no error, body text and motion are measured, unreadable things are listed @slow
ok 10 - in a browser: a clean page has no error, body text and motion are measured, unreadable things are listed @slow
  ---
  duration_ms: 12326.116
  type: 'test'
  ...
# Subtest: run turns focus emulation on before it evaluates the page, so :focus-visible matches a scripted focus
ok 11 - run turns focus emulation on before it evaluates the page, so :focus-visible matches a scripted focus
  ---
  duration_ms: 0.3761
  type: 'test'
  ...
# Subtest: run sends a key event before it evaluates the page, so a click earlier in the act does not hide :focus-visible
ok 12 - run sends a key event before it evaluates the page, so a click earlier in the act does not hide :focus-visible
  ---
  duration_ms: 0.1785
  type: 'test'
  ...
1..12
# tests 12
# suites 0
# pass 12
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 16265.2431
```
