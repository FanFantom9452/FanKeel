---
label: judge
title: 判決｜沒記參照哪幾份舊判決
description: 現在：判決 frontmatter 只有 superseded_by: 一種連結，沒有參照欄位。 缺什麼：brief 的 related: 行由 judge.js record 抄進 frontmatter，why.js 對舊判決反查引用它的新判決。 不補會怎樣：同主題的判決串不起來，每次都要人工列先前判決。
state: done
group: 舊決定查找
done:
  at: 2026-11-27
  sha: 7b2a8c791
  disposition: done
  session: d6c0d3de-5efe-476e-b96c-26443c430ed2
---

**這條是索引，不是規格。** 規格是判決 [2026-11-26-qmd-local-search](../judgements/2026-11-26-qmd-local-search.md) 的原文，實作前整份讀完；這裡與判決有出入時以判決為準。
- pick：判決 :92（C — 不裝 QMD，把站得住的做法做進 fankeel 自己的腳本，開五條 TODO）。白話 :141。
- 要做什麼、在哪：判決 §七 第 3 條 :251 —— brief 可在 `sources:` 之後加一行 `related: <舊判決檔名>, …`；`judge.js record` 照抄進 frontmatter；`why.js <某份判決的路徑>` 多列一段「後來引用它的判決」。檔案：`scripts/judge.js`、`scripts/why.js`、`skills/fankeel-ask/SKILL.md`。
- 現況根據：判決 frontmatter 沒有主題、標籤或參照欄位，唯一連結是 `superseded_by:`（:196 引 judge.js:143-150）。
- 借的做法：法律的判例引證，查一份判決就拉出沿用與推翻它的整串（§二 候選表 :169 起）；形狀與 `sources:` 相同（§六 :231 起）。
- 為什麼是這五條：約兩個半月只找到 4 次漏找——2 次用詞不同、1 次搜錯範圍、1 次其實沒漏（:94），撐不起要下載約 2 GB 模型的工具（:145）；漏找原因在自家工具：why.js 多詞要全部命中、不認中英叫法、常見詞被最新 20 列蓋掉，fankeel-ask 沒要求提問前查舊判決（:95）。
- 同組五條（判決 §七 :247-253，各自獨立開）：why-3 任一叫法（:249）、why-4 `--files`（:250）、judge-10 `related:`（:251）、ask-7 提問前先查（:252）、judge-11 `missed:`（:253）。

判決排除的做法與限制（照做，不要重開）：
- 不裝 QMD，不當檢索層，現在也不試（判決 :92、:169「不採：零依賴、Windows 與中文兩邊都有未解問題、agent 叫不到 MCP」）。
- 向量、重排序、MCP、Claude Code plugin、HTTP 常駐服務都不要（:92；逐項理由見 §五 :217-230）。
- `--json`、`--min-score` 不借，固定分數門檻正是上游丟掉中文結果的那個問題（:228）；context tree 已有等價物：docs.json 的 role 已印在每筆命中旁，還多了現行、封存、計畫的狀態，不開 TODO（:197、:225）。
- 這一輪不做中英對照詞表（:174）；使用者 2026-11-26 答「很少，偶爾一次；這一輪不做詞表」（:306 起的人類回答表）。
- 「都不要」那列原文「| brief 選項 | 不採」：有三個便宜且已證實的缺口（:172）。
- 維持零依賴：使用者答 ask human 第二題 option: 不要，維持零依賴（:136、:313），五條都不得帶 npm 依賴或外部程式；理由「裝任何新東西」都不用（:137）；裝進別人專案時同一個 pick，五項都零依賴，fankeel 不要求也不呼叫 QMD（:243 裝進別人專案時）。
- 不先試驗的四個理由（:236）：能借的做法從 README 就看得出來；前兩次同型試驗都是移除；現在只有 4 個歷史案例，湊不出題庫；零依賴沒解除前，試贏了也不能採用。
- 不裝 QMD 的 Claude Code plugin：它會與 reader「先跑 survey.js 再 Grep」的規則搶話（:227）。
- 中英對照詞表（第六條）只在 ask human 第一題答「常常」時才開（:174、:257）；使用者沒答「常常」，所以不開。
- brief 原文對照：選項「D. 都不要」被否（:33）；「知識庫搜尋」在 fankeel 換成動詞是「找出這裡已經決定過什麼」（:35）；判官的 reader 不能上網，QMD 事實只來自 README 與文章兩檔（:39）；QMD 切塊不用 tokenizer（:43）；評估要含插件裝進別人專案的情境）（:81）；pick 原文「任一種叫法命中」（:92）。
- 有上限試驗不是取消，是降為後備：沒有題庫、前兩次同型試驗都移除、贏了也要使用者解除零依賴才能用（:170）。
- 翻盤條件（:100-101）：`missed:` 記滿 8 筆、其中 5 筆以上是任一叫法加 `related:` 也救不到的換句話說 → 改成有上限試驗（這是替 11-25 semantic-dedup-rules「靠意思比對的一側長到數百條」那條翻盤條件補的量尺，:233），範圍、八題、贏的門檻、算輸條件與撤除六步照判決 §八 :259-287；why.js 掃一次超過 5 秒 → 在 fankeel 內做字面索引；QMD 上游修好中文多詞查詢與 Windows 被擋並寫明支援 Windows → 試驗可提前。

完成條件：（判決 :251）新測試裡帶 `related:` 的 brief 存檔後 frontmatter 有這一行，對舊檔跑 why.js 會列出新檔。

## 完成紀錄

判決檔頭可寫 related:，judge.js record 把它抄進紀錄。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-26-d6c0d3de)

- commit 7b2a8c791
