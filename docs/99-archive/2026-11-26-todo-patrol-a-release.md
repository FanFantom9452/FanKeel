---
status: current
task: task-20261126T085711
date: 2026-11-26
---

# TODO 全表盤點 11-26 — group A release Implementation Plan

**Goal:** put the already-committed 0.256.0 on the installed plugin so the Pane TODO picks (pane-34, pane-35) show, and record the check in one report.
**Architecture:** no source change. The session pulls the clean dist clone from source main, updates the marketplace and the plugin, greps the new cache's `hooks/pane.ts` for `GATED`, and writes what it saw to `docs/90-agent/reports/2026-11-26-release-check.md`. The user then restarts Claude Code and checks the Pane TODO tab at the next gate; the session appends their answer to the same report.
**Tech Stack:** git, the `claude` CLI (`claude plugin marketplace update`, `claude plugin update`), Git Bash.
**Spec:** [2026-11-26-todo-patrol-design.md](2026-11-26-todo-patrol-design.md)
**Planned at:** eb7009bb5

## Global Constraints

- Version is already `0.256.0` in source: `.claude-plugin/plugin.json:3` and `package.json:3`; commit fba396367 `chore: 0.256.0 - TODO patrol 11-25 (feature, minor)`. **No version bump** in this group (spec §1) — do not run `scripts/version.js`.
- The dist clone `F:/ymlab/fankeel-dist` is at `0.255.0` (`F:/ymlab/fankeel-dist/.claude-plugin/plugin.json:3`); its only remote is `origin F:/ymlab/fankeel`, so `pull --ff-only` takes source `main` as it stands.
- Never run `scripts/version.js` from `F:/ymlab/fankeel-dist` — it bumps the dist copy, not the repo (memory, 2026-11-05).
- `.fankeel/profile.json:3` `"land.push": false` — nothing is pushed anywhere.
- The source of the fix: `hooks/pane.ts:832` `const GATED = /^\`{3}json gate\r?$/m` and `:852`; `hooks/pane-survey.ts:70`; commits 182118e20, e3a35ec6f.
- Installed cache today holds `0.254.5`, `0.254.7`, `0.255.0` under `~/.claude/plugins/cache/fankeel/fankeel/`; the target is `0.256.0`.
- Reports live in `docs/90-agent/reports` (`role: report`, `.fankeel/map.md` filing), frontmatter `status: current` and `last_verified: <date>` as in `docs/90-agent/reports/2026-11-26-todo-patrol.md:1-4`; written in 繁體中文.
- Do not touch the dist clone's untracked `assets/station/chart.js` and `assets/station/dash.js` (removed from source in a76361f4f, untracked in dist; they do not block the pull).

## Risks

- The dist clone has local edits or a diverged history, so `--ff-only` refuses — Task 1 — step 1 runs `git -C F:/ymlab/fankeel-dist status -sb` first and stops on any `M` line or `ahead`, writing it to the report instead of forcing.
- A neighbour session's commit lands on source main between plan and build, so dist pulls past eb7009bb5 — Task 1 — step 2 records the dist HEAD it actually got; the check is `GATED` in the cache, not a specific sha.
- `claude plugin update` leaves the cache at `0.255.0` (marketplace not refreshed) — Task 1 — step 4 lists the cache directory and fails the check if `0.256.0` is absent.
- The `claude` CLI inherits `CLAUDE_CODE_CHILD_SESSION` from this terminal — Task 1 — steps 3 and 4 run with `env -u CLAUDE_CODE_CHILD_SESSION` (memory: child-session marker).

## Task 1: Ship 0.256.0 to the installed plugin and write the check

**Files:**
- Modify: `docs/90-agent/reports/2026-11-26-release-check.md` — new report: dist HEAD before and after, the two `claude plugin` outputs, the cache listing, the `GATED` grep
- Read: `F:/ymlab/fankeel-dist/.claude-plugin/plugin.json` — version before and after the pull
- Read: `hooks/pane.ts` — the `GATED` line (`:832`) the cache copy must match

**Interfaces:**
- Consumes: none
- Produces: `docs/90-agent/reports/2026-11-26-release-check.md` with a `## 使用者確認` heading left as `待使用者重開後確認` for Task 2

**Dispatch:** in-session — the `claude plugin` commands act on this machine's installed plugin and the session holding the plan already has the state; nothing here is worth a fresh context.

1. Check the dist clone is clean and behind, nothing ahead:

```
git -C F:/ymlab/fankeel-dist status -sb
git -C F:/ymlab/fankeel-dist log --oneline -1
grep -n '"version"' F:/ymlab/fankeel-dist/.claude-plugin/plugin.json
```

Expected: `## main...origin/main` with only `??` lines (the two `assets/station/*.js`), version `0.255.0`. Any `M` line or `[ahead` — stop, write it under `## 結果` and do not pull.

2. Pull:

