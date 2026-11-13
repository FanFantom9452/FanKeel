---
judged: 2026-11-13T14:45:25.699Z
model: fable 5.2
agent: fankeel-judge
task: "分析過的 repo 要不要一張索引表（/fankeel-ask）"
session: c49a5994-5552-428c-b641-e95d9a8c0f3a
stage: survey
human: yes
---

# Brief 91 — 分析過的外部 repo，要不要一張「哪個、何時、結論」的索引？

## Question

# Brief 91 — 分析過的外部 repo，要不要一張「哪個、何時、結論」的索引？

html: yes

## Question

使用者原話：「我們 FANKEEL 不是每次分析或是做了甚麼都會有過程紀錄嗎？我們現在蒐集了這麼多 REPO 要不要弄個表還是甚麼之類的，以後才知道那些有在甚麼時候分析過？」

fankeel 這幾個月拿 `/fankeel-ask` 判決、survey、研究去分析了許多外部 GitHub repo（影片介紹的五個 repo、Matt Pocock skills、ponytail、caveman、graphify、orbit-knowledge-graph、agent-browser / obscura……）。每次分析都留了判決或 task 紀錄，但沒有一個地方能回答「這個 repo 分析過沒？哪天？結論是什麼？要再看的話上次看到哪個 commit？」。

要判的是：**要不要做這張索引，做的話長什麼樣、資料從哪來、誰維護。**

## Options

- **A. 不建表，靠現有的 `why.js` 搜。** `node scripts/why.js <repo 名或 URL>` 已經跨判決、紀錄、brief、TODO、封存搜，最新在前。頂多補一條規則：分析一個 repo 時，brief 一律寫出完整 `github.com/owner/name` URL，讓 why 一定命中。
- **B. 生成式索引頁，資料從已歸檔的檔案抽。** `judge.js record`（以及 survey/研究的紀錄）把 brief 裡的 GitHub URL 正規化寫進判決 frontmatter 的 `repos:`；一支 script 掃全部判決／紀錄，產生 `docs/90-agent/reference/repos.md`（或 station 一頁）：repo → 首次與最近一次分析日期、判決連結、pick 一行、看到的 commit／star 數、本機 clone 路徑。頁是產物，不手改；舊判決用一次性回填。
- **C. 手寫維護的表。** 新開一頁，每次分析完由 agent 加一列（repo、日期、結論、判決連結）。
- **D. 只擴 `docs/README.md` 的 `## Judgements` 表**，多一欄 repos。

判官可以提出 A–D 以外的做法，但最後仍收斂成一個 `pick:`。

## Background

- 判決歸檔：`docs/90-agent/judgements/`，現有 242 個檔（.md + .html 各一），其中 26 份 .md 內含 `github.com/` 連結；判決與 brief 合計約 66 個不同的 `github.com/owner/name`（含 fankeel 自己、Anthropic 等非「分析對象」的連結，需要分辨）。
- `docs/README.md:833` 有 `## Judgements` 索引表：`| question | record |`，`judge.js record` 自動加列；只記問題與日期，不記分析了哪個 repo。
- 判決 frontmatter 現有：`judged, model, agent, task, session, stage, human`。
- task 紀錄：`docs/90-agent/records/`（`2026-10.md`、`2026-11.md` 月記 + 81 個 `task-*/` 目錄，含 survey.md 等）。
- 本機 clone：`F:/ymlab/fork/`（Quick-IME、answer-me-with-html、caveman、cpc-eli5、mattpocock-skills、ponytail）與 `F:/ymlab/fork/_research/`（graphify、mattpocock-skills、orbit-knowledge-graph）；mattpocock-skills 出現兩份。其他分析過的 repo 多半沒 clone（WebFetch 或 scratch 下）。
- 記憶裡已有一條類似的手動清單：「TikTok accounts already extracted — @ux_snacks… done; check before scraping, fetch only newer posts」——同一個需求（看過哪些、看到哪、只抓新的）已經用 memory 檔的方式手補一次。
- 長期方向（memory）：fankeel 要長成整套工具；判斷說「交給外部工具」時要提出來。
- `why.js judgements repo records` 的輸出開頭：「why: … — 最新在前；現行以外都是當時的紀錄」，然後列判決、現行、紀錄、brief、TODO、封存各 bucket 的命中行，最後「還有 132 筆沒列／沒掃的：聊天裡的決定」。
- 專案慣例：文件分 bucket（`.fankeel/docs.json`），reference 頁要跟程式碼對得上、audit 會抓過期頁；手寫維護的表會被 audit 檢查。
- 監控站（station）有判決頁、週報（`/fankeel-weekly`）會掃 repo 的 git 歷史。

