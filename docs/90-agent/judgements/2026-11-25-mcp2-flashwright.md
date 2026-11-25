---
judged: 2026-11-25T08:28:14.631Z
model: fable 5.2
agent: fankeel-judge
task: ""
session: b6288af7-6473-4a0a-9026-e2504b6c3374
stage: ask
human: no
sources: xcodebeast/flashwright@0721c796f13d00effcf7acf5ce650af876937a63, mcp 2.0 介紹影片（使用者貼上的摘要，原影片網址未給）@2026-11-25
---

# MCP 2.0 四項功能我們有沒有，以及 flashwright 值不值得拿

## Question

sources: xcodebeast/flashwright@0721c796f13d00effcf7acf5ce650af876937a63, MCP 2.0 介紹影片（使用者貼上的摘要，原影片網址未給）@2026-11-25

# MCP 2.0 四項功能我們有沒有，以及 flashwright 值不值得拿

## Question

使用者貼了一段影片摘要，問兩件事：

1. 影片說的「MCP 2.0」四項功能 —— Skills（伺服器自帶技能包）、Tasks（背景任務，拿號碼牌、完成後主動通知）、Elicitation（危險操作前伺服器要求在聊天介面二次確認）、File Uploads —— **我們有嗎？**「我們」指兩層：(a) 這台機器上跑的 Claude Code（目前 `AI_AGENT=claude-code_2-1-330`，影片範例用 2.1.331，桌面版 Code 分頁）與它接的 MCP 伺服器；(b) fankeel 這個 plugin 自己有沒有對應的東西、要不要跟進。
2. **同時分析 https://github.com/xcodebeast/flashwright**：它是什麼、跟 fankeel（及使用者現有的 playwright MCP、Claude in Chrome、`scripts/render.js`、`scripts/browsers.js`、browser-recorder）的關係，值不值得拿、拿哪一塊。

## Options

- A. 四項都已由 Claude Code / 協定本身提供，fankeel 不必做事；flashwright 只記一筆 seen，不拿。
- B. 部分已有；fankeel 有一兩處值得跟進（例如把 skill 隨 MCP 伺服器打包的方式、或用 MCP Tasks/Elicitation 取代自己的某段機制），開 TODO；flashwright 不拿。
- C. 同 B，且 flashwright 有具體一塊值得借（指出哪個檔案、哪個做法），開 TODO。
- D. 影片摘要有誤或誇大（例如「MCP 2.0」不是官方版本名、某功能其實尚未進規格或 Claude Code 尚未支援），先更正事實，再依 A/B/C 給 pick。

## Background

- 摘要原文要點（使用者貼上，時間碼為影片時間）：Skills 隨 GitHub MCP 等伺服器打包，Claude 直接讀取，不必另外匯入，只在需要時載入、省 context（3:10-3:35）；Tasks 給「取餐號碼牌」，AI 不卡住、完成後通知（3:35-4:00）；Elicitation 在刪除 repo 等危險操作前強制在聊天介面二次確認（4:00-4:30）；Skills 過去要透過 Connectors 串接（6:48-7:00）；Desktop 與 Terminal 都支援、Claude Code 2.1.331（6:16-6:24）。File Uploads 摘要只列名、沒描述。
- 摘要是第三方轉述，「MCP 2.0」這個名稱與功能歸屬要對官方 MCP 規格（modelcontextprotocol.io 的 changelog／spec 版本日期）與 Claude Code changelog 查證，不照單全收。
- `why.js mcp elicitation` 沒有命中；`seen.js find` 對兩個來源都是 not seen。
- 這台機器目前有的相關東西：Claude Code 的 AskUserQuestion（fankeel 的 gate 全靠它）、背景 subagent 與 `run_in_background`、Monitor、Workflow；已接的 MCP：playwright、claude-in-chrome、computer-use、mcp-registry、scheduled-tasks、Claude Docs 等。fankeel 自己有 `scripts/await.js`、`scripts/wait.js`（等待）、gate 機制（`hooks/`、`scripts/gate-check.js`）、station 手機作答。
- 使用者長期方向：fankeel 會長成整套工具（記憶 fankeel-whole-suite-direction）——遇到「交給外部工具」的結論時要點出這條。

## Paths to read

