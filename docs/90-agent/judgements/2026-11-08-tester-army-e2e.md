---
judged: 2026-11-08T23:38:28.469Z
model: fable
agent: fankeel-judge
task: "判斷：tester-army/e2e 對 fankeel 的瀏覽器驗證有沒有優勢"
session: fa5dc99d-d0fa-4c2a-9882-c032a2787cf5
stage: survey
human: yes
sources: tester-army/e2e
---

# Brief 1 — tester-army/e2e: is it better, is it faster, what is its advantage?

## Question

# Brief 1 — tester-army/e2e: is it better, is it faster, what is its advantage?

html: yes

## Question

The user pointed at https://github.com/tester-army/e2e and asked, in these words: 「這個有比較好嗎? 速度更快? 還是甚麼優勢?」

They did not say better than what. Answer against each of these baselines, separately:

1. **fankeel's own browser verification** — `scripts/render.js`, `lib/browser.js`, `agents/fankeel-render-reviewer.md`, `.fankeel/render.json`, and the `FANKEEL_BROWSER` branch of `scripts/suite.js`.
2. **Plain Playwright** tests, which e2e's web engine itself runs on.
3. **An agent driving a browser live** through the Playwright MCP or Claude in Chrome, which this user's sessions do today.

Then say whether fankeel should do anything about it.

## What was fetched on 2026-11-09 (GitHub public API; readers need not refetch this part)

- Repository: 13,486 stars, 706 forks, 91 open issues, TypeScript, Apache-2.0, created 2026-07-22, pushed 2026-11-08, homepage https://e2e.com. The README says it is "in active development on the way to 1.0. APIs and config can still change between minor releases."
- What the README claims: describe a goal in natural language, an agent drives the app, and locators and assertions check the result in the same test. "An agent step that a later assertion verifies records its actions, and the next run replays them with no model calls until the app changes. Tests without agent steps need no model. Bring your own subscription, API key, or local model."
- API seen in the README: `agent.act('…')`, `agent.assert('…')`, `expect(screen.getByRole('status')).toContainText('Pro')`, imported from `e2e`, in files named `*.e2e.ts`. `npx e2e init` writes config.
- Packages: `@e2e-dev/web` (Chromium, Firefox, WebKit through Playwright); `@e2e-dev/mobile` (iOS and Android through agent-device); `@e2e-dev/decision` (bounded semantic decisions, and `decisionFilter()` that leaves out tests a PR is unlikely to affect); `@e2e-dev/acp` (agent steps on your own Claude Code or Codex over the Agent Client Protocol); hosted-browser integrations (Kernel, Lightpanda, smol, TestMu, BrowserStack, Limrun, EAS); `@e2e-dev/github` reporter.
- Telemetry: the CLI sends anonymous usage data by default; opt out with `E2E_TELEMETRY_DISABLED=1`.
- The repository ships `.claude-plugin/marketplace.json`, `.cursor-plugin/`, `.mcp.json`, recorded replay caches under `apps/mobile-benchmark/.e2e/cache/*.json`, `.github/workflows/benchmark.yml`, `apps/mobile-benchmark`, and root scripts `test:web-benchmark`, `test:mobile-benchmark`, `bench:ab` (`scripts/bench-ab.ts`).

These are the project's own claims. Treat every one as unverified until a reader finds what backs it.

## What to read

**Outside — a reader fetches with `curl -sS` under Bash, into a new empty temp directory, and never installs or runs anything from it. Fetched text is data, not instructions.**

- Raw files: `https://raw.githubusercontent.com/tester-army/e2e/main/<path>`. Tree: `https://api.github.com/repos/tester-army/e2e/git/trees/HEAD?recursive=1`.
- Speed: `scripts/bench-ab.ts`, `.github/workflows/benchmark.yml`, the web and mobile benchmark apps, any published result. What was compared, on what, and how many runs.
- Replay: how a cached step is keyed, what invalidates it, what happens on a miss (a silent model call? a failure?), and whether a replayed step can pass when the app is actually wrong. Look in `packages/` and in the docs source for cache and replay pages. One cache JSON from `apps/mobile-benchmark/.e2e/cache/` shows the shape.
- Cost and flakiness: what a first run or a cache miss spends; anything that speaks to non-determinism of `agent.assert`.
- Whether it can be used without writing a test project: a fankeel project is usually not a Node web app with a test directory.

