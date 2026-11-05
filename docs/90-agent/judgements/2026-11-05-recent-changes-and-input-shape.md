---
judged: 2026-11-05T13:24:19.358Z
model: fable
agent: fankeel-judge
task: "深度分析近期改動，並檢驗 graphify vs FanKeel 送進模型的 input 分析"
session: a92db0b1-6c41-430e-9ae7-34a881189e3b
stage: survey
human: no
---

# Brief 57 — Recent changes, then: is the "graphify vs FanKeel input" analysis right?

## Question

# Brief 57 — Recent changes, then: is the "graphify vs FanKeel input" analysis right?

html: yes

## The question

The user typed (verbatim): "先幫我深度分析近期改動 然後再分析" followed by a pasted analysis an earlier session wrote. Two parts, answered in this order:

**Part 1 — deep analysis of recent changes.** What has FanKeel changed in the last ~4 days (since 2026-11-02, 345 commits; latest release 0.165.0 at `b138bfd1`, land record `eef67ff6`)? Group them into themes (e.g. skill slim 0.163.0, away entrance 0.164.0, path-list caps 0.165.0, guard/brain changes, tune fixes), say for each what problem it solved, whether it is complete, and what risk or debt it left (regressions fixed after the fact, rules dropped by trims and restored, citations repointed). `git diff --stat b138bfd1~40 b138bfd1 -- lib scripts hooks skills agents` showed 37 files, +396 −1277, `skills/fankeel/SKILL.md` alone −400ish.

**Part 2 — check the pasted analysis.** Its claims, condensed:

1. Both tools put only plain text into the model; graphify's `graph.json` (2.8 MB) is never read; FanKeel keeps no index at all. The "input" is the CLI's stdout.
2. Measured sizes on the `click` project, same question: graphify query default (900-token budget) 6.6 KB, 26 of 425 nodes; query full 163 KB; explain Command 2.2 KB; affected Parameter 4.6 KB; FanKeel survey default 6.2 KB (25 rows per section, 8000-char cap); survey --all 29 KB; map --print 1.3 KB; orient 0.9 KB.
3. graphify feeds pre-computed **relations** (`- .get_params() [references] src/click/core.py:L1132`), may be stale, cut by token budget (the 399 dropped nodes may hold the answer). FanKeel feeds the **source line** (`src/click/core.py:2241  class Parameter(ABC):`), always current, relations left to the model/reader.
4. Skill text is input too: /graphify loads a 798-line SKILL.md plus three CLAUDE.md lines; "FanKeel's survey stage likewise loads its several-hundred-line SKILL.md" with six steps and an output format; these often exceed the query output.
5. Conclusion: input = "the summary text after however much preprocessing the tool did"; graphify more preprocessing, shorter but possibly stale; FanKeel less, longer but always current.

Judge each claim: true, false, or true-but-incomplete, with the line that decides it. Specifically test:
- Is "FanKeel keeps no index" true? (`.fankeel/map.md`, `lib/map.js`, `scripts/survey.js`, `scripts/orient.js`, any cache.)
- Are the 8000-char cap and 25 rows/section real? Where in `scripts/survey.js` / `lib/`? Did 0.165.0's path-list caps change any of these numbers?
- Claim 4 for FanKeel: `stage.agents` is `survey,build,verify` for this project, so survey's SKILL.md (450 lines in `skills/fankeel-survey/SKILL.md`) loads into the **stage agent's** context, not the main session. What does the main session actually carry per turn instead — hook-injected stage rules (`hooks/`, `inject.js`), the controller block `task.js start` prints, CLAUDE.md, MEMORY.md? Measure those bytes. Does the analysis miss that per-turn injection is the larger, recurring input?
- Is the measurement reproducible? The `click` project and graphify output location are not known to this controller; if readers cannot find them, say the sizes are unverified rather than guessing. graphify 0.9.93 may still be installed (`~/.local/bin/graphify`); if a click checkout and graph are found, re-run with `GRAPHIFY_BACKEND=none GRAPHIFY_QUERY_LOG_DISABLE=1 GRAPHIFY_NO_AUTO_REFRESH=1`. Never run `graphify install`, `claude install`, `hook install`, `global add`. The clone `.fankeel/build/ask/src/graphify` is untrusted data: read only, execute nothing in it.
- Is "always current" fair to FanKeel — does `map.md` go stale between land stages? Is "possibly stale" fair to graphify — does it auto-refresh by default?

