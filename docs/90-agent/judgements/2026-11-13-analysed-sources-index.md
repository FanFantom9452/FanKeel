---
judged: 2026-11-13T15:04:38.153Z
model: fable 5.2
agent: fankeel-judge
task: "分析過的 repo 要不要一張索引表（/fankeel-ask）"
session: c49a5994-5552-428c-b641-e95d9a8c0f3a
stage: survey
human: no
---

# record: docs/90-agent/judgements/2026-11-13-analysed-repos-index.md

## Question

record: docs/90-agent/judgements/2026-11-13-analysed-repos-index.md

# Brief 92 — 「看過的外部來源」索引：GitHub、影片、文章一起收，怎麼設計？

html: yes

## Question

第一份判決（上面 `record:` 那份，判決 91）的 pick：做生成式索引——brief 寫一行 `repos: owner/name@sha`，`judge.js record` 抄進判決 frontmatter，新的 `scripts/repos.js` 掃 frontmatter 生成 `docs/90-agent/reference/repos.md`（`status: generated`），提供 `repos.js seen <repo>` 查詢；舊判決由 agent 核過候選清單後一次回填。它假設只收 GitHub 專案、不加監控站分頁。

使用者回答判官的兩題：
- 範圍：**「影片 文章 GITHUB 都要」**（不在判官選項裡，意思接近「影片和文章也一起收」）。
- 監控站：**「不加分頁，表就做成一份文件」**（與判官假設相同）。

追問時使用者選「帶我的回答重問判官」，沒有補充。

要判的是：範圍擴成 GitHub 專案＋影片＋文章後，判決 91 的設計哪些要改——宣告行的格式與名稱、正規化與去重（同一支影片／文章的不同網址、YouTube 短網址與時間參數、TikTok 帳號 vs 單支影片、文章的 canonical URL）、「看到哪一版」對非 repo 來源記什麼（影片的上傳日／文章的發布或修改日／抓取日？）、表的欄位與分組、現有手寫的 `docs/90-agent/reference/tiktok-sources.md` 要併入、被生成頁取代、還是並存，以及回填範圍（影片與文章分析的判決有多少、怎麼找）。

## Options

- **A. 一張表、一個宣告行**：`sources:` 取代 `repos:`，每個值是正規化的網址（GitHub 的寫 `owner/name@sha`），頁 `docs/90-agent/reference/sources-seen.md`（或其他名）依類型分節（GitHub／影片／文章／帳號）。tiktok-sources.md 被生成頁取代，其欄位併入。
- **B. 一張表、兩個宣告行**：保留 `repos:`（有版本），另加 `sources:` 收影片與文章；同一張生成頁分兩節。tiktok-sources.md 保留手寫，生成頁連過去。
- **C. 兩張生成頁**：repos.md 照判決 91，另一張 media.md 收影片與文章。
- 判官可提 A–C 以外的做法，最後收斂成一個 `pick:`。

## Background

- 判決 91 全文（含 Summary 的資料流、正規化、欄位表、回填、audit 豁免、要改的檔）：`docs/90-agent/judgements/2026-11-13-analysed-repos-index.md`。設計細節不必重判，只判範圍擴大後要變的部分。
- 判決 91 指出：`docs/90-agent/reference/sources.md` 與 `tiktok-sources.md` 已存在（後者 `source_of_truth: hand-kept`，欄位「帳號｜抓的時間｜涵蓋到｜讀了什麼｜成品與判決」）。
- 分析過影片的判決例子：`2026-11-13-ai-engineer-summit-2026.md`、`2026-11-13-video-five-repos.md`（影片介紹的 repo）；TikTok 帳號抓取（@ux_snacks、@uxerflow、@ux_dose、@janm_ux）的成品在 `.fankeel/build/ask/*-corpus.md`。
- `fankeel-researcher` agent 寫研究檔，有逐來源評分表（`agents/fankeel-researcher.md:48-58`）——文章類來源可能已有現成結構。
- 判官 91 說：站上「找文件」只搜 reference 與 decision 頁（station.md:1468），所以生成頁放 reference 桶就能被搜到。使用者已確認不加分頁。