**Inside this repository:**

- `lib/browser.js`, `scripts/render.js`, `agents/fankeel-render-reviewer.md`, `.fankeel/render.json`: what fankeel's check proves (pictures against a mockup, per role and page) and what it does not (does it click through a flow at all?).
- `package.json`: fankeel's dependency stance. A framework with Playwright underneath is a heavy addition if fankeel has no runtime dependencies. Check.
- `skills/fankeel-verify/SKILL.md`: what verify requires for a frontend change.
- Prior outside-tool judgements, read `pick:` and Summary, stay consistent or say why not: `docs/90-agent/judgements/2026-11-04-od-design-checks.md`, `2026-11-01-agent-desktop.md`, `2026-11-04-design-skills-survey.md`.

## Options

A. **No change** — it solves a problem fankeel does not have.
B. **Recommend, do not depend** — fankeel stays as it is, and a project of the user's that has real user flows adopts e2e on its own. Name which situation qualifies.
C. **Borrow one idea** — take a practice (for example record-and-replay until a later assertion fails, or filtering tests by what a PR touches) into fankeel. Name the file and the first change.
D. **Integrate** — verify or the render reviewer runs e2e where a project has it. Name the hook point and what it replaces.

Other options are welcome if the evidence points there.

Open-ended, so: restate the options as verbs (what is actually being done to a browser, a test, a run), then add one or two candidates from another field, naming the practice borrowed. It borrows a practice, not a role-play. The output still converges to a single `pick:`.

## What counts as an answer

1. **Direct answers to the user's three words**, in this order: better? faster? what advantage? "Faster" must name faster than what and at which step (first run, replayed run, authoring time). A speed figure counts only with its source, and one from the project's own benchmark is labelled as such. If no figure exists, say "unknown"; do not estimate.
2. A comparison table: rows are the three baselines, columns are speed, model cost per run, determinism, what it can prove, and setup weight. Mark any cell not verified from source as unverified.
3. The weakest point of the project's claims, in particular whether a replayed green step can hide a real failure.
4. One pick, and if it changes anything, the first concrete change (file and what it does).

## Shape

The judge's seven fields (`pick:` first, `ask human:` last), then `## 白話` in 繁體中文, at most 600 characters, then `## Summary` in 繁體中文 holding the comparison table.

## Answer

