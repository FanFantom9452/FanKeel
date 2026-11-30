---
judged: 2026-11-30T15:51:43.835Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: b03e6984-33d5-4958-8ce3-5c8f1f646396
stage: ask
human: no
sources: GoogleChrome/modern-web-guidance@9eb7c2884b645e85d6da1731fcaa96f5146f01a6, developer.chrome.com/docs/modern-web-guidance/get-started@2026-11-30
related: docs/90-agent/judgements/2026-11-13-video-five-repos.md, docs/90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md, docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md, docs/90-agent/judgements/2026-11-26-qmd-local-search.md, docs/90-agent/judgements/2026-11-04-design-skills-survey.md
---

# Does modern-web-guidance's retrieval-based loading help fankeel's design stage?

## Question

sources: GoogleChrome/modern-web-guidance@9eb7c2884b645e85d6da1731fcaa96f5146f01a6, https://developer.chrome.com/docs/modern-web-guidance/get-started@2026-11-30
related: docs/90-agent/judgements/2026-11-13-video-five-repos.md, docs/90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md, docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md, docs/90-agent/judgements/2026-11-26-qmd-local-search.md, docs/90-agent/judgements/2026-11-04-design-skills-survey.md

# Does modern-web-guidance's retrieval-based loading help fankeel's design stage?

## Question

The user's words: 「分析一下這個 https://github.com/googlechrome/modern-web-guidance 這個應該很有用 他透過向量搜尋 https://developer.chrome.com/docs/modern-web-guidance/get-started?hl=zh-tw 決定他要載入甚麼 對於我們 DESIGN 這邊有幫助吧?」