```
git -C F:/ymlab/fankeel-dist pull --ff-only
git -C F:/ymlab/fankeel-dist log --oneline -1
grep -n '"version"' F:/ymlab/fankeel-dist/.claude-plugin/plugin.json
```

Expected: `Fast-forward`, HEAD at source main (eb7009bb5 or a later neighbour commit), version `0.256.0`.

3. Refresh the marketplace:

```
env -u CLAUDE_CODE_CHILD_SESSION claude plugin marketplace update fankeel
```

Expected: a line saying the `fankeel` marketplace updated.

4. Update the plugin and check the cache:

```
env -u CLAUDE_CODE_CHILD_SESSION claude plugin update fankeel@fankeel
ls ~/.claude/plugins/cache/fankeel/fankeel/
grep -n "GATED" ~/.claude/plugins/cache/fankeel/fankeel/0.256.0/hooks/pane.ts
grep -n '"version"' ~/.claude/plugins/cache/fankeel/fankeel/0.256.0/.claude-plugin/plugin.json
```

Expected: `0.256.0` in the listing; `832:const GATED = /^\`{3}json gate\r?$/m` and `852:` lines; version `0.256.0`. No `0.256.0` directory or no `GATED` line is a failed check: write it as failed in step 5, do not retry with other commands.

5. Write the report, filling each `<…>` with the exact line the command printed. In `docs/90-agent/reports/2026-11-26-release-check.md`, write:

```md
---
status: current
last_verified: 2026-11-26
---

# 發版 0.256.0 檢查（11-26）

一句話：0.256.0 已經在原始碼 commit（fba396367），這次只把它送到已安裝的外掛，讓 Pane TODO 分頁的盤點清單（pane-34、pane-35）看得到。沒有升版號。

## 做了什麼

| 步驟 | 指令 | 印出 |
|---|---|---|
| dist 拉之前 | `git -C F:/ymlab/fankeel-dist log --oneline -1` | `<sha subject>`，版本 `0.255.0` |
| dist 拉 | `git -C F:/ymlab/fankeel-dist pull --ff-only` | `<Fast-forward 行>`，HEAD `<sha>`，版本 `0.256.0` |
| marketplace | `claude plugin marketplace update fankeel` | `<印出的行>` |
| 外掛 | `claude plugin update fankeel@fankeel` | `<印出的行>` |
| cache 目錄 | `ls ~/.claude/plugins/cache/fankeel/fankeel/` | `<目錄清單>` |
| GATED | `grep -n GATED …/0.256.0/hooks/pane.ts` | `<832: 行>`、`<852: 行>` |

## 結果

已安裝外掛的 `hooks/pane.ts` 帶 `GATED`：<是｜否，原因>。

## 使用者確認

待使用者重開後確認。
```

6. Commit the report:

```
git -C F:/ymlab/fankeel add docs/90-agent/reports/2026-11-26-release-check.md
git -C F:/ymlab/fankeel commit -m "docs: task-20261126T085711 release 0.256.0 check"
```

## Task 2: User restarts Claude Code and opens the Pane TODO picks

**Files:**
- Modify: `docs/90-agent/reports/2026-11-26-release-check.md` — replace `## 使用者確認`'s body with what the user said

**Interfaces:**
- Consumes: `docs/90-agent/reports/2026-11-26-release-check.md` from Task 1, `## 結果` saying `是`
- Produces: none

**Dispatch:** user — restarting Claude Code and clicking the Pane TODO tab at a live gate are the user's own hands; no subagent can see the Pane.

1. Tell the user: restart Claude Code so it loads 0.256.0; at the next gate of this round, open the Pane TODO tab. Ask two things: do the survey picks show (pane-34), and does each pick open its entry (pane-35).
2. Write their answer. In `docs/90-agent/reports/2026-11-26-release-check.md`, replace the `## 使用者確認` section with:

```md
## 使用者確認

- 盤點清單出現（pane-34）：<是｜否：使用者看到的>
- 每一項點得開（pane-35）：<是｜否：使用者看到的>

兩項都是，pane-34、pane-35 在 land 時以 182118e20、e3a35ec6f 關掉；任一項否，那一條重開，內文寫上使用者看到的。
```

3. Commit:

```
git -C F:/ymlab/fankeel add docs/90-agent/reports/2026-11-26-release-check.md
git -C F:/ymlab/fankeel commit -m "docs: task-20261126T085711 pane picks checked by user"
```

## Coverage

| promise | task |
|---|---|
| pane-34 「Pane TODO｜survey 開著卻空白」 and pane-35 「Pane 本輪 TODO｜點不開」: the fixes are in source | Task 1 |
| Then the user restarts Claude Code and, at the next gate of this round, opens the Pane TODO tab | Task 2 |
| the installed plugin carries the Pane fix | Task 1 (the `GATED` grep), Task 2 (the user sees the picks open) |