## Paths to read

- `docs/90-agent/judgements/2026-11-13-analysed-repos-index.md`（判決 91 全文）
- `docs/90-agent/reference/sources.md`、`docs/90-agent/reference/tiktok-sources.md`
- `F:/ymlab/fankeel-dist/agents/fankeel-researcher.md` 與 `.fankeel/build/research/`（研究檔裡來源怎麼記）
- `docs/90-agent/judgements/` 中分析影片、文章、TikTok 的判決（grep `youtube.com`、`youtu.be`、`tiktok.com`、`影片`、`文章`）
- `F:/ymlab/fankeel-dist/scripts/judge.js`（frontmatter、brief 標頭解析）

## What counts as an answer

- 一個 `pick:`，說清楚：宣告行叫什麼、值的格式；各類來源的正規化與去重規則；非 repo 來源的「版本」欄記什麼；頁名、分節與欄位；tiktok-sources.md 與 sources.md 的去留；回填找得到多少份、怎麼找；相對判決 91「要改的檔」表的差異。
- 只能由使用者回答的才用 `ask human:`，選項寫成可直接點的。

## Answer shape

七個欄位，`ask human:` 最後（沒有就寫 `nothing`），再一段 `## 白話`（600 字以內），再 `## Summary`（長度不限）。

## Answer

pick: 選項 A 的變體 — 一張生成頁、一個宣告行 `sources:`（值用逗號分隔，repo 寫 `owner/name@sha`，其餘寫去掉 `https://` 的正規化網址，可加 `@日期`）；頁、腳本、側檔改叫 `seen`（`docs/90-agent/reference/seen.md`、`scripts/seen.js`、`lib/seen.js`、`.fankeel/seen.json`）；tiktok-sources.md 四列搬完後刪除；sources.md 與 researcher 不動；研究檔的佐證引用不收。
why: 一個宣告行只要一套解析、一條 skill 規則、一個漏寫提醒；種類看值的形狀就能分（第一段沒有點是 repo，有點是網域），不必兩個鍵，而且 `repos:` 還沒實作，沒有相容包袱。
  `reference/sources.md` 是 fankeel 自己量測報告的證據帳本，有測試綁著（sources.md:9、tests/sources-doc.test.js:15）；新頁或腳本叫 sources 會被誤認成一對，所以改用 `seen`。
  使用者的記憶檔寫明 TikTok 紀錄要「一份而不是兩份」；tiktok-sources.md 只被 README 一列和記憶檔指到，沒有 skill 或腳本讀它，所以搬進生成頁後刪除，不並存。
  非 repo 來源沒有 sha：160 份判決沒有一份記了影片上傳日，約 15 份影片／文章判決裡 6 份連網址都沒有；所以 `@日期` 必須可省，讀取日由 `judged` 免費提供，另加一欄備註。
  研究檔只有 2 個、被 git 忽略、沒有日期欄與類型欄（fankeel-researcher.md:48-57），是佐證不是分析對象。六個抽查都與 reader 說的一致；reader 的影片名單漏了 ux-snacks-design-capability 一份（tiktok-sources.md:13）。
would flip if: 回填時 tiktok-sources.md 四列的「涵蓋到／讀了什麼」放不進「@日期＋備註」而有資訊掉了 → 該頁保留手寫、生成頁連過去（選項 B 的去留），其餘不變。
  使用者要連「佐證用的引用」（研究員逐列開過的網頁）也收 → 研究檔得先進 git 並加日期欄，另開一節；目前設計不含。
