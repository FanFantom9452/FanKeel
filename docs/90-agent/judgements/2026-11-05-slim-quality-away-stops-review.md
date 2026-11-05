---
judged: 2026-11-05T22:30:46.379Z
model: fable
agent: fankeel-judge
task: "fankeel-ask：skill 瘦身品質依據、刪檔/git 細分攔截、人不在時的 mod 攔截、任務默默結束的審查、survey 完整性"
session: f5b464d1-4188-432e-9392-cac31bd6b991
stage: survey
human: yes
---

# Brief 61 — How do we know the skill slim kept quality; what stops an unattended run; how to review a task that ended …

## Question

# Brief 61 — How do we know the skill slim kept quality; what stops an unattended run; how to review a task that ended on its own; is survey complete?

html: yes

## The question

The user typed (verbatim, 繁體中文):

> 你怎麼知道你Fankeel Skill瘦身後 可以保持品質甚至是更好的品質？？？？？ 刪除檔案可能也會被攔下等等 這些點都分析 沒分析的要記錄到TODO 可以在git指令再做細分嗎 然後mod攔截危險指令 但如果我人不在 要怎麼解決 另外請分析最近的修改和Session 一樣是pstack問題 任務自己默默結束了 我該怎麼做審查 review?  你推薦怎麼做 Survey階段你又如何確保你理解完整專案內容還有考量的點

Seven parts. Answer every one; anything you could not analyse goes in a **TODO candidates** list (see "What counts as an answer"). Do not file TODOs yourself — the controller files them after.

### Q1 — Evidence that the skill slim kept (or raised) quality

The slim landed as 0.163.0 (`6d94a18c`, merge `3bfbf9f4`, task-20261104T121931). It moved narrative out of `skills/*/SKILL.md` into `docs/90-agent/reference/`, added PLUGIN_PATH, lowered skill byte caps. Evidence that exists: eval baseline `cfd114290` (14 cases), `887c1e046` (cases gate-shape, handoff), `d2c7bf2d9` (after vs baseline, per case), `bf19412dc`. Regressions found after the fact: `2c2246124` (design skill gets back four rules the byte-cap trim dropped), `450c8cbbb` (two pointed-at sentences kept), `3508e21f0` (close repairs suite + citations), and `803a13fd9` (TODO to squeeze main skill to 30000).

Judge: is this evidence enough to say "quality held"? Name what it proves and what it does not (sample size, single run vs repeated, which rules have a test that fails when the rule is cut and which do not, behaviour in a real session vs eval harness, the stage agent reading reference pages it is only pointed at). Has any session since 0.163.0 shown a regression traceable to the slim? Recommend the measurement that would make "same or better" a falsifiable claim, using what the repo already has (`scripts/eval.js`, `scripts/bench.js`, `scripts/skills-check.js`, `tests/skill-size.test.js`, the rationale-link test from `a72a99bfa`).

### Q2 — Deletions (and other hard stops) blocking work

`task.js away`/`preanswer` say "push, deletions, land's merge and launching programs still ask". `hooks/mod.ts:24-33` `personDecides` sets `decider: 'person'` on a hard-stop ask, and the comment says "with nobody to ask, the engine refuses it with the hook's reason". List every hard stop (`lib/guard.js`, `hooks/guard.js`, `hooks/dispatch-gate.js`, `hooks/gate.js`), what triggers each (exact command patterns), and what happens to the run when it fires with nobody present: does the stage carry on with other work, stop cleanly with a record, or stall/end silently? Include file deletions done by agents in build/audit/land (fankeel-mover `git rm`, `rm`, `Remove-Item`, worktree cleanup).

### Q3 — Can git commands be subdivided?

Are git commands classified coarsely today? Read the patterns. Propose a finer split by actual reversibility, e.g. `git rm` of a tracked file (recoverable from HEAD) vs `rm` of an untracked file vs `git clean -fdx`; `git reset --soft/--mixed` vs `--hard`; `git checkout -- <path>` / `git restore` (drops uncommitted edits) vs `git checkout <branch>`; `git push` to `fk/*` or a new branch vs `main` vs `--force`; `git branch -d` vs `-D`; `git stash drop`; `git worktree remove --force`. Note: this repo's `.claude/settings.local.json` allows `Bash(git checkout *)` and `Bash(git reset *)` outright — say whether that bypasses any fankeel hard stop and whether it should be narrowed. State which split is worth building and which is not.

### Q4 — The mod blocks dangerous commands; what if the user is away?

Options to weigh (add others): (a) queue the hard stop — record it, skip that step, continue everything not depending on it, and list it at the next gate; (b) reach the user — phone/station (`station.remote` true on this machine, `phone.hold`, `scripts/phone.js`) with a deadline then (a); (c) make the operation reversible so it no longer needs a person — soft-delete into a trash dir under `.fankeel/`, worktree-only deletions, push only to `fk/*`; (d) a scope list approved at `task.js away` time ("deletions under these paths are fine"). Prior decisions bind this: `docs/03-decisions/2026-10-19-no-unattended-gate.md`, TODO "gate-22" (reopened unattended gates), `docs/90-agent/judgements/2026-11-02-pstack-video-summary.md`. Pick one and say what it would change.