## Paths to read

- `F:/ymlab/fankeel-dist/scripts/why.js` 與它用的 lib — 它搜什麼、怎麼排序、能不能以 URL 正規化搜
- `F:/ymlab/fankeel-dist/scripts/judge.js`（`record` 子命令、frontmatter、index row）與 `lib/judgepage.js`
- `docs/README.md:833-` `## Judgements` 表
- `docs/90-agent/judgements/` 幾份分析 repo 的判決：`2026-11-13-video-five-repos.md`、`2026-11-13-ai-engineer-summit-2026.md`，以及 grep `github.com/` 命中的其他幾份 — 看 repo 是怎麼被寫進去的（URL？只有名字？）
- `docs/90-agent/reference/documents.md`、`.fankeel/docs.json` — bucket 與 generated 頁的規則（有沒有「產物頁」的先例）
- `docs/90-agent/reference/station.md` — 站上有沒有適合放這張表的頁
- `C:/Users/user/.claude/projects/F--ymlab-fankeel/memory/tiktok-accounts-extracted.md` — 手補先例
- `F:/ymlab/fork/`、`F:/ymlab/fork/_research/` — clone 的位置與重複

## How to think about it (open-ended)

先把名詞換成動詞：不是「一張 repo 表」，而是「在動手分析前查一下看過沒」「再看時只看上次之後的變化」「回頭找當時為什麼不採用」——看哪個動作才是真正要服務的，表的形狀從那裡推。再從別的領域借一兩個做法當候選並點名出處（例如：圖書館的館藏目錄／借閱紀錄、文獻回顧的 PRISMA 篩選紀錄、套件管理的 lockfile 記版本、情報工作的 source register）——借做法，不演角色。最後仍收斂成一個 `pick:`。

## What counts as an answer

- 一個 `pick:`（A–D 或你提的另一個），說清楚：資料來源（從哪些檔抽、誰寫入）、存在哪、產物還是手寫、怎麼回填舊的 242 份判決、怎麼區分「分析對象」與「順帶提到的連結」。
- 這張表回答「分析過沒、何時、結論、看到哪個版本」各靠哪個欄位。
- 若要動程式，列要改的檔與大概的改法（不用寫 code）；說明會不會被 audit 當成過期頁、怎麼避免。
- 若某個事實只能由使用者回答（例如要不要放進 station、要不要涵蓋 TikTok 帳號這類非 repo 來源），用 `ask human:` 問，選項寫成可直接點的。

## Answer shape

七個欄位，`ask human:` 最後（沒有就寫 `nothing`），再一段 `## 白話`（600 字以內，給使用者看），再 `## Summary`（長度不限：方案細節、欄位、回填做法、借來的做法與出處）。

## Answer

