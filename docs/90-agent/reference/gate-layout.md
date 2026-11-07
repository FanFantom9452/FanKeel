---
status: current
last_verified: 2026-11-08
source_of_truth: assets/station/gate-frame.css, assets/station/gate-frame.js, lib/handoff.js, lib/stages.js
---

# gate 的版面層次

station 的 gate 頁（`/f/<id>/gate`）與 AskUserQuestion 的題目共用同一套層次：人先看到題目，再看到有哪些選項，再讀每個選項的說明。下表是唯一的數字來源；`assets/station/gate-frame.css` 照它排，`tests/station-gate-layout.test.js` 讀它比對。

## 層次表

| 層 | 內容 | station 頁的選擇器 | 字級 | AskUserQuestion 的對應 |
|---|---|---|---|---|
| L1 | 題幹：這題要決定什麼 | `.gt-q` | 18px | `question`，一行，開頭 `This -> Next | project : task` |
| L2 | 選項標籤：選了會去哪 | `.gt-l` | 15px | `label`，`Go to X`、`Stay in X`、`Wrap up — 收工` |
| L3 | 選項說明：後果與背景 | `.gt-d` | 13px | `description`，一到兩句 |
| L4 | 輔助：狀態列、下一步、自由答案提示 | `.gq-cd` | 12px | 無 |

字級一層比一層小，每層至少小 1px；L1 和 L2 粗體，L3 常體且用次要墨色，L4 用淡墨色。

## 排列規則

1. **順序**：卡頭（階段、header 小標）、L1 題幹、L2 加 L3 的選項列表、狀態列（L4）、自由答案、下一步（L4）。狀態列跟在選項後面，因為它說的是「選了之後會怎樣」，不是題目的一部分。
2. **題幹只有一行**。背景、為什麼、會發生什麼，全寫進選項說明，不寫進題幹。AskUserQuestion 的 `question` 同樣一行。
3. **選項說明預設展開**，緊接在它的標籤下面、縮排對齊標籤的第一個字；點標籤才收起。說明第一句先寫後果，再寫背景。
4. **建議的那一項永遠是第一項**，整列有底色，標籤後面跟一個「建議」小標；整頁只有一項有底色。AskUserQuestion 裡同一項是 `(Recommended)` 標在 `label` 後面，而且永遠是選項一。
5. **數量**：2 到 4 個選項，header 不超過 12 欄（一個中文字算兩欄）。這兩條由 `lib/handoff.js` 的 `gateProblems` 在 gate 送出前檢查；station 頁最多畫 9 個，是頁面的上限，不是 AskUserQuestion 的。
6. **選這個的按鈕**是次要動作：平時是有框的淺色按鈕，只有建議項與已按下的那一項填色，按鍵數字寫在按鈕裡。

## 不在這套規則裡的

- 報告欄（`gate-tab.js` 畫的 `gv-` 區塊）：它是上一站的報告，不是題目；版面照原樣。
- AskUserQuestion 本身由 host 繪製，我們只能控制字怎麼寫：`lib/stages.js` 的 `ALWAYS` 第二條寫下「說明先寫後果、題幹一行」，`lib/handoff.js` 的 `shapeProblem` 擋下帶換行的題幹；header、選項一與選項二的字面規則仍在 `ALWAYS` 第一條與 `formatProblems`。