### Q5 — Recent changes and sessions: "same pstack problem, the task ended silently"

Analyse the recent sessions and changes since 0.165.0 (releases 0.166.0–0.169.0, `git log --since=2026-11-05 --oneline`). Sessions to read (with `scripts/conversation.js`, read-only):
- `d56ac36a-986c-4115-adb0-9b17cd85567a` — "suite 紅時對回鄰座 session 主人…", worktree `.claude/worktrees/bold-clarke-b6690a`, transcript `C:/Users/user/.claude/projects/F--ymlab-fankeel--claude-worktrees-bold-clarke-b6690a/d56ac36a-….jsonl` (+30 subagents), registry `.fankeel/sessions/d56ac36a-….json` (stage land, active false, updated 2026-11-05T21:53Z), records `docs/90-agent/records/task-20261105T193750/`.
- `a8ffa107-2ca1-480a-af25-d5947703259c` — "深度調整 gate 與 mermaid 渲染…", stage land, active false, updated 19:43Z; records `task-20261105T145652`.
- also `b0b1a789…`, `a92db0b1…` if they bear on it; `.desktop-released.json` files sit beside some transcripts.

Find what "pstack problem" means in this repo's history (`docs/90-agent/judgements/2026-10-18-cursor-plugins-pstack.md`, `2026-11-02-pstack-video-summary.md`, `2026-11-04-review-findings-pstack-compose.md`) and whether these sessions show it. For each session: did it end at a gate the user answered, at a hard stop refused with nobody there, at a stage agent that returned without a handoff, at a compaction, at the desktop releasing the session, or something else? Quote the last few events (timestamps) that decide it. Say whether anything was lost (uncommitted work, unmerged worktree branch, a gate never asked).

### Q6 — How should the user review a task that finished (or stopped) while they were away?

Recommend a concrete review procedure: what to open, in what order (registry entry, `docs/90-agent/records/task-*/`, judgements, station page, `git log`/`git diff` of the merge, suite result, worktree branches left behind), and what a "silently ended" task must leave so the review is possible. Say whether an existing script already prints this (`scripts/orient.js`, `scripts/sessions.js`, `scripts/record.js`, `scripts/station.js`, `scripts/residue.js`) or what one-command report is missing. Cover also using `/code-review` on the merge range.

### Q7 — How does survey make sure it understood the whole project and the points to consider?