pick: 做生成式索引（選項 B，但把「從網址猜」改成「寫 brief 的人宣告」）：brief 寫一行 `repos: owner/name@sha`，`judge.js record` 抄進判決 frontmatter，新的 `scripts/repos.js` 掃 frontmatter 生成 `docs/90-agent/reference/repos.md`（`status: generated`）並提供 `repos.js seen <repo>` 查詢；舊判決由 agent 核過候選清單後一次回填。
why: 現有搜尋答不了：why.js 是小寫子字串、全部詞都要命中、沒有 URL 正規化（why.js:97-100）；實跑 `github.com/mattpocock/skills` 0 筆，`caveman` 67 筆多為順帶提及，日期和結論都要開檔才知道。
  從舊檔自動抽也不行：判決裡約 30 個 owner/name 只有約 15 個是分析對象，沒有機械規則能分；五個 repo 那份沒寫 URL，只有 `owner/name` 加 tree sha 的表（video-five-repos.md:35-41）；records 裡 0 個 github URL。
  落點都現成：frontmatter 是 judge.js:185-193 的行內陣列，brief 全文在 record 時已讀入；`status: generated` 的頁被 docs-audit.js:541 排除在過期檢查之外。
  手寫表（C）有先例 tiktok-sources.md，但 repo 的結論已在判決裡，手抄一份會兩邊不一致，也沒有程式能查漏；D 的表每判決一列、只重複 H1，沒有版本欄。
  站上「找文件」只搜 reference 與 decision 頁（station.md:1468），判決搜不到；repos.md 放 reference 桶，一做好站上就搜得到，不必先做新分頁。
would flip if: 回填核對後發現過半的分析根本沒有判決檔（例：orbit-knowledge-graph 有 clone，docs/ 裡 0 筆）→ 改成以 script 追加的帳本為主、frontmatter 為輔，頁仍由程式生成。
  今後外部 repo 分析降到每月一兩個以下 → 只做選項 A 加 why.js 的 URL 正規化就夠。
