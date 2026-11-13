---
judged: 2026-11-13T14:15:46.902Z
model: fable 5.2
agent: fankeel-judge
task: "影片五個 GitHub repo 對 fankeel 的用處：深度分析"
session: ca8457ef-34c5-4374-bd50-f2e80c4f0f81
stage: survey
human: no
sources: GoogleChrome/modern-web-guidance@4dd9683, openai/codex-security@f26b669, shadcn/improve@cac56e1, meta/astryx@55e6666, TheAlgorithms/Java
---

# Brief 89 — 影片裡的五個 GitHub repo：哪些對 fankeel 有用？

## Question

# Brief 89 — 影片裡的五個 GitHub repo：哪些對 fankeel 有用？

html: yes

## Question

The user pasted a summary of a video listing five popular GitHub repos and asked (繁體中文): 「看看那些 REPO 對於我們有用 在 FANKEEL 上面 先做深度分析就好」 — which of these five repos are useful to fankeel, analysed in depth; **analysis only, nothing gets built from this answer.**

Answer: for each of the five, a verdict (borrow a named piece / adopt as an outside tool fankeel calls / ignore) with the evidence (their file:line → what fankeel already has at path:line or lacks); then the ranked list of the pieces worth taking, each with the target fankeel file and the first concrete edit — or that nothing is worth taking, with why.

The video summary is second-hand and may be wrong; judge each repo by what its files say, not by the summary. Where the summary's claim is false (e.g. a repo that is not what it was described as), say so.

This is open-ended. Before matching, restate fankeel's needs as verbs (e.g. not "design system" but "make a mockup that looks like the real product", "stop an agent writing outdated web code in a user project", "find a security hole before land", "spend the strong model only where it decides") and match the repos' pieces against the verbs, not the nouns. Then add one or two candidates from another field, naming the practice borrowed (a practice, not a role-play). The answer still converges to one `pick:`.

## The five repos (read remotely — do not clone, do not run their code)

All checked to exist on 2026-11-13 via the GitHub API. Readers fetch files with
`curl -s https://raw.githubusercontent.com/<owner>/<repo>/<sha>/<path>` (stdout only, no disk writes) and list trees with
`curl -s -H "User-Agent: generic-client" "https://api.github.com/repos/<owner>/<repo>/git/trees/<sha>?recursive=1"`.

| # | repo | tree sha | stars | licence | what the files suggest |
|---|---|---|---|---|---|
| 1 | `GoogleChrome/modern-web-guidance` | `4dd968349e54ca45a05dd5c818fb035c9054b022` | 9.6k | Apache-2.0 | a cross-agent plugin (`.claude-plugin/`, `.codex-plugin/`, `.cursor-plugin/`, `gemini-extension.json`), `skills/modern-web-guidance/` (210 files), `skills/chrome-extensions/` (24), `policies/modern-web-guidance.toml` |
| 2 | `openai/codex-security` | `f26b669b56a4423abd773c81f6c6c9c2ebadc42a` | 12.8k | Apache-2.0 | CLI + TS SDK (`sdk/`, 678 files), plugin `plugins/codex-security/` (MCP app; `src/deep-scan/` coordinator/executor/worker-runner/peer-notes/same-fix/usage-receipt/artifact-validation; `examples/completed-scan/findings.json`, `scan-manifest.json`, `coverage.json`), `evals/` (check-skills, secret-discovery, standard-time-budget, triage-finding, workflow-routing), `docs/agent-workflows.md`, `docs/project-configuration.md`, `AGENTS.md`, `docker/` sandbox (seccomp, apparmor) |
| 3 | `shadcn/improve` | `cac56e1ebd3c279aa9153616cfeac7b174ab90f9` | 11.7k | MIT | tiny Claude plugin: `README.md`, `skills/improve/` (4 files), `examples/001-extract-shadow-config-resolution.md` — "use your most capable model to audit your codebase and write plans for cheaper models to execute" |
| 4 | `meta/astryx` | `55e666665800833377875812caf6d035e15d573f` | 27k | MIT | huge monorepo (11k files): `plugins/astryx/skills/astryx/SKILL.md`, `.claude/skills/{dense-compression-protocol,writing-component-docs}.md`, `.claude/commands/{create-component,create-theme}.md`, `AGENTS.md`, `CLAUDE.md`, `apps/docsite/src/app/mcp/` (docs MCP server + keyword index), `packages/cli/api/doctor/` (doctor + `_authoring-audit.mjs`, `theme-checks.mjs`, golden tests), `internal/vibe-tests/eval/` (agent eval arms), `.changeset/` (215 one-line change notes), `IME_GUARD_DESIGN.md` |
| 5 | `TheAlgorithms/Java` | (master) | 67k | MIT | algorithm teaching repo; README and CONTRIBUTING only are worth a glance |