- `F:\ymlab\fankeel-dist\` 下的 `.claude-plugin/`（plugin manifest，看 fankeel 有沒有宣告 MCP 伺服器、skills 打包方式）
- `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-02-cc-2-1-300-316.md`、`2026-11-02-cc-2-1-316.md`（先前讀 Claude Code 版本更新的判決，避免重複）
- `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-02-mcp-toolbox-db.md`（先前一則 MCP 相關判決）
- `F:\ymlab\fankeel\docs\03-decisions\2026-11-14-browser-recorder.md`（瀏覽器錄製的決定，比 flashwright 用）
- `F:\ymlab\fankeel\scripts\render.js`、`scripts\browsers.js`、`scripts\await.js`、`hooks\`（fankeel 現有的瀏覽器與等待、確認機制）
- `F:\ymlab\fankeel\.fankeel\seen.json`（已看過的來源）
- 外部：https://github.com/xcodebeast/flashwright（README、主要原始碼、授權、星數與最後 commit，釘在 sha 0721c796f13d00effcf7acf5ce650af876937a63）；MCP 官方規格 changelog；Claude Code changelog（2.1.330／2.1.331 前後）。

## What counts as an answer

- 四項功能逐項一行：官方規格是否有（哪個規格版本／日期）、Claude Code 是否支援、這台機器現在能不能用、fankeel 有無對應物與要不要跟進。查不到的寫「查不到」，不猜。
- flashwright：一句話它是什麼、跟 fankeel 現有哪個檔案重疊、值得借的具體一塊（路徑）或「不拿」的理由。
- 開放題處理：把名詞換成動詞（例如「Tasks」→「交出長工作、之後被叫回」；「Elicitation」→「動手前讓人點頭」），再從別的領域借一兩個做法當候選（說清楚借的是哪個實務），最後仍收斂成單一 `pick:`。
- 若 pick 需要開 TODO，寫出每個 TODO 的一句標題與它碰的路徑。

## Answer shape

judge 的固定七欄，`ask human:` 最後（沒有就 `nothing`），接 `## 白話`（600 字內，繁體中文），再接 `## Summary`（含上面的逐項表）。

## Answer

