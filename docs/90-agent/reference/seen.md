---
status: generated
source_of_truth: generated-by scripts/seen.js
---

# 看過的外部來源

程式生成，不要手改：跑 `node scripts/seen.js gen` 重生。資料來自判決 frontmatter 的 `sources:` 行與 `.fankeel/seen.json`。

## GitHub 專案

| 來源 | 第一次看 | 最近一次看 | 看到哪版 | 結論一句 | 備註 | 紀錄 |
|---|---|---|---|---|---|---|
| [GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance) | 2026-11-13 | 2026-11-13 | 4dd9683 | D（混合）— `GoogleChrome/modern-web-guidance` 當「裝在旁邊」的外部知識庫，不抄進來；`openai/codex-security`、`shadcn/improve`、`meta/astryx` 各借具名的小招，不採用成品；`TheAlgorithms/Java` 不理。建議順序：… |  | [2026-11-13](../judgements/2026-11-13-video-five-repos.md) |
| [h4ckf0r0day/obscura](https://github.com/h4ckf0r0day/obscura) | 2026-11-13 | 2026-11-13 |  | 不換工具：Playwright＋Chromium 照用（E 為底，加 C、D 裡有實測支持的部分）；依序 ①現在就把 fankeel 全套件並行上限設 16，多組 agent 測 Trovara 時排隊 ②fankeel patch：套件減半改看全機、大核心機器給預設上限 ③fankeel minor：全機名額，re… |  | [2026-11-13](../judgements/2026-11-13-playwright-alternatives.md) |
| [meta/astryx](https://github.com/meta/astryx) | 2026-11-13 | 2026-11-13 | 55e6666 | D（混合）— `GoogleChrome/modern-web-guidance` 當「裝在旁邊」的外部知識庫，不抄進來；`openai/codex-security`、`shadcn/improve`、`meta/astryx` 各借具名的小招，不採用成品；`TheAlgorithms/Java` 不理。建議順序：… |  | [2026-11-13](../judgements/2026-11-13-video-five-repos.md) |
| [openai/codex-security](https://github.com/openai/codex-security) | 2026-11-13 | 2026-11-13 | f26b669 | D（混合）— `GoogleChrome/modern-web-guidance` 當「裝在旁邊」的外部知識庫，不抄進來；`openai/codex-security`、`shadcn/improve`、`meta/astryx` 各借具名的小招，不採用成品；`TheAlgorithms/Java` 不理。建議順序：… |  | [2026-11-13](../judgements/2026-11-13-video-five-repos.md) |
| [shadcn/improve](https://github.com/shadcn/improve) | 2026-11-13 | 2026-11-13 | cac56e1 | D（混合）— `GoogleChrome/modern-web-guidance` 當「裝在旁邊」的外部知識庫，不抄進來；`openai/codex-security`、`shadcn/improve`、`meta/astryx` 各借具名的小招，不採用成品；`TheAlgorithms/Java` 不理。建議順序：… |  | [2026-11-13](../judgements/2026-11-13-video-five-repos.md) |
| [TheAlgorithms/Java](https://github.com/TheAlgorithms/Java) | 2026-11-13 | 2026-11-13 |  | D（混合）— `GoogleChrome/modern-web-guidance` 當「裝在旁邊」的外部知識庫，不抄進來；`openai/codex-security`、`shadcn/improve`、`meta/astryx` 各借具名的小招，不採用成品；`TheAlgorithms/Java` 不理。建議順序：… |  | [2026-11-13](../judgements/2026-11-13-video-five-repos.md) |
| [anthropics/skills](https://github.com/anthropics/skills) | 2026-11-10 | 2026-11-10 | 2c5958ec | B — 借四件做法、不搬程式：(1) 替只靠 description 的 skill 出「該叫／近似但不該叫」題組，先做 fankeel-explain；(2) 頁面寫完派冷讀者測；(3) eval 案加陰性對照；(4) 改 description 的守則。C 不做，其餘已有。 |  | [2026-11-10](../judgements/2026-11-10-anthropics-skills-borrow.md) |
| [Goblinmine/homelab-diagram](https://github.com/Goblinmine/homelab-diagram) | 2026-11-10 | 2026-11-10 |  | B — 做得到，差的是收邊不是功能。不動排版與繞線、不引 icon 集、不抄它的手擺法；在渲染層依序補四項：(1) 標題換行不再變副標＋深色底副標對比 (2) 連線圓角＋主流程加粗 (3) 具名主題 token＋暗色 (4) 框依深度／類別上淡色。第一步改 lib/diagram/wrap.js 第59-72行（wr… |  | [2026-11-10](../judgements/2026-11-10-homelab-diagram-polish.md) |
| [AIScientists-Dev/academic-humanizer](https://github.com/AIScientists-Dev/academic-humanizer) | 2026-11-08 | 2026-11-08 |  | B — 只借兩條（刪「值得注意的是／Notably」類開頭套語；一句最多一個破折號，成對插入另起一句），以文字併進既有 `writer` 風格與 `agents/fankeel-writer.md`，不開新 `prose.style`、不加程式檢查。 |  | [2026-11-08](../judgements/2026-11-08-academic-humanizer-writer.md) |
| [deepseek-ai/dsh-superagent-prototype](https://github.com/deepseek-ai/dsh-superagent-prototype) | 2026-11-08 | 2026-11-08 | 8c32a9dc | A — 不同產品，沒有新東西可借：dsh-superagent 每一條可轉移的做法 fankeel 都已有實質對應（見 Summary 比較表）；唯一兩邊共有的一句「外部文字是資料不是授權」fankeel 已在 skills/fankeel/SKILL.md 第106-112行，而 PACE 判決（11-03，pic… |  | [2026-11-08](../judgements/2026-11-08-dsh-superagent-vs-fankeel.md) |
| [tester-army/e2e](https://github.com/tester-army/e2e) | 2026-11-08 | 2026-11-08 |  | B — 推薦、不依賴：fankeel 不裝、不接、不借成依賴，照舊；使用者自己若有「Node 網頁專案＋真實多步流程（登入→填表→看結果）＋能在 Linux/WSL 跑的 CI＋模型 key」的專案，就在那個專案裝 e2e，CI 開 `--strict-cache`；fankeel 本身只值得開一條 TODO（act… |  | [2026-11-08](../judgements/2026-11-08-tester-army-e2e.md) |
| [googleapis/mcp-toolbox](https://github.com/googleapis/mcp-toolbox) | 2026-11-02 | 2026-11-02 |  | 3 — Ignore. fankeel ships nothing and recommends nothing for MCP Toolbox; a project owner who wants it adds a per-project `.mcp.json` by hand, and option 1 bec… |  | [2026-11-02](../judgements/2026-11-02-mcp-toolbox-db.md) |
| [vercel-labs/agent-desktop](https://github.com/vercel-labs/agent-desktop) | 2026-11-01 | 2026-11-01 |  | A — 對 fankeel 沒用：不裝、不借、不開 TODO。它解的是「agent 要操作原生桌面程式（Word、檔案總管那類）」，fankeel 的介面全是終端、網頁與 markdown；使用者若另有要讓 Claude Code 操作的 Windows 桌面程式，才自己裝來當獨立工具（C），fankeel 不動。 |  | [2026-11-01](../judgements/2026-11-01-agent-desktop.md) |
| [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) | 2026-10-26 | 2026-10-26 |  | A — already covered, no change. (1) Compared before: yes in substance, no judgement file — `F:/ymlab/fankeel/tests/stages.test.js 第106-123行 records a line-by-l… |  | [2026-10-26](../judgements/2026-10-26-karpathy-skills.md) |
| [tt-a1i/archify](https://github.com/tt-a1i/archify) | 2026-10-26 | 2026-10-26 |  | B — keep Chartroom; borrow exactly one idea now, archify's agent-facing `validate --json` (stable rule codes + fix hints, run by the agent right after writing … |  | [2026-10-26](../judgements/2026-10-26-archify-vs-chartroom.md) |
| [ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd) | 2026-10-22 | 2026-10-22 |  | 混合 — 以「忽略」(選項 3) 為主，只從選項 1 借一條：「使用者要照著做的步驟用編號清單」，落在 skills/fankeel-explain/SKILL.md 第34-35行 的 Order 段；不安裝 (選項 2)。 |  | [2026-10-22](../judgements/2026-10-22-i-have-adhd-explain.md) |
| [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | 2026-10-22 | 2026-10-22 |  | 選項 1 + 3 混合 — 借兩項具名機制（review findings 編號 S；uninstall 腳本＋測試 S/M），另兩項列為條件式參考（SessionStart 符號地圖 M；agentic 配對基準的設計 L，只參考不搬碼）；09-24 婉拒的六項一條都不翻案。 |  | [2026-10-22](../judgements/2026-10-22-ponytail-5-diff.md) |
| [Egonex-AI/Understand-Anything](https://github.com/Egonex-AI/Understand-Anything) | 2026-10-22 | 2026-10-22 |  | 選項 1＋2 混合 — 裝起來做一次「有上限、可逆、釘在已審 commit b8c807c」的試驗（user scope；絕不用 `--auto-update`；不跑 `npx` 釋出 tarball），以下文 T1–T8 判準決定保留或移除；不論結果，把 `--affected` 與「閱讀順序」兩個機制借進 sur… |  | [2026-10-22](../judgements/2026-10-22-understand-anything.md) |
| [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) | 2026-10-22 | 2026-10-22 |  | Mix — Option 1 as a bounded zero-LLM trial (CLI only: `uv tool install graphifyy`, run headless with `GRAPHIFY_BACKEND=none` on F:\ymlab\fankeel; no `graphify … |  | [2026-10-22](../judgements/2026-10-22-graphify-knowledge-graph.md) |
| [cursor/plugins](https://github.com/cursor/plugins) | 2026-10-18 | 2026-10-18 |  |  |  | [2026-10-18](../judgements/2026-10-18-cursor-plugins-pstack.md) |
| [TencentCloud/TencentDB-Agent-Memory](https://github.com/TencentCloud/TencentDB-Agent-Memory) | 2026-10-18 | 2026-10-18 |  | 2 — Borrow ideas（MEMORY.md 仍是唯一記憶庫，借四個規則落到 slimmer / memory-check / land）；不採用 1；只有在「已自架 API-key 上游且需要跨 agent 團隊共享記憶」時才重估 1。 |  | [2026-10-18](../judgements/2026-10-18-tencentdb-agent-memory.md) |
| [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | 2026-09-24 | 2026-09-24 |  |  |  | [2026-09-24](../../03-decisions/2026-09-24-skill-repos.md) |
| [mattpocock/skills](https://github.com/mattpocock/skills) | 2026-09-24 | 2026-09-24 |  |  |  | [2026-09-24](../../03-decisions/2026-09-24-skill-repos.md) |

## 影片

| 來源 | 第一次看 | 最近一次看 | 看到哪版 | 結論一句 | 備註 | 紀錄 |
|---|---|---|---|---|---|---|
| [youtube.com/watch?v=ZZ19zhYnDKY](https://youtube.com/watch?v=ZZ19zhYnDKY) | 2026-11-13 | 2026-11-13 |  | 先做「reader 回報的引用由程式逐字核對」——把 `lib/refs.js` 既有的 path:line＋引句比對接到 reader 回報上，並讓每條引用帶讀檔當下的 commit；另兩個缺口（land 步驟紀錄、判決修正記號）開待辦排後。 | 只讀了使用者貼的第三方摘要，沒看原片（AI Engineer Code Summit 2026 直播） | [2026-11-13](../judgements/2026-11-13-ai-engineer-summit-2026.md) |
| [tiktok.com/@janm_ux/video/7702490324710542614](https://tiktok.com/@janm_ux/video/7702490324710542614) | 2026-11-08 | 2026-11-10 |  | D（混用制）— 專案性質在使用者地圖 `users.md` 宣告一次（`nature:` 取 tool／saas／app／landing，可多個），由 `lib/designtraits.js` 讀；載入＝通用底線（新 `universal.md`，一律載）＋ surface 檔（operate→`operate.m… | 抓取 2026-11-08；一支影片，介紹三個 Claude 設計 skill；短網址 vt.tiktok.com/ZSpN3Uqeb | [2026-11-10](../judgements/2026-11-10-tiktok-ux-by-project-type.md)、[2026-11-08](../judgements/2026-11-08-janm-ux-design-skills.md) |
| 講座 A〈AI 辅助软体工程与系统架构开发经验分享〉（2026-11-09） | 2026-11-10 | 2026-11-10 |  | A（收窄版）——只借「封存前把這次變動的承諾併回現行文件」這一個動作：`scripts/archive.js` 封存 design 頁之前，每條編號承諾都要指到一份現行頁、一個具名測試，或寫明放棄，否則不封存；動手前先量 20 份封存 design，缺口不到一成就不做。成功準則（可以失敗）：一份缺指標的 design… |  | [2026-11-10](../judgements/2026-11-10-sdlc-lectures-vs-fankeel.md) |
| 講座 B〈AI輔助軟體開發生命週期與架構設計教學〉（2026-11-09） | 2026-11-10 | 2026-11-10 |  | A（收窄版）——只借「封存前把這次變動的承諾併回現行文件」這一個動作：`scripts/archive.js` 封存 design 頁之前，每條編號承諾都要指到一份現行頁、一個具名測試，或寫明放棄，否則不封存；動手前先量 20 份封存 design，缺口不到一成就不做。成功準則（可以失敗）：一份缺指標的 design… |  | [2026-11-10](../judgements/2026-11-10-sdlc-lectures-vs-fankeel.md) |
| YouTube 整理〈想把 AI 用得好，你得再瘋一點〉 | 2026-11-08 | 2026-11-08 |  | A — 在 survey「確認一行 ask」那一步多問一層「然後呢」：步驟式的 ask（修這個 crash、加一個欄位）先改寫成它服務的結果（這類 crash 不再出現），寫進 survey.md 的 `class:` 理由並 `context.js add` 帶進 design，當 design 成功準則表的第一列… |  | [2026-11-08](../judgements/2026-11-08-ambition-articles-borrow.md) |
| pstack 介紹影片（使用者貼的中文摘要） | 2026-11-02 | 2026-11-02 |  | A — add a `## Blast radius` lens: `lib/lenses.js` counts, for each file the range changes, how many other files require/import it (git grep) and, over a profil… |  | [2026-11-02](../judgements/2026-11-02-pstack-video-summary.md) |

## 帳號、頻道與清單

| 來源 | 第一次看 | 最近一次看 | 涵蓋到 | 結論一句 | 備註 | 紀錄 |
|---|---|---|---|---|---|---|
| [tiktok.com/@ux_dose](https://tiktok.com/@ux_dose) | 2026-11-09 | 2026-11-10 | 2026-11-09 | D（混用制）— 專案性質在使用者地圖 `users.md` 宣告一次（`nature:` 取 tool／saas／app／landing，可多個），由 `lib/designtraits.js` 讀；載入＝通用底線（新 `universal.md`，一律載）＋ surface 檔（operate→`operate.m… | 抓取 2026-11-09；全部 100 篇公開輪播，讀輪播圖；帳號多為轉貼別人的內容；語料在 .fankeel/build/ask/，貼文清單在 .playwright-mcp/ux_dose-corpus.json | [2026-11-10](../judgements/2026-11-10-tiktok-ux-by-project-type.md)、[2026-11-09](../judgements/2026-11-09-ux-dose-extract.md) |
| [tiktok.com/@ux_snacks](https://tiktok.com/@ux_snacks) | 2026-11-08 | 2026-11-10 | 2026-10-26 | D（混用制）— 專案性質在使用者地圖 `users.md` 宣告一次（`nature:` 取 tool／saas／app／landing，可多個），由 `lib/designtraits.js` 讀；載入＝通用底線（新 `universal.md`，一律載）＋ surface 檔（operate→`operate.m… | 抓取 2026-11-04 至 11-08；184 篇讀 183 篇，最早 2026-05-03；讀輪播圖，整理出 368 條規則；成品 docs/90-agent/reference/ui-guide.md；語料在 .fankeel/tmp/ux_snacks/ | [2026-11-10](../judgements/2026-11-10-tiktok-ux-by-project-type.md)、[2026-11-09](../judgements/2026-11-09-ux-snacks-design-capability.md)、[2026-11-08](../judgements/2026-11-08-ux-snacks-deep-extract.md) |
| [tiktok.com/@uxerflow](https://tiktok.com/@uxerflow) | 2026-11-08 | 2026-11-10 | 2026-11-09 | D（混用制）— 專案性質在使用者地圖 `users.md` 宣告一次（`nature:` 取 tool／saas／app／landing，可多個），由 `lib/designtraits.js` 讀；載入＝通用底線（新 `universal.md`，一律載）＋ surface 檔（operate→`operate.m… | 抓取 2026-11-08 至 11-09；帳號標示 353、抓到 327（清單到底，26 篇沒露出）；只讀貼文說明文字；語料在 .fankeel/build/ask/ | [2026-11-10](../judgements/2026-11-10-tiktok-ux-by-project-type.md)、[2026-11-09](../judgements/2026-11-09-uxerflow-frontend.md)、[2026-11-08](../judgements/2026-11-08-uxerflow-ux.md) |

## 文章與網頁

| 來源 | 第一次看 | 最近一次看 | 看到哪版 | 結論一句 | 備註 | 紀錄 |
|---|---|---|---|---|---|---|
| Felix Rieseberg, How to be more ambitious: A tutorial for humans with models（2026-10-13） | 2026-11-08 | 2026-11-08 |  | A — 在 survey「確認一行 ask」那一步多問一層「然後呢」：步驟式的 ask（修這個 crash、加一個欄位）先改寫成它服務的結果（這類 crash 不再出現），寫進 survey.md 的 `class:` 理由並 `context.js add` 帶進 design，當 design 成功準則表的第一列… |  | [2026-11-08](../judgements/2026-11-08-ambition-articles-borrow.md) |
| Sam Altman, How To Be Successful | 2026-11-08 | 2026-11-08 |  | A — 在 survey「確認一行 ask」那一步多問一層「然後呢」：步驟式的 ask（修這個 crash、加一個欄位）先改寫成它服務的結果（這類 crash 不再出現），寫進 survey.md 的 `class:` 理由並 `context.js add` 帶進 design，當 design 成功準則表的第一列… |  | [2026-11-08](../judgements/2026-11-08-ambition-articles-borrow.md) |
| [zed.dev/blog/delta-public-beta](https://zed.dev/blog/delta-public-beta) | 2026-11-08 | 2026-11-08 |  | B — 只借兩件有自家證據的小東西，其餘已有或刻意不同：(1) `scripts/commit.js` 的一般 commit 補上 `land.js` 已有的 `Fankeel-Task:` trailer（Delta「agent 紀錄綁 commit」的無伺服器版，第一個具體修改）；(2) TODO：verify … |  | [2026-11-08](../judgements/2026-11-08-zed-delta-vs-fankeel.md) |
| [claude.com/pricing](https://claude.com/pricing) | 2026-11-03 | 2026-11-03 |  | B |  | [2026-11-03](../judgements/2026-11-03-station-prices.md) |
| [platform.claude.com/docs/en/about-claude/pricing](https://platform.claude.com/docs/en/about-claude/pricing) | 2026-11-03 | 2026-11-03 |  | B |  | [2026-11-03](../judgements/2026-11-03-station-prices.md) |
| [x.com/karpathy/status/2015883857489522876](https://x.com/karpathy/status/2015883857489522876) | 2026-10-26 | 2026-10-26 |  | A — already covered, no change. (1) Compared before: yes in substance, no judgement file — `F:/ymlab/fankeel/tests/stages.test.js 第106-123行 records a line-by-l… |  | [2026-10-26](../judgements/2026-10-26-karpathy-skills.md) |
| Andrej Karpathy 的輸出格式階梯貼文（使用者貼上） | 2026-10-19 | 2026-10-19 |  | A — nothing new to build. The same Karpathy ladder was adopted on 2026-10-05 (TODO explain-1, done, sha ba05309c) in the shape the files already show; rungs 2 … |  | [2026-10-19](../judgements/2026-10-19-explain-output-formats.md) |