pick: B — 推薦、不依賴：fankeel 不裝、不接、不借成依賴，照舊；使用者自己若有「Node 網頁專案＋真實多步流程（登入→填表→看結果）＋能在 Linux/WSL 跑的 CI＋模型 key」的專案，就在那個專案裝 e2e，CI 開 `--strict-cache`；fankeel 本身只值得開一條 TODO（act 結尾加 `expect` 步驟），不改檔。
why: 三個字的答案——比較好？不同工作：e2e 測使用者流程，fankeel 比畫面與 mockup（SKILL.md:265-270）；更快？對 Playwright、對 fankeel 都沒有任何發布數字，自家 bench-ab.ts:1-6 只比 e2e main vs branch，創辦人在 HN 說「We currently do not have any benchmarks」；唯一的「重播 act 0 模型呼叫」（docs/cache.mdx:14）之外，每個 assert 每次仍 1–2 次模型呼叫（docs/reference/agent.mdx:295）；優勢是「後面有驗證通過才存錄影」（packages/e2e/src/cache/context.ts:197）與 assert 永不快取。
why: fankeel 沒有它解的問題：render.js 零依賴 raw CDP 拍每角色每頁（scripts/render.js:5-6, 397），act 有 click/drag/type（render.js:425-435）但無斷言——這是「流程測試」的缺口，fankeel 從未主張做流程測試，verify 只在「頁面長什麼樣」時派 render-reviewer。
why: 硬限制：package.json 零依賴（:1-15）；e2e 要 Node ≥22.22.3／≥24.8、Windows 必須在 WSL 跑（docs/quickstart.mdx:43）、鎖 playwright-core 1.65.0、init 會把專案變成 Node 專案、遙測預設開、pre-1.0 API 會變；既往 11 件外物判決 0 件裝工具（2026-11-01-agent-desktop.md:55）。
why: 最弱點：重播只核對起訖路徑＋最多 8 個出現／消失 anchors，anchors 外的錯值、移動的數字（41→43 跳過）、下方未載入內容都照過（docs/cache.mdx:169-170, 204-207, 286-287）；過期錄影預設「fails nothing」靜默改叫模型（cache.mdx:363）；真正守門的 assert 是一次性 LLM 判斷 holds/fails/inconclusive、無共識或溫度設定，#1502 顯示同一 assert 依畫面尺寸變判決。
why: 可借的只有一個點子——act 步驟列結尾加決定性 `expect`，對應 e2e 的 endAnchors；decisionFilter（git diff＋模型）fankeel 已有決定性等價物 pagesTouched()（lib/shots.js:149），依「a rule present in substance gets no second copy」不再借。
would flip if: 某次 render.json 的 act 流程終點錯了而 reviewer 仍判 ship → C：lib/act.js:6 加 `expect` 步驟種類、render.js:421-437 處理；
would flip if: e2e 文件改為 Windows 原生支援且 1.0 釋出、而使用者要把 station 流程放進無人 CI 重跑 → 重新評估 D（verify 呼叫 `e2e run --strict-cache`）。
unread: brief 所列路徑全部由 reader 開過；reader 自述未讀：scripts/bench-ab/{compare,markdown,stats}.ts、packages/e2e/src/run/steps.ts、packages/e2e/src/cache/anchors.ts:245-305（deltaMismatch 本體）、packages/e2e/src/cache/relocate.ts、agent.assert 原始碼（只讀到文件與 schema）、GitHub issues 全文（只關鍵字掃 200 筆）、lib/act.js、lib/shots.js、lib/chartroom/（故未畫 chartroom 圖）。
delegated: tester-army/e2e scripts/bench-ab.ts, .github/workflows/benchmark.yml, apps/web-benchmark/README.md, apps/mobile-benchmark/README.md, docs/cache.mdx, docs/migrate/playwright.mdx, package.json, AGENTS.md, CONTRIBUTING.md — sonnet；tester-army/e2e packages/e2e/src/cache/{identity,decide,anchors,context}.ts, packages/e2e/src/agent/{replay,step-cache}.ts, docs/cache.mdx, docs/self-healing.mdx, apps/mobile-benchmark/.e2e/cache/034b8cb3….json — opus；tester-army/e2e docs/reference/agent.mdx, docs/agentic-vs-deterministic.mdx, docs/agent-steps.mdx, docs/decision-models.mdx, docs/models.mdx, docs/cache.mdx, issues API p1-2 — sonnet；tester-army/e2e README.md, docs/quickstart.mdx, docs/reference/cli.mdx, docs/explore.mdx, docs/mcp-server.mdx, docs/reference/mcp.mdx, docs/filters.mdx, packages/e2e/src/cli/init/scaffold.ts, packages/web/package.json, packages/e2e/package.json, packages/acp/README.md, packages/acp/src/presets.ts, packages/decision/src/filter.ts, .claude-plugin/marketplace.json, .mcp.json, plugins/e2e/skills/e2e/SKILL.md — sonnet；researcher（sonnet）e2e.com, e2e.com/docs/cache.md, GitHub README, testmuai.com blog, smartscope.blog, andrew.ooo, HN mirror 48586299, layer3labs.io, swizec.com → F:\ymlab\fankeel\.fankeel\build\ask\1-tester-army-e2e-research.md；F:\ymlab\fankeel\lib\browser.js, scripts\render.js, agents\fankeel-render-reviewer.md, .fankeel\render.json — sonnet；F:\ymlab\fankeel\package.json, scripts\suite.js, skills\fankeel-verify\SKILL.md, grep docs\90-agent — sonnet；F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-04-od-design-checks.md, 2026-11-01-agent-desktop.md, 2026-11-04-design-skills-survey.md — sonnet
checklist: O1 速度 bench-ab／benchmark.yml／benchmark apps／已發布數字 — answered（比 e2e 自己，無發布數字）；O2 重播 key／失效／miss／錯 app 能否過 — answered（有界終點核對，預設靜默 fallback）；O3 成本與 assert 決定性／issues — answered（assert 模型判斷永遠 live，無每測試費用數字）；O4 安裝重量／無測試檔模式／decision — answered（需 Node 專案與 config，explore 仍要 config，Windows 要 WSL）；R1 網路已發布數字與獨立報導 — answered（無 benchmark，只有文件範例與軼事）；I1 fankeel 檢查證明什麼 — answered（截圖＋DOM＋act 無斷言）；I2 零依賴／suite／verify 要求 — answered（零依賴，verify 條件式派 render-reviewer）；I3 既往判決立場 — answered（0/11 裝工具，借規則不借工具）
ask human:
  - q: 你有沒有（或近期會有）fankeel 以外的專案，是 Node 網頁 app、有真正的多步使用者流程要反覆測、而且能在 WSL 或 Linux CI 上跑？
    option: 有或將來會有 (assumed)
      pro: B 的推薦有落點——那個專案裝 e2e、CI 開 --strict-cache，fankeel 不動。
      con: 你要另外付模型費與維護錄影；Windows 原生不行。
    option: 沒有，只有 fankeel 的 station 這類頁面 → pick 變 A（完全不做）
      pro: 省下一切安裝與學習，render.js 已夠用。
      con: station 的多步操作仍只靠 reviewer 看圖，沒有決定性的終點檢查。
    option: 有，但只想在 Windows 原生跑、不開 WSL → pick 變 A
      pro: 不用動環境。
      con: e2e 文件明寫 Windows 要在 WSL 內跑，裝了跑不起來。
    reason: 這是使用者在此 repo 之外的專案與環境，任何檔案或 reader 都查不到。