unread: brief 點名的路徑都派了 reader。沒做完的部分：提到 researcher 的 30 份判決只核了 2 份；`影片` 命中的另外 12 份沒有逐份分類；sdlc-lectures-vs-fankeel 與 fable-52-opus-nerf 是不是分析對象未定；tiktok-ux-by-project-type 的 brief 沒看；dist 的 lib/ 沒 grep 過 URL 正規化；judge.js 的 `followup` 段沒開。
delegated: docs/90-agent/judgements/2026-11-13-analysed-repos-index.md（sonnet）；docs/90-agent/reference/sources.md、docs/90-agent/reference/tiktok-sources.md、記憶檔 tiktok-accounts-extracted.md、.fankeel/build/ask/uxerflow-corpus.md、.fankeel/build/ask/ux_dose-corpus.md、.fankeel/tmp/ux_snacks/index.json（sonnet）；fankeel-dist/agents/fankeel-researcher.md、.fankeel/build/research/ 兩個檔（sonnet）；docs/90-agent/judgements/*.md 影片面與 .fankeel/build/ask/ 的對應 brief（sonnet）；docs/90-agent/judgements/*.md 文章面（sonnet）；fankeel-dist/scripts/judge.js、lib/docs.js、lib/map.js、scripts/map.js、lib/docs-audit.js、docs/90-agent/reference/station.md:1468、docs/90-agent/todo/（sonnet）
checklist: 1 判決 91 的基準設計 — answered
  2 sources.md 是什麼、名字有沒有被佔 — answered
  3 tiktok-sources.md 的欄位與哪些事實只在這頁 — answered
  4 TikTok 語料與記憶檔怎麼記、進不進 git — answered
  5 researcher 的逐來源表有沒有現成結構可用 — answered（沒有）
  6 研究檔怎麼記來源、幾個、判決有沒有引用 — answered
  7 影片／TikTok 判決有幾份、出現哪些網址形式 — answered（10 份候選；reader 給 9，我從 tiktok-sources.md:13 補 1；另 12 份 `影片` 命中沒逐份分類）
  8 文章判決有幾份、出現哪些網址形式 — answered（5 份確定、2 份未定；30 份提到 researcher 的只核 2 份）
  9 judge.js 怎麼解析標頭與寫 frontmatter、有沒有現成正規化 — answered
  context.md：寫入 5 筆（task-20261113T143200）
  cold read: 不適用（ask human 為 nothing，沒有派）
ask human: nothing

## 白話

做一張表就好，不要拆兩張：以後每次分析，在題目開頭寫一行清單（`sources:`），把這次看的 GitHub 專案、影片、文章都列進去，系統自動整理成一份「看過的外部來源」文件。
就像圖書館的借閱簿：書、光碟、雜誌都登記在同一本，只是分頁籤。表分四段：專案、影片、帳號與頻道、文章。
同一支影片的短網址、帶時間點的網址會算同一筆。TikTok「整個帳號」和「單支影片」分開記，查帳號時會連它底下看過的單支一起列出。
「看到哪一版」：專案記版本號；影片和文章沒有版本號，改記日期。帳號記「看到哪一天的貼文」，文章記它的發布日，沒寫就顯示我們讀的那天。只讀過別人摘要、沒看原片的，備註欄會寫明。
手寫的 TikTok 表搬進新表後刪掉，免得一件事記兩處；另一份叫 Sources 的文件是量測報告清單，與此無關，不動。
舊紀錄要補的約 15 份（影片與 TikTok 約 10、文章 5），其中 5 個來源當初沒留網址，先用標題登記。

## Summary

### 一、reader 讀到什麼

**判決 91 的基準（docs/90-agent/judgements/2026-11-13-analysed-repos-index.md）**
- 宣告行在 brief 開頭，`repos: a/b@sha, c/d@sha`，取不到 sha 就只寫 `owner/name`（:170）。`judge.js record` 寫成 frontmatter 第八個鍵、逗號分隔的單行（:171）。
- 正規化：去 `https://`、`github.com/`、`.git`、結尾 `/`、`/tree/…`、`/issues/…`；比對轉小寫、顯示保留大小寫；`@sha` 7 到 40 位十六進位（:175）。
- 欄位：repo｜第一次看、最近一次看｜結論一句（最近一份判決的 `pick:`）｜看到哪版｜紀錄（:179-185）。
- 沒有判決檔的紀錄用 `repos.js add` 寫進 `.fankeel/repos.json`，進 git（:191）。
- 回填：`candidates` 抓 `## Question` 開頭約 25 行的 github 網址，一個 reader 逐份確認，`backfill` 只插一行 frontmatter（:197-200）；估十幾二十份（:202）。
- 要改的檔八列（:215-224）。影片與文章的網址怎麼正規化，判決 91 沒寫。

**兩張既有頁**
- `docs/90-agent/reference/sources.md`：「The evidence ledger」（:9），列的是 `docs/90-agent/reports/` 的量測報告，約 104 列。`skills/fankeel-land/SKILL.md:32` 要求 land 時加列，`tests/sources-doc.test.js:15,56` 少一列就紅。它不收外部來源。
- `docs/90-agent/reference/tiktok-sources.md`：21 行，`source_of_truth: "hand-kept, one row per TikTok account extracted"`。:9 是規則「開始抓 TikTok 之前先查這張表……只抓『涵蓋到』那天之後的新貼文」。四列在 :13-16。指到它的只有 `docs/README.md:51` 與記憶檔；skills、agents、scripts、lib 都沒有。
- 記憶檔 tiktok-accounts-extracted.md:13：使用者要這份紀錄留在專案裡，而且「one copy rather than two」。
- 語料：`.fankeel/build/ask/uxerflow-corpus.md`、`ux_dose-corpus.md`、`.fankeel/tmp/ux_snacks/index.json` 都被 `.fankeel/.gitignore` 忽略，而且沒有上傳日。所以「涵蓋到」只存在 tiktok-sources.md 這一頁。

**researcher 與研究檔**
- 表頭是 `| # | source | grade | opened | what it says | weight 1-3 |`（fankeel-researcher.md:57）。沒有發布日、讀取日、類型欄；沒有 frontmatter。
- 預設寫到 `.fankeel/build/research/`，被 git 忽略（:48-49）。目前只有 2 個檔、約 14 列。
- 沒有任何較早的判決引用研究檔路徑。

**影片面（160 份 `.md`）**
- 含 `youtube.com` 的 1 份、`tiktok.com` 的 4 份、`youtu.be` 0 份。我自己 grep 一次，同樣是 5 份。
- 整個資料夾只有三個影片網址：`https://www.youtube.com/live/ZZ19zhYnDKY`（ai-engineer-summit-2026.md:22）、`https://vt.tiktok.com/ZSpN3Uqeb/` 與它展開後的 `https://www.tiktok.com/@janm_ux/video/7702490324710542614`（janm-ux-design-skills.md:19-20，唯一「同一支、兩種寫法」）。另有三個帳號網址帶 `?_r=1&_t=…`（uxerflow-ux.md:20、ux-snacks-deep-extract.md:19、ux-dose-extract.md:20）。
- `watch?v=`、`/shorts/`、`/playlist`、`&t=`、`&si=` 一次都沒出現過。
- 影片或帳號是分析對象的，reader 列 9 份：ai-engineer-summit-2026、pstack-video-summary、janm-ux-design-skills、uxerflow-ux、uxerflow-frontend、ux-snacks-deep-extract、ux-dose-extract、tiktok-ux-by-project-type、video-five-repos（邊界：影片只是出處，判的是 repo）。
- 其中 4 份判決裡沒有網址，對應的 brief 也沒有：video-five-repos、pstack-video-summary、uxerflow-frontend、tiktok-ux-by-project-type。
- 沒有一份記了影片上傳日或頻道。summit 與 video-five-repos 都只讀了使用者貼的第三方摘要：「沒有人看過影片原文」（summit:35）。
- 沒有一份判決列出它涵蓋的逐支影片 ID（uxerflow 327 則、ux_snacks 184 則都只有總數）。
- `影片` 命中 20 份，約 12 份只是順帶；`逐字稿|transcript` 命中 81 份，幾乎全是 session 逐字稿，不能當篩選條件。

**文章面**
- 42 份含網址；扣掉 github、影片、本機與自家站後，約 33 個網址、約 11 份檔，其中 22 個集中在 self-drawn-brand-icons.md:140-161（授權參考清單，不是分析對象）。
- 文章是分析對象的 5 份：zed-delta-vs-fankeel（:35 有網址）、station-prices（:33、:55）、karpathy-skills（:79 的 x.com 貼文，主體是 repo）、ambition-articles-borrow（兩篇，無網址，:40 有作者、標題、發布日 2026-10-13）、explain-output-formats（一則貼的貼文，無網址）。
- `utm_`、`#片段`、`www.` 與裸網域並存、http 與 https 並存、`twitter.com`：都沒出現。散文裡的網址會黏到後面的全形標點或反引號。
- 日期：station-prices.md:30 只記讀取日；zed-delta 什麼日期都沒記。

**程式面**
- 沒有通用的 brief 標頭解析：`firstLine()` 只跳過 `html: yes`（judge.js:100）；`record()` 用寫死的七行陣列寫 frontmatter（:184-193），每次都寫新檔，不讀舊 frontmatter。
- `frontmatter()` 只讀單行 `key: value`（lib/docs.js:418），`- item` 清單會被忽略。
- 兩個 checkout 都沒有 `scripts/repos.js` 或 `scripts/sources.js`；`docs/90-agent/todo/` 沒有這件事的條目。沒有現成的網址正規化。
- 生成頁的先例是 `lib/map.js:418-419`，但它的過期判斷是數 commit，不是比內容。
- `.fankeel/docs.json`、`profile.json` 在版控裡（我跑 `git ls-files .fankeel` 看到），側檔放同一層可行。

### 二、抽查

六個 reader 各開一處，內容都與 reader 說的一致：判決 91 的 :168-225、tiktok-sources.md:7-20、fankeel-researcher.md:46-58、janm-ux-design-skills.md:18-21、zed-delta-vs-fankeel.md:34-36、judge.js:96-102 與 :182-195、lib/docs.js:408-435。

一處遺漏：tiktok-sources.md:13 把 `2026-11-09-ux-snacks-design-capability` 列為 @ux_snacks 的判決，影片面 reader 的 9 份名單沒有它，所以候選是 10 份。

### 三、範圍擴大後，判決 91 要改什麼

**1. 宣告行**

一行、一個鍵：

```
sources: GoogleChrome/modern-web-guidance@4dd9683, youtube.com/watch?v=ZZ19zhYnDKY, tiktok.com/@ux_snacks@2026-10-26, zed.dev/blog/delta-public-beta
```

- 分隔是逗號加空白，值本身不含空白。寫 brief 的人貼原網址即可，`judge.js record` 經 `lib/seen.js` 正規化後才寫進 frontmatter。
- 不寫類型前綴。去掉 scheme 後看第一段：沒有點就是 `owner/name`（repo）；`github.com/…` 照判決 91 剝成 repo；其餘有點的是網域，查一張小主機表（youtube.com、youtu.be、tiktok.com；其他影片站出現時再加），不在表上的歸「文章與網頁」，包含 x.com 貼文、arxiv、文件頁。
- 不保留 `repos:`，因為還沒有任何東西用它。

**2. 正規化與去重**

通用規則：
- 剝掉頭尾黏上的標點；去 `http(s)://`；主機轉小寫並去 `www.`、`m.`、`mobile.`；去 `#片段`；去結尾 `/`。
- 去追蹤參數（`utm_*`、`si`、`ref`、`ref_src`、`fbclid`、`gclid`、`feature`、`pp`、`_r`、`_t`）；其餘查詢參數保留並排序，因為有些站靠參數認頁。
- 路徑保留大小寫。

各類的鍵：

| 來源 | 收進來的寫法 | 存成的鍵 | 去重比什麼 |
|---|---|---|---|
| YouTube 單支 | `watch?v=`、`youtu.be/ID`、`/live/ID`、`/shorts/ID`、`/embed/ID`，丟 `t`、`start`、`list`、`index` | `youtube.com/watch?v=ID` | ID（分大小寫） |
| YouTube 清單、頻道 | `playlist?list=ID`、`/@handle`、`/channel/UC…` | 原形式，handle 轉小寫 | 整個鍵 |
| TikTok 單支 | `/@handle/video/ID`、`/@handle/photo/ID`，丟全部查詢參數 | `tiktok.com/@handle/video/ID` 或 `/photo/ID` | 數字 ID |
| TikTok 帳號 | `/@handle?…`，丟全部查詢參數 | `tiktok.com/@handle` | handle |
| X 貼文 | `twitter.com`、`mobile.twitter.com`、`x.com` | `x.com/<user>/status/<id>` | status id |
| arXiv | `/abs/ID`、`/pdf/ID`、`IDvN` | `arxiv.org/abs/ID` | ID |
| 一般文章 | 只套通用規則 | 主機加路徑 | 整個鍵 |

對不上的三種，都是離線做不到：
- TikTok 短網址（`vt.tiktok.com`、`vm.tiktok.com`、`tiktok.com/t/`）展不開。`judge.js record` 印一行提醒「先展開成長網址」，不擋。
- 同一個 YouTube 頻道的 `@handle` 與 `/channel/UC…`。
- 文章頁自己宣告的 canonical 網址、Medium 或 Substack 自訂網域。腳本不連網；寫 brief 的人若開過那頁、看到 canonical 不同，就寫 canonical 那個。`seen.js find` 另外列出「同主機」或「標題字串相同」的候選補救。

實際出現過的形式只有五種（`/live/ID`、vt 短網址加長網址、帳號帶 `_r`/`_t`、x.com 貼文、arxiv abs），其餘是預防性的。測試先寫這五種，再補 `watch?v=`、`youtu.be`、`&t=`、`utm_`。

**3. 帳號與單支分開**

- 帳號、頻道、清單是會長大的來源，一列一個帳號；單支影片一列一支。
- `find` 兩個方向都做前綴比對：查帳號時列出它底下看過的單支；查某支影片而表上只有帳號列時，印帳號列與它的涵蓋到日期（因為沒有判決列出逐支 ID）。
- tiktok-sources.md 的 @janm_ux 那列其實是「一支影片」（:16），搬過去是影片列，不是帳號列。

**4. 「看到哪一版」**

`@` 後綴統一記「來源自己的版本記號」，一律可省：

| 種類 | `@` 記什麼 | 省略時表上顯示 |
|---|---|---|
| repo | commit sha | 只有讀取日 |
| 帳號、頻道、清單 | 涵蓋到哪一天的貼文；整個抓到底就寫抓取結束日 | 讀取日，涵蓋到留空 |
| 單支影片 | 上傳日 | 讀取日 |
| 文章、網頁 | 頁面自己標的發布日或最後修改日 | 讀取日 |

- 讀取日不必宣告，就是判決的 `judged`，表上「第一次看／最近一次看」已經是它。價目頁這種會改的頁，讀取日本身就是版本。
- 解析規則：後綴是字串結尾的 `@` 加 sha 或 `YYYY-MM-DD`，而且 `@` 前一個字元不是 `/`，所以 `tiktok.com/@ux_snacks@2026-10-26` 只有最後一個 `@` 算。sha 只在 repo 型的值上認，日期只在網址型的值上認。

**5. 頁**

- `docs/90-agent/reference/seen.md`，H1「看過的外部來源」，`status: generated`、`source_of_truth: generated-by scripts/seen.js`。
- 四節：GitHub 專案／影片／帳號、頻道與清單／文章與網頁。空節不印，節內依最近一次看由新到舊。
- 每節同一組欄位：來源（連結）｜第一次看｜最近一次看｜看到哪版（帳號節標題寫「涵蓋到」）｜結論一句｜備註｜紀錄。比判決 91 多一欄「備註」。

**6. 側檔與沒有網址的來源**

- `.fankeel/repos.json` 改叫 `.fankeel/seen.json`，原用途（沒有判決檔的紀錄）不變。
- 新增每個鍵一句備註：`seen.js note <鍵> "<一句>"`。收三種事實：TikTok 表的「讀了什麼、抓到幾篇、語料在哪」、「只讀了第三方摘要，沒看原片」、成品連結。
- 新增沒有網址的來源：`seen.js add --kind video|article --title "<標題>" --judgement <檔>`，表上顯示標題、不帶連結，之後找到網址再換成正式的鍵。

**7. 既有頁與 researcher**

- tiktok-sources.md：被生成頁取代。四列搬法如下，其中 @uxerflow 與 @ux_dose 的日期是我的推論（頁上寫「清單到底」「全部」，所以用抓取結束日），設計階段要確認。

| 現有列 | 新鍵 | `@` | 備註 |
|---|---|---|---|
| @ux_snacks | `tiktok.com/@ux_snacks` | 2026-10-26 | 184 篇讀 183 篇，最早 2026-05-03；輪播圖，368 條規則；成品 ui-guide.md |
| @uxerflow | `tiktok.com/@uxerflow` | 2026-11-09 | 標示 353、抓到 327；只有說明文字 |
| @ux_dose | `tiktok.com/@ux_dose` | 2026-11-09 | 全部 100 篇公開輪播；多為轉貼 |
| @janm_ux | `tiktok.com/@janm_ux/video/7702490324710542614` | 省略 | 影片介紹三個 Claude 設計 skill |

- :9 的規則搬到 `skills/fankeel-ask/SKILL.md`；:20 的語料位置寫進備註。
- 刪除順序：回填 → `seen.js gen` → 逐格確認四列的事實都在新頁上 → 才刪舊頁、換 `docs/README.md:51` 那列、改記憶檔。
- sources.md：不動、不改名，測試不動。
- researcher 與研究檔：不動、不收。索引只收「問題點名要分析的來源」，照判決 91「只認宣告行，內文連結不算」的原則。

**8. 回填**

| 類別 | 份數 | 判決 |
|---|---|---|
| 影片或帳號，有網址 | 5 | ai-engineer-summit-2026、janm-ux-design-skills、uxerflow-ux、ux-snacks-deep-extract、ux-dose-extract |
| 影片或帳號，可由帳號推得 | 3 | uxerflow-frontend、tiktok-ux-by-project-type、ux-snacks-design-capability |
| 影片，沒有網址 | 2 | pstack-video-summary、video-five-repos |
| 文章，有網址 | 3 | zed-delta-vs-fankeel、station-prices、karpathy-skills |
| 文章，沒有網址 | 2 | ambition-articles-borrow（兩篇）、explain-output-formats |
| 未定 | 2 | sdlc-lectures-vs-fankeel、fable-52-opus-nerf |

- 合計 15 份確定、2 份待核。加上判決 91 估的 repo 十幾二十份（video-five-repos、karpathy-skills 兩邊重疊），總數仍在二三十份。
- 沒有網址的 5 個來源先用標題登記進側檔。
- 怎麼找：`seen.js candidates` 在判決 91 的啟發式上加三條。(a) `## Question` 開頭約 25 行內任何非自家的網址，排除 localhost、自家站、ntfy、tailscale。(b) H1 或 frontmatter `task:` 命中 `影片|video|文章|article|貼文|post|TikTok|YouTube|講座|lecture` 或 `@handle`。(c) tiktok-sources.md 表上連到的判決。
- 之後照判決 91，一個 reader 逐份確認，`seen.js backfill` 插一行。
- 文章類可能少算：提到 researcher 的 30 份只核了 2 份。

**9. 相對判決 91「要改的檔」的差異**

| 檔 | 判決 91 | 現在 |
|---|---|---|
| `scripts/judge.js` | 解析 `repos:` | 解析 `sources:`；`firstLine()`（:100）跳過這行；:184-193 陣列多一行；提醒條件從「github 網址」放寬成「任何非自家網址」；短網址另印提醒 |
| `lib/repos.js` | 新增 | 改名 `lib/seen.js`；加種類判定、各類正規化、`@sha`／`@日期` 解析、分節渲染 |
| `scripts/repos.js` | `gen`、`seen`、`add`、`candidates`、`backfill` | 改名 `scripts/seen.js`；`seen` 改叫 `find` 並加前綴比對；`add` 加 `--kind --title`；新增 `note`；`candidates` 加三條 |
| `.fankeel/repos.json` | 沒有判決檔的紀錄 | 改名 `.fankeel/seen.json`，加備註與標題式紀錄 |
| `scripts/why.js` | github 網址正規化 | 改呼叫 `lib/seen.js`，任何網址寫法都命中 |
| `skills/fankeel-ask/SKILL.md` | `repos:` 規則 | `sources:` 規則；抓 TikTok／YouTube 帳號前先跑 `seen.js find`、只抓涵蓋到之後的 |
| `skills/fankeel-survey/SKILL.md` | :312（可後做） | 同，範圍含影片與文章 |
| `docs/README.md` | 加一列 | 加 seen.md 一列，刪 tiktok-sources.md 那列（:51） |
| `docs/90-agent/reference/tiktok-sources.md` | 未定（:100） | 搬完後刪除 |
| 記憶檔 tiktok-accounts-extracted.md 與 MEMORY.md 那行 | 沒提 | 改指 seen.md 與 `seen.js find`；在 repo 之外，要主控 session 或使用者改 |
| `tests/` | repos 測試、judge 兩案例 | `tests/seen.test.js`（正規化對照表、`@` 解析、前綴比對）、judge 兩案例、`gen --check` |
| sources.md、`tests/sources-doc.test.js`、`agents/fankeel-researcher.md` | 沒提 | 明確不動 |

### 四、為什麼不是 B、C

- B（兩個宣告行）：兩套解析、兩條規則，而且 `repos:` 沒有既有使用者需要相容。它讓 tiktok-sources.md 保留手寫，等於帳號事實記兩處，與使用者「一份」的要求相反。
- C（兩張頁）：使用者說「表就做成一份文件」。video-five-repos 這種一份判決同時有影片與 repo 的情況，會被拆到兩頁。

### 五、沒有核到的

- 「GitHub 帳號名不能含點」、TikTok 與 YouTube handle 不分大小寫、TikTok 的 `/photo/` 與 `/video/` 共用同一組 ID：是我的既有知識，沒有檔可核。設計階段寫測試前要確認。
- 正規化後不帶 scheme 的網址放在 frontmatter，docs-check 會不會當成路徑去查：沒查。
- 判決 91 列的三件未實證事項照舊，其中「沒有人在受版控的生成頁上跑過 audit」仍成立。
- `docs.json` 裡判決桶的 role 沒查；不影響結論，因為新頁在 reference 桶（station.md:1468 已由 reader 確認）。
- 這份 brief 第一行是 `record:`，而 `firstLine()` 只跳過 `html: yes`（judge.js:100）。reader 說 `record` 是命令列旗標而不是 brief 標頭；`followup` 怎麼處理這一行我沒開。加 `sources:` 時跳過清單要一起看。

### 相關路徑

- F:/ymlab/fankeel/docs/90-agent/judgements/2026-11-13-analysed-repos-index.md
- F:/ymlab/fankeel/docs/90-agent/reference/sources.md
- F:/ymlab/fankeel/docs/90-agent/reference/tiktok-sources.md
- F:/ymlab/fankeel/scripts/judge.js（與 F:/ymlab/fankeel-dist/scripts/judge.js 相同）
- F:/ymlab/fankeel/lib/docs.js
- F:/ymlab/fankeel/agents/fankeel-researcher.md
- F:/ymlab/fankeel/.fankeel/build/task-20261113T143200/context.md（本次寫入 5 筆）
- C:/Users/user/.claude/projects/F--ymlab-fankeel/memory/tiktok-accounts-extracted.md
