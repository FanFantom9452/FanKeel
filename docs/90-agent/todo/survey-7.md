---
label: survey
title: 看過的外部來源｜索引未做
description: 現在：分析過的 GitHub repo、影片、文章散在約 160 份判決裡，只有 tiktok-sources.md 四列有表。缺什麼：沒有一張自動產生的「哪個、何時、看到哪版、結論」表，也沒有 sources: 宣告行可查。不補會怎樣：同一個來源會被重複分析，要查看過沒有只能靠記憶或全文搜尋。
state: done
link: lib/seen.js
done:
  at: 2026-11-14
  sha: 3c0d99d49
  disposition: done
  session: bcd92c3e-febb-44b6-9ab7-10719ceb032c
---

來源：docs/90-agent/judgements/2026-11-13-analysed-repos-index.md 與 docs/90-agent/judgements/2026-11-13-analysed-sources-index.md 兩份判決（後者 Summary 第三節是定案設計、第九節是要改的檔）。使用者 2026-11-13 決定不加監控站分頁。

要做成：brief 開頭一行 sources:（repo 寫 owner/name@sha，其餘寫正規化網址，可加 @日期）；judge.js record 把它抄進判決 frontmatter；新增 lib/seen.js 與 scripts/seen.js（gen [--check]、find、add、note、candidates、backfill）；生成 docs/90-agent/reference/seen.md（status: generated，四節：GitHub 專案、影片、帳號頻道清單、文章網頁）；側檔 .fankeel/seen.json；why.js 改用同一套網址正規化；fankeel-ask SKILL 加一條規則；回填約 15 份影片與文章判決、十幾二十份 repo 判決；tiktok-sources.md 四列搬完後刪除，並改 README 的列與記憶檔；sources.md 與 fankeel-researcher 不動。

順手修：judge.js 的 firstLine() 只跳過 html: yes，brief 首行 record: 會被當成標題（判決 92 的 judged 欄顯示錯誤）。

完成條件：node scripts/seen.js find github.com/mattpocock/skills 與 find youtu.be/ZZ19zhYnDKY 都印出對應判決與日期；seen.js gen --check 綠且在測試裡；docs-audit 不把 seen.md 當過期頁；tiktok-sources.md 已刪且四列事實都在 seen.md 上；judge.js 對 record: 首行的 brief 印出正確標題。

## 完成紀錄

seen.js find 查得到分析過的外部來源，seen.md 取代 tiktok-sources.md，27 份判決補上 sources:。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-13-bcd92c3e)

- commit 3c0d99d49
- commit 17a3911f4
- commit 0fe3b3d8e
- commit 9ea6bfc38