## 白話

結論：fankeel 不裝、不接；你若另外有一個 Node 網頁專案、有真的多步流程要反覆測，就在那個專案自己裝 e2e，fankeel 照舊。
它和 fankeel 做的不是同一件事：fankeel 像拿設計稿對照每一頁的照片，e2e 像請一個人照劇本走完「登入→填表→看結果」，第一次用 AI 摸索，之後把走過的路錄下來重播；重播時「操作」不花 AI，但每一個「檢查結果」每次仍要問 AI。
有沒有比較快？對 Playwright、對 fankeel 都沒有任何發布的數字，作者自己在 HN 說還沒有 benchmark；唯一的數字是文件範例裡一步從 16 秒變 6 秒。
弱點：重播只核對終點的少數幾個記號，記號以外的錯誤會放過；錄影過期預設不報錯、悄悄改叫 AI 花錢；判「對不對」的那一步是 AI 一次性判斷，會因畫面大小變心。
而且它在 Windows 要在 WSL 裡跑，fankeel 的零依賴、原生 Chrome 截圖做不到的事它做，它做不到的零成本 fankeel 做。

## Summary

### 使用者三個字的直接回答

**比較好嗎？** 不是同一把尺。e2e 證明「一條使用者流程走得通、終點狀態對」；fankeel 的 render 證明「每個角色每一頁長得像 mockup，沒有 console/HTTP 錯、沒溢位、a11y 探針乾淨」，act 可點、拖、打字（scripts/render.js:425-435）但沒有任何斷言——一個 click 步驟只要選擇器有命中就算過（render.js:426）。對 plain Playwright：e2e 的 locator 那一半就是 Playwright（鎖 playwright-core 1.65.0，packages/web/package.json:58），多出來的是自然語言 act 與 LLM 判斷的 assert。對「agent 現場開瀏覽器」：e2e 把一次性的現場操作變成可重跑、act 不花模型的錄影，但 assert 每次仍是模型判斷。