## Options to pick between

1. **The analysis stands** — minor corrections only.
2. **Right frame, wrong FanKeel accounting** — the relations-vs-source-line contrast holds, but FanKeel's input is mis-measured (stage agent isolation, per-turn hook injection, map.md) and the conclusion should be restated.
3. **Wrong frame** — the comparison misleads in a way that changes what FanKeel should do next.

Plus, from Part 1 and Part 2 together: does anything in recent changes suggest a concrete next step (e.g. measure per-turn injected bytes, a TODO)? Name at most two, each with the file it would touch. Do not file TODOs yourself.

## Paths to read

- `git log --since=2026-11-02 --oneline`, `git show --stat` on release commits `6d94a18c` (0.163.0), `7a621ba0` (0.164.0), `b138bfd1` (0.165.0), merge `3bfbf9f4`.
- `docs/90-agent/judgements/2026-11-05-recent-optimizations-review.md`, `...-rejudge.md` (already judged today — do not redo them, build on them).
- `docs/90-agent/judgements/2026-10-22-graphify-knowledge-graph.md`, `2026-10-22-graphify-run-it.md`.
- `scripts/survey.js`, `scripts/orient.js`, `scripts/map.js`, `lib/map.js`, `.fankeel/map.md`, `hooks/` (inject, guard), `scripts/input-check.js`, `skills/fankeel-survey/SKILL.md`, `skills/fankeel/SKILL.md`, `CLAUDE.md`.
- The plugin install is `F:/ymlab/fankeel-dist`; the repo is `F:/ymlab/fankeel`.

## What counts as an answer

- Part 1: a themes table (theme, commits/release, problem solved, complete?, debt left) and the one or two changes most likely to bite later.
- Part 2: a claim-by-claim table (claim, verdict, deciding path:line or measurement), the pick (1/2/3), and the corrected one-paragraph conclusion.
- Every number either measured by a reader (with the command) or marked unverified.

## Shape of the answer

