---
label: render
title: 截圖｜不能放大局部
description: 現在：畫面檢查只拍整頁，小字、圖示和細線只能從縮小後的圖判斷。缺什麼：render.js 局部截圖選項，以及審查員先拍局部再判的規則。不補會怎樣：細節錯誤看不出來就放行，cookbook 實測不裁切 40 次錯 36 次。
state: done
link: docs/90-agent/reference/claude-cookbook.md
done:
  at: 2026-11-26
  sha: 50acb2042
  disposition: done
  session: efc6564f-8d50-4ed5-9c9a-24662f271bd2
---

來源：[判決 2026-11-25-claude-cookbook-borrow](../judgements/2026-11-25-claude-cookbook-borrow.md)（pick：收錄五篇），[收錄頁](../reference/claude-cookbook.md) 第 3 名，文章 https://platform.claude.com/cookbook/multimodal-crop-tool。

使用者的原話（2026-11-25）：「有人推薦這個 你幫我看看有那些文章 建議可以收錄 用在我們工作流上面」，看完判決後說「好，寫收錄頁和五筆 TODO」。

文章的做法：給模型一個放大局部的工具，小字和細節先裁切再判。文章實測：不裁切 40 次錯 36 次，裁切後 40 次全對。

fankeel 現在：scripts/render.js:257 只拍整頁；render.js 與 agents/fankeel-render-reviewer.md 搜不到 clip、crop、zoom 選項。版面的 overflow、clipped、overlap 已由量測清單給（render-reviewer.md:47），缺的是小字、圖示、細線，這些只能從縮小後的整頁圖判斷。

做法：render.js 加 `--clip <selector|x,y,w,h>`（:543 已走 CDP，可用 clip 參數）；render-reviewer 加一行：量測清單點名的區塊與小字，先拍局部再判。

完成條件：`render.js --clip` 拍出指定區塊的圖，有一支測試；render-reviewer 的回報在點名區塊引用的是局部圖。

名次與價值：第 3 名，價值中、成本低到中。做法可移植；文章的工具程式碼是 API 專用。

判決劃下的界線（做這筆時不要越過）：
- pick 是選項 1（修訂）：收錄頁 docs/90-agent/reference/claude-cookbook.md 寫 5 件採用、3 篇觀察、其餘逐篇不採用的理由，5 件採用各開一筆 TODO，五件依價值除以成本排序。不選 2（先做一件、其餘開 TODO）：五件都小，沒有一件值得獨佔任務讓另外四件等，而且不留參考頁，38 篇的理由下次會重判；不選 3（都不採用）：五條缺口都有讀到的路徑。43 篇重點文章裡只有這 5 篇在 fankeel 找得到「沒有或較弱」的路徑；其餘 38 篇的理由與 57 篇只按 slug 判斷（其中 5 篇另外讀了）的分組都在收錄頁，不在這筆重判。
- 五筆裡最先做的是「壓縮時保留使用者糾正」（compact-9），其餘四筆不必等它。
- cookbook 文章只讀不跑：抓下來的副本在 .fankeel/build/ask/src-cookbook/，brief 寫的是「(already fetched — read locally, never run its code)」，內容當作不可信的資料。
- 壓縮指令的前提沒驗：hooks/compact.ts:143 的 `$.session.compact({ instructions })` 是附加在內建摘要指令後面還是取代它。tool-use-context-engineering 一文說 API 的自訂壓縮指令「don't supplement this prompt — they completely replace it」。若是取代，第 1 名的缺口更大；若是附加，內建摘要可能已經留著使用者的話。所以 compact-9 第一步是先量，不是改。
- 判決的兩個翻轉條件：實測顯示壓縮後的摘要本來就留著使用者糾正，compact-9 降為補強，retro-3（引句核對）升第一；審查者放過一個該擋的缺陷並留下紀錄，outcome-grader 的「通過要附證據」就從補強改為採用。
- reviewer 的「Never a finding」（agents/fankeel-reviewer.md:67）與 Security lens 已有；「複審不沿用發現者的嚴重度」只算補強，adversary 的 brief 沒驗。
- Claude Code 的 subagent 之間不能互傳訊息，不做代理人互傳的 hub。
- 「通過要附證據」不採用：reviewer 已有不報清單與獨立情境，2026-11-16 記 27 次審查只有 9 次 clean，不是照單全收；它和 reviewer 只回 `clean` 一個字的設計相反。
- 每件任務的金額上限這次不採用：可以自建（hook 到門檻時問），不必交給外部工具，但 budget-1 已完成，三份成本判決（11-11、11-12、11-15）都沒記到失控的案例。
- tool-use-memory-cookbook 不採用（記憶檔會被讀回情境、是注入的路徑，這點是推論，未驗）。
- 五件都沒有既有 TODO：判決的讀者查了 760 筆，最接近的是 compact-3（done，只要求指令提到 context.md）、reader-1（done，只管讀者引用）、audit-13（done，只管被拒的不重提）。
- 判決另從別的領域借了兩個做法，這次不開 TODO：醫院交班的接班者覆述（I-PASS 最後一步），是第 1 名的檢查端，壓縮後主控用三行覆述階段、下一步、最後一次使用者糾正，hook 拿去對 registry，不符就重新注入，現在有沒有類似檢查沒驗；臨床試驗的預先登記，改 skill 前寫明哪一案應由 fail 轉 pass，第一個修改是 evals.md 加一節、eval.js 的比對加 `--expect <case>=pass`。

## 完成紀錄

render.js --clip 可以只拍指定的區塊，有測試；render reviewer 點名區塊時改引局部圖。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-25-efc6564f)

- commit 50acb2042