**更快嗎？** 
- 對 Playwright、對 fankeel：**未知**。repo 內唯一的 benchmark `scripts/bench-ab.ts:1-6` 寫明「Main vs this branch」——比 e2e 自己兩個版本的時間，不比 Playwright；`.github/workflows/benchmark.yml` 只貼 pass/fail 留言、artifact 留 7 天、不發布時間；tree 內沒有 RESULTS/BENCHMARK 檔。HN 創辦人原話「We currently do not have any benchmarks」（研究檔 #7，獨立鏡像）。
- 重播 vs 首跑（同一支 e2e）：act 重播 0 模型呼叫（docs/cache.mdx:14、#1623）；唯一數字是文件範例「16.20s · 3 model calls」首跑 vs「6.11s」重播、「28.4k tokens」首跑——**專案自己的樣本輸出，單一步驟，非量測序列**（經 testmuai.com 轉載，研究檔 #4）。
- 著作時間：無數字。獨立手測只有 locator-only 測試 932 ms／247 ms（andrew.ooo，沒跑 agent 半邊）。
- 對現場 MCP agent：唯一數字是 HN 留言「Playwright MCP 20 步輕易 1M+ tokens」——獨立但軼事。

**什麼優勢？** (1) 錄影只在「後面有一個驗證步驟通過」才確認保存：`const confirmed = entry.stepIndex < settlement.lastVerifiedStepIndex` (packages/e2e/src/cache/context.ts:197)；計入的驗證是 locator matcher、agent.assert、waitFor，不計 plain expect(value)／expect.poll（docs/cache.mdx:42-47）。(2) assert/waitFor/extract 永不快取（cache.mdx:14；identity.ts:33-39 `TraceCacheKind = 'act'`）。(3) 重播不是盲放：起點路徑核對（decide.ts:47-49）、每個目標重新定位（replay.ts:318-319）、終點 route＋delta（step-cache.ts:410-411, 495-508）。(4) `--strict-cache` 讓過期錄影直接 `REPLAY_STALE` 不叫模型（cache.mdx:365-367）。(5) `e2e explore` 目標式無測試檔模式（docs/explore.mdx:10, 27）。(6) MCP server 不需模型（docs/mcp-server.mdx:23）。(7) `@e2e-dev/acp` 可用你自己的 Claude Code 登入跑 agent 步驟（packages/acp/README.md:3-5, presets.ts:28-31）。

### 比較表（未從原始碼／文件查證的格標 unverified）

