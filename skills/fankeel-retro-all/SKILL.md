---
name: fankeel-retro-all
description: Review every exported session bundle for problems that recur across tasks — this machine's and other users' — and propose skill, agent or stage-rule edits only for what recurs. Use for /fankeel-retro-all, "跑全部 retro", "回顧所有 session", or after importing a retro ZIP another user sent back.
version: 0.219.0
status: current
last_verified: 2026-11-13
source_of_truth: scripts/record.js, agents/fankeel-retro.md
---

# fankeel-retro-all

**Done when** every bundle the user picked has a retro, filed or fresh, the
recurring problems are ranked with their evidence, the report is filed with
`record.js retro --cross`, and the gate has asked about the edits.

- `<plugin>` 是本檔往上兩層；缺 script 即停並報出解析的路徑，不找替代路徑。

## 1. List

`node <plugin>/scripts/record.js sessions --list` prints one row per bundle:
its path, size, `local` or `committed`, and `retro: filed` or `retro: none`.
Ask which to read — all, or a date range — with `AskUserQuestion`.
A bundle from another machine reads `imported`, then `card: yes|no` and
`fankeel <version>`, which `record.js import` recorded.

## 2. Read

A `retro: filed` bundle costs nothing: read its `<details>` block from
the month file under `docs/90-agent/records/`, found by `<summary>retro <id8>`.

A `retro: none` bundle gets one `subagent_type: fankeel:fankeel-retro`,
on the opus its file pins, prompt `session <id8>`, `bundle <path>`, `<plugin>`, `source local|imported` as the
list says, and `card <path>` — the `project.md` beside that import's
`intake.json` in the import folder under .fankeel — or `card none`. Send at most `dispatch.inflight` in one response (eight by
default), saying how many and on which model. Only the
returns reach this context. Pipe each to
`node <plugin>/scripts/record.js retro --bundle <id8>`: the next list shows `filed`.

## 3. Rank

A problem is **recurring** when two or more bundles carry evidence for it, by
its facet. `鬼打牆`, `可平行未平行`, `關卡或驗證被跳過`, `工具故障` and `其他流程`
count from any source. `架構理解疏漏` counts only from a `local` bundle or one
with a card; the retro returns the rest as `unverified:` lines, listed in the
report and never counted toward "two or more bundles". A bundle whose
`fankeel` is older than this plugin's gets `（fankeel <version> 較舊）` after
its evidence: the problem may be fixed. Only a recurring problem gets a hunk —
five at most, by bundles — touching `skills/`, `agents/`, `lib/stages.js` or
`CLAUDE.md`. A problem seen once is a `once:` line, no hunk. Code fixes: `backlog:`
line.

Each retro also returns `rewrite:` lines, one per request that wrote an
agent's context whole again, with its cause. A cause is **recurring** when
two or more bundles carry a `rewrite:` line with it; it is one
`rewrite-cause:` line, the agents and their ×N as evidence, ranked by
bundles. It gets a hunk only when a skill or agent rule would have stopped
the wait; otherwise it is a `backlog:` line. `rewrite: none` counts toward
`<n>` and toward no cause.

The report, in this order:

    recurring: <problem> — <k>/<n> bundles — evidence: <id8> turn <t>, <id8> turn <t>
    <unified diff for it>
    once: <problem> — <id8> turn <t>
    unverified: <problem> — <id8> turn <t>
    rewrite-cause: <cause> — <k>/<n> bundles — <id8> <agent> ×<N>, <id8> <agent> ×<N>
    backlog: <what code would make it impossible> — <path>

Nothing recurring: just `clean`.

## 4. File, then the gate

Pipe the report to `node <plugin>/scripts/record.js retro --cross`, which files
it as its own section of the month's records file; keep the `#x-<date>` anchor
it prints. Ask with `AskUserQuestion`: approve the hunks, which go to one
`fankeel:fankeel-fixer` per file; turn the `backlog:` lines into TODO entries
with `todo.js new --state decision` (body ends 「完成條件：」 line; title `對象｜狀態`, description `現在：… 缺什麼：… 不補會怎樣：…`, per [reference/todo.md](../../docs/90-agent/reference/todo.md)); 匯出 ZIP 回傳; or neither. Nothing is
applied before the answer.

On 匯出 ZIP 回傳, one more `AskUserQuestion` with `multiSelect: true` and
no box preselected: 記錄全域 Node 套件 adds `--global-packages`;
保留原路徑（不換 [HOME]） adds `--keep-home`; 附上專案地圖 adds `--project-card`,
a masked `project.md` the reader needs to check architecture findings. Then run
`node <plugin>/scripts/record.js export --cross <anchor> --bundles <id8,...>`
with the bundles step 1 picked (one bundle: no `--cross`), and give the user its `export:` path and its
last line. Nothing is pushed.

## 5. 收到 ZIP

`node <plugin>/scripts/record.js import <zip>` checks every entry against its
CRC and the manifest's sha256, puts the bundles in `.fankeel/bundles/` (a name
already there is skipped) and the report in `.fankeel/imports/`. Then step 1.
A conversation that is not under `~/.claude/projects` on this machine — a retro
that returned `needs: zip`, or an older session from another computer — is asked of the
user as a ZIP. Either an export or an informal one will do: `<date>-<id8>.jsonl.gz`
at its top level, with or without a `retro.md`. Run `record.js import` on it,
then step 1; `conversation.js --bundle <file.jsonl.gz>` also reads one directly.
