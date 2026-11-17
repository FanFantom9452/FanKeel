---
label: pane
title: Pane 版面｜角色重分與收合
description: 現在：Band 與 Pane 六個分頁各塞滿資訊，有些區塊佔的版面比內容多，TODO 區塊底下的按鈕仍是純文字，SPEND 區塊不能收合。 缺什麼：沒有重新分配 Band 與 Pane 各管什麼，六分頁沒按內容多寡重排，TODO 鈕沒套用 SVG 按鈕，SPEND 沒有收合列。 不補會怎樣：畫面浪費版面，同一個 Pane 內按鈕長相不一，花費資訊永遠佔位。
state: done
done:
  at: 2026-11-18
  sha: 5ce39390e
  disposition: done
  session: 1f5af144-0c0f-4025-9cec-3eaa2275ed4f
---

來源：使用者 2026-11-16 要求「Band 顯示與 Pane 顯示重新分配角色、Pane 六個大分類重新設計（有些佔據的版面沒有這麼多）、TODO 區塊底下按鈕仍是原本的、沒套用 SVG、SPEND 要可以摺疊收合」。

現況：
- Band：終端 hooks/pane-band.ts:142 bandRows；桌面 Svg hooks/pane-svg.ts:104 bandRow1Svg、:256 bandRow2Svg，由 hooks/pane.ts:1026 呼叫。
- Pane 六分頁：hooks/pane-status.ts:26 TABS = overview、agents、tasks、away、notes、todo；分頁藥丸 tabsSvg hooks/pane-svg.ts:883；數量卡 hooks/pane-svg.ts:622。
- TODO 區塊底下按鈕：hooks/pane-status.ts:393 todoBlock，399-402 用純文字 segs 加 press 'todo'，沒走 Svg 按鈕（pane-24 的四種狀態畫法）；桌面 todo 卡 hooks/pane-svg.ts:646。
- SPEND：hooks/pane-svg.ts:755 spendSvg，鍵在 :746，沒有收合；收合列與箭頭的前例在 hooks/pane-svg.ts:386，Act 型別 'fold' 在 :344。
- 相關已完成但不重複：pane-15、pane-19、pane-24、pane-3、pane-14、pane-16。

要做成（四部分；第一、二部分版面取捨待使用者定，所以是 decision）：
1. Band 與 Pane 角色重分：決定哪些資訊留在 Band、哪些只在 Pane，不重複。
2. 六分頁重新設計：每個區塊只佔需要的版面，內容少就縮小。
3. TODO 區塊底下按鈕改畫成 Svg 按鈕，與其他按鈕同一條路徑。
4. SPEND 區塊加收合列，與其他可收合區塊同一種收合頭。

完成條件：(1) 測試證明 Band 與 Pane 同一項資訊不在兩處重複出現；(2) 測試證明六分頁各區塊高度依內容而定，空或少內容的區塊不佔固定高度；(3) 測試證明 todoBlock 的按鈕經 Svg 按鈕路徑繪出，不再是純文字 segs；(4) 測試證明 spend 區塊有收合頭，收合後只畫出收合頭。

## 完成紀錄

Band 拿掉，八個欄位進 Pane 總覽. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-17-1f5af144)

- commit 76a2253fe
- commit 1ce9d4803
- commit 8aea1141d
- commit 9a261889d
- commit 5ce39390e