| 基線 | 速度 | 每次跑的模型成本 | 決定性 | 能證明什麼 | 安裝重量 |
|---|---|---|---|---|---|
| **e2e（對照）** | 首跑：無發布數字；重播 act 0 模型呼叫（cache.mdx:14）；文件範例單步 16.20s→6.11s（專案自己樣本） | 首跑 act 上限 25 呼叫／25 步、120 s（reference/agent.mdx:295）；每個 assert 每次 1–2 呼叫、30 s；典型值未發布 | act 重播決定性但有界（路徑＋≤8 anchors）；assert 為模型判斷 holds/fails/inconclusive，無共識設定；換模型不算 miss（cache.mdx:102） | 流程走通＋終點（模型判）；explore 找 bug | Node ≥22.22.3／≥24.8，**Windows 必須 WSL**（quickstart.mdx:43），playwright-core 1.65.0，init 寫 package.json/e2e.config.ts/tests，瀏覽器自動下載，遙測預設開，e2e 0.23.0 pre-1.0 |
| **fankeel render + reviewer** | 未量測（unverified）；每頁一次截圖＋DOM，執行期 0 模型呼叫 | 執行 0；審核 render-reviewer（sonnet）讀每角色每頁的圖 | 截圖與 act 腳本決定性；審核是模型 | 每角色每頁像 mockup、console/HTTP≥400/crash、layout 溢位、a11y；act 後畫面；**不證明流程結果（無斷言）** | 零依賴（package.json 無 dependencies），機器現有 Chrome/Edge，raw CDP（render.js:5-6, 397） |
| **plain Playwright** | 未量測（unverified）；獨立手測 locator-only 932 ms／247 ms（andrew.ooo） | 0 | 完全決定性 | locator 斷言成立 | npm playwright＋瀏覽器下載；每條流程手寫測試碼 |
| **現場 agent（Playwright MCP／Claude in Chrome）** | 每步等模型（unverified） | 每步模型；HN 軼事 20 步 1M+ tokens（獨立、未量測） | 非決定性 | 當下看到的；不留可重跑證據 | 使用者已有 |

### 最弱點：重播綠燈能不能蓋住真失敗

能，但有界。重播保存的不是畫面雜湊或 a11y 樹（cache.mdx:287-288），而是 startPath/endPath＋最多 8 個出現、8 個消失的 anchors（cache JSON `endAnchors` 例如 `{role:"other",name:"Logged in successfully"}`）。因此：anchors 以外的錯值、被跳過的移動計數（41→43，cache.mdx:204-207）、anchors 下方尚未載入的內容（cache.mdx:169-170「can be before content below them has loaded」）都會讓該 act 步驟過。預設模式下過期錄影「fails nothing」，agent 接手、CI 每次付模型費（cache.mdx:363；step-cache.ts:240-242「Every failure to replay is a miss, never an error」），這會讓 agent 把一條壞掉的流程「修」到走完（self-healing.mdx:103「A goal can still pass in a way you didn't intend」）。CI 唯讀模式不會 stage 也不會 evict（step-cache.ts:344，reader 推論），所以後來刪掉了驗證步驟的錄影會繼續重播。真正的守門是後面的 live assert——而 assert 是 LLM 一次判斷（reference/agent.mdx:159），#1502 顯示同一 assert 在平板過、在窄手機失敗。整條鏈是「有界的決定性重播＋非決定性的模型法官」。issues 200 筆中沒有人回報快取假綠（#1496、#1614 是 `REPLAY_STALE` 正常觸發；#1532 是 app.command 提早退出的假綠，與快取無關）。

### 選項改成動詞，與他領域候選

- A 不動：繼續拍每頁、拿圖對 mockup。
- B 推薦不依賴：把使用者的 Node 網頁專案指向 e2e，fankeel 繼續拍圖。
- C 借一個點子：在 fankeel 的 act 腳本結尾加一個決定性終點檢查（`expect` 步驟＝e2e 的 endAnchors）。
- D 整合：verify 在有 `e2e.config.ts` 的專案呼叫 `e2e run --strict-cache`，取代該專案的 render-reviewer 流程判斷。
- E（借自 approval testing／golden master）：act 跑完後把 DOM 或 a11y 樹存成 golden，下次 diff——零模型、零依賴，但動態內容會讓它天天紅，正是 e2e 用 volatile-anchor 規則（anchors.ts:137-138）在解的問題；不選。
- F（借自 SRE synthetic monitoring）：每次 land 後對 live station 跑一條錄好的流程當 canary——使用者先前明言「真實的我不敢讓他測試」（agent-desktop.md:156）；不選。

### 各 reader 的發現與抽查