pick: D, landing on B — correct the video first ("MCP 2.0" is a nickname; File Uploads is not in the spec), then: three of the four already exist in Claude Code, fankeel opens one watch-level TODO (an MCP server's question has no path when the user is away or on the phone), and flashwright is not taken, only recorded as seen.
why: The summary overstates: MCP versions are date-named (current 2026-07-28) and "v2" is an SDK version; Skills and Tasks are Beta extensions, not core; the File Uploads repo says it is "not part of the MCP specification and has not been proposed as a SEP".
Claude Code has three: elicitation since 2.1.76 (CHANGELOG.md:9662), MCP tasks (docs say 2.1.304, the changelog's "Added" line is 2.1.319 at :1833), MCP skills beta (docs say 2.1.331, changelog line is 2.1.332 at :5). `claude` on PATH is 2.1.332; this desktop session reports 2.1.330.
fankeel declares no MCP server (F:/ymlab/fankeel-dist/.claude-plugin/plugin.json:9, no mcpServers) and has its own equivalents: plugin skills, await.js/wait.js, gates and hard stops (hooks/guard.js:287-290). It registers no Elicitation hook, which is the one seam.
flashwright is a speed fork of Playwright 1.64.1; its one portable idea (tab.ts:603-625, DOM-quiet wait) would replace a 150 ms sleep (scripts/render.js:587), and fankeel already has a stricter settle (lib/pageload.js:67-76).
Reader correction: the machine reader inferred "no skill-over-MCP code" from `skill://` = 0; my grep of the 2.1.332 binary found `io.modelcontextprotocol/skills` x2, `skills/list` x23, `skills/get` x15.
would flip if: a render evidence row shows a capture taken too early after an act step → C (reuse waitReady or port waitForQuiet at scripts/render.js:587).
The user lifts "MCP 不做" or zero dependencies under the whole-suite direction → reconsider a fankeel MCP server that ships its skills; no question-asking MCP server is ever connected → A (drop the watch TODO).
unread: nothing unopened. Read only in part: hooks/ script bodies past their heads (dispatch-gate.js, budget.js, carry.js, inject.js, leave.js, pane-*.ts); flashwright beyond README.md, docs/agents.md, utils.ts, tab.ts, ci.yml, pack.mjs (about 4,300 files, telemetry not checked); .fankeel/map.md was not read (see checklist 13).
delegated: F:/ymlab/fankeel-dist/.claude-plugin/ (plugin.json, marketplace.json), .fankeel/seen.json (grep), `node scripts/todo.js list`, memory fankeel-whole-suite-direction.md — sonnet
docs/90-agent/judgements/2026-11-02-cc-2-1-300-316.md, 2026-11-02-cc-2-1-316.md, 2026-11-02-mcp-toolbox-db.md, grep of docs/03-decisions/ — sonnet
scripts/render.js, scripts/browsers.js, lib/browser.js, package.json, docs/03-decisions/2026-11-14-browser-recorder.md — sonnet
scripts/await.js, scripts/wait.js, scripts/gate-check.js, hooks/ (heads), .claude-plugin/plugin.json, lib/handoff.js, lib/guard.js — sonnet
xcodebeast/flashwright@0721c79 (README.md, docs/agents.md, packages/playwright-core/src/tools/backend/utils.ts and tab.ts, ci.yml, utils/flashwright/pack.mjs) — opus
anthropics/claude-code CHANGELOG.md (11,952 lines, grep) — sonnet
~/.local/share/claude/versions, ~/.claude.json (server names only), ~/.claude/settings.json (plugin names) — sonnet
21 web pages, written to F:/ymlab/fankeel/.fankeel/build/research/2026-11-25-mcp2-features.md — opus researcher
checklist: 1 plugin manifest: MCP server declared, skill packaging — answered
2 two earlier Claude Code release judgements — answered (no MCP decision in either)
3 mcp-toolbox-db judgement — answered (pick 3, ignore; cites "MCP 不做")
4 browser-recorder decision — answered (it is a process recorder, not browser driving)
5 render.js and browsers.js — answered
6 await.js and wait.js — answered
7 hooks/ and gate-check.js — answered (hook bodies read in part)
8 seen.json — answered (neither source seen; one unrelated hit)
9 flashwright at the pinned sha — answered, with gaps (telemetry, warm-session source, no benchmark for the 234 ms figure)
10 Claude Code changelog — answered
11 this machine — answered, one reader inference corrected; which version a new desktop Code tab session runs was not determined
12 MCP spec and Claude Code docs — answered (the 2025-11-25 tasks page was not opened)
13 direction memory and .fankeel/map.md — direction answered; map.md not answered: it was dropped from the prompt when the fan-out was cut to fit the shell's command length, and the same parts were read from source by the browser and wait-gates readers
14 open TODOs — answered (no open entry on MCP, Playwright or the recorder)
cold read: 不適用（ask human: nothing，沒有題目可讀）
ask human: nothing

## 白話

結論：影片說得太滿，更正之後的答案是——四樣裡三樣你的 Claude Code 已經有，fankeel 現在不用改，只記一筆「先觀察」的待辦；flashwright 不拿。
MCP 是讓 Claude 接外部工具的共同插座規格；「MCP 2.0」不是官方名字，官方版本用日期命名（現行 2026-07-28），「2.0」只是開發套件的版號。
已有的三樣：像家電把說明書一起裝箱的「技能包」（測試版，終端機的 2.1.332 有；你這個桌面工作階段顯示 2.1.330，還沒到）、像取餐號碼牌的「背景任務」、做到一半回頭問你的「詢問視窗」（三月就有，不是新功能，也不保證刪東西前一定會問，要看伺服器自己有沒有寫）。「檔案上傳」還沒進規格，查不到支援。
fankeel 本來就有自己的版本：技能跟外掛一起裝、交出工作後等通知、動手前請你點頭。唯一的縫是你離開或用手機作答時，外部伺服器跳出的詢問沒人接，所以記一筆觀察。
flashwright 是 Playwright（自動操作瀏覽器的工具）的加速改版，給跑大量網頁測試的人用；fankeel 不依賴 Playwright，它唯一能借的「等畫面靜下來」，fankeel 已有更嚴格的做法。

## Summary

### How the reading went

The first fan-out command failed: the shell cut it at roughly 8,000 characters. The second, compact one merged the 14 checklist lines into 8 readers (7 readers, 1 researcher), all of which answered. `.fankeel/map.md` fell out in that merge. Three facts went into `F:/ymlab/fankeel/.fankeel/build/task-20261125T080416/context.md`.

### The four features, one line each

| Feature (as a verb) | In the official spec | Claude Code | This machine now | fankeel |
|---|---|---|---|---|
| **Skills** — ship the manual in the same box as the tool | Not core. Official extension `io.modelcontextprotocol/skills` (SEP-2640 Final, stage Beta) on the 2026-07-28 revision; `skills/list`, `skills/get`, `resources/read` on `skill://` URIs | Public beta. Docs: "require Claude Code v2.1.331 or later" (mcp.md:1838). Changelog: "Added skills from MCP servers (beta)" under 2.1.332 (CHANGELOG.md:5). The 2.1.331 release page has no such line | Terminal `claude` is 2.1.332 and the binary carries the extension. This desktop session reports `AI_AGENT` 2.1.330, below the minimum. Whether any connected server serves skills: not checked | Already has the equivalent: 18 skills shipped through `"skills": "./skills/"`. No MCP server. No follow-up |
| **Tasks** — hand off long work, get called back | Experimental in 2025-11-25 (SEP-1686); moved to extension `io.modelcontextprotocol/tasks` in 2026-07-28 (SEP-2663, Beta, headed for core). Polling is the default; notifications are optional | Docs: "MCP tasks require Claude Code v2.1.304 or later" (mcp.md:507). Changelog: "Added support for MCP tasks in the terminal" in 2.1.319 (CHANGELOG.md:1833). The two disagree on the first version | Both installed versions are past either number. Needs a server that runs a call as a task; none confirmed | `scripts/await.js` and `scripts/wait.js` do this for files and sessions, not MCP calls. Cannot be replaced. No follow-up |
| **Elicitation** — stop mid-work and ask the person | Added in 2025-06-18 (`elicitation/create`); URL mode in 2025-11-25 (SEP-1036); carried by multi-round-trip requests in 2026-07-28 (SEP-2322). The spec defines asking for input, not a forced danger confirmation | 2.1.76, 14 Mar 2026, with the `Elicitation` and `ElicitationResult` hooks (CHANGELOG.md:9662) | Yes in the terminal (`elicitation/create` x42 in the binary). Whether the desktop Code tab shows the dialog: not checked | Own gates and hard stops exist; no `Elicitation` hook is registered. One watch TODO |
| **File Uploads** — put a file in the other side's hands | Absent. `experimental-ext-file-uploads` says "not part of the MCP specification and has not been proposed as a SEP"; SEP-2356 and SEP-2631 are closed | Not found. 20 "upload" lines in the changelog, none about MCP | No | No counterpart needed. No follow-up |

"Claude Code 2.1.331 supports all four" is therefore wrong on three counts: upload has no support, elicitation dates to March, and the skills line shipped in 2.1.332.

### flashwright

- **What it is:** a speed-tuned fork of Playwright 1.64.1 for people who own Playwright test suites ("Same API, same test runner", README.md:5).
- **Vitals (reader-reported, unauthenticated GitHub API):** Apache-2.0, 362 stars, created 2026-10-08, pinned commit is HEAD of 2026-11-24, 659 commits of which 550 are one author, npm `flashwright-test` 1.64.1-flashwright.12.
- **Overlap with fankeel:** only `F:/ymlab/fankeel/scripts/render.js` (the raw-CDP act runner) and `F:/ymlab/fankeel/lib/pageload.js`, on one question: how long to wait after an action.
- **Not an overlap:** `scripts/browsers.js` and the browser-recorder decision are a process recorder, not browser driving. flashwright's warm session leaves a background browser holding 0.4–1 GB (README.md:97), which is the kind of leftover that recorder watches.
- **Playwright MCP:** flashwright patches its post-action wait from a fixed 500 ms to an adaptive one, and claims a click returns in 234 ms instead of 1014 ms (docs/agents.md:79). The reader found no benchmark script for that figure.
- **Claude in Chrome:** unrelated.

Not taken, for four reasons:
1. fankeel is zero-dependency raw CDP (package.json has no dependencies; docs/90-agent/todo/render-gate.md:34 says Playwright is not a required dependency).
2. The one portable idea, `waitForQuiet` at tab.ts:603-625, would replace `await sleep(150)` at scripts/render.js:587, a gain of at most 50 ms per step. fankeel already waits for two identical screenshots after load (lib/pageload.js:67-76) and has `expect` steps that poll a condition (scripts/render.js:562-573).
3. It is seven weeks old with one main author; swapping the user's Playwright MCP for it is a supply-chain bet for sub-second savings.
4. Telemetry and outbound calls were not checked.

This is where the whole-suite direction applies: this judgement leaves faster browser driving to an outside tool. The direction memory says fankeel may grow its own, but that "the current limits still stand until the user lifts them: no database connection, zero dependencies".

### Verbs, and practices borrowed from elsewhere

- **Hand off long work, get called back.** The web-API practice is "202 Accepted plus a status URL, with an optional webhook". `await.js` already works this way: the ticket is the handoff file newer than `--since`, and the callback is the background Bash exiting (fs.watch plus a timer, 1,800 s timeout). No change.
- **Stop and ask the person.** Two practices:
  - The surgical time-out: everyone in the room pauses before the first cut, and a visiting team follows the host's checklist. Applied here, an outside asker should go through fankeel's one door, including when the user is away. This is the TODO below.
  - The bank's maker-checker rule: the one who acts is not the one who approves. fankeel already has this, since guard asks are answered by a person (hooks/mod.ts:20).
- **Ship the manual in the box.** A Unix package ships its man page with the binary. The fankeel plugin already ships skills beside its scripts. No change.

### The one TODO

- **Title:** 離開模式｜MCP 伺服器的詢問沒人接 (state: watch; ids take the form `<label>-<n>`, and `away` is an existing label).
- **Paths:**
  - `F:/ymlab/fankeel/.claude-plugin/plugin.json` — register the `Elicitation` event.
  - a new `F:/ymlab/fankeel/hooks/elicitation.js`.
  - `F:/ymlab/fankeel/hooks/guard.js:286` — the away rule to share.
  - `F:/ymlab/fankeel/hooks/inject.js` — list it at wrap-up.
  - `F:/ymlab/fankeel/hooks/gate.js:147` — the station path, if the question is forwarded to the phone.
- **Why only watch:** fankeel's skills call no MCP tool except the desktop session tools, its agents have no `mcp__` tools, and `~/.claude.json` lists only `playwright`. It becomes real when a server that asks questions is connected and a handover runs.

Two seen entries to record, neither a TODO:
- `xcodebeast/flashwright@0721c796f13d00effcf7acf5ce650af876937a63` — not taken; `waitForQuiet` noted.
- The video summary — "MCP 2.0" is a nickname; see this judgement.

### Spot-checks

All eight held except one inference:
- **repo-state:** plugin.json has `version` at :3, `skills` at :9, hooks from :11, and no `mcpServers`. Holds.
- **prior:** 2026-11-02-mcp-toolbox-db.md:104 reads "pick: 3 — Ignore". Holds.
- **browser:** scripts/render.js:257 is the one-shot `--screenshot` call. Holds. I also read :544-593 and lib/pageload.js:53-77, which is where the 150 ms sleep and the two-identical-screenshots wait come from.
- **wait-gates:** hooks/guard.js:287-290 emits `permissionDecision` of `ask`, or `deny` when away. Holds.
- **flashwright:** tab.ts:603-625 at the pinned sha is `waitForQuiet` with a MutationObserver, 100 ms quiet, capped at `maxTime`. Holds.
- **cc-changelog:** lines 5, 1833 and 9662 read as reported. Holds. I did not open its other lines, including `PreSkillShellCommand` at line 6.
- **machine:** versions 2.1.330, 2.1.331 and 2.1.332 are present and `claude --version` prints 2.1.332. Its inference that the client lacks skill-over-MCP code does not hold (see why:).
- **mcp-spec:** the research file's row 16 matches the live docs at mcp.md:507 and :1838. Holds.

### Not checked

- Which Claude Code version a new desktop Code tab session runs. The 2.1.332 binary landed at 09:48 today; the docs say to check the Code tab's own version.
- Whether any connected server serves skills, runs tasks or asks questions.
- Whether the desktop Code tab shows elicitation dialogs.
- Whether MCP-delivered skills can run inline shell commands that bypass guard.js.
- Releases 2.1.317 to 2.1.332 have had no judgement of their own; earlier ones stop at 2.1.316.