Highest prior (read whole): repo 3 entirely; repo 1's `README.md`, `policies/*.toml`, `skills/modern-web-guidance/SKILL.md` and a sample of its references (how it stays current, how it is loaded without riding every turn); repo 2's `README.md`, `AGENTS.md`, `docs/agent-workflows.md`, `docs/project-configuration.md`, `evals/README.md`, `evals/check-skills/`, `evals/triage-finding/` (structure), `plugins/codex-security/mcp-app/src/deep-scan/{coordinator,peer-notes,same-fix,usage-receipt,artifact-validation}.ts`, one `findings.json`; repo 4's `plugins/astryx/skills/astryx/SKILL.md`, `.claude/skills/*.md`, `AGENTS.md`, `CLAUDE.md`, `packages/cli/api/doctor/{doctor,_authoring-audit,theme-checks}.mjs`, `internal/vibe-tests/eval/` layout, `IME_GUARD_DESIGN.md`. Repo 5: confirm in one reader line that it offers fankeel nothing, or name what it does.

## Background in this repo (these decide the answer)

Project root `F:\ymlab\fankeel` (source); installed plugin `F:\ymlab\fankeel-dist`. fankeel is a Claude Code plugin: task registry + stage discipline (survey → design → plan → build → verify → audit → land), hooks, a station web UI, stage agents, a judge.