The repo has been judged three times already (11-13: install alongside, planner consults it; 11-25 ×2: borrow three a11y/SVG facts only, don't install). This time the user points at a different thing: **the loading mechanism** — the agent does not read ~250 guides; it runs a (claimed vector / semantic) `search` and then `retrieve`s only the guides that match the task. The question is whether that mechanism — or the guide content it serves — helps fankeel's **design stage** (`skills/fankeel-design/`, the mockup agent, the rule modules under `rules/`, `design.skill`), and what, concretely, to do.

Sub-questions the answer must settle:
1. How does the search actually work at 9eb7c28? Is it really vector/embedding search, where does it run (local index shipped in the npm package vs. a remote API), what does it send out (telemetry: queries, guide ids), and does it work offline / on Windows? Verify against the repo and the get-started page; mark anything inferred.
2. What changed since 2b4aa13 (the 11-25 read)? Any new design-relevant guides (layout, typography, forms, dialogs, popover, anchor positioning, view transitions, container queries, colour, a11y)?
3. How does fankeel's design stage decide what to load today? (Which rule modules the mockup agent reads and how they are chosen — `skills/fankeel-design/SKILL.md`, `mockup.md`, `direction.md`, `rules/*.md`, `catalog/`, `scenes/`, `agents/fankeel-mockup.md`, `lib/designtraits.js`, `lib/profile.js` `design.skill`.) Is there a real problem the retrieval pattern would fix — too much loaded every time, or the wrong module missed — with evidence (records, judgements, TODOs), or is it a solution looking for a problem?
4. Does the 11-26 QMD judgement ("no vectors, no rerank, no MCP; `missed:` reaches 8 then rejudge") already decide the vector-search half? Is there anything different about loading *guidance by task* versus *searching judgements* that makes the answer differ?
5. Should the 11-13 pick ("planner consults MWG for frontend tasks", never built per 11-25) now be built, changed, or dropped?

## Options (the judge may name a variant)

- **A. Install MWG as a design skill** — add it to `design.skill` / let the mockup agent and/or planner call its `search`+`retrieve` for each frontend task.
- **B. Borrow the mechanism, not the content** — give fankeel's own design rules a task→module selection step (keyword/trait match like `designtraits.js`, or a tiny local index), so the mockup agent loads only matching modules; no vectors unless evidence demands them.
- **C. Borrow content, not the mechanism** — copy specific facts (own words, cite source, CC-BY 4.0) into `rules/*.md` with `## Review` checks; selection stays as it is.
- **D. Build the 11-13 plan-time lookup** — planner (has Bash) runs MWG search/retrieve for frontend tasks and writes guide ids + rules into the task; nothing in design.
- **E. Nothing new** — prior judgements stand; say what (if anything) changed upstream.

## Background

- Prior picks (read whole where cited):
  - 2026-11-13-video-five-repos.md:80 — D: MWG "installed alongside" as outside knowledge base, consulted at plan time; :84 implementer has no Skill tool so installing alone reaches nothing; :124 `SKILL.md:4` "MANDATORY: Execute FIRST for all HTML/CSS and clientside JS tasks", `:23` `npx -y modern-web-guidance@latest search`, `README.md:610` telemetry default on, `:634` guide text CC-BY 4.0.
  - 2026-11-25-astryx-mwg-dts-architecture-diagrams.md:80, :131, :181, :186 — only three facts borrowed; the 11-13 install/plan-time lookup was never built; CLI needs network and forces a "### Modern Web Guidance" reply section that collides with fankeel's fixed return shapes.
  - 2026-11-25-design-skill-next-and-task-cards.md:77, :181-183, :216 — design's weak spot is flow (rework count, research three comparable products before direction), not rule thickness; don't install third-party skills.
  - 2026-11-26-qmd-local-search.md:92 — C: no QMD; vectors/rerank/MCP/plugin/daemon rejected; `missed:` count reaching 8 triggers a rejudge.
  - 2026-11-04-design-skills-survey.md:73 — `design.skill` choice; reasons for not installing third-party skills.
- seen.js find output for the repo:
  ```
  GoogleChrome/modern-web-guidance — GitHub 專案 — 第一次看 2026-11-13，最近一次看 2026-11-25，看到 2b4aa13a72dd47cd135b06ce5abfccd92e19b24f
    2026-11-25  docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md
    2026-11-25  docs/90-agent/judgements/2026-11-25-astryx-mwg-dts-architecture-diagrams.md
    2026-11-13  docs/90-agent/judgements/2026-11-13-video-five-repos.md
  ```
  `developer.chrome.com/docs/modern-web-guidance`: not seen.
- Upstream HEAD today: 9eb7c2884b645e85d6da1731fcaa96f5146f01a6. Read it through `gh api` / raw.githubusercontent.com / a tarball into a scratch dir under `.fankeel/build/ask/126-mwg-retrieval-loading/`; do not execute anything from it. The CLI source may not be in this repo (11-13 noted it is a mirror) — if so, read the published npm package (`npm view modern-web-guidance`, `npm pack` into scratch, read only) to see how search works.
- Memory direction (user): fankeel grows into a whole suite — when a judgement says "leave it to an outside tool", say so explicitly and why.
- Plugin source lives at F:/ymlab/fankeel-dist (skills/, agents/, lib/, scripts/); this repo F:/ymlab/fankeel holds docs, records, TODOs.

## Paths to read

- https://github.com/GoogleChrome/modern-web-guidance @9eb7c28: README.md, skills/modern-web-guidance/SKILL.md, policies/*.toml, .claude-plugin/plugin.json, guide index/manifest; `git diff 2b4aa13..9eb7c28 --stat` equivalent via the compare API.
- https://developer.chrome.com/docs/modern-web-guidance/get-started?hl=zh-tw (and the English page)
- npm package `modern-web-guidance` (latest): how `search` ranks — embeddings shipped? remote call?
- F:/ymlab/fankeel-dist/skills/fankeel-design/SKILL.md, mockup.md, direction.md, design-guide.md, rules/*.md (10 modules), catalog/, scenes/
- F:/ymlab/fankeel-dist/agents/fankeel-mockup.md, lib/designtraits.js, lib/profile.js (design.skill)
- F:/ymlab/fankeel-dist/skills/fankeel-plan/SKILL.md (where a plan-time lookup would go)
- The five related judgements above.
- docs/90-agent/todo/ open entries mentioning design rules, loading, modern-web, baseline.

## What counts as an answer

A `pick:` among A–E or a named variant, that (a) states what MWG's search really is, with file/page evidence; (b) states whether fankeel's design stage has a loading problem, with evidence or "no evidence found"; (c) names concrete pieces — file paths in fankeel-dist that change, what is taken from MWG and what is left out and why; (d) reconciles with the 11-13, 11-25 and 11-26 picks, saying which still stands.

## Shape

Seven fields as the judge agent defines, `ask human:` last, then `## 白話` (≤600 chars, 繁體中文), then `## Summary`. Write in 繁體中文.

This is open-ended. Before converging, swap the nouns for verbs (not "vector search" but *picking which rules this screen needs*, *noticing a rule was missed*, *keeping guidance current*), then add one or two candidates from another field, naming the practice borrowed (e.g. a pilot's checklist chosen by flight phase, a clinical decision-support system that surfaces guidelines by diagnosis code). Borrow a practice, not a role-play. Still converge to a single `pick:`.

## Answer

pick: B 的變體（借形不借向量，而且形已經有）— 不裝 modern-web-guidance、不替設計規則做向量或任何索引；design 的「依任務載入」押在既有的 design-traits.js 與場景卡上：先做 TODO「場景卡試跑」（design-32，擋它的 design-24 已完成）、再做「saas.md 四節」（design-25），另加一行「這次載了哪些模組、哪個場景字沒卡」的紀錄；MWG 的內容是實作層、歸 build，11-13 的「排計畫時代查」撤掉，等有缺陷證據再改成「寫元件卡時查一次」。
why: 1. MWG 1.0.3 的 search 確實是向量加 BM25 的混合檢索，全在本機跑：npm 包內附 7.5 MB 詞向量表與 2,125 塊指引向量，純 JS、無模型、search.mjs 沒有任何 fetch。它是為 214 篇、約 2.5 MB 的語料而設；fankeel 的設計規則是 10 個模組 75.6 KB 加 4 張場景卡，已由 F:/ymlab/fankeel-dist/lib/designtraits.js:11、:81-99 用封閉字彙挑選。
  2. 找不到「檢索能修」的載入問題：沒有一件缺陷追到「不認得新寫法」，popover 等詞只是規則裡搜不到（2026-11-25-design-skill-next-and-task-cards.md:155）。有紀錄的洞在自家：場景字沒卡就靜靜不載（designtraits.js:96-99，14 個字只有 4 張卡）、表單／表格／登入／設定鎖在 saas.md（design-25）、沒有人記下這次載了什麼。
  3. MWG 的內容是實作層（dialog.md 239 行 13 KB，講原生元素、ARIA、退路），每篇平均約 12 KB，取三篇約等於 fankeel 全部規則的一半，而且會進到佔 design 帳單 73% 的 opus mockup agent（2026-11-11-design-stage-agent-redesign.md:67）。
  4. 11-26 QMD 判決的成本理由（2 GB 模型、Windows、常駐服務）套不到 MWG 的做法上，但「語料太小、漏找次數撐不起」套得上；載入指引還有封閉字彙可用，比搜判決更不需要搜尋。`missed:` 現在是 4 筆，未到 8。
  5. 11-25 擋 MWG 的兩條理由已過時：v1.0.3 刪掉了強制的「### Modern Web Guidance」回覆段，搜尋本身離線。現在站得住的理由是：沒有缺陷證據、預設把查詢字回報給 Google、`@latest` 未釘版、要 Node 22。抽查 14 處都與 reader 所述相符。
would flip if: build／verify 紀錄或使用者指出的缺陷，累計 3 件原因是「用了舊寫法，或漏了瀏覽器支援與退路」→ 做 D 的改版：寫或改元件卡時用釘版、關回報的 MWG 查一次，卡上留指引路徑與 sha。
  規則模組加場景卡超過約 40 個檔，或新的 `loaded:` 紀錄累計 5 件「規則存在，但 nature、surface、場景字都選不到」→ 才在 fankeel 內做字面索引；向量排在那之後。
unread: MWG 的原始碼倉庫 modern-web-guidance-src（只讀了 npm 發行包的打包檔，source map 沒有原文）；3 篇新增 performance 指引的內文與約 20 篇只看了行數的指引 patch；get-started、landing、deep-dive 部落格只有 WebFetch 的摘要，不是逐字原文，zh-tw 網址回的是英文內容；legacy-scan.mjs 只 grep；CLI 沒有執行，所以沒有延遲數字；catalog/、scenes/ 與各 rules 模組只看了表頭與大小；docs.json、records/task-*/ 未讀；TODO design-15、design-19、design-26 未開。
delegated: npm 包 modern-web-guidance@1.0.3（modern-web.mjs、search.mjs、watchdog/main.js、gen/）— opus；MWG @9eb7c28 README.md、skills/modern-web-guidance/SKILL.md、policies/modern-web-guidance.toml、.claude-plugin/plugin.json、LICENSE — sonnet；compare 2b4aa13...9eb7c28 — sonnet；樹狀清單與 guides/ui-components/dialog.md — sonnet；get-started（en、zh-tw）、landing、guides、troubleshoot、兩篇部落格 — researcher sonnet；F:/ymlab/fankeel-dist/skills/fankeel-design/SKILL.md、mockup.md、direction.md、design-guide.md — sonnet；rules/*.md、catalog/、scenes/ — sonnet；agents/fankeel-mockup.md、lib/designtraits.js、lib/profile.js、scripts/design-traits.js — sonnet；skills/fankeel-plan/SKILL.md、agents/fankeel-planner.md、agents/fankeel-implementer.md — sonnet；judgements 2026-11-13-video-five-repos.md、2026-11-25-astryx-mwg-dts-architecture-diagrams.md — sonnet；2026-11-25-design-skill-next-and-task-cards.md、2026-11-04-design-skills-survey.md — sonnet；2026-11-26-qmd-local-search.md — sonnet；docs/90-agent/todo/ — sonnet；judgements 與 reports 裡的載入證據 — sonnet。
checklist: 1 npm 包的 search 怎麼排、在哪跑、回報什麼 — answered；2 repo 自己怎麼說（README、SKILL、policies、plugin.json）— answered；3 2b4aa13 到 9eb7c28 變了什麼 — answered；4 指引清單與設計相關指引 — answered（設計相關清單多數只從檔名推估）；5 get-started 頁的原話 — answered（摘要、非逐字）；6 design 站怎麼決定載入 — answered；7 規則模組大小與已借內容 — answered；8 選模組的程式 — answered；9 排計畫時代查放哪、有沒有 — answered；10 兩份 MWG 舊判決 — answered；11 兩份 design 舊判決 — answered；12 QMD 判決與 `missed:` 計數 — answered；13 開著的 TODO — answered；14 載入問題的證據 — answered；cold read: 不適用（ask human 沒有題目）。
ask human: nothing

## 白話

先不裝這套 Chrome 指引，也不替設計規則另做搜尋；要做的是把你們自己已經有的「依場景挑規則」補完。
它像一間有兩百多本手冊的圖書館，書多到讀不完，才需要檢索機。你們的設計規則只有十本加四張小卡，用「專案是哪一類、流程是哪種場景」的固定字就挑得出來。
判官這次讀了它發行的程式：搜尋確實是向量加關鍵字，全在本機跑，不用連網。上次擋它的「每次回覆硬加一段」，這一版也拿掉了。
但是它預設會把查詢字回報給 Google。它教的是「程式怎麼寫」，不是「畫面怎麼排」，所以該去寫程式那一站，不是畫設計稿這一站。
真正的洞在自己這邊：十四個場景字只有四個有卡，沒卡的字什麼都不載，也沒有人知道。表單、表格、登入、設定四節還塞在只有 SaaS 專案讀得到的大檔裡。
所以下一步是做已經排好的「場景卡試跑」，再把那四節拆成卡，並讓腳本記下每次載了什麼、哪個字沒卡。

## Summary

### 一、MWG 的搜尋到底是什麼（子題 1）

讀的是 npm 發行包 modern-web-guidance@1.0.3，解在 F:/ymlab/fankeel/.fankeel/build/ask/126-mwg-retrieval-loading/npm/package/，沒有執行其中任何檔案。倉庫 9eb7c28 的 plugin.json 也是 1.0.3，兩者同版。倉庫裡沒有搜尋程式，只有指引的 markdown；`package.json` 的 bin 指向 `skills/modern-web-guidance/modern-web.mjs`，這個檔只在 npm 包裡，原始碼在另一個倉庫 modern-web-guidance-src（沒讀）。

- 排序是混合檢索，不是純向量。`search.mjs:1-4`：查詢的每個字到 `gen/query-words.*` 查一列 256 維 int8 向量，相加後正規化；對每一塊指引向量做內積，每篇取最好的一塊；另外跑手寫的 BM25（`modern-web.mjs:108-109`，k1 = 1.2、b = 0.75）；兩個名次用 RRF（k = 60）融合，回前 10 筆。最高餘弦低於 0.3 時只算 BM25。
- 索引隨包出貨。`gen/query-words.i8` 7,466,240 bytes（29,165 個字 × 256），`gen/guide-chunks.i8` 544,000 bytes（2,125 塊），`gen/guide-chunks.json.gz` 707,441 bytes。我自己列目錄核對相符。
- 執行時沒有神經網路模型，沒有 onnx、wasm、transformers.js。`search.mjs` 裡 `fetch(` 出現 0 次（我自己數的）。`retrieve` 從包裡讀指引（`modern-web.mjs:177`）。
- 向量是哪個模型算的，包裡沒寫。researcher 讀到的 deep-dive 部落格說是發版時在雲端用 gemini-embedding-001 預先算好；這是 WebFetch 的摘要，不是逐字原文。它給的大小（查表 5.3 MB gz、向量 335 KB gz）和包裡的檔案對得上。
- README.md:485 的原話是「Local Semantic Search … offline, zero-dependency embedding model and BM25 search engine (no search API calls or API keys)」。get-started 頁本身沒有寫 vector 或 embedding，只說 agent 跑 `search`、看回來的 `description` 與 `similarity` 挑 id；「lightweight local vector index」出現在 landing 頁。zh-tw 網址回的是英文內容，所以沒有中文用詞可引。
- 推估：查詢字不在那 29,165 個字裡就沒有向量。SKILL.md:17 要求「2–5 word action-oriented English query」，所以中文任務要由 agent 先轉成英文短語。字表有沒有中文字沒有查。
- 回報預設開。`modern-web.mjs:757-759` 送 `search_result: { query, search_items }`，項目是 guide_id 與相似度；retrieve 送 guide_id（:779）；每筆帶作業系統、版本、agent 名稱。`modern-web.mjs:640` 另起一個脫離的 node 程序跑 `watchdog/main.js`，POST 到 `https://play.googleapis.com/log?format=json_proto`（`watchdog/main.js:13`）。關法是環境變數 `DISABLE_TELEMETRY=1`（`modern-web.mjs:712`、README.md:647、:650）。README 說不收使用者原話，收的是 agent 產生的查詢字。
- 離線與 Windows：搜尋與取回都不連網；第一次 `npx` 抓套件要連網（SKILL.md:68），之後可 `npx --offline`（README.md:489）。零相依、沒有 postinstall、沒有原生元件；SKILL.md:67 寫 Windows 用 `npx.cmd`。要 Node 22 以上（README.md:19、`modern-web.mjs:115`）。壓縮包 8.97 MB，解開 16.9 MB。
- 沒量的：延遲。推估每次呼叫重讀約 8 MB 並重建 BM25，且多起一個 node 程序。

所以使用者說的「透過向量搜尋決定載入什麼」在實質上是對的，要補的細節是：混合、查表式、全本機。

### 二、2b4aa13 到 9eb7c28 變了什麼（子題 2）

- 只有 1 個提交：「Release v1.0.3」，2026-11-30，42 個檔，沒有刪檔。
- 新增 3 篇，都在 `guides/performance/`（custom-ml-model-inference、data-parallel-computation、large-scene-rendering），不是設計題材（從檔名與 README 說明推估，內文沒開）。
- 改了 26 篇指引。讀過 patch 的有：`ui-components/dialog.md` 把「focused elements are completely obscured」改成「are not completely obscured」（WCAG 2.4.11，這是更正一個寫反的句子）；`ui-behaviors/scroll-target-on-load.md` 新增無障礙一節與 focusgroup 的退路；`ui-behaviors/sortable-table.md` 加 `aria-description="Sortable"`；dialog.md 與 menu.md 加一段 popover polyfill 的注意事項，另外 17 篇有同樣 +9 行，reader 推估是同一段。
- SKILL.md 的變化最要緊。我自己在兩個 sha 各抓一次核對：2b4aa13 的 SKILL.md:48 是「### Step 4. Disclose Skill Usage」，:50 要求回覆結尾加一節 `### Modern Web Guidance`；9eb7c28 這一步整個刪掉，只剩 :46 的一行 Attribution（在總結裡帶一句提到 Modern Web Guidance，不要標題、不要頁尾）。`search` 與 `retrieve` 的指令形狀沒變，只換了 `--skill-version` 的戳記。
- 指引總數：`guides/` 下 214 個 .md（包裡我自己數也是 214，共約 2.5 MB）。11-13 判決寫約 220 篇、11-25 寫約 250 篇，都偏高。
- 被改的目錄裡沒有 `accessibility/`，所以 11-25 借的三條事實的來源檔（accessibility.md:375-377）這次沒動（從各目錄的計數推估）。
- 設計相關的指引確實有一批：`visual-design/` 20 篇、`ui-components/` 25、`ui-behaviors/` 41、`forms/` 19、`ui-atoms/` 14、`css/` 18、`accessibility/` 4。但除了 dialog.md 之外都只從檔名判斷。dialog.md 開過：239 行、13,252 bytes、沒有 front-matter，內容是「用原生 `<dialog>`」「不要 role="dialog"」「Baseline 日期與退路」這種實作層的東西，沒有層級、間距、構圖。

### 三、fankeel 的 design 站現在怎麼決定載入（子題 3）

已經是依任務挑，不是每次全載。

- F:/ymlab/fankeel-dist/skills/fankeel-design/mockup.md:72-76：session 寫 mockup 提示前先跑 `scripts/design-traits.js`，旗標是 `--surface`、`--motion`、`--saas`、`--nature`、`--phone`、`--scene`，把印出的每個模組路徑貼進提示。
- F:/ymlab/fankeel-dist/lib/designtraits.js:11：`ALWAYS = ['universal', 'a11y', 'data-extremes']`。:81-95 依 surface、users.md 的 `nature:` 與 `kind:`、旗標加上 operate、landing、screen-jobs、mobile-web、saas、app、motion。:97-99 依流程表的 scenes 欄加場景卡。
- 觸發來源是專案的 users.md 與 session 設的旗標，不是任務文字。唯一讀字面的是 `SCENE_WORDS`（:21-26：刪除、付款、搜尋、上傳），用來填流程表的 scenes 欄。
- F:/ymlab/fankeel-dist/agents/fankeel-mockup.md:53-65：agent 每次讀 design-guide.md，再讀提示點名的每個模組（只讀 `## Draw`），再載入點名的技能。:67-75 型錄只按 kind 印，不整份讀。:209-224 每個點名的模組配一位 reviewer，再加一位 render reviewer。
- 草圖讀更小的一份固定清單（direction.md:178-196）。
- 大小：10 個模組共 712 行、75,605 bytes。最大的是 saas.md，230 行、23,595 bytes。永遠載入的三個合計約 15 KB。場景卡 4 張，各 31–34 行。
- `design.skill` 是 `lib/profile.js:49` 列死的六個名字，這個專案沒設（profile show 只有 `design.mockup=opus`）。
- design 站已有的對外查詢是「畫方向草圖前查三個同類產品」（direction.md:88），那是 11-25 判決落地的。四個檔裡沒有 Baseline、MDN 或 modern-web-guidance。

有沒有載入問題，分四類看證據：

- 規則存在但沒載到：有三處，都不是搜尋能修的。草圖明文不讀 data-extremes（2026-11-28-template-first-design.md:152），「一頁太多、要捲」反覆出現 7 次，那份判決已在處理。場景字沒有卡時什麼都不載，腳本也不印任何一行（designtraits.js:96 的註解「A word with no card yet loads nothing」；`scripts/design-traits.js:32` 只印回傳的項目）；14 個實際場景字只有 destructive、edit-save、search-filter、wait-feedback 四張卡。表單、資料表格、登入、設定與帳單四節只在 saas.md，非 SaaS 專案讀不到（TODO design-25）；反過來 SaaS 專案每張 mockup 都整份載入 230 行。
- 規則不存在（新的網頁能力）：只有缺口，沒有缺陷。十個模組裡搜不到 popover API、anchor positioning、container queries、view transition（2026-11-25-design-skill-next-and-task-cards.md:155）。專案的元件卡只有 5 張（button、modal、switch、tab-bar、text-field），modal.md:15 只講 modal 與 popover 何時用，沒有原生 `<dialog>`。但沒有任何一筆紀錄把缺陷追到這裡；11-12 之後畫面精緻度與無障礙的抱怨是 0（同檔 :78）。
- 成本：mockup agent 佔 design 帳單 73%（$202.28／$277.87，2026-11-11-design-stage-agent-redesign.md:67），每次微調重開一個 opus 從零讀起（:184）。規則模組佔多少沒有人量過。
- 重畫：原因是使用者微調與流程（同檔 :110、:78），不是規則沒載到。

結論：向量或索引這一層是「找問題的解法」；「依任務載入」這個原則本身是對的，而且 fankeel 在 11-26 已經選了自己的版本（design-21 內文：10 個模組外加場景軸、14 張卡，由流程表 scenes 欄觸發）。那個版本卡在沒試跑：design-32「場景卡試跑」寫著 `timing: after: design-24`，我查了 design-24 是 `state: done`，所以它其實可以開工，只是狀態還標 blocked。

### 四、QMD 判決管到哪（子題 4）

- 2026-11-26-qmd-local-search.md:92 的 pick 是「向量、重排序、MCP、plugin、常駐服務都不要，`missed:` 記滿 8 筆再重判」。它排除向量靠的是計數與量測，不是說永遠不要（:100-101 留了翻案條件）。
- 套不到 MWG 做法上的理由：約 2 GB 的模型下載（:180）、Windows 與 Smart App Control（:96）、MCP 與常駐服務（:226、:229）。MWG 的做法零相依、純 JS、8 MB 查表、無常駐，這些成本它都沒有。
- 套得上的理由：需求量撐不起（:94）、字面掃描就夠快、零相依原則（:97）、「reader 本來就比小模型會判斷相關性」（:223）。對 10 個規則檔加幾張卡，這些都成立，而且更強。
- 兩件事的差別：搜判決是開放字彙，寫的人各有叫法，所以會有「換句話說而漏找」。載入指引可以用封閉字彙，因為字彙和卡片都是 fankeel 自己訂的（designtraits.js:17 的 SCENES，未知的字直接報錯，:29-31）。封閉字彙下的漏不是「搜不到」，而是「字有了卡還沒寫」或「字填錯」，這要靠紀錄發現，不是靠搜尋。
- `missed:` 現在 4 筆（pane-build-progress 2、inject-regression-eval 1、neighbour-task-slow 1），未到 8。這個計數是判決查找用的，和設計規則載入是兩回事，不要混用。

### 五、11-13 的「排計畫時代查」（子題 5）

- 從沒做過（2026-11-25-astryx-mwg-dts-architecture-diagrams.md:181；reader 在 lib、skills、agents、scripts 也搜不到這個名字），沒有對應的 TODO。
- 當時與 11-25 擋它的理由要更正兩條。「強制每次回覆加一節」已不存在（上面第二節）。「CLI 要連網」只對第一次抓套件成立，搜尋與取回都離線。
- 現在仍成立的理由：沒有一件缺陷是它能擋下的；planner 每個前端任務要多讀平均 12 KB 一篇的指引；回報預設開，要記得帶 `DISABLE_TELEMETRY=1`；`npx …@latest` 每次跑未釘版的外部程式；要 Node 22。
- planner 有 Bash（F:/ymlab/fankeel-dist/agents/fankeel-planner.md:4），技術上跑得了。但計畫裡沒有「每任務參考資料」的欄位，唯一現成的載體是 `**Components:**` 加上 `lib/plantasks.js:1112-1127` 的 `componentSpecs()`，它把 docs/90-agent/reference/components/<字>.md 的卡片內容印進 implementer 的 brief。這正是「依 id 取回一張短卡」，而且已經做好了。
- 所以決定是：逐任務的排計畫代查撤掉。MWG 的事實要進來時，走元件卡，在寫或改那張卡的當下查一次，卡上留指引路徑與 sha。這件事現在不做，等「would flip if」第一行的證據。
- 這是一個「留給外部工具」的判斷，照使用者的方向明講原因：214 篇由瀏覽器廠商持續重產的指引，fankeel 養不起也不該養；fankeel 該自己擁有的是「這個任務該拿哪張卡」這一段，而這段已經在自家程式裡。外部的只當查證來源，不裝進 plugin、不進 `design.skill`。

### 六、換成動詞，再借別的行業的做法

- 挑出這個畫面需要哪些規則：現在用專案類別、surface、旗標、場景字。MWG 用搜尋，是因為 214 篇沒辦法給每篇一個固定的字。
- 發現有規則沒被拿到：fankeel 現在沒有任何機制。MWG 用回報做這件事（查詢字、取回的 id、相似度）。
- 讓指引保持新：MWG 靠廠商重產加 `--skill-version` 戳記；fankeel 靠模組 front-matter 的 `last_verified` 與 `source_of_truth`（rules/a11y.md:3-4）。dialog.md 這次把一句寫反的話改回來，說明抄進來的句子會跟著上游一起錯，所以借事實一定要留來源與 sha。

三個借來的做法：

- 航空的分階段檢查表：檢查表按飛行階段取用，是一份短而封閉的清單，不是搜尋出來的，而且上機前先在模擬機試過。對應到 fankeel 就是場景卡（每張 `## Draw` 最多 12 行、`## Review` 最多 8 行）與「先試跑 4 張再決定寫不寫其餘 10 張」。
- 醫院的臨床決策支援：指引依診斷代碼觸發，醫院同時記錄每條提醒跳了幾次、被略過幾次，用來砍掉沒用的提醒。對應到 fankeel 就是記下每次載了哪些模組，之後才算得出哪個模組的審查項從沒抓到東西。
- 圖書館的缺書登記：讀者要而館裡沒有的書先記下來，累積的次數決定下一批買什麼。對應到 fankeel 就是「場景字被填了但沒有卡」要印出來並記下，次數決定下一張先寫哪個字。

收斂：前兩件加第三件合起來就是 pick 的 design 部分；MWG 內容用「有證據才收」當翻案條件。

### 七、具體動什麼、拿什麼、不拿什麼

要動的（都在 F:/ymlab/fankeel-dist）：

- `lib/designtraits.js:96-99` 與 `scripts/design-traits.js:32`：場景字沒有卡時也印一行（例如 why 寫 `--scene, no card`），不再靜靜略過。
- `skills/fankeel-design/mockup.md:72-76`：session 把腳本印出的模組名與沒卡的字抄成設計紀錄裡的一行 `loaded:`。放在 design.md 的哪一段由計畫決定，我沒有讀 design.md 的格式。
- TODO「場景卡試跑」（design-32）：改成可開工，試跑時用上面那一行算「scenes 填對率」與「哪個字最常沒卡」。
- TODO「saas.md 四節」（design-25），在試跑之後：`skills/fankeel-design/rules/saas.md` 的四節搬成 `skills/fankeel-design/scenes/form-entry.md`、`browse-data.md`、`auth.md`、`settings.md`。

不動的：`lib/profile.js:49`（`design.skill` 的名單不加 MWG）、`agents/fankeel-mockup.md`、`skills/fankeel-plan/SKILL.md`、`agents/fankeel-planner.md`。

從 MWG 拿的是三個做法，不是程式也不是內文：平時只放一小段說明、用短短幾個字取一張有上限的卡；記下取了什麼；借來的事實帶來源版本。

不拿的與原因：

- 向量索引與 BM25：語料 14 個檔，封閉字彙已能挑；沒有漏找的計數。
- 裝成 design 技能：SKILL.md:4 寫「MANDATORY: Execute FIRST for all HTML/CSS」，mockup agent 每張稿都會觸發；點名的技能在與 guide 不同意時會贏，會蓋過中文行高規則（2026-11-04-design-skills-survey.md:77）；每篇 12 KB 上下進到最貴的 agent；回報預設開。
- 指引內文：實作層，去處是元件卡；現在沒有缺陷證據。

### 八、與舊判決對帳

- 2026-11-04（design-skills-survey.md:73）：不裝第三方設計技能，成立。
- 2026-11-13（video-five-repos.md:80、:84）：「不抄進來」成立。「裝在旁邊、排計畫時代查」這一件撤掉，改成上面第五節的有門檻版本。它的翻案行 :87「不接受排計畫時連網與預設回報 → 拿掉第 4 件」等於現在發生的事。
- 2026-11-25（astryx-mwg…:80、:131）：「不裝、只借三條事實」成立，但 :131 的兩個理由（要連網、強制回覆段）要更正。另外 reader 回報：`skills/fankeel-design/architecture.md` 不在樹上，那三條事實也搜不到，推估那份判決的落地還沒做（沒查其他分支）。
- 2026-11-25（design-skill-next…:77、:78、:81）：「規則不是瓶頸、MWG 屬於 build」成立。它說的「另開一題蒸餾自己的查表給 build」，這次給了門檻（累計 3 件缺陷）與載體（元件卡）。它的 ②「先查三個同類產品」已落地（direction.md:88）；① 重畫次數上任務卡沒有確認。
- 2026-11-26（qmd-local-search.md:92）：成立，未觸發重判。

這份 brief 有 `related:` 行，所以不寫漏找行。附帶一提，reader 另外讀到兩份和「design 載入什麼」直接有關、但不在 `related:` 裡的判決：2026-11-26-designmotionhq-extract.md（場景軸的決定，從 design-21 內文引到）與 2026-11-28-template-first-design.md（草圖不讀 data-extremes）。

### 九、抽查

每位 reader 開一處，全部相符：

- npm 包：`gen/` 檔案大小、`modern-web.mjs:712` 的 `DISABLE_TELEMETRY`、:757 的 `search_result`、`watchdog/main.js:13` 的主機、`search.mjs` 的 fetch 次數 0。
- repo 文件：README.md:485、:647，SKILL.md:4、:17、:23、:46（在同版的 npm 包副本上核對）。
- compare：兩個 sha 的 SKILL.md 各抓一次，Step 4 確實刪了。
- 指引清單：dialog.md 239 行、13,252 bytes，guides 共 214 篇。
- researcher：開了它寫的 F:/ymlab/fankeel/.fankeel/build/ask/126-mwg-retrieval-loading/get-started-research.md，第 7 列的檔案大小與包裡的檔案對得上；它自己註明引文是摘要。
- design 流程：mockup.md:72-88。
- 規則模組：rules/a11y.md:7、:9。
- 選模組的程式：designtraits.js:11、:17、:81-99。
- 計畫站：fankeel-planner.md:4。
- 舊判決：11-13 的 :80-88、11-25 兩份的 :77-84 與 :131、:181、QMD 的 :92-101。
- TODO：design-21、design-25、design-32 的表頭；另查出 design-24 已 done。
- 載入證據：11-25 的 :155、11-11 的 :67、11-28 的 :152。
- `missed:` 計數我重跑一次，是 4。

兩位讀倉庫的 reader 回報這台機器沒有 `gh`，改用 curl 讀，內容不受影響。

### 十、沒查到或只是推估的

- 搜尋的延遲與實際送出的封包：沒有執行，沒有數字。
- 向量由哪個模型產生：只有部落格摘要的說法。
- 中文查詢的表現：從字表大小與「English query」的要求推估。
- 設計相關指引的內文層級：只開了 dialog.md 一篇，其餘從檔名推。`visual-design/` 那 20 篇有沒有構圖層的內容，沒有讀。
- 規則模組佔 mockup agent 多少 token：沒有人量過。
- `legacy-scan`（MWG 附的舊寫法掃描器，5.1 MB）可能是取得「有沒有舊寫法缺陷」證據的便宜辦法，但 reader 只 grep 過它，沒讀也沒跑，所以沒有寫進建議。

已寫進任務的 context.md 兩條：MWG 搜尋的性質（README.md:485），與「場景字沒卡就不載」（designtraits.js:96）。
