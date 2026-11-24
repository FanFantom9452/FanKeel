---
status: design-intent
---

# worktree gc Implementation Plan — index

**Goal:** worktree 不再堆積：`residue.js --sweep` 補刪殘殼、自動清 fk／暫存／孤兒、`claude/*` 交人確認，閒置數超過 `worktree.limit` 在 orient 與 land 提醒。
**Spec:** [2026-11-24-worktree-gc-design.md](2026-11-24-worktree-gc-design.md)
**Planned at:** 4f64050d2

## 共用介面

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `lib/worktree.js` `removeWorktree` | A | A, B | `removeWorktree(root, dir, { force = false } = {}) → { removed: boolean, left: boolean, refused: string \| null }` — `removed`：git 登記已解除且目錄不在；`left`：登記解除但目錄刪不掉；`refused`：git 拒絕時的 stderr 第一行，此時目錄原封不動 |
| `scripts/residue.js` `sweep` | A | C | `sweep(root, { now = Date.now(), dryRun = false } = {}) → { removed: string[], kept: { name: string, why: string }[], orphans: string[], confirm: { branch: string, worktree: string \| null }[], idle: number }` — `dryRun` 時 `removed`／`orphans` 是「會刪」的清單，什麼都不刪；`confirm` 是符合 spec §6 的 `claude/*`；`idle` 是 spec §4 定義的閒置登記 worktree 數 |
| `scripts/residue.js` `worktreeLine` | A | C | `worktreeLine(result, limit) → string \| null` — `result` 是 `sweep` 的回傳；`idle === 0` 且清單皆空時回 `null`；否則回 `worktrees: <idle> 閒置 (<removed.length + orphans.length> 可清 — residue.js --sweep)`，`idle > limit` 時結尾加 ` — 超過 worktree.limit <limit>` |
| `residue.js --dry-run` | A | D | CLI 旗標；印 `sweepLines` 同格式，但動詞改為 `would sweep`／`would delete`，`confirm` 每條一行 `confirm <branch> <worktree 路徑或 -> — 已落地、24 小時沒動，land 時問`（沒有 worktree 時印 `-`）；結束碼 0 |
| `task.js land` 的 `worktrees:` 行 | C | D | `task.js land` 在 land 報告印 `worktreeLine(sweep(root, { dryRun: true }), limit)` 的那一行；超過上限時其下每個 kept 一行 `  kept <name> — <why>`；land gate 缺這一行就以 `past worktree.limit <n>` 退回 |
| `scripts/commit.js` | B | A | A 只讀、不改：讀 `:224-239` 現行的 remove＋重試＋補刪，`removeWorktree` 取代的形狀，讀的是 B 動手前的現狀（A 先跑） |
| `scripts/land.js` | B | A | A 只讀、不改：`:422` 一個參數的 `sweepLines(sweep(...))` 呼叫，A 改了印出的行，對照 `tests/land.test.js:129` 的逐字比對（A 先跑） |
| `scripts/task.js` | C | B | B 只讀、不改：B 的測試執行 `task.js start`，在 C 之後跑，start 已會先跑 sweep |
| `docs/01-guide/profile.md` | C | D | D 只連結、不改：`scanners.md` 連到它的 `worktree.limit` 段落（D 在 C 之後） |
| profile 鍵 `worktree.limit` | C | C, D | 整數 ≥ 1，內建 `10`；`lib/profile.js` 的鍵表一列，`desc` 為「閒置的 worktree 超過幾個就在 orient 與 land 提醒；不擋建立」 |

## Groups

| group | plan file | spec sections | owns | est. lines | interface it exposes | depends on |
|---|---|---|---|---|---|---|
| A core | [2026-11-24-worktree-gc-a-core.md](2026-11-24-worktree-gc-a-core.md) | §1（helper）、§2、§3、§4（`--dry-run`、閒置定義）、§6（confirm 清單） | `lib/worktree.js`, `scripts/residue.js`, `tests/worktree-remove.test.js`, `tests/residue-sweep-gc.test.js` | 700 | `removeWorktree`, `sweep`, `worktreeLine`, `residue.js --dry-run` | none |
| B callers | [2026-11-24-worktree-gc-b-callers.md](2026-11-24-worktree-gc-b-callers.md) | §1（commit.js、land.js 改用） | `scripts/commit.js`, `scripts/land.js`, `tests/land-worktree-remove.test.js` | 250 | none | A, C |
| C surface | [2026-11-24-worktree-gc-c-surface.md](2026-11-24-worktree-gc-c-surface.md) | §2（adopt 檢查目錄）、§4（orient、`worktree.limit` 與它的兩份文件、land 報告、gate）、§5（start 前 sweep） | `scripts/orient.js`, `lib/profile.js`, `scripts/task.js`, `hooks/gate.js`, `docs/01-guide/profile.md`, `docs/90-agent/reference/profile-keys.md`, `tests/worktree-limit.test.js`, `tests/adopt-worktree-gone.test.js` | 520 | `worktree.limit` | A |
| D docs | [2026-11-24-worktree-gc-d-docs.md](2026-11-24-worktree-gc-d-docs.md) | §6（land 的 claude/* 提問）、§2 與 §4 在 scanners.md 的說明 | `skills/fankeel-land/SKILL.md`, `docs/01-guide/scanners.md` | 100 | none | A, C |

build order: A first; then C; then B and D at once. B waits for C because its test runs `task.js start`, which C changes (start runs sweep first).