Read `skills/fankeel-survey/SKILL.md`, `agents/fankeel-brain.md` (survey part), `scripts/survey.js`, `scripts/orient.js`, `lib/map.js`, `.fankeel/map.md`, `scripts/context.js`. What mechanisms enforce coverage (map first, caps like 25 rows/section, reader fan-out, context.js facts), and where can survey miss something (caps truncating, map stale between lands, nothing checking that neighbouring sessions' recent merges were read, nothing listing "considerations" like hard stops/away)? Recommend at most two changes.

## Paths to read

- `skills/fankeel/SKILL.md`, `skills/fankeel-*/SKILL.md`, `docs/90-agent/reference/`, `docs/03-decisions/2026-11-05-skill-slim.md`, `docs/90-agent/records/task-20261104T121931/{design,build,verify,audit}.md`
- `docs/90-agent/judgements/2026-11-05-recent-optimizations-review.md`, `…-rejudge.md`, `2026-11-05-recent-changes-and-input-shape.md`, `2026-11-04-slim-core-concepts.md` (already judged — build on them, do not redo)
- `hooks/mod.ts`, `hooks/guard.js`, `lib/guard.js`, `hooks/dispatch-gate.js`, `hooks/gate.js`, `hooks/stop.js`, `hooks/agent-end.js`, `hooks/leave.js`, `scripts/task.js` (away, preanswer), `scripts/phone.js`
- `docs/90-agent/todo/` (445 entries; `scripts/todo.js list` prints them) — every TODO candidate must be checked as not already filed; name the existing entry's title when it is
- Plugin install: `F:/ymlab/fankeel-dist`; repo: `F:/ymlab/fankeel`. Read-only throughout; run only the repo's scripts in read-only modes and `git log/show/diff`.

## Options to pick between (the overall pick)

1. **Slim is sound; the real gap is unattended hard stops** — build the hard-stop queue (Q4 a/c) and a finer git split first.
2. **Slim's evidence is too thin** — add a falsifiable slim check first, then the hard-stop work.
3. **The silent endings come from something else** (not hard stops, not the slim) — fix that first; name it.

## What counts as an answer

- Q1: a table — claim | evidence (commit/path:line) | proves? | gap — and the one measurement to add.
- Q2+Q3: a table — hard stop | trigger pattern (path:line) | reversible? | unattended outcome | proposed split.
- Q4: the pick with what changes, and how it squares with the 10-19 decision and gate-22.
- Q5: per session — end cause | deciding events with timestamps | anything lost.
- Q6: a numbered review procedure the user can follow, plus the missing one-command report if any.
- Q7: mechanisms | where it can miss | at most two changes.
- **TODO candidates**: every point raised but not analysed or not resolved, each with a title (繁體中文), the file it would touch, a done-when, and "new" or "already filed as <title>".
- Every number measured by a reader (with the command) or marked unverified.

## Shape of the answer

The seven fields the judge agent defines, `ask human:` last (`nothing` if none), then `## 白話` (≤600 chars, 繁體中文), then `## Summary` in 繁體中文 holding all tables above. A ```chartroom fence is welcome for the hard-stop flow with and without a person present.

## Answer

pick: 1 — 瘦身站得住（落地後無可追溯的回歸），真正的缺口是人不在時的硬停：先做「硬停排隊不等人」＋ git 依可逆性細分；eval 多次重跑當第二件補上，不先擋路。
why: slim 的證據只證明大小與單一來源，不證明行為：14 案各跑 1 次、前 7/7 後 8/6、3 案量到的是權限被擋（verify.md:18, eval-after.md:42,46）；兩條掉的規則是 adversary 抓到、測試事後補（verify-2.md:14-15）。但 0.163.0 落地後沒有任何 session 的回歸能追到瘦身。
硬停四類只在預答期間生效，完全不分可逆性（lib/guard.js:399-403）；人不在時是「等人」不是拒絕（guard.js:427，11-04 夜 verify 停 40 分鐘，review:105），mod.ts:26 註解與此矛盾。
最近四個 session 全部走到 land、收工 gate 有答、紀錄已 commit；三份逐字稿是桌面端 release reason "delete" 後消失，不是任務中途死掉。「pstack 問題」在 repo 裡不是失敗模式，是三份比較外部 pstack 外掛的 judgement。
would flip if: 某個已刪逐字稿其實是 brain 無 handoff 返回或硬停無人而停（→3）；使用者要「先有品質數字才動其他」（→2）。
unread: nothing（三份逐字稿已不存在於磁碟；lib/chartroom 格式未讀，故不附 chartroom 板）
delegated: A opus — 9 個 commit `git show --stat`、docs/03-decisions/2026-11-05-skill-slim.md、records/task-20261104T121931/{design,build,verify,verify-2,audit}.md、reports/2026-11-04-skill-slim-eval-{before,after}.md；B opus — scripts/eval.js、bench.js、skills-check.js、lib/skills.js、tests/skill-size.test.js、tests/rationale.test.js、tests/eval-*.test.js、evals/、skills/*/SKILL.md 與 docs/90-agent/reference/ 位元組；C sonnet — judgements 2026-11-05-recent-optimizations-review.md、-rejudge.md、2026-11-05-recent-changes-and-input-shape.md、2026-11-04-slim-core-concepts.md；D opus — lib/guard.js、hooks/guard.js、hooks/mod.ts、hooks/dispatch-gate.js、hooks/gate.js、hooks/stop.js、hooks/agent-end.js、hooks/leave.js、lib/registry.js、scripts/task.js、.claude/settings.local.json、agents/fankeel-mover.md、reference/subagents.md、collisions.md；E sonnet — 03-decisions/2026-10-19-no-unattended-gate.md、2026-11-03-preanswered-gate.md、2026-11-05-away-entrance.md、todo/gate-22.md 等、judgements/2026-11-02-pstack-video-summary.md、scripts/phone.js、station.js、task.js profile show；F opus — d56ac36a 逐字稿尾段＋subagents、.desktop-released.json、.fankeel/sessions/d56ac36a….json、records/task-20261105T193750/、git log/worktree/branch；G opus — a8ffa107/b0b1a789/a92db0b1 的 released.json 與 registry、records/task-20261105T145652/、git log --since=2026-11-05、plugin.json 版本、worktree/branch 殘留；H sonnet — judgements 2026-10-18-cursor-plugins-pstack.md、2026-11-02-pstack-video-summary.md、2026-11-04-review-findings-pstack-compose.md、03-decisions/2026-11-04-review-findings.md、git log --grep=pstack；I sonnet — scripts/orient.js、sessions.js、record.js、station.js、residue.js、skills/fankeel-land/SKILL.md、reference/enforcement.md、code-review 外掛；J sonnet — skills/fankeel-survey/SKILL.md、agents/fankeel-brain.md、scripts/survey.js、orient.js、lib/map.js、.fankeel/map.md、scripts/context.js、lib/render.js、lib/handoff.js；K sonnet — `todo.js list --all` 與 docs/90-agent/todo/ grep
checklist: 1 Q1a 瘦身證據史 — answered；2 Q1b 測試與上限 — answered；3 Q1c 既有 judgement — answered；4 Q2/Q3 硬停清單 — answered；5 Q4 約束決定 — answered；6 Q5a d56ac36a — answered；7 Q5b a8ffa107/b0b1a789/a92db0b1 — answered（逐字稿已刪，只靠 registry 與 git）；8 Q5c pstack 意義 — answered；9 Q6 回顧工具 — answered；10 Q7 survey 覆蓋 — answered；11 TODO 去重 — answered（關鍵字 grep，非逐檔）
ask human:
  - q: 你說「任務自己默默結束了」，你在螢幕上看到的是哪一種？
    option: 收工後是我自己刪／關了那幾個對話 (assumed)
      pro: 四個 session 的 registry 都顯示收工 gate 已答、紀錄已 commit，資料吻合。
      con: 若不是你刪的，就漏掉一個桌面端自動釋放的行為。
    option: 對話自己從 Claude Desktop 消失 → pick 變 3：先查 desktop release reason "delete" 為何自動發生，並讓 leave.js 在 session 仍 active 時被釋放留一行警示
      pro: 三份逐字稿已不在、兩份相隔 4 秒被釋放，能解釋「默默」。
      con: 工作都已落地，損失只有逐字稿。
    option: 中途沒回應、也沒出 gate（像停在權限窗） → pick 仍 1，但順序改為先做硬停排隊、git 細分其次
      pro: 與 11-04 夜 verify agent 因 git push 停 40 分鐘同型。
      con: 這四個 session 的 registry 都沒有 stopped 欄位。
    reason: 逐字稿已刪，registry 只記 ended reason "other"，只有你看到的畫面能分辨。
  - q: 「瘦身後品質一樣或更好」要不要先用錢量出來，再動其他事？
    option: 改 skill 的任務在 verify 時跑三次 eval（約 US$5／次，需 API）就好 (assumed)
      pro: 只在改 skill 時付費，baseline 釘在 repo 可比。
      con: 要人記得跑，不是每次 suite 自動擋。
    option: 先有數字才動硬停 → pick 變 2
      pro: 回答你問的「你怎麼知道」。
      con: 硬停停 40 分鐘的成本已實測，量 eval 不會縮短它。
    option: 不量，靠形狀測試＋ adversary → pick 仍 1，Q1 的量測只留 skills-check 驗指標與 mutation
      pro: 零成本。
      con: 再掉一條規則沒有測試接住（recent-changes:104）。
    reason: 這是你願意為品質證據花多少錢與時間的偏好，檔案答不了。

## 白話

瘦身本身沒出事，但「品質一樣或更好」目前是說法不是量出來的；真正讓任務卡住的，是你不在時 Claude 碰到刪檔、push、合併這類「要人點頭」的指令——它不是跳過，而是站在原地等你（有一次等了 40 分鐘）。像餐廳打烊後廚師遇到一道要老闆簽名的菜，整條線就停在那。建議先改成「記下來、跳過這一步、其他事做完再一起問你」，並把 git 指令依「救不救得回來」細分（git rm 能從 HEAD 救回，就不必問）；eval 多跑幾次當第二件補。最近四個 session 都是答完「收工」才結束、紀錄都在；三份逐字稿是桌面端刪掉的，不是任務自己死掉。

## Summary

### Q1 瘦身有沒有保住品質

| 主張 | 證據 | 證明了什麼 | 缺口 |
|---|---|---|---|
| 前後 eval 無案例由過轉敗 | cfd114290、d2c7bf2d9 → `docs/90-agent/reports/2026-11-04-skill-slim-eval-{before,after}.md:8-9,28`；`records/task-20261104T121931/design.md:13` | 14 案各跑 1 次（`--runs 1`，sonnet，$1.4994）；before 7/7、after 8/6；只有 init-scout-claudemd 由過轉敗 | 單次執行無分母（`verify.md:18`「雜訊是推測」）；gate-shape、handoff、stage-skip-said 三案量到的是 headless `claude -p` 權限被擋（eval-after.md:42,46，TODO eval-2）；沒有案例檢查 plugin 路徑規則；before 報告沒留逐字稿（:10）、13/14 案是第二次嘗試（:33） |
| 位元組上限 | `tests/skill-size.test.js:16-32`；主 skill 44,043／44,100 | 不再長大 | 縮小永遠過；30,000 未達（skills-6），且 rejudge:64 證明 SKILL.md 是進站讀一次不是每回合注入，30,000 量錯對象 |
| 樣板單一來源 | `verify.md:17` PLUGIN_PATH 與 lib/stages.js 逐字一致 | 形狀 | 不是行為 |
| 套件綠燈 | `verify.md:19` 6390 pass；`verify-2.md:7` 6392 pass、1 flaky | 既有測試沒壞 | tests/ 沒有任何測試跑 stage agent（reader B grep eval/transcript/behav） |
| 掉的規則補回 | 275e395ac「verify's round-1 — restore dropped rules」；450c8cbbb | 兩條規則（ask/init/retro-all「缺 script 就停」、`[FANKEEL:CLASH]` 處置）丟了又補，測試事後加（`verify-2.md:14-15`） | 抓到的是 verify 的 adversary reviewer，不是 eval、不是測試；`audit.md:24` 搬家文字沒逐行比對；`verify-2.md:24` 新測試沒做 mutation |
| 2c2246124 design skill 四條 | commit 時間 11-04 20:24，早於 slim design spec 55ebc1ac4 20:49 | 屬更早的 design 模組化 trim（reader INFERRED） | 不是本次 slim 的回歸 |
| 3508e21f0、803a13fd9 | suite／citation 修補；TODO skills-6 | 不是規則回歸 | — |
| 落地後回歸 | `git log --since=2026-11-04` subject grep | 無 | 只比對 subject；31 處「見 docs/90-agent/reference/x」指標，skills-check 不驗指標存在（lib/skills.js:81-115） |

結論：證據證明「沒長大、單一來源、既有測試綠」，不證明「行為一樣或更好」；也沒有反證。量測建議（用 repo 既有的）：(1) `scripts/eval.js` 對 11 個可 headless 跑的案例 `--runs 3`，把 before json 釘在 `docs/90-agent/reports/` 當 baseline，加一個 compare 子命令印每案通過率差；「一樣或更好」= 沒有案例三次中掉超過一次。(2) `scripts/skills-check.js` 多一條：SKILL.md 指到的 reference 路徑必須存在（現在不驗）。(3) 對 275e395ac 加的三個測試各做一次 mutation（verify-2.md:24 承認沒做）。每回合注入量另有 inject-2 處理，不在此。

### Q2＋Q3 硬停清單與 git 細分

前提：四類硬停只在任務預答期間生效（`lib/guard.js:414-420` `preanswerOf`；`hooks/guard.js:107` 需 active entry），matcher 是 Bash｜PowerShell（plugin.json:148）；子 agent 帶父 session_id（hooks/guard.js:126-128）。

| 硬停 | 觸發（lib/guard.js） | 分可逆？ | hook 回 | 無人時 | 建議細分 |
|---|---|---|---|---|---|
| push | :400 `/\bgit\b[^\n;\|&]*\bpush\b/` | 否：main、fk/*、--force 同一類 | `permissionDecision:'ask'` + reason STOP_PREFIX（hooks/guard.js:160），寫 `stopped`（:163） | 等人、無逾時（guard.js:427「waits until you are」；review:105 實測 verify agent 停 40 分鐘） | `--force`/`-f`/`+ref`、推 main 仍停；推 `fk/*`／新分支放行（值得） |
| delete | :401 `rm\|rmdir\|del\|Remove-Item`、`git reset --hard`、`git branch -d/-D/--delete`、`land.js … clean` | 否：`git rm`（HEAD 可復原）與 `rm` 同；`-d`（git 自拒未合併）與 `-D` 同；`reset -q --hard` 漏 | 同上 | 同上 | `git rm` 已追蹤檔放行；`rm` 於 worktree 內 `.fankeel/build/`、tmp 放行；`branch -d` 放行、`-D` 停；新增 `git clean`、`checkout -- <path>`、`git restore`（丟未提交編輯）、`stash drop`、`worktree remove --force`、`reset [-q] --hard`（值得，全是正則一行） |
| merge | :402 `git merge`、`land.js … merge`、`gh pr merge` | — | 同上 | 同上 | 不拆 |
| launch | :403 Start-Process、Invoke-Item、-ComObject、wscript/cscript/mshta/explorer、行首 start、xdg-open、open -a | — | 同上 | 同上 | 不拆；`WINWORD.EXE` 直呼漏（記 TODO 即可） |
| 第四類「spec 沒列的手段」 | `lib/stages.js preanswerRule`，無正則 | — | 無機械檢查（away-entrance.md:34） | — | 不做 |
| 非硬停 deny | COMMAND_WORDS :351-357（rm/mv/cp、git add/commit/checkout/reset/stash/clean/merge…） | — | 唯讀 agent（hooks/guard.js:93）與 controlled stage 主執行緒（:142-151）一律 `deny`（lib/hook.js:56） | 立即失敗，agent 看到理由 | — |
| dispatch-gate | hooks/dispatch-gate.js:165-190 超過 `dispatch.inflight` | — | ask、decider person | 等人 | 本機 unlimited，不觸發 |

完全沒攔的：`git clean`、`reset --soft/--mixed`、`checkout -- path`、`restore`、`checkout <branch>`、`stash drop`、`worktree remove --force`、`npm publish`。agent 刪檔：fankeel-mover（agents/fankeel-mover.md:19-20）跑 git mv／merge／刪指定檔，不在 READ_ONLY_AGENTS（guard.js:304），預答期間其 `git rm` 與 merge 會 ask → 停；worktree 清理 `land.js … clean` 命中 delete → 停。

無人時實際發生什麼：guard.js:427 的 reason 說「等你回來」，`hooks/mod.ts:24-27` 註解卻說「nobody to ask → engine refuses」；repo 裡沒有逾時、沒有量測 agent 是否看到拒絕文字；唯一實測是等了 40 分鐘（review:105）。沒有任何 hook 寫「無 handoff 結束」：leave.js:89 只寫 `ended`；agent-end.js:46 只 `markEnded`；stop.js:57-61 在有未完成工作又沒問 gate 時擋一次（lib/stop.js:95-101「dispatch it … or ask the stage's gate」），第二次放行。

`.claude/settings.local.json:19` `Bash(git checkout *)`、`:43` `Bash(git reset *)`：repo 無文件證明 allow 是否越過 hook 的 ask；唯一旁證 collisions.md:221-237 是 settings deny 在 bypass/auto 下仍成立。依 Claude Code 文件，PreToolUse 的 ask/deny 先於 permission rules，所以不越過硬停——未在本 repo 驗證。重疊只有 `git reset --hard`；`git checkout -- <path>` 本來就不是硬停，allow 讓它完全無聲。建議收窄為 `git checkout -b *`、`git checkout --detach *`、`git reset --soft *`／`--mixed *`。

### Q4 人不在時怎麼辦

約束：10-19「gate 仍要問人、不加 profile 常備答案」（:8,14）已被 11-03 gate-22 重開（:30）：預答只對這個 task，push／delete／merge／launch／spec 外手段仍硬停；11-05 away-entrance 定了 `task.js away` 入口，硬停 = ask 標 `decider:'person'`，記 `stopped`（:8,18,25）。三份都沒說「等多久」。

選 (a)＋(c)：`leavingAt` 已設時，硬停回 `deny` 而非 `ask`，reason 寫「已排隊：跳過這步、繼續不依賴它的工作、在 handoff 的『還剩什麼』列出」；`stopped` 由單筆改為清單；回來摘要（band／Pane／手機卡）與下一個 gate 列出全部；同時用 Q3 的細分讓 `git rm` 已追蹤檔、worktree 內刪檔、`branch -d` 不再是硬停。與 10-19／gate-22 相容：沒有人替人答，不可逆動作仍不做，只是不再「站著等」。(b) phone/station（station.remote true、phone.hold 60）是通知層，不是決定層，留給 notify-3；(d) 範圍清單是第四類的翻版，沒有機械檢查，不做。會改：lib/guard.js `preanswerStop`、hooks/guard.js、lib/registry.js `setStopped`、三處 renderer、brain skill 一句「被排隊的指令怎麼接」、tests/mod-decider.test.js。

### Q5 最近 session 怎麼結束的

「pstack 問題」：三份 judgement（10-18:10-14、11-02:19-31、11-04:24-37）都是比較外部 cursor/plugins pstack 外掛，結論 D「保留 route 與 hooks、瘦 skill 文字」（11-04:125）；docs/ 與 .fankeel/ grep「默默結束」「silently」零命中。最接近的是 11-04:220 H3：stop.js 只在 attach.json 存在時等 phone.hold 秒——是等手機，不是默默結束。

| session | 結束原因 | 決定事件 | 損失 |
|---|---|---|---|
| d56ac36a（0.169.0，task-20261105T193750） | 正常收工 | 21:44:20Z suite 6642 pass @2dd374b9；21:45:11Z AskUserQuestion「Land→收工」；21:53:28Z 答「Wrap up — 收工 (Recommended)」（registry updated 21:53:27.944Z）；21:54:02Z `task.js down`；21:54:17Z 最後回覆；22:08:52Z desktop released reason "delete"；22:08:58Z registry `ended` reason "other" | 無：merge 2dd374b9、紀錄 a6f0a30d、worktree bold-clarke 乾淨且 HEAD 已在 main；未 push 是 profile `land.push:false`；verify brain 21:19:58Z 有 SubagentHandback；`records/task-…/` 無 land.md（紀錄在 2026-11.md） |
| a8ffa107（0.167.0，task-20261105T145652） | 正常收工 | 17:46:23Z「Land 紅燈」答「等鄰座修完再重跑」；19:42:04Z record；19:43:31Z「Land→收工」答 Wrap up；20:41:36Z released "delete"；20:41:42Z ended | 無；逐字稿已不存在 |
| b0b1a789（0.168.0） | 正常收工 | 19:26:09Z record；19:26:43Z preanswered.land「Wrap up」；20:41:32Z released "delete" | 無；`inflight` 殘留 5 筆 agent 未清（帳務） |
| a92db0b1（0.166.0） | 不明 | 14:47:47Z record；14:48:17Z land direct；14:50:16Z gateAsked land；14:50:19Z updated；14:50:53Z released "delete"；14:50:54Z ended | 工作無損（43a4373aa 已 commit）；最後 gate 有沒有答沒有證據，逐字稿已刪 |

沒有一個是硬停無人、brain 無 handoff、或壓縮造成；三份逐字稿在 release "delete" 後消失（d56ac36a 的還在）。殘留：AppData 下 6 個 fankeel-ab-run-* 可 prune；`.claude/worktrees/` 四個 agent-* 與 tune-proxy-websocket 都 detached；branch 領先 main 的四條都已 cherry-pick 或是舊修補。

### Q6 人不在時怎麼回顧

1. `node <plugin>/scripts/orient.js`：分支、dirty、最近 commit、開著的 TODO。
2. `.fankeel/sessions/<id>.json`：`stage`／`active`／`updated`／`ended.reason`／`gateAsked`／`gates[]` 最後一題的答案／`preanswered`／`stopped`／`inflight`——這五欄就能分辨「gate 答過」「停在硬停」「被釋放」。
3. `docs/90-agent/records/2026-11.md#r-<date>-<id>`：先讀「驗過・沒驗過」「還剩什麼」；再看 `docs/90-agent/records/task-*/verify.md` 尾段的 gate。
4. 紀錄裡的 merge sha：`git log --oneline <merge>^1..<merge>`、`git diff --stat <merge>^1 <merge>`。
5. suite：紀錄的 `suite: record stands @ <sha>`；再跑 `node scripts/suite.js --check`。
6. `docs/90-agent/judgements/<當日>*.md`。
7. `node scripts/residue.js` 與 `git branch --no-merged main`：殘留 worktree／分支。
8. `node scripts/station.js` 頁面看 gate 時間線（全 session 一頁，不是每 task）。
9. `/code-review`（marketplace plugins/code-review）吃的是 GitHub PR（`gh pr view/diff`），不吃本地 range；本地 merge 用 fankeel-reviewer 讀 `git diff <merge>^1..<merge>`，或先開 PR。

缺的一鍵報告：五個 script 沒有一個以 task/session id 印出上面 2-7；record.js 只有 write 沒有 show。默默結束的 task 必須留：registry `ended` + 最後 gate + `stopped`；land 前被釋放時 leave.js:89 只寫 `ended`，不留一行——這是要補的。

### Q7 survey 怎麼確保讀全

| 機制 | 位置 | 上限 | 會漏在 |
|---|---|---|---|
| 先讀 map | survey SKILL.md:56-74；lib/map.js:27-30 | nav 24、pages 30、tree 50 列／100 行 | 超過只計數「and N more」（map.js:301） |
| map 標 HEAD | lib/map.js:395；map.md:9 `generated at HEAD 2dd374b9` | 無自動重生 | 現在 HEAD a6f0a30d，已落後一個 commit；沒有 hook 在 land 後重跑 |
| survey.js 掃描 | survey.js:4-48 | 25 列／節、512KB／檔、8,000 字報告 | 非 JS 只剩檔名；只讀工作樹，不讀鄰座 git log |
| reader 扇出 | SKILL:109-126,216-234 | 數量靠判斷 | 回傳的 path:line 可能沒真的打開（SKILL:255） |
| 報告欄位 | SKILL:428-450 | 120 字 | 沒有「考量點」「硬停」「away」「鄰座最近落地」欄位；grep 零命中 |
| context.md | context.js:3-26；CAP 40 行 | 40 | 舊 sha 的事實仍被信任 |

兩個改法：(1) orient.js 與 survey 報告加一行 `git log <map HEAD>..HEAD --oneline`（map 已寫 HEAD hash，零成本），落後超過 N 個 commit 就先重跑 map；(2) survey 報告加必填「考量點」列：本 task 會碰到的硬停類別、是否會在人離開時跑、鄰座 active session 碰的路徑（registry 已有）。

### TODO 候選（控制者歸檔）

1. 硬停改排隊不等人 — lib/guard.js、hooks/guard.js、lib/registry.js、三處 renderer — done when：`leavingAt` 設時 push/delete/merge/launch 回 deny 並寫入 `stopped[]`，回來摘要與下個 gate 列出；測試 — new（away-1/away-3 只管顯示與計時）
2. git 指令依可逆性細分 — lib/guard.js HARD_STOPS — done when：`git rm` 已追蹤檔、worktree 內 rm、`branch -d` 放行；`git clean`、`checkout -- path`、`restore`、`stash drop`、`worktree remove --force`、`reset -q --hard`、`push --force` 各有分類與測試 — new（guard-4、guard-5 相鄰）
3. eval 多次執行成回歸閘門 — scripts/eval.js、evals/*/prompt.md、docs/90-agent/reports — done when：11 案 runs 3、baseline json 釘住、compare 印每案通過率差 — 部分已有：eval-1、eval-2（未跑）
4. skills-check 驗 reference 指標存在 — scripts/skills-check.js、lib/skills.js — done when：SKILL.md 內每個 `docs/90-agent/reference/*.md` 路徑解析得到 — new
5. 一鍵任務回顧報告 — scripts/task.js review 或 record.js show — done when：給 session/task id 印 registry 五欄、最後 gate 與答案、stopped、紀錄 anchor、merge sha 與 diff --stat、suite 行、當日 judgements、殘留分支 — new
6. active 中被釋放要留一行 — hooks/leave.js、hooks/agent-end.js — done when：session 仍 active 或 brain 無 handoff 時，在月紀錄或 station 留「站、最後 gate、stopped」一行 — new（stage-agents-11 done 只管 brain 停掉）
7. survey 列考量點與 map 落後 — skills/fankeel-survey/SKILL.md、scripts/survey.js、scripts/orient.js — done when：報告有 `git log <mapHEAD>..HEAD` 與考量點列 — new
8. settings.local.json 的 git checkout／reset allow 收窄 — .claude/settings.local.json — done when：改為 -b／--detach／--soft／--mixed，或有測試證明 hook ask 先於 allow — new（stage-agents-10 相鄰）
9. launch 正則補 `.exe` 直呼（WINWORD.EXE 等） — lib/guard.js:403 — new
10. 真實 auto mode 實測硬停 decider — review:58 的 pick，使用者答「現在做」（rejudge:139）；是否已做未驗證，請查 task-20261104T200130 與 away-1
11. 已存在不重開：skills-6（主 skill 壓到 30000 詳細設計）、eval-1、eval-2、guard-3/4/5、away-1/2/3、notify-3（通知做回來）、gate-22（done）、inject-2/inject-4

### 量到的數字

reader B `wc -c`：16 個 SKILL.md 共 258,487 bytes（主 skill 44,043／上限 44,100）；reference/ 18 檔共 606,693 bytes（station 144,746、subagents 95,027、sources 85,603）；reference 指標 31 處。reader K `todo.js list --all`：57 列開著；`ls docs/90-agent/todo | wc -l` 445 檔。reader A：eval before $1.4994、14 案、runs 1。未驗證：Claude Code allow 與 hook ask 的先後；a92db0b1 最後 gate 是否答過；task-20261104T200130 的硬停實測是否做了。

### 抽查結果

verify.md:18、eval.js:35、review.md:106、lib/guard.js:399-427、mod.ts:24-32、away-entrance.md:8-34、d56ac36a registry :15-18,131-134,176-178、a92db0b1 registry :125-128,158-161、pstack-compose.md:220、land SKILL.md:118-124、map.md:9、guard-4.md／gate-22.md 標頭、settings.local.json:19,43、hooks/guard.js:160-163、hooks/stop.js:57-61、lib/stop.js:93-101 — 全部與 reader 所述一致。

### 要寫進 context.md 的事實（guard hook 拒絕 judge 寫入，請控制者執行）

```
node <plugin>/scripts/context.js add "四類硬停 push/delete/merge/launch 的正則只在預答期間生效，不分 git rm 與 rm、main 與 fk/*、-d 與 -D；git clean、reset --soft、checkout -- path、restore、stash drop、worktree remove 皆不攔" --at lib/guard.js:399-403 --session f5b464d1-4188-432e-9392-cac31bd6b991
node <plugin>/scripts/context.js add "硬停 reason 說 waits until you are，mod.ts:26 註解卻說 nobody → engine refuses；實測（11-04 夜 verify 因 git push 停 40 分鐘）是等人" --at lib/guard.js:427 --session f5b464d1-4188-432e-9392-cac31bd6b991
node <plugin>/scripts/context.js add "eval 每案預設 runs 1（14 案全 runs: 1），before 7/7 after 8/6，非回歸閘門；只有 skill-size/skills-check/rationale 三個形狀測試每次跑" --at scripts/eval.js:35 --session f5b464d1-4188-432e-9392-cac31bd6b991
node <plugin>/scripts/context.js add "map.md 標 generated at HEAD，但沒有 hook 在 land 後重生；現在落後 HEAD 一個 commit" --at .fankeel/map.md:9 --session f5b464d1-4188-432e-9392-cac31bd6b991
```

## 人類的回答

answered: 2026-11-05T22:39:27.331Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你說「任務自己默默結束了」，你在螢幕上看到的是哪一種？ | 收工後是我自己刪／關了那幾個對話 | 就只是結束後停在收工 只是我希望可以快速從Station 知道做了什麼 有點像週報更小的版本 任務卡的感覺 | 分支外 |
| 「瘦身後品質一樣或更好」要不要先用錢量出來，再動其他事？ | 改 skill 的任務在 verify 時跑三次 eval（約 US$5／次，需 API）就好 | 用claude -p可以嗎 | 分支外 |
decision: 分支外 — 第二次 /fankeel-ask 帶 --record F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-05-slim-quality-away-stops-review.md