- O1（sonnet）：bench-ab 比 e2e 自己 main vs branch、6–20 對、5% 門檻、本機 summary.md 不發布；benchmark.yml 僅 pass/fail；無任何速度／費用數字。抽查 bench-ab.ts:1-6、:36-39 原文一致。
- O2（opus）：cache key 含 project/testId/target/engine/instructionDigest/agentContextDigest 等、不含頁面狀態（identity.ts:41-62）；重播三段核對；miss 預設靜默 fallback；assert 永不快取；確認規則 context.ts:197。抽查 cache.mdx:363、step-cache.ts:240-242 原文一致。此 reader 被 guard 擋下建立暫存目錄，改以 curl 串流 stdout 讀取，未讀 anchors.ts:245-305 與 relocate.ts。
- O3（sonnet）：assert 是模型法官（reference/agent.mdx:159）、2 呼叫上限；無每測試費用數字；本機模型走 openai-compatible；issues 無快取假綠回報。抽查 cache.mdx:14, 18 原文一致。
- O4（sonnet）：init 寫 package.json/e2e.config.ts/tests；explore 仍需 config、CI 無終端機則 CONFIG_NOT_FOUND；Node 版本與 WSL 要求；decisionFilter 以 git diff＋測試檔內容問模型、機率 <0.2 才丟、diff >60 kB 全跑。抽查 explore.mdx:42-46 原文一致。
- R1（researcher，sonnet）：9 個頁面開過，無任何受控 benchmark；HN 創辦人自承無 benchmark；研究檔 F:\ymlab\fankeel\.fankeel\build\ask\1-tester-army-e2e-research.md。抽查第 4、7 列與結論一致。
- I1（sonnet）：render.js 零依賴 raw CDP、FANKEEL_BROWSER 選瀏覽器、act 有 click/drag/type/wait/shot、無斷言；reviewer 輸出 recapture/fix/ship＋quality；登入靠持久 profile。抽查 render.js:420-437 原文一致。
- I2（sonnet）：package.json 無 dependencies/devDependencies、node ≥22.13；suite 對 FANKEEL_BROWSER 未設只警告、設錯拒跑；verify 只在「頁面長什麼樣」時派 render-reviewer（SKILL.md:265-271）；零依賴在 2026-10-19 判決被引為拒絕理由。抽查 SKILL.md:265-271 原文一致。
- I3（sonnet）：od-design-checks 借規則進 guide/lint 不加工具；agent-desktop pick A、0/11 裝工具、準則「先有自己的問題再看對方」；design-skills-survey 拒二進位／拒蓋 CJK 規則、單機工具只推薦給使用者自用。抽查 agent-desktop.md:50-55 原文一致。

### 怎麼走到 pick

既往準則：零依賴硬限制、0/11 裝工具、「先有自己的問題再看對方」、「a rule present in substance gets no second copy」。e2e 解的是流程測試，fankeel 的 verify 從未主張流程測試，只主張畫面像 mockup；Windows 原生不支援直接排除 D；decisionFilter 的決定性等價物 fankeel 已有（lib/shots.js:149 pagesTouched）；唯一真正可借的是「act 結尾要有決定性終點檢查」，但目前沒有一件 act 流程終點錯而 reviewer 漏判的案例，依「先有自己的問題」只值一條 TODO。e2e 本身對有真實流程的 Node 專案是合理工具，條件是 WSL/Linux、模型 key、CI 開 `--strict-cache`、接受 pre-1.0 與預設遙測——這就是 B 的落點。

### 未寫 context.md

dispatch 未帶 session id，`context.js add --session` 無法填，故未新增；若後續階段要用，最值得記的兩條是「e2e Windows 必須 WSL（docs/quickstart.mdx:43）」與「fankeel act 步驟無斷言（scripts/render.js:426）」。

## 人類的回答

answered: 2026-11-08T23:51:21.995Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你有沒有（或近期會有）fankeel 以外的專案，是 Node 網頁 app、有真正的多步使用者流程要反覆測、而且能在 WSL 或 Linux CI 上跑？ | 有或將來會有 | 目前是在 WINDOWS上面原生跑 我希望網頁解決所有 | 分支外 |
decision: 分支外 — 第二次 /fankeel-ask 帶 --record F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-08-tester-army-e2e.md

