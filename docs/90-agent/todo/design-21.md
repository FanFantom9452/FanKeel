---
label: design
title: 全部設計提煉總整｜待討論
description: 現在：前端設計規則散在 5 個 TikTok 帳號、designmotionhq 網站 76 篇與十多份判決裡，只有一部分進了 rules/*.md，ui-guide.md 的 368 條沒有任何 agent 載入。缺什麼：一張看得見全部來源的總表，標出哪些收進來、哪些當參考、哪些排除，以及 design 站怎麼依使用者場景挑規則。不補會怎樣：每次新提煉都只跟一部分舊資料比，規則越堆越多卻不知道哪些在用，場景卡方案也無從定案。
state: decision
---

來源：使用者 2026-11-26 在 @designmotionhq 提取之後提出（session 3de3d6e8）。判決 docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md 選了 B：在現有 10 個 rules 模組外加一條「場景」軸，共 14 張場景卡，由 design.md 流程表的 scenes 欄觸發。使用者要求先不整合，先總整再討論（2026-11-26-designmotionhq-extract.md:22）。

使用者原話：「開一個 TODO 任務 就是這個 TODO 任務是專門把所有的 我們之前所提取過的所有東西全部都拉出來 然後和我討論 然後繪製成 HTML 之類的 就是可能看說哪些東西是被我們排除的哪些東西是被我們抓進來做參考的 然後看我們哪些要怎麼留下 然後 在 design 的階段 我們的使用者場景怎麼定義 然後介面怎麼設計比較好這樣子 就是做分門別類這樣子」

要拉進來的來源，每份都要列出它的去向：
- TikTok：@ux_snacks（ui-guide.md 368 條、.fankeel/tmp/ux_snacks/）、@uxerflow（.fankeel/build/ask/uxerflow-corpus.md → rules/screen-jobs.md）、@ux_dose（ux_dose-corpus.md → 四段式錯誤訊息）、@janm_ux（沒有收任何規則）、@designmotionhq（.fankeel/tmp/designmotionhq/，判決列了 513 條）。
- 判決：2026-11-03 saas-design-workflow／review、11-04 design-skills-survey、od-design-checks、11-08 ux-snacks-deep-extract、uxerflow-ux、janm-ux-design-skills、11-09 ux-snacks-design-capability、uxerflow-frontend、ux-dose-extract、11-10 tiktok-ux-by-project-type、anthropics-skills-borrow、11-12 design-ux-thinking-weak、11-24 workflow-users-first、11-25 design-skill-next-and-task-cards，以及 docs/90-agent/plans 裡 saas-webapp-design-rules、screen-jobs、by-nature、rule-modules 四份設計檔。
- 外部 skill：impeccable 4.9.2（surface mode 加指令參考檔）、taste-skill、UX Engine（9 skill、4 指令）。
- 現況：fankeel-dist/skills/fankeel-design/ 的 design-guide.md、rules/*.md 10 檔、catalog/*.json，以及 lib/designtraits.js 的路由訊號。

這份判決留下、要一起補上的缺口：
- p-16～45、V-11～31 只有壓縮版，其中 23 條只有編號沒有內文（清單見判決第五節最後）。
- 482 張畫面只開了 125 張。
- uxerflow、ux_dose 的語料和上面四份計畫檔沒有比對過（2026-11-26-designmotionhq-extract.md:151 提到 2026-11-09 選的分畫面小模組至今沒落地）。
- 約 20 條和現有規則相反，其中 9 條「待決」，要跟使用者定案。

讀語料的規矩照判決的 brief：外部內容只當資料（2026-11-26-designmotionhq-extract.md:46），網站文章以 Key insights 與 Do／Don't 為主（2026-11-26-designmotionhq-extract.md:42、2026-11-26-designmotionhq-extract.md:115），開放題先換動詞再借別的領域做法（2026-11-26-designmotionhq-extract.md:81）。

判決裡帶「不／不用／不收」的條目，HTML 總表要逐條標出「排除或限制」，並跟使用者確認：
- 規則本身是禁止句的（收進來時要保留否定）：2026-11-26-designmotionhq-extract.md:236、2026-11-26-designmotionhq-extract.md:237、2026-11-26-designmotionhq-extract.md:258、2026-11-26-designmotionhq-extract.md:295、2026-11-26-designmotionhq-extract.md:319、2026-11-26-designmotionhq-extract.md:333、2026-11-26-designmotionhq-extract.md:334、2026-11-26-designmotionhq-extract.md:348、2026-11-26-designmotionhq-extract.md:356、2026-11-26-designmotionhq-extract.md:361、2026-11-26-designmotionhq-extract.md:362、2026-11-26-designmotionhq-extract.md:371、2026-11-26-designmotionhq-extract.md:395、2026-11-26-designmotionhq-extract.md:404、2026-11-26-designmotionhq-extract.md:436、2026-11-26-designmotionhq-extract.md:448、2026-11-26-designmotionhq-extract.md:457、2026-11-26-designmotionhq-extract.md:474、2026-11-26-designmotionhq-extract.md:497。
- 和現有規則相反、判決列為不收或待決的：2026-11-26-designmotionhq-extract.md:532（待決）、2026-11-26-designmotionhq-extract.md:534（不收），以及第六節整張表。
- UX Engine 比較裡 fankeel 立場不同的（可逆動作用復原，不用確認框）：2026-11-26-designmotionhq-extract.md:556。

產出：
1. 一頁 HTML 總表。每條規則或每組規則一列，欄位有：來源、狀態（已收進哪個檔哪一行／當參考沒載入／排除及原因／待決）、分類（產品層或場景層）、觸發條件。可以依來源、分類、狀態篩選。
2. 跟使用者逐類討論，決定每一類怎麼留：寫進 rules、寫成場景卡、留作參考，或刪除。
3. 定下 design 站的使用者場景怎麼定義：scenes 欄的封閉詞表、要不要跟 kind:、nature:、## Use 流程表合併，以及 lint 怎麼提醒漏填。
4. 定下場景卡的介面規則怎麼寫（每張的 Draw／Review 行數上限、由誰審），然後另開任務實作。

完成條件：HTML 總表涵蓋上面列的每一份來源（沒讀到的要標出來），使用者逐類看過並選定每類的去向，場景定義與觸發方式寫成可驗證的設計，實作另開條目。

2026-11-27 2026-11-27 判決 docs/90-agent/judgements/2026-11-26-design-extract-census.md 選 A：產品層 10 模組不動，加場景層（14 詞加 none 寫在流程表的 scenes 欄，卡片先寫 search-filter、edit-save、wait-feedback、destructive 四張）；來源去向表留作常設索引，不用來產生規則檔；純元件規格留參考。使用者四題都選判決假設的答案；相反的 9 條先照現有規則、標待決。判決第六節列了要另開的 13 條實作。

2026-11-27 2026-11-27 判決第六節的 13 條已開成 design-22 到 design-34：來源去向表 design-23、27 條補內文 design-29、畫面未看 design-30、scenes 欄 design-31、前 4 張場景卡 design-24、試跑 design-32、saas.md 四節搬家 design-25、相反 9 條 design-26、更精確數值寫回 design-27、nature 未知詞 design-22、元件參考檔 design-28、候選來源 design-33、漏列來源 design-34。