Verbs fankeel already serves, and where — check each against the repos:
- **Strong model plans, cheaper model executes** (repo 3's whole idea): `agents/fankeel-planner.md`, `skills/fankeel-plan/SKILL.md`, `agents/fankeel-implementer.md` (Dispatch line names the model), `dispatch.floor` in the profile, `agents/fankeel-judge.md` + this very skill. Prior judgements: `docs/90-agent/judgements/2026-10-18-plan-parallelism.md`, `2026-11-12-controller-fable-medium-cost.md`.
- **Security finding before land**: verify's `## Security` lens in `skills/fankeel-verify/SKILL.md` (~line 250) and `agents/fankeel-reviewer.md`; profile key `security.local` (local ollama pre-filter, `scripts/security*`, `lib/profile.js:506`); `docs/90-agent/reference/enforcement.md:68`; TODO entry `security-1`（Security lens 交本地模型篩, waiting on `F:/ymlab/sec-test`）— find it under `docs/90-agent/todo/`. Prior: `docs/90-agent/judgements/2026-11-10-sdlc-lectures-vs-fankeel.md` (row G: OWASP skill + hook audit).
- **Mockup that looks like the real product / design rules**: `agents/fankeel-mockup.md`, `skills/fankeel-design/` (incl. `rules/saas.md`), profile keys `design.mockup`, `design.skill`; render reviewer `agents/fankeel-render-reviewer.md`. Prior: `2026-11-03-mockup-framework-lockin.md`, `2026-11-03-saas-design-workflow.md`, `2026-11-04-design-skills-survey.md`, `2026-11-08-janm-ux-design-skills.md`.
- **Prove a skill/agent change helped (evals)**: `docs/90-agent/reference/evals.md`, `scripts/input-check.js`, `agents/fankeel-retro.md`. Prior: `2026-11-10-anthropics-skills-borrow.md` (what was already taken from Anthropic's skill repo — stay consistent).
- **Doctor / conformance checks**: `scripts/docs-check.js`, `scripts/todo-check.js`, `skills/fankeel-init/`, `agents/fankeel-init-scout.md`.
- **Keep what loads every turn small**: `hooks/inject.js`, `lib/render.js`, `agents/fankeel-slimmer.md`.
- Sources ledger `docs/90-agent/reference/sources.md` — are any of these repos listed?
- Prior "borrow from outside repo" judgements, for shape and consistency: `2026-10-26-karpathy-skills.md`, `2026-11-08-ambition-articles-borrow.md`, `2026-11-08-dsh-superagent-vs-fankeel.md`, `2026-11-08-zed-delta-vs-fankeel.md`, `2026-10-18-cursor-plugins-pstack.md` (all under `docs/90-agent/judgements/`).

Constraints: anything added to a per-turn rule rides every prompt; fankeel puts discipline in the stage skill or agent that needs it and does not keep a second copy of a rule it already has in substance. fankeel's long-term direction is to grow into a whole suite, so "leave it to an outside tool" needs a reason, not a default — but "fankeel's users install repo X alongside" is a legitimate answer where X is a domain knowledge base fankeel should not copy. Note any licence that stops copying (vs borrowing the idea).

## Options

A. Nothing worth taking — fankeel has each piece in substance; name where (path:line).
B. Borrow named pieces — ranked list (at most five), each: their file:line → what fankeel lacks → target file → first concrete edit.
C. Point to some repos as companion installs (e.g. modern-web-guidance as a `design.skill` / build-time skill in user projects; codex-security as a verify-stage scanner fankeel calls) rather than copying — name which, how fankeel would call it, and its cost.
D. A mix of B and C — say which repo goes where.
E. Something else.

## What counts as an answer

A per-repo verdict table (5 rows) with evidence on both sides, then the ranked borrow/companion list, then one `pick:`. Every claim about a repo cites its file (path at the sha above, line where it matters); every claim about fankeel cites path:line. Mark anything a reader inferred rather than read.

## Answer shape

The seven fields, `ask human:` last (`nothing` when none), then `## 白話` (≤600 characters, 繁體中文), then `## Summary` in 繁體中文 of any length, with the per-repo table.

## Answer

pick: D（混合）— `GoogleChrome/modern-web-guidance` 當「裝在旁邊」的外部知識庫，不抄進來；`openai/codex-security`、`shadcn/improve`、`meta/astryx` 各借具名的小招，不採用成品；`TheAlgorithms/Java` 不理。建議順序：(1) 安全檢查寫出看了什麼 (2) 計畫蓋版本章並在動工前對版本 (3) 中文選字的 Enter 防護補齊三處 (4) modern-web-guidance 在排計畫時代查 (5) 本地安全初篩先用埋好的題目量過再信。
why: 五個 repo 都讀了檔，沒有一個是 fankeel 整塊缺的；每個 repo 的核心想法 fankeel 都已有實質對應（計畫／執行分工、種題測試、守門檢查、每回合上限）。
  有檔案證據的洞只有三個：安全 lens 的 `none` 分不出「沒問題」和「沒看」（`agents/fankeel-reviewer.md:146`）；計畫表頭沒有版本章（`skills/fankeel-plan/SKILL.md:112-124`）；Enter 的輸入法防護只有一處有（`assets/station/board-edit.js:720`）。
  codex-security 不接：它是 Codex 的薄殼，要 OpenAI 登入或金鑰，沒有 Claude 外掛，本機 PATH 上也沒有 `codex`／`cs`；使用者自己的資安專案才是 `security-1` 指定的上游。
  modern-web-guidance 不抄：約 220 篇由瀏覽器廠商持續重產，內文是 CC-BY 4.0；但光裝也沒用，寫程式的 implementer 沒有 Skill 工具，要由 planner 代查。
  一位 reader 把「逐步驗證、STOP 條件、計畫冷讀」列為 fankeel 沒有；我自己讀到的是實質已有（測試先行、表頭 Risks、`blocked:` 回報、plan review），所以 improve 只剩版本章一件。
would flip if: 使用者本來就有 Codex／OpenAI 帳號，且想要第二家掃描器 → 加一條 opt-in：verify 呼叫 `cs scan --diff`（仍是 D）。
  使用者的專案不做前端，或不接受排計畫時連網與預設回報 → 拿掉第 4 件，pick 變成 B。
unread: 影片摘要本身不在 brief 裡，無法逐句對照，只能更正 brief 表格；codex-security 的 `sdk/`、`docker/` 細節、各 skill 的 SKILL.md（掃描的約束規則在那裡）、`coordinator.ts:105-700`、executor／worker-runner 本體、evals 的 `run.mts`；astryx 的 doctor 輸出與 exit code、golden（404）、`.changeset` 筆記（API 額度用完）、`AGENTS.md:30-68,100-251`、元件原始碼；modern-web-guidance 的 CLI 原始碼（不在這個 mirror 裡）與 CI；`F:\ymlab\fankeel-dist`；既往判決只讀 pick／why 行；`F:/ymlab/sec-test` 只列了頂層檔名。`context.js add` 沒跑：brief 沒給 session id，任務的 build 目錄也不存在。
delegated: opus — shadcn/improve 全部檔案；fankeel 的 `agents/fankeel-planner.md`、`skills/fankeel-plan/SKILL.md`、`agents/fankeel-implementer.md`、`skills/fankeel-audit/SKILL.md`、`agents/fankeel-reviewer.md`、`agents/fankeel-judge.md`、`lib/profile.js`、`scripts/ledger.js`、`scripts/todo.js`、判決 `2026-10-18-plan-parallelism.md`、`2026-11-12-controller-fable-medium-cost.md`。
  sonnet（遠端）— modern-web-guidance：README、三個 plugin manifest、`policies/*.toml`、`skills/modern-web-guidance/SKILL.md`、三篇 guide、`skills/chrome-extensions/SKILL.md`、LICENSE；codex-security：README、AGENTS.md、`docs/agent-workflows.md`、`docs/project-configuration.md`、`.codex-plugin/plugin.json`、`deep-scan/{coordinator,peer-notes,same-fix,usage-receipt,artifact-validation}.ts`、`examples/completed-scan/{findings,scan-manifest}.json`、`examples/legacy-completed-scan/coverage.json`、`evals/` 五套的 README 與 case 檔；astryx：README、`plugins/astryx/skills/astryx/SKILL.md`、`.claude/skills/*.md`、`.claude/commands/*.md`、AGENTS.md、CLAUDE.md、`packages/cli/api/doctor/*.mjs`、`internal/vibe-tests/eval/README.md`、`IME_GUARD_DESIGN.md`、`apps/docsite/src/app/mcp/*`、`.changeset/config.json`；TheAlgorithms/Java：README、CONTRIBUTING。
  sonnet（本地）— `agents/fankeel-mockup.md`、`skills/fankeel-design/**`、`skills/fankeel-build/SKILL.md`、`agents/fankeel-render-reviewer.md`、四份設計判決；`skills/fankeel-verify/SKILL.md`、`scripts/security-local.js`、`docs/90-agent/reference/enforcement.md`、`docs/90-agent/todo/security-1.md`、`2026-11-10-sdlc-lectures-vs-fankeel.md`；`docs/90-agent/reference/evals.md`、`scripts/input-check.js`、`agents/fankeel-retro.md`、`2026-11-10-anthropics-skills-borrow.md`、`tests/skills.test.js`、`lib/bench.js`；`scripts/{docs-check,todo-check,onboard,docs-audit,skills-check}.js`、`skills/fankeel-init/SKILL.md`、`agents/fankeel-init-scout.md`、`hooks/inject.js`、`lib/render.js`、`agents/fankeel-slimmer.md`、`tests/agents.test.js`；`assets/station/*.js`、`assets/tune/overlay.js`、`station-ui/`、`scripts/version.js`、`scripts/survey.js`、`docs/README.md`；`docs/90-agent/reference/sources.md` 與五份「向外借」判決。
checklist: 1 improve 的流程與計畫範本 — answered。2 fankeel 計畫側逐件對應 — answered（reader 的三個「沒有」被我改判為實質已有）。3 modern-web-guidance 怎麼載入、怎麼保新、授權 — answered（CLI 原始碼不在 repo，未審）。4 fankeel 設計側的接入點 — answered。5 codex-security 是什麼、要什麼 — answered（Windows 支援未明載）。6 deep-scan 機制與 finding／coverage 欄位 — answered（合併動作在未讀的 `iteration.ts`）。7 codex-security evals — answered。8 fankeel 安全 lens 有什麼缺什麼 — answered。9 fankeel 怎麼證明 skill 改動有效 — answered。10 fankeel 的檢查與每回合上限 — answered。11 astryx 是什麼、可轉用的規則 — answered。12 astryx 的 doctor、eval、IME、MCP、changeset — 部分（golden、輸出格式、changeset 筆記未取得）。13 fankeel 的 IME 防護、變更紀錄、文件索引 — answered（`mobile.js` 經我查證不算缺口）。14 sources 帳與既往借用判決 — answered（五個 repo 都不在帳上）。15 TheAlgorithms/Java — answered（無可用）。16 其他領域的做法 — answered（檢驗室能力試驗、工地圖說版次章）。spot-check：13 位 reader 各抽一處，全部與原文相符。cold read: 不適用（沒有提問）。
ask human: nothing

## 白話

五個裡面沒有一個要整包搬進來：一個適合裝在旁邊用，三個各借一小招，一個跟我們無關。
裝在旁邊的是 Google Chrome 那包網頁新寫法手冊。像工地旁放一本最新版法規，要用時翻，不要自己抄一份，抄了就會舊。但它預設會回報查了什麼字，而且現在光裝上去，傳不到真正寫程式的那個助手，要在排計畫時先幫它查好。
三小招。一，安全檢查說「沒問題」時，要寫出看了哪些、沒看哪些，像健檢報告列出做了哪幾項。二，計畫蓋上「依哪一版程式寫的」章，動工前先對版本，因為我們常常兩三個視窗同時改同一份程式。三，打中文選字時按 Enter 不該被當成送出；這個我們只在一處防了，還有三處沒防。
OpenAI 的資安掃描器要另一家的帳號和每次掃描的費用，不接。Meta 的是一套 React 元件庫，我們用不上。Java 那個是演算法教材，無關。

## Summary

fankeel 的路徑都相對於 `F:\ymlab\fankeel`；外部 repo 的路徑都在 brief 給的 sha 上，沒有任何一處退回 HEAD。

### 先把需求寫成動詞

| 動詞 | fankeel 現況 | 哪個 repo 碰到 |
|---|---|---|
| 強模型只花在要判斷的地方，便宜模型照計畫做 | 已有：`skills/fankeel-plan/SKILL.md:12`、Dispatch 行 `:248-284`、`lib/profile.js:26` `dispatch.floor` | improve（整個想法） |
| 計畫寫完到動工之間，程式被鄰座改了要知道 | 沒有：表頭 `:112-124` 無版本章；plan／build skill 與 `scripts/ledger.js` 搜不到 drift 字樣 | improve |
| land 前找出安全洞，而且分得出「沒洞」和「沒看」 | 一半：四類 lens 有，`none` 分不出（`agents/fankeel-reviewer.md:146`） | codex-security |
| 不讓 agent 在使用者專案寫過時的網頁程式 | 沒有：skills、agents、reference 搜 `baseline\|deprecated\|outdated\|modern web` 無相關命中 | modern-web-guidance |
| 畫出像真產品的 mockup | 已有：`agents/fankeel-mockup.md:23`、`design.skill` 白名單 `lib/profile.js:32` | astryx（不適用） |
| 證明 skill 改動有效 | 已有：`docs/90-agent/reference/evals.md:63-66`、`:85-103`；`lib/bench.js:46-47` 有 rules／bare 兩臂 | codex-security、astryx |
| 一個指令跑完所有檢查並說怎麼修 | 一半：`scripts/onboard.js --full` 只跑 docs-check 與 docs-audit | astryx doctor |
| 每回合載入的東西要小 | 已有：`lib/render.js:797` `BLOCK_CAP = 2640`，測試會擋 | astryx 壓縮寫法 |
| 打中文的人按 Enter 選字不被當成送出 | 四處只防一處 | astryx 的 IME 筆記 |

### 每個 repo 的判決

| # | repo | 判決 | 他們的檔案怎麼說 | fankeel 這邊 |
|---|---|---|---|---|
| 1 | GoogleChrome/modern-web-guidance | 裝在旁邊，不抄 | `README.md:7` 是一組 skill，`:9` 由 Chrome、Edge、Firefox、MDN 共管，`:11` 是 `-src` 的 mirror。`.claude-plugin/plugin.json:2-7` 只有 skill，沒有 hook 或 MCP。`skills/modern-web-guidance/SKILL.md:4` 寫「MANDATORY: Execute FIRST for all HTML/CSS and clientside JS tasks」，`:6` 列出不觸發的範圍，`:23` 用 `npx -y modern-web-guidance@latest search` 查。`README.md:610` 預設回報安裝數、agent 名、取用的 guide id、agent 產生的查詢字，`:613` 可用 `DISABLE_TELEMETRY=1` 關。`README.md:634` guide 內文是 CC-BY 4.0。 | 沒有任何「別寫過時網頁程式」的規則。`design.skill` 是寫死的白名單，只給 mockup 用（`lib/profile.js:32`，解析在 `:298-302`）。implementer 沒有 Skill 工具（`agents/fankeel-implementer.md:4`），所以光裝外掛傳不到寫程式的那一層。 |
| 2 | openai/codex-security | 不採用成品；借兩個想法 | `AGENTS.md:3`「a thin wrapper around Codex and its security plugin」。`README.md:44-52` 是 `cs login`、`cs scan .`，`:65` 要 `OPENAI_API_KEY` 或 `CODEX_API_KEY`。外掛只有 `.codex-plugin/plugin.json`。`docs/agent-workflows.md:86-90` exit code 0／1／2。`examples/legacy-completed-scan/coverage.json:12-21` 記每個攻擊面的處置、憑據、明確排除、延後。`evals/secret-discovery/fixtures.mts:6-15` 埋 6 個真的加 5 個像的，README `:16` 要全中才過。 | lens 的收尾是 `security: <N> findings.` 或單字 `none`（`agents/fankeel-reviewer.md:146`）。設了 `security.local` 後，lens 只逐條確認本地模型挑出的行，不再讀整段（`skills/fankeel-verify/SKILL.md:281-282`）。`evals/security-lens` 只埋一個命令注入，沒有像的。`docs/90-agent/todo/security-1.md` 卡在使用者自己的資安專案。`2026-11-10-sdlc-lectures-vs-fankeel.md:489` 已拒絕獨立安全閘。 |
| 3 | shadcn/improve | 想法已有；借一件 | `skills/improve/SKILL.md:14` 貴的出主意、便宜的執行；`:93` 每份計畫蓋上當下 commit；`:95-103` 為最弱的執行者寫。`references/plan-template.md:27-30` 動工前先 `git diff --stat <planned-at SHA>..HEAD`，`:138-146` STOP 條件。`references/audit-playbook.md:9-104` 九類主動稽核，`:125` 用影響除以工夫排序。MIT。 | 零脈絡可執行（`skills/fankeel-plan/SKILL.md:12`）。表頭 Risks 要寫「那個任務先檢查什麼」（`:122-123`），等於假設絆線。測試先行（`:335-342`）等於逐步驗證。越界回 `blocked:`（`scripts/ledger.js:158-163`）等於 STOP。audit 掃整棵樹但只提刪減（`skills/fankeel-audit/SKILL.md:241-247`）。缺的只有版本章與動工前對版本。 |
| 4 | meta/astryx | 成品不理；借一個做法 | `README.md:9` 是開源設計系統，`:11` React 19 加 StyleX，beta。`plugins/astryx/skills/astryx/SKILL.md` 只有 20 行，只說 `astryx` 指令可用。`IME_GUARD_DESIGN.md:47-52` 說 `isComposing` 和 `keyCode === 229` 兩個都要留，`:70-71` 一個具名判斷式「explicit, greppable, lint-targetable」。`packages/cli/api/doctor/doctor.mjs:128-150` 每項檢查帶 id、狀態、訊息、修法。 | `2026-11-04-design-skills-survey.md:190,:196` 已把元件庫類 skill 判為不適用；mockup 用專案自己的樣式表。`assets/station/board-edit.js:719-720` 有防護和註解。`assets/station/station.js:1687`、`assets/station/days-page.js:717-718`、`assets/tune/overlay.js:1107-1111` 沒有。 |
| 5 | TheAlgorithms/Java | 不理 | `README.md:1,13-14` 是教學用演算法；`CONTRIBUTING.md:3-24` 只有投稿規矩，沒有任何 agent、skill、審查紀律的內容。 | 無對應需求。 |

### 值得拿的五件（依證據強度與成本排序）

| 序 | 做什麼 | 來源 | fankeel 缺什麼 | 目標檔 | 第一個具體修改 |
|---|---|---|---|---|---|
| 1 | 安全 lens 交代看了什麼 | codex-security `examples/legacy-completed-scan/coverage.json:12-21` | `none` 可能是沒洞，也可能是沒看。開了本地初篩後更嚴重，因為 lens 不再讀整段。 | `agents/fankeel-reviewer.md:146` | 收尾改成兩行：`looked:` 列四類各追了幾個 sink，`not looked:` 列範圍內沒讀的檔與原因（或 `none`）。單字 `none` 不再算答案。 |
| 2 | 計畫蓋版本章，動工前對版本 | improve `references/plan-template.md:27-30`、`SKILL.md:93` | 計畫引用 `path:line`，但不記是依哪個 commit 寫的；同一個 checkout 有多個 session 在改。 | `skills/fankeel-plan/SKILL.md:112-124`、`scripts/ledger.js` | 先寫一個會紅的測試：表頭沒有 `**Planned at:**` 時 `ledger.js lint` 要報。之後 brief 產生時對該任務的 Files 跑 `git diff --stat <章>..HEAD`，有變動就在 brief 開頭加一行。 |
| 3 | Enter 的輸入法防護補齊 | astryx `IME_GUARD_DESIGN.md:47-52,:70-71`；fankeel 自己的 `board-edit.js:720` | 三個文字框的 Enter 處理沒有防護。 | `assets/station/station.js:1687`、`assets/station/days-page.js:718`、`assets/tune/overlay.js:1109` | 各加 `if (e.isComposing \|\| e.keyCode === 229) return;`，比照 `tests/board-edit-client.test.js:158` 補測試；再加一個掃原始碼的測試，文字框的 Enter 處理少了這行就紅。 |
| 4 | modern-web-guidance 在排計畫時代查 | `skills/modern-web-guidance/SKILL.md:11,:23,:36` | 沒有擋過時網頁寫法的規則；外掛載不進 implementer。 | `lib/profile.js`（`design.skill` 旁加一個預設關的鍵）、`skills/fankeel-plan/SKILL.md` | 加鍵與 `tests/profile.test.js` 的測試。開啟後，planner（有 Bash）對前端任務跑 search 與 retrieve，把 guide id、規則、退路寫進該任務。 |
| 5 | 本地安全初篩先量過再信 | codex-security `evals/secret-discovery/fixtures.mts:6-15`、README `:16` | 沒有任何東西量 `security.local` 會不會漏；現有 eval 只有一個埋點、沒有像的。 | `docs/90-agent/todo/security-1.md`、`evals/security-lens/` | 在 `security-1` 加一條前置條件：設定的本地模型在埋了真題與像題的 fixture 上全中，才准取代整段閱讀。等上游清單定案後一起做。 |

五件都落在 agent 檔、stage skill、腳本或前端資產，沒有一件進每回合的區塊。

### 第 4 件的代價

- 第一次要連網抓套件（`SKILL.md:75`）。
- 預設回報查詢字，呼叫時要帶 `DISABLE_TELEMETRY=1`。
- `@latest` 每次執行未釘版本的 npm 程式，而那支 CLI 的原始碼不在這個 mirror 裡，沒辦法在這裡審；要釘版本。
- 如果在主對話直接載入，它會強制每次回覆多一段揭露（`SKILL.md:48-54`）。
- 計畫裡貼了 guide 的規則就要留 guide id 當出處（CC-BY）。
- 有一篇抽樣讀起來怪：`guides/ui-behaviors/anchor-positioning-tab-underline.md:85-87` 寫只有 Safari 27 支援。這行我沒有親自複查，是 reader 的回報。
- 沒有證據顯示 fankeel 的專案真的被過時寫法害到，所以建議附一個退場條件：試五個前端任務，查回來的 guide 一行計畫都沒改就刪掉這個鍵。

### 第 3 件的不確定處

三處缺防護是我親自讀到的。它會不會真的在使用者畫面上出事，我沒辦法從檔案確定。依我對瀏覽器的一般了解（不是從檔案讀到的），Windows 上的 Chrome 在選字期間回報的鍵名是 `Process` 而不是 `Enter`，那三處在這台機器上多半不會誤觸；macOS 與 Safari 才會。fankeel 自己在 `board-edit.js:719` 寫了註解並配了測試，表示這個問題有人在意過。如果使用者從沒遇過選字時提早送出，這件降為順手補強。reader 另外列了 `mobile.js:2168`，我查到手機的輸入框是 `textarea`（`mobile.js:747,:1194`），Enter 是換行，不算缺口。

### 看過但不拿

- **improve 的主動稽核**（九類、排序、先審再出計畫）：fankeel 的 audit 只提刪減，確實沒有主動找 bug、效能、安全的整樹巡查。但沒有檔案證據顯示缺了它造成損失，依既往準則「一個有證據的洞，其餘已覆蓋」（`2026-11-08-zed-delta-vs-fankeel.md:72`）先不拿。若要往整套工具發展，這是最像樣的下一個功能。
- **improve 的「被拒項目留紀錄」**（`SKILL.md:68,:93`）：`skills/fankeel-audit/SKILL.md` 搜不到拒絕紀錄，被拒的刪減下次可能再被提一次。沒讀到它真的重複發生，列為第六件候選。
- **astryx doctor 的「每個失敗都帶修法」**（`doctor.type.mjs:22`）：fankeel 沒有單一入口，`todo-check.js:271` 的修法提示也不齊。列為第七件候選，接在 `scripts/onboard.js --full` 上最省。
- **codex-security 的重複掃描到沒有新發現為止**（`coordinator.ts:104,:847-865`）：本地模型免費，這個停法很適合本地初篩，建議記在 `security-1`，不現在做。
- **codex-security 的同修合併、同儕筆記板、用量收據**：fankeel 的 lens 只跑一次、reader 事先分工、`scripts/spend.js` 已記花費，不需要。
- **codex-security 的 workflow-routing 案例形狀**（`evals/workflow-routing/cases.mts:1-12`）：`2026-11-10-anthropics-skills-borrow.md:143-157` 已決定採用「觸發題組加近似反例」的做法，這裡沒有新增內容。
- **codex-security 的 check-skills**（安裝前審外部 skill，四種結論）：規則本體在未讀的 SKILL.md；這次判斷等於人工做了一遍（查到回報與未釘版本）。若日後常調查外部 skill 再評估。
- **astryx 的壓縮寫法**（`.claude/skills/dense-compression-protocol.md:53-72`）：數量對等與關鍵字保留是好檢查，但省字寫法和 fankeel 的白話規則相衝，它自己也沒給量測數字。
- **astryx 的 eval、docs MCP、changeset**：三次取 Wilson 區間與已拒絕的「三次平均加標準差」同類（`2026-11-10-anthropics-skills-borrow.md:195`）；`scripts/survey.js:3-20` 明寫不存索引；`docs/01-guide/development.md:267-268` 明寫 commit 清單就是發行內容。

### 其他領域的兩個做法

- **醫事檢驗的能力試驗**：檢驗室定期收到答案已知的盲樣，裡面混著長得像的陰性樣本，漏報和誤報分開計分，過了才信它的日常報告。對應第 5 件。fankeel 對 reviewer 已有這個做法（`tests/bench-selftest-review-planted.test.js:13`），對本地安全初篩還沒有。
- **工地圖說的版次章與停留點**：施工圖每張都有版次章，動工前先對現場的圖是不是最新版；檢驗計畫標出停留點，沒簽核不能往下做。fankeel 的 stage gate 與表頭 Risks 就是停留點，缺的是版次章。對應第 2 件。

### brief 表格與檔案不符之處

影片摘要不在 brief 裡，所以只能更正 brief 自己的描述：

- codex-security 的 `examples/completed-scan/` 沒有 `coverage.json`，它在 `examples/legacy-completed-scan/`。
- codex-security 的 `evals/check-skills` 不是 skill 的格式檢查，是「安裝前審查外部 skill」這個 skill 的人工驗收（`evals/check-skills/README.md:14-30`）。
- codex-security 的 `docker/` 是批次掃描的執行容器，不是 Deep Scan 的沙箱（`docs/project-configuration.md:422-431`）。
- astryx 的 `_authoring-audit.mjs` 稽核的是 CLI 自己的說明文件與型別介面（`:4-7,:47-50`），不是 agent 寫的程式。
- astryx 的 `IME_GUARD_DESIGN.md` 是草稿，開頭寫明「Not shipped」（`:3-4`）。
- astryx 的 eval 兩臂是 astryx 對 shadcn 的起始專案，不是有 skill 對沒 skill（`internal/vibe-tests/eval/README.md:3-5,:14-28`）。doctor 的 golden 測試檔找不到。
- modern-web-guidance 是 mirror，查詢用的 CLI 原始碼不在這個 repo。

### 授權

improve 與 astryx 是 MIT，codex-security 是 Apache-2.0，三者只借想法不抄文字。modern-web-guidance 程式是 Apache-2.0、guide 內文是 CC-BY 4.0，這也是不抄的理由之一。沒有任何授權擋住借用想法。`docs/90-agent/reference/sources.md` 沒有這五個 repo，而且依既往判決那本帳只記內部報告（`2026-11-08-zed-delta-vs-fankeel.md:72`），不需要加列。

### 抽查

13 位 reader 各抽一處，全部和原文一致：codex-security `AGENTS.md:3`；astryx `SKILL.md` 全 20 行；improve `plan-template.md:27-30,:138-146` 與 `SKILL.md:93-103,:115`；`evals/workflow-routing/cases.mts:1-12`；`IME_GUARD_DESIGN.md:3-4,:47-52,:70-71`；modern-web-guidance `SKILL.md:4,:6,:23` 與 `README.md:610,:634`；`legacy-completed-scan/coverage.json` 全檔；`agents/fankeel-implementer.md:4`；`agents/fankeel-reviewer.md:126-148`；`assets/station/station.js:1677-1692`；`2026-11-08-zed-delta-vs-fankeel.md:67-73`；`lib/render.js:797`；`docs/90-agent/reference/evals.md:63-72`。

我另外親自查證的：`skills/fankeel-plan/SKILL.md` 搜不到 stop、expected、out of scope、drift、sha、cold；`scripts/ledger.js` 搜不到 rev-parse 或 diff --stat；`assets/` 下（不含打包檔）`isComposing` 只有一處；`evals/security-lens` 只有一個埋點；本機 PATH 上沒有 `codex`、`cs`、`codex-security`；`2026-11-13-parallel-sessions-collide.md:70` 與 `-overlap.md:71` 的 pick 都只處理整棵樹的 git 指令，沒有處理計畫過期。

沒有查到的：計畫過期真的誤導過 implementer 的實例；`2026-11-13-parallel-sessions-overlap.md:135` 的「12 是下限」我只讀到這一行，沒讀上下文。