unread: brief 點名的路徑都派人讀過；其中 `lib/judgepage.js` 只 grep 沒通讀，`station.md` 的 664-904、1040-1172、1176-1394 行沒讀。
delegated: F:/ymlab/fankeel-dist/scripts/why.js 與 lib/docsearch.js（sonnet）；F:/ymlab/fankeel-dist/scripts/judge.js、lib/judgepage.js（grep）、lib/docs.js、lib/askhuman.js、skills/fankeel-ask/SKILL.md（sonnet）；F:/ymlab/fankeel/docs/90-agent/judgements/*.md 與 docs/README.md:825-（sonnet）；F:/ymlab/fankeel/docs/90-agent/reference/documents.md、.fankeel/docs.json、fankeel-dist/scripts/docs-audit.js、lib/docs.js、lib/flows.js、scripts/weekly.js（sonnet）；F:/ymlab/fankeel/docs/90-agent/reference/station.md（sonnet）；C:/Users/user/.claude/projects/F--ymlab-fankeel/memory/tiktok-accounts-extracted.md、F:/ymlab/fork/、F:/ymlab/fork/_research/（sonnet）；F:/ymlab/fankeel/docs/90-agent/records/、.fankeel/build/ask/、.fankeel/build/research/、fankeel-dist/agents/fankeel-researcher.md、TODO 清單、docs/90-agent/reference/sources.md 與 tiktok-sources.md（sonnet）；F:/ymlab/fankeel/docs/90-agent/reference/plain-language.md（sonnet）
checklist: 1 why.js 搜什麼、URL 會不會正規化 — answered（不會；0 筆假陰性）
  2 judge.js record 的 frontmatter、brief 標頭、README 列、誰回讀 — answered
  3 README `## Judgements` 表能不能擴欄 — answered（兩欄、只追加、每判決一列）
  4 判決裡 repo 怎麼寫、有沒有記版本、分不分得出對象 — answered（寫法三種、版本只在散文、分不出）
  5 產物頁先例與 audit 會不會抓 — answered（`status: generated` 免過期檢查；需 README 一列；沒實跑 audit）
  6 station 有沒有合適的頁、加頁成本 — answered（沒有判決頁；加頁要新模組、選單、路由、資料路由、i18n 測試）
  7 TikTok 手補先例的欄位 — answered（memory 只有名字，表在 reference/tiktok-sources.md）
  8 fork 目錄的 clone 與重複 — answered（8 個 clone；`_research/mattpocock-skills` 不是 clone，是筆記資料夾）
  9 判決以外的分析、brief 有沒有進 git、既有 TODO 或規則 — answered（brief 被 git 忽略；沒有 TODO、沒有「先查看過沒」的規則）
  cold read: 通過
  context.md: 沒寫（`.fankeel/build/task-20261113T143200/` 不存在，也沒有 session id 可給 context.js）
ask human:
  - q: 這張「看過的外部專案」表，只收 GitHub 上的程式專案，還是連影片、文章也一起收？
    option: 影片和文章也一起收 → 表改成「看過的外部來源」：每份分析開頭要寫的那一行，改成列出來源網址（專案、影片、文章都行）；專案以外的列只有日期和結論，沒有「上次看到哪一版」
      pro: 以後要查「這支影片、這篇文章看過沒」也是查同一張表，不用另外搜。
      con: 要多想一輪「同一支影片的不同網址怎麼算成同一筆」，會比只收專案晚做好；現有那張 TikTok 帳號表也得決定要不要併進來。
    option: 只收 GitHub 專案 (assumed)
      pro: 每一列都能記「上次看到哪一版」，下次只需要看那之後的變化，而且現在就能動工。
      con: 像 AI Engineer Summit 那支影片這類分析不會出現在表上，還是得靠搜尋去找。
    reason: 這是你想把範圍畫多大的問題；檔案裡只看得到你原話說的是「REPO」，看不出你要不要連影片、文章一起管。
  - q: 監控站（瀏覽器裡用來看各個工作階段的那個站）要不要多一個專門的「看過的專案」分頁？
    option: 加一個專門分頁 → 除了表本身，再多做一頁：站的選單多一格，點進去就是可以排序的整張表
      pro: 打開站、點一下就看到整張表，不用搜尋。
      con: 要多做一輪工作（新頁面、選單、中英文字、測試），整件事會晚幾天才全部到位。
    option: 不加分頁，表就做成一份文件 (assumed)
      pro: 表一做好，就能在站上「文件」頁的搜尋框打專案名字找到，也能直接打開那份檔案看。
      con: 站的選單上沒有固定入口，要靠搜尋或從文件清單點進去。
    reason: 這取決於你平常習慣從哪裡看東西，只有你自己知道。

## 白話

要做，而且做成程式自動印出來的一張表，不要手寫。
這像圖書館的館藏目錄：書進館時登記一次，目錄從登記卡印出來，沒有人回頭手抄。
以後請判官分析外部專案時，問題單多寫一行，列出這次看哪幾個專案、看到哪一版。歸檔的程式把這一行抄進判決。另一支程式掃過所有判決，印出一張表。表上每個專案一列：第一次和最近一次看的日期、看到哪一版、結論一句、判決連結。
只靠現在的搜尋不夠。實測用網址搜 Matt Pocock 的專案是 0 筆，搜 caveman 卻有 67 筆，多半只是順帶提到。
程式也沒辦法自己從舊判決猜，因為判決裡的專案連結大約一半只是順帶提到。所以舊的十幾二十份判決，由 agent 核對一次後補上那一行。
有兩件事要你決定：影片和文章要不要一起收，監控站要不要多一個分頁。

## Summary

### 一、先把名詞換成動詞

使用者要的不是「一張表」，是三個動作：

| 動作 | 誰做 | 靠什麼 |
|---|---|---|
| 動手分析前查一下看過沒 | 寫 brief 的 session | `repos.js seen <網址或名字>`，查詢鍵是正規化後的 `owner/name` |
| 再看時只看上次之後的變化 | 判官與 reader | 上次記下的 sha，對 `github.com/<owner>/<name>/compare/<sha>...HEAD` |
| 回頭找當時為什麼不採用 | 使用者 | 表上的結論一句與判決連結 |

第一個動作最常發生，而且是 agent 做的，所以查詢指令比表本身更重要；表是給人瀏覽的。`skills/fankeel-ask/SKILL.md:53-55` 已經規定寫 brief 前先跑 why.js 並把命中列貼進背景，新的查詢就接在這一步。

### 二、為什麼選項 A、C、D 都不取

**A（只靠 why.js）**。why.js 把檔案路徑加內文轉小寫，每個詞都必須是子字串（F:/ymlab/fankeel-dist/scripts/why.js:97-100，我開檔核過）。沒有 regex、沒有 URL 正規化、沒有 `--json`。reader 實跑四次：

- `mattpocock`：13 筆，最前面是這份 brief 自己。
- `github.com/mattpocock/skills`：0 筆。這個 repo 明明分析過，屬於假陰性。
- `caveman`：67 筆，只列 20 筆，前三筆都是順帶提到。
- `graphify`：62 筆；列出的日期是檔案日期（11-13），內文寫的分析日是 11-05。

四次的輸出都看不出「哪天分析」和「結論是什麼」。A 提的「brief 一律寫完整 URL」只修得了假陰性，修不了雜訊和版本。

**C（手寫表）**。先例確實存在：F:/ymlab/fankeel/docs/90-agent/reference/tiktok-sources.md（`source_of_truth: hand-kept`，欄位是「帳號｜抓的時間｜涵蓋到｜讀了什麼｜成品與判決」，我開檔核過），memory 那一條只存帳號名字並指向這頁。但 TikTok 只有四個帳號、一條抓取流程；repo 分析有十幾二十個、每月還在加，結論本來就寫在判決裡，手抄一份會兩邊不一致，也沒有任何程式能查出「漏登」。

**D（README 表加欄）**。`indexRow()` 只追加一列兩欄（judge.js:108-124），列的標題就是 H1，所以只有 H1 寫到 repo 名的判決才看得出來（README.md:888 graphify 有，:996 五個 repo 那列沒有）。約 160 列裡八成以上不是 repo 分析，而且一個 repo 被看兩次會散在兩列。

### 三、為什麼 B 要改成「宣告」

brief 裡的 B 是「把 brief 裡的 GitHub URL 正規化寫進 frontmatter」。讀回來的事實顯示自動抽取兩邊都會錯：

- 漏：`2026-11-13-video-five-repos.md` 沒有任何 github.com URL，repo 是表格裡的 `owner/name` 加 tree sha 與星數（:35-41，我開檔核過；第五個只寫 `(master)`）。`2026-10-22-ponytail-5-diff.md` 只有名字。
- 多：判決裡 22 個檔案、約 30 個真的 owner/name，其中約 15 個是分析對象，其餘是使用者自己的 repo（FanFantom9452/*）、API 片段、圖示來源、工具連結。reader 說「沒有機械規則能分」。brief 目錄裡更有 435 個 owner/name，多半是 go module 這類雜訊。
- records 目錄裡 github URL 是 0 個；survey.md 只記本機 `path:line`。

所以資料來源只能是「知道這次在看什麼的人寫下來」。五個 repo 那份 brief 其實已經自發記了 sha、星數、查核日期，只是放在表格裡沒有固定欄位。

（brief 寫的「26 份、約 66 個」和 reader 數到的「22 份、約 30 個」對不上；reader 用的 regex 與計法不同，我沒有再核哪個對，結論不受影響。）

### 四、方案細節

**資料流**

1. 寫 brief 的 session 在 brief 開頭寫一行：`repos: GoogleChrome/modern-web-guidance@4dd9683, openai/codex-security@f26b669`。sha 用 `git ls-remote https://github.com/<owner>/<name> HEAD` 取得，不必 clone；取不到就只寫 `owner/name`。
2. `judge.js record` 解析這行，正規化後寫成判決 frontmatter 的第八個鍵 `repos:`。寫成逗號分隔的單行，因為 `docs.frontmatter` 是扁平的 `key: value` 解析器（lib/docs.js:412-426，reader 讀的，我沒核）。
3. `scripts/repos.js gen` 掃 `docs/90-agent/judgements/*.md` 的 frontmatter，生成 `docs/90-agent/reference/repos.md`。`judge.js record` 歸檔帶 `repos:` 的判決後順手重生一次。
4. `scripts/repos.js seen <網址｜owner/name｜名字>` 正規化後印出該 repo 的每一次紀錄。

**正規化**：去掉 `https://`、`github.com/`、結尾的 `.git` 與 `/`、名字後面的 `/tree/...`、`/issues/...`；比對時轉小寫，顯示保留原大小寫；`@sha` 是 7 到 40 位十六進位，可省略。

**這張表靠哪一欄回答哪個問題**

| 問題 | 欄位 | 來源 |
|---|---|---|
| 分析過沒 | repo（`owner/name`，連到 GitHub） | frontmatter `repos:` 的鍵；有列就是看過 |
| 何時 | 第一次看、最近一次看 | 各判決 frontmatter 的 `judged` |
| 結論 | 結論一句 | 最近一份判決 `## Answer` 裡的 `pick:` 行，生成時現抓 |
| 看到哪個版本 | 看到哪版 | `@sha`；沒記 sha 就只顯示日期 |
| 為什麼 | 紀錄 | 每一份判決的連結，新的在前 |

一份判決看五個 repo 時，五列共用同一句 `pick:`；各自的結論要點進判決看。欄位刻意對齊 tiktok-sources.md 的「抓的時間｜涵蓋到｜成品與判決」。

**怎麼區分分析對象與順帶連結**：只認 `repos:` 那一行，內文的連結一律不算。為了防漏寫，`judge.js record` 在 brief 沒有這行、但開頭約 25 行出現非自己帳號的 `github.com/owner/name` 時印一行提醒，不擋歸檔。

**沒有判決檔的少數幾筆**：用 `repos.js add` 寫進 `.fankeel/repos.json`（與 docs.json、profile.json 同一層、進 git），生成時併入。目前已知：orbit-knowledge-graph（本機有 clone，HEAD c465b71，我在 docs/ 下 grep 是 0 筆）、mattpocock/skills 的分析筆記（在 F:/ymlab/fork/_research/mattpocock-skills/，repo 之外）、graphify 11-05 那次深度分析（reader 說在 records/2026-11.md:383，我沒核）。這份清單如果長得比判決那邊還多，就是 `would flip if` 的第一條。

**本機 clone**：不寫進受版控的頁（路徑因機器而異，會讓頁每台機器生成結果不同）。`repos.js seen` 執行時現查 clone 根目錄下各資料夾的 origin，印出路徑與 HEAD；另可列出「有 clone、表上沒列」的。reader 查到的現況：F:/ymlab/fork/ 下 Quick-IME、caveman、ponytail 是使用者自己的 fork（FanFantom9452/*），answer-me-with-html 是 QingYunA 的，cpc-eli5 的 origin 是 anthropics/claude-plugins-community，mattpocock-skills 是 mattpocock/skills@49dd158；`_research/` 下 graphify（Graphify-Labs，4377ee9）與 orbit-knowledge-graph（gitlabhq，c465b71）是 clone。brief 說的「mattpocock-skills 出現兩份」其實是一個 clone 加一個沒有 `.git` 的筆記資料夾。fork 的上游是誰沒有查；表的鍵該用上游還是 fork，留給設計階段。

### 五、舊判決怎麼回填

1. `repos.js candidates` 列候選：判決 `## Question` 開頭約 25 行內的 `github.com/owner/name`，加上 H1 裡的 `owner/name`，排除自己帳號與 `github.com/repos/` 這種 API 片段。reader 看到的 15 個對象全部落在第 18 到 21 行，非對象多在更深處，所以這個啟發式適合產候選，不適合直接當結果。
2. 另外手動補三類：只有名字的（ponytail-5-diff、design-skills-survey 的 pocock）、用表格的（video-five-repos）、沒有判決的（上一節那幾筆）。
3. 一個 reader 逐份確認是不是分析對象，順手把散文裡的版本抄出來：dsh-superagent 的 commit `8c32a9dc`（:29）、anthropics/skills 的 commit `2c5958ec`（:27）、五個 repo 的 tree sha（:37-40）。其餘沒記版本的就留空，只有日期。
4. `repos.js backfill <判決檔> <owner/name@sha>...` 只在 frontmatter 插一行，內文不動。`judge.js answered` 本來就會在歸檔後往判決追加（judge.js:237），所以改舊判決的中繼資料有先例。

估計動到十幾二十份 .md；.html 不必重畫（frontmatter 會不會顯示在 .html 上沒有查）。

### 六、會不會被 audit 當成過期頁

- 過期檢查：`claims = claimsCurrent && !isGenerated`，`current = reference 且 claims`（docs-audit.js:541-542，我開檔核過）。頁首寫 `status: generated` 與 `source_of_truth: generated-by scripts/repos.js` 就被排除；這兩個值是 documents.md:259、273 的既有約定，`.fankeel/map.md` 用的就是這組（但它被 git 忽略）。
- 索引檢查：docs/ 下非封存的頁必須在 docs/README.md 有連結（docs-audit.js:716-735），所以要手動加一列，只加一次。
- 連結檢查：docs-check 會查連結與 code span。到判決的連結是真的，會過。
- 頁本身落後：`judge.js record` 歸檔時重生，再加一個 `repos.js gen --check` 進測試，內容對不上就紅。

三件事沒有實證：沒有人在一張生成頁上實跑過 audit；docs/ 下目前沒有任何受版控的 `status: generated` 頁，這會是第一張；docs-check 會不會把 code span 裡的 `owner/name` 當成不存在的路徑沒有查，所以 repo 名建議寫成連結而不是 code span，設計階段先拿一張樣張跑一次。

### 七、要改的檔（改在來源 repo F:/ymlab/fankeel，dist 隨發版同步；why.js 兩邊目前逐位元組相同）

| 檔 | 改法 |
|---|---|
| `scripts/judge.js` | 解析 brief 的 `repos:` 行（`html: yes` 只是 :100 的一個單獨 regex，沒有通用的 brief 標頭機制，要另寫）；`firstLine()` 同樣跳過這行；:185-193 的陣列多一行；歸檔後呼叫重生；漏寫時印提醒 |
| `lib/repos.js`（新） | 正規化、解析、收集、渲染 |
| `scripts/repos.js`（新） | `gen [--check]`、`seen`、`add`、`candidates`、`backfill` |
| `scripts/why.js` | 順手讓查詢詞先做同樣的正規化，`github.com/mattpocock/skills` 才會命中 `mattpocock/skills` |
| `skills/fankeel-ask/SKILL.md` | :49-55 加「分析外部 repo 的 brief 要有 `repos:` 行，寫之前先跑 `repos.js seen` 並貼進背景」；:90-91 的 frontmatter 鍵清單加 `repos` |
| `skills/fankeel-survey/SKILL.md` | :312 那條「reader 對每個詞跑 why.js」加上 repo 的情況（可後做） |
| `docs/README.md` | 一列連到 repos.md |
| `tests/` | 新增 repos 的測試；`judge.test.js` 加 frontmatter 與標題兩個案例 |

現有 TODO 沒有任何一條在要這張表，skills 與 agents 裡也沒有「分析前先查看過沒」的規則（reader 只 grep 了標題與關鍵字）。

### 八、監控站

station.md 沒有判決頁；判決只以連結出現。加一頁要新模組、`NAV_TREE` 一格、`VIEWS` 路由、`scripts/station.js` 的 `STATIC`/`SERVED` 名單、一條資料路由、i18n 測試（reader 引 station.md:651-662、1018、982、1511-1524、1626，我沒核這幾行）。我核過的是 :1468：「找文件」只搜 role 為 reference 或 decision 的頁，report（判決就是 report，docs.json:49-52）不搜。也就是說今天在站上搜不到任何 repo 分析；repos.md 放在 reference 桶，做好當天就搜得到。所以預設不加分頁，留給使用者決定。

### 九、借來的做法與出處

以下出自我既有的知識，這一輪沒有上網開原文核對。

- **圖書館的館藏目錄與流通紀錄**：目錄一書一筆，借閱一次一筆，兩者分開。對應：來源是「每次看一筆」（每份判決的 `repos:`），頁是「每個 repo 一列」的彙總。
- **PRISMA 2020 流程圖**（Page 等人，BMJ 2021;372:n71）：被排除的文獻也要記數並寫排除理由，還區分「只篩標題摘要」與「讀了全文」。對應：沒採用的 repo 一樣佔一列，結論欄就是理由；「讀多深」（只讀 README、遠端讀檔、clone 讀碼）值得之後加一欄，第一版先不做。
- **套件管理的 lockfile**（npm 的 `package-lock.json`、Cargo.lock）：記下實際解析到的確切版本，之後的差異就是「鎖定版到現在」。對應：`owner/name@sha`。
- **git commit trailer**（`Co-Authored-By:` 這類結尾的 `key: value` 行，由 `git interpret-trailers` 解析）：在自由文字裡放一行機器讀得懂的宣告。對應：brief 的 `repos:` 行。
- **Wikipedia 的 Perennial sources 表**：每個來源一列，只放現行結論與歷次討論的連結，不重抄論證。對應：頁上只放 `pick:` 一句加連結。

brief 提到的情報工作 source register 我沒有可點名的具體出處，所以沒有借。

### 十、抽查結果

七個 reader 各抽一處，全部與回報相符：why.js:97-100（子字串、全部詞命中）、judge.js:185-193（七個 frontmatter 鍵）與 :98-102（`html: yes` 是單獨 regex）、video-five-repos.md:35-41（`owner/name` 加 tree sha 的表）、docs-audit.js:541-542（生成頁豁免）、station.md:1468（只搜 reference 與 decision）、tiktok-sources.md:1-20（手寫表的欄位）、fankeel-researcher.md:48-58（研究檔路徑與來源表表頭）。

沒有查到或沒有做的：`lib/judgepage.js` 只 grep；station.md 約 590 行沒讀；README 的確切列數；判決裡 sha 的完整清單（reader 的 grep 截在 40 行）；orbit-knowledge-graph 當初在哪裡分析的（docs/ 下 0 筆，可能只在對話裡）；context.md 沒有寫入，因為 hook 給的 task 目錄不存在、也沒有 session id。

## 人類的回答

answered: 2026-11-13T14:48:00.426Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 這張「看過的外部專案」表，只收 GitHub 上的程式專案，還是連影片、文章也一起收？ | 只收 GitHub 專案 | 影片 文章 GITHUB 都要 | 分支外 |
| 監控站（瀏覽器裡用來看各個工作階段的那個站）要不要多一個專門的「看過的專案」分頁？ | 不加分頁，表就做成一份文件 | 不加分頁，表就做成一份文件 | 照 pick: |
decision: 分支外 — 照 questions: 追問

## 追問

followup: 2026-11-13T14:50:50.551Z
choice: 帶我的回答重問判官 (Recommended)
supplement: 無
decision: 重問 — 寫第二份 brief