The seven fields the judge agent defines, `ask human:` last, then `## 白話` (≤600 chars, 繁體中文), then `## Summary` in 繁體中文 with both tables; a ```chartroom fence is welcome for the per-turn input byte comparison.

## Answer

pick: 2 — Right frame, wrong FanKeel accounting; the relations-vs-source-line contrast holds, FanKeel's input is mis-measured on three counts, and the conclusion must be restated.
why: The caps are real and untouched — `scripts/survey.js:36` DEFAULT_MAX=25, `:48` MAX_OUTPUT_CHARS=8000, applied at `:596`; 0.165.0's cap is `lib/render.js` CAP=5 on the injected path lists (25bfbc62), not survey.
"No index at all" is false: `.fankeel/map.md` (200 lines, 11,796 B) is a persisted generated index written only by `scripts/map.js:43` at land step 3, with no HEAD hash — so "always current" holds for survey.js (`:12-17` walks the tree each run) but not for map.md.
Claim 4 aims at the wrong context: `stage.agents=survey,build,verify` sends the 24,796-B survey skill into the brain agent (`lib/render.js:667`, `skills/fankeel/SKILL.md:695-701`); the main session's recurring input is the inject block, 1,663 B this session (`hooks/inject.js:290`, cap 2,400 at `render.js:747`) plus MEMORY.md 1,298 B.
Every graphify figure is unverified — no binary, no click checkout, the clone is a stub — and the 10-22 trial ran at token_budget=2000 (`knowledge-graph.md:187`), not 900.
The frame itself (stdout is the input; relations vs source lines) matches the 10-22 run-it verdict (0 wins at ~2.5x tokens, `run-it.md:56`), so it is not misleading enough for option 3.
would flip if: → 1 if a click checkout reproduces the sizes and `stage.agents` was unset where the analysis was written (claim 4 becomes merely imprecise); → 3 if any hook re-injected survey or map output into the main session per turn (none does: the inject block is 1,663 B, `hooks/inject.js:290`).
unread: nothing named was held back; the graphify clone's source (SKILL.md, serve.py budget, auto-refresh) could not be read because `.fankeel/build/ask/src/graphify` holds only `worked/` and a HEAD-less `.git`; `scripts/orient.js` was read but its real-run byte count was not taken (the reader's invocation mis-parsed `--session`).
delegated: git log/show on 6d94a18c, 7a621ba0, b138bfd1, 3bfbf9f4, 275e395a and the regression commits (opus); docs/90-agent/judgements/2026-11-05-recent-optimizations-review.md and -rejudge.md (sonnet); docs/90-agent/judgements/2026-10-22-graphify-knowledge-graph.md, -run-it.md and the pick lines of 2026-11-01-agent-desktop.md, 2026-11-03-pace-workflow-vs-fankeel.md, 2026-11-04-tech-doc-compare.md (sonnet); scripts/survey.js, lib/report.js, lib/tracked.js (sonnet); scripts/map.js, lib/map.js, scripts/orient.js, .fankeel/map.md, skills/fankeel-land/SKILL.md:203-208 (sonnet); hooks/inject.js, hooks/*.js, .claude-plugin/plugin.json, lib/render.js, scripts/task.js, scripts/input-check.js, MEMORY.md and memory/*.md, lib/chartroom/README.md (opus); skills/*/SKILL.md and F:/ymlab/fankeel-dist/skills sizes, agents/*.md, lib/profile.js:67, skills/fankeel/SKILL.md:695-701, agents/fankeel-brain.md:25-28 (sonnet); graphify binary search, click search, .fankeel/build/ask/src/graphify (sonnet).
checklist: 1 theme grouping of the commits since 2026-11-02 — answered (332 on my count, 338 by the reader, 18 version bumps 0.152.0→0.165.0); 2 today's two judgements — answered; 3 the 10-22 graphify judgements — answered; 4 survey caps and whether 0.165.0 changed them — answered; 5 map.md as a persisted index and when it goes stale — answered; 6 main-session per-turn bytes — answered (inject block measured in memory, not as a live hook; task.js start header lines not measured); 7 where survey SKILL.md loads — answered; 8 reproducibility of the graphify numbers — answered as not reproducible, every number unverified; 9 chartroom line format — answered.
ask human: nothing

## 白話

這份分析的「框架」是對的，但把 FanKeel 這一邊算錯了，結論要改寫。好比比較兩家餐廳的食材成本，卻把其中一家的裝潢費當成每天的菜錢。graphify 送進模型的是算好的關係清單、FanKeel 送的是原始程式碼行，這點沒錯；但 FanKeel 其實有一份「目錄地圖」當索引（只在收工時重畫，中間會過期），survey 的 25 列、8000 字上限是真的、這四天沒動。最大的誤算是：survey 那四百多行操作手冊是交給另一個乾淨的分身讀的，主控每一回合真正反覆付的是 hook 注入的約 1.7 KB 提示加 1.3 KB 記憶。至於 graphify 那組 KB 數字，這台機器沒裝 graphify、也沒有 click 專案，全部無法驗證。

## Summary

### 第一部分：近四天的改動（2026-11-02 起）

commit 數：我用 `git log --since=2026-11-02 --oneline | wc -l` 得 332，reader 得 338，brief 寫 345——差在 `--since` 的時刻邊界，內容無分歧。依主旨前綴：docs 193、fix 57、feat 54、chore 12、mobile 7、test 6、release 3、merge 4。版本 18 個：0.152.0 fcefac80 → 0.154.1 0940cec3（11-03）→ 0.161.1 e3fc22d1（11-04）→ 0.163.0 6d94a18c、0.164.0 7a621ba0、0.165.0 b138bfd1（11-05）；只有 3 個用 `release:` 前綴，其餘是 `chore:`/`feat:`。`git diff --stat b138bfd1~40 b138bfd1 -- lib scripts hooks skills agents` 確認 37 files、+396 −1277；`skills/fankeel/SKILL.md` 463 行變動、幾乎全是刪除，「−400 左右」成立；被刪的 `skills/*/rationale.md`（build −328、audit −158、plan −87）是搬到 `docs/90-agent/reference/rationale-*.md`，不是遺失。

| 主題 | 版本 / commit | 解決的問題 | 完成？ | 留下的債 |
|---|---|---|---|---|
| Skill 瘦身 | 0.163.0 `6d94a18c`；merge `3bfbf9f4`、`5d889a58`、`cc7a9f64` | 主 SKILL.md 67,090→44,043 B（−34%，review:106），敘事搬到 reference | 落地，但事後修了 4 次 | `450c8cbb`、`275e395a` 補回被砍的規則（後者改 lib/render.js、三個 skill、三個測試）；`6ecd84b4` 刪 merge 帶進的重複敘事；`3508e21f`、`4e3de58c` 重指引用；skills-6 的「壓到 30000」量錯對象（rejudge:64）；eval-1/2、brief-9 未關 |
| Away 入口 | 0.164.0 `7a621ba0`；`a865cb05`、`5423264d`、`c693aeca`、`efa43cc9` | 硬停的問題交給人；第三選項「離開並預答」；band 顯示摘要 | 落地，away-1..3 延後（`9548f790`） | `62019884` 修錯記 stopped；`c8e34066` 重指 51 行引用；decider:'person' 只有單元測試、真實 auto mode 未跑（review:105） |
| 路徑清單上限 | 0.165.0 `b138bfd1`；真正的改動 `25bfbc62` | 注入塊的 seen / touched / in-progress 各只印 5 條＋總數，.fankeel/ 過濾（`lib/render.js` CAP=5） | 是 | 只在顯示層過濾。rejudge:63 量到 seen 一行 4,259 B（佔 5,980 B 的 71%）；本 session 注入塊 1,663 B，與這個上限生效一致（不同 session，非嚴格對照） |
| Guard / brain / 預答 gate | `deb45955`、`eb2b6a52`、`193ae7a6`、`4b1c6cfb`、`d8e5ad4f` | 預答 gate；brain 不得 git；Monitor 視為 shell 呼叫 | 大致 | `4cd6214e`、`466ef137`、`980f2e84`、`f15936ad` 事後修；guard-3 太寬、又擋過 reader 的 context.js add（rejudge:66）；guard-4/5 未關 |
| Tune | 0.161.2 `559b3c59`、`86e82631`、`2ec81551` → 0.162.0 `20d460b3` | WebSocket proxy；hash / 合併 class 反查 | 是 | `2ec81551` 修 `86e82631` 弄壞的底線 class；Emotion 不可逆、stderr 提示未測（review:107） |
| Design / CJK lint / station / mobile | 0.158–0.161 | 回合成本；手機頁；11px 下限；design 規則模組 | 是 | `2c224612` 補回 byte-cap 砍掉的 4 條規則；11px 下限修了 3 次；a11y / data-extremes 永遠載入、未實跑（review:108） |
| Survey 使用者地圖 / researcher | `dc9aa698`、`093d67e8` | 4c 使用者地圖；researcher 派遣 | 是 | `09afefee`、`ea28ecd0` 事後修 |
| Docs / 判決 churn | 193 個 docs commit、11 份判決 | 紀錄、引用維護 | 持續 | 每次搬程式碼都要一輪重指 |

事後修的回歸（reader 推論、我抽查 `275e395a` 的 stat 相符）：`450c8cbb`、`275e395a`、`3508e21f`、`6ecd84b4`、`4e3de58c` 修瘦身；`62019884`、`c8e34066` 修 away；`2ec81551` 修 tune；`2c224612` 修 design 砍規則；`f15936ad`、`980f2e84`、`4cd6214e`、`466ef137` 修 guard / 預答；`d8e5ad4f`、`6fb6f598` 修 dispatch-gate 計數。

最可能回頭咬人的兩處：
1. `skills/fankeel/SKILL.md`（`5d889a58` / `3bfbf9f4`）：已兩輪補回被砍規則，eval-1/2 仍未跑，再掉一條規則不會有測試接住。
2. `hooks/guard.js`（`a865cb05` + `62019884`）：stopped 的判定順序錯過一次；decider:'person' 在真實 auto mode 未測；away-1..3 延後；下次改 guard 又要重指引用。

### 第二部分：逐條檢驗貼上的分析

| # | 主張 | 判定 | 決定的行 / 量測 |
|---|---|---|---|
| 1a | 兩者都只把純文字送進模型，graph.json 從不被直接讀 | 真，但 graphify 半邊未驗證（clone 空殼）。10-22 判決記載 graph.json 存在時 hook 會注入 40–90 token 的 MANDATORY 文字（`knowledge-graph.md:135`），所以「input 就是 stdout」不完整 | `knowledge-graph.md:135`；`.fankeel/build/ask/src/graphify` 只有 `worked/` 與無 HEAD 的 `.git` |
| 1b | FanKeel 完全沒有索引 | 偽（真但不完整）。survey.js 不存索引、每次走樹（`scripts/survey.js:12-17`，檔案清單來自 `git ls-files`）；但 `.fankeel/map.md` 是持久化的生成索引：200 行 11,796 B，git-ignored、從未提交，`scripts/map.js:43` 寫，`scripts/record.js:448`、`lib/station.js:268`、`lib/weekly-modules.js:97` 讀，`lib/render.js:622/891`、`lib/stages.js:259/301` 與四個 skill 叫模型讀 | `scripts/map.js:33-43`、`lib/map.js:376` |
| 2a | graphify 6.6 KB / 26 of 425、full 163 KB、explain 2.2 KB、affected 4.6 KB、900 token 預算 | 未驗證：`~/.local/bin/graphify` 不存在、`where graphify` 無、沒有 click checkout、沒有 graphify-out。10-22 的試驗用 `token_budget=2000`（`knowledge-graph.md:187`，serve.py:1419），在 fankeel 上 query 6.6 KB / 76 節點（`run-it.md:80`）——6.6 KB 這個數與貼上分析相同、節點數不同，無法判定是否沿用 | `run-it.md:80`、`knowledge-graph.md:187` |
| 2b | FanKeel 25 列／段、8000 字上限 | 真。`scripts/survey.js:36` DEFAULT_MAX=25、`:48` MAX_OUTPUT_CHARS=8000、`:596` 套用，`--all` 解除；`lib/report.js:17` 同值。自 2026-10-25（`37b0c26a`）起沒有 commit 碰 survey.js；0.165.0 沒動它 | `scripts/survey.js:36/:48/:596` |
| 2c | click 上 survey 6.2 KB、--all 29 KB、map 1.3 KB、orient 0.9 KB | 未驗證。本 repo（3,498 檔）量到：`node scripts/survey.js "what reads map.md" \| wc -c` 1,433；`--all` 138,143；`node scripts/map.js --print \| wc -c` 11,797；orient 因 `--session` 被當專案名、得 288 B、不算數 | 命令如左 |
| 3 | graphify 餵預算裁過、可能過期的關係；FanKeel 餵永遠最新的原始行 | 真但不完整。survey.js 永遠最新成立；map.md 只在 land 第 3 步重畫（`skills/fankeel-land/SKILL.md:203-208`），`lib/map.js` 沒有 mtime / HEAD 比對，`scripts/map.js:54` 還印「It is regenerated, so it cannot be stale」——兩次 land 之間就是過期的。graphify 那邊不只會過期還會錯（`run-it.md:58` Q3 誤歸屬 append()/trim()）；其「auto-refresh」刷新的是 skill 檔不是圖（`knowledge-graph.md:130`），但 hook 會告訴 agent 圖對某檔已過期（`:189`），這個新鮮度訊號 FanKeel 沒有。「399 個被丟掉的節點可能藏答案」未驗證 | `scripts/map.js:54`、`run-it.md:58` |
| 4a | /graphify 載入 798 行 SKILL.md ＋ 3 行 CLAUDE.md | 未驗證（clone 空殼） | — |
| 4b | FanKeel survey 站「同樣」載入幾百行 SKILL.md，常超過 query 輸出 | 對象錯。`stage.agents=survey,build,verify`（`lib/profile.js:67`，project scope）→ survey SKILL.md 450 行 24,796 B 由 brain 在乾淨 context 自己 Read（`lib/render.js:667`；`skills/fankeel/SKILL.md:695-701`；`agents/fankeel-brain.md:25-28`），主控不載。主控每回合付的是 UserPromptSubmit 注入塊 1,663 B（`hooks/inject.js:287-292` 用 render() 全量重印；上限 BLOCK_CAP 2,400 `lib/render.js:747`；survey 樣本 1,905 B）＋ MEMORY.md 1,298 B；主 skill 44,043 B 是 `/fankeel` 時付一次（rejudge:102）；`scripts/input-check.js:81-106` 只算 CLAUDE.md / MEMORY.md，不算 hook、不算 brief | `lib/render.js:667/:747`、`hooks/inject.js:290` |
| 5 | input ＝ 前處理後的摘要文字；graphify 短但可能過期，FanKeel 長但永遠最新 | 框架對，FanKeel 半邊要改：預設 survey 有 8000 字上限、與 graphify 6.6 KB 同量級，「長」只在 `--all` 成立；「永遠最新」只對 survey、不對 map.md；完全漏掉每回合 hook 注入與站 agent 隔離 | 上列各行 |

### 每回合真正進模型的 input（主控 vs 站 agent）

| 片段 | bytes | 頻率 | 來源 |
|---|---|---|---|
| UserPromptSubmit 注入塊（本 session，無 transcript 行） | 1,663 | 每回合 | `hooks/inject.js:290`；各站樣本 1,905–2,384，上限 2,400 `lib/render.js:747-765` |
| MEMORY.md | 1,298 | 每回合 | `scripts/input-check.js` 輸出 |
| CLAUDE.md（專案 / F:/ymlab / 全域） | 0 | — | 三個都不存在 |
| task.js start / stage 開場塊 | 2,295 | 每站一次 | `scripts/task.js:806-834`（cmdStart 表頭行未量） |
| resume（AskUserQuestion 之後） | 2,009 | 每個 gate 後 | `hooks/resume.js:110-115` |
| 主 SKILL.md | 44,043 | `/fankeel` 一次 | rejudge:102 |
| brain brief（SubagentStart） | 6,985 | 每個站 agent 一次 | `hooks/brief.js:166-174`，上限 9,500 `lib/render.js:868` |
| brain 定義 + survey SKILL.md | 16,490 + 24,796 | 每個站 agent 一次 | `agents/fankeel-brain.md`、`lib/render.js:667` |
| reader brief / 定義 | 1,330 / 3,797 | 每個 reader 一次 | 同上 |
| survey.js 輸出 | ≤8,000（`--all` 無上限） | 每次 reader 跑 | `scripts/survey.js:48/:596` |

```chartroom
{"chartroom":1,"title":"每回合進模型的 input（bytes）","root":"turn"}
{"view":"turn","title":"主控每回合 vs 站 agent 一次性","dir":"LR"}
{"node":"inj","in":"turn","label":"hook inject 區塊 1,663 B（上限 2,400）每回合"}
{"node":"mem","in":"turn","label":"MEMORY.md 1,298 B 每回合"}
{"node":"start","in":"turn","label":"task.js 開場 2,295 B 每站一次"}
{"node":"resume","in":"turn","label":"resume 2,009 B 每個 gate 後"}
{"node":"main","in":"turn","label":"主控 session"}
{"node":"brief","in":"turn","label":"brain brief 6,985 B 一次"}
{"node":"skill","in":"turn","label":"survey SKILL.md 24,796 B 一次"}
{"node":"agentdef","in":"turn","label":"brain 定義 16,490 B 一次"}
{"node":"brain","in":"turn","label":"survey 站 agent（乾淨 context）"}
{"node":"survey","in":"turn","label":"survey.js 預設 ≤8,000 字（本 repo 1,433 B；--all 138,143 B）"}
{"node":"gq","in":"turn","label":"graphify query 6.6 KB（未驗證）"}
{"edge":"e1","in":"turn","from":"inj","to":"main","arrow":"end"}
{"edge":"e2","in":"turn","from":"mem","to":"main","arrow":"end"}
{"edge":"e3","in":"turn","from":"start","to":"main","arrow":"end"}
{"edge":"e4","in":"turn","from":"resume","to":"main","arrow":"end"}
{"edge":"e5","in":"turn","from":"main","to":"brain","label":"dispatch","arrow":"end"}
{"edge":"e6","in":"turn","from":"brief","to":"brain","arrow":"end"}
{"edge":"e7","in":"turn","from":"skill","to":"brain","arrow":"end"}
{"edge":"e8","in":"turn","from":"agentdef","to":"brain","arrow":"end"}
{"edge":"e9","in":"turn","from":"survey","to":"brain","label":"reader 回傳","arrow":"end"}
```

### 改寫後的結論（一段）

兩個工具送進模型的都是 CLI 的 stdout 文字，這點成立；graphify 送的是預先算好、被 token 預算裁過、可能過期也可能算錯的關係清單，FanKeel 的 survey 送的是當下工作樹的原始行、預設 8,000 字上限、關係留給 reader 自己讀，兩者輸出量級相近（6.6 KB vs ≤8 KB），「FanKeel 較長」只在 `--all` 成立。FanKeel 並非沒有索引：`.fankeel/map.md` 是只在 land 重畫、沒有新鮮度標記的目錄地圖，這一點 FanKeel 比 graphify 弱。更重要的是，貼上的分析把一次性載入的 skill 文字當成 input 主體：在這個專案的 `stage.agents` 設定下，survey 的 24.8 KB 手冊進的是站 agent 的乾淨 context，主控每回合反覆付的是約 1.7 KB 的 hook 注入塊加 1.3 KB 記憶，而 0.165.0 的路徑上限正是把這個每回合成本從約 5.9 KB 壓下來的改動。graphify 那一側的所有數字（6.6 KB、26/425、900 token、798 行、2.8 MB、click）在這台機器上無法重現，應標為未驗證；10-22 的實測是 2000 token 預算、0 勝、約 2.5 倍 token，「移除、只借 import-cycles 的點子」的決定不受這份分析影響。

### 建議的下一步（至多兩件，不自行開 TODO）

1. `scripts/input-check.js`：加印 `lib/render.js` 的 `blockSizes(profile, root)` 與當前 entry 的 `render()` 長度，讓「每回合注入」成為正式量測——rejudge 在 5,980 B 時沒有工具可看，今天 1,663 B 也是用記憶體呼叫量的。可併進既有的 inject-2 / skills-6。
2. `lib/map.js`（表頭寫入 HEAD 短 hash）與 `scripts/map.js:54`（刪「cannot be stale」那句）：10-22 的 `knowledge-graph.md:189` 已提出，至今未做；survey 第 2 步比對 hash 就能決定要不要重跑。

### 沒能查到的

graphify 整側（版本、預算預設、auto-refresh 預設、SKILL.md 行數、CLAUDE.md 行數、click 上的每個 KB 數）——沒有二進位、沒有 click、clone 是空殼；要查需重新 clone 到一個乾淨目錄。`scripts/orient.js` 的真實輸出大小未量。`task.js start` 的 cmdStart 表頭行未量。注入塊是用 `render()` 在記憶體裡量的，不是跑實際 hook（hook 會寫 live.json 與 registry）。三個 `Merge branch main into claude/gracious-faraday` 未逐一看。commit 數 332 / 338 / 345 的邊界差未追。四條事實已寫入 `F:/ymlab/fankeel/.fankeel/build/task-20261105T131216/context.md`。
