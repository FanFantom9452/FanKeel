---
status: design-intent
task: task-20261126T144538
date: 2026-11-26
---

# TODO 全表盤點 group H — strict type warnings Implementation Plan

**Goal:** clear every `claude plugin validate . --strict` type warning in the hooks modules group H owns (45 of the 116), and make docs/01-guide/development.md carry `--strict` once the tracked hooks are clean.
**Architecture:** the warnings are all `strict` + `noUncheckedIndexedAccess` findings on indexes that are in range at run time, plus two `.ts` import specifiers; each fix is a non-null assertion, a `?? ''` on a value that is never undefined, or a widened type annotation, so no run-time behaviour changes. TS5097 cannot be cleared by any tsconfig (measured below), so the two imports in hooks/mod.ts carry `// @ts-ignore TS5097` and keep their `.ts` suffix, which the engine needs.
**Tech Stack:** Claude Code 2.1.332 (`claude plugin validate`), Node >=22.13 type stripping (package.json `engines`), TypeScript 7.0.2 at station-ui/node_modules/typescript (used only to re-check, never added as a dependency).
**Spec:** [survey.md](../records/task-20261126T144538/survey.md) — Ready mod-2; entry docs/90-agent/todo/mod-2.md.
**Planned at:** cf4e5fd27

## Global Constraints

- The hooks modules run under Node type stripping (tests import `hooks/*.ts` directly, e.g. tests/pane-bar.test.js:7): only erasable syntax — `!`, `as`, type annotations. No `enum`, no `namespace`, no parameter properties.
- No new dependency and no new file under `hooks/` (CONTRIBUTING.md:41).
- Import specifiers keep their `.ts` suffix: the engine loads them as written (docs/90-agent/todo/mod-2.md:9, 「引擎本身吃 .ts，所以不能直接拿掉副檔名」).
- The validator's compiler options are its own: on 2026-11-26 four scratch copies of the plugin (root tsconfig.json as is; root tsconfig.json with `allowImportingTsExtensions: true`; .claude-plugin/types/tsconfig.json with it; a hooks/tsconfig.json with it) each still printed 22 TS5097 and 116 warnings in all. tsconfig.json is gitignored (`.gitignore:8`) and so is .claude-plugin/types/ (its own `.gitignore`), so neither is edited. A `// @ts-ignore` on the line above an import cleared both TS5097 in a scratch hooks/mod.ts.
- Run the validator with the child-session marker cleared: `env -u CLAUDE_CODE_CHILD_SESSION claude plugin validate . --strict` (docs/90-agent/todo/mod-2.md:14).
- Files group H must not modify: hooks/pane-status.ts, hooks/pane-svg.ts, hooks/pane.ts (group F, index `## 共用介面`) and hooks/pane-band.ts (untracked leftover, removed in 5ce39390e; not this group's to delete).
- Commit messages match the profile's `commit.format`: `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:` (.fankeel/profile.json).
- An implementer runs only the test files named in its task; the parent runs `node scripts/suite.js --session <id> --fast` before committing the group.
- The TODO entry closes through `record.js write` at land, not by editing docs/90-agent/todo/mod-2.md (index, line under the build order).

## Risks

- Fixing one warning uncovers another the first one hid (a TS2488 on a destructure makes its names `any`, so hooks/pane-bar.ts:91-98 shows nothing until :88 is fixed) — Task 1 — the edits below were applied to a scratch copy on 2026-11-26 and re-checked: tsc over the four pure files exited 0, the validator listed no warning in any H file, and the 7 affected test files passed 79 of 80 (1 skipped, 0 failed). Task 1 and Task 2 each re-run the same tsc line first after editing.
- Group F's three files keep 64 warnings (16 of them TS5097) and hooks/pane-band.ts keeps 7; F's plan may not fix them — Task 3 — its first step counts the warnings outside H's files and stops without editing line 15 when any tracked file still warns.
- A test pins a hooks source line by number — Task 2 adds two comment lines to hooks/mod.ts — grep on 2026-11-26 found no `mod.ts:<n>` in tests/, lib/, scripts/ or hooks/; only hooks/pane.ts:831 cites `hooks/pane-survey.ts:90`, a comment in a file F owns, and no line in pane-survey.ts moves.

## Task 1: Clear the pure Pane helpers

Thirty-one warnings in three files with no engine import: hooks/pane-survey.ts (20), hooks/pane-bar.ts (8), hooks/pane-shell.ts (3). Every index is in range where it is read (a regex group that is not optional, `split(…, 1)[0]`, `arr[arr.length - 1]` after a length check), so the fix asserts it rather than changing the value.

**Files:**
- Modify: `hooks/pane-survey.ts` — non-null assertions on regex groups and in-range indexes at :51, :52, :55, :56, :69, :74, :84, :86, :111, :124, :127, :150, :172, :192, :194, :202
- Modify: `hooks/pane-bar.ts` — a `hex()` lookup over XTERM, assertions on `steps[0]`, `ramp[0]` and the TIERS fallback, and a widened `kinds` type in `markedBar`
- Modify: `hooks/pane-shell.ts` — assertions at :27, :55, :65
- Read: `tests/pane-survey.test.js` — keeps passing unchanged
- Read: `tests/pane-bar.test.js` — keeps passing unchanged
- Read: `tests/pane-shell.test.js` — keeps passing unchanged
- Read: `station-ui/node_modules/typescript/bin/tsc` — the re-check compiler; not a dependency of the plugin

**Interfaces:**
- Consumes: none
- Produces: `hooks/pane-survey.ts`, `hooks/pane-bar.ts`, `hooks/pane-shell.ts` with no strict warning; every exported name and signature unchanged (`hex` is module-private)

**Dispatch:** implementer, haiku — a mechanical transcription of the diffs below.

1. Run the re-check and watch it fail with 31 errors in these three files (pane-agents.ts lines in the output are Task 2's):

```sh
cd F:/ymlab/fankeel && node station-ui/node_modules/typescript/bin/tsc --ignoreConfig --noEmit --strict --noUncheckedIndexedAccess --target es2023 --lib es2023 --module esnext --moduleResolution bundler --skipLibCheck --types "" hooks/pane-survey.ts hooks/pane-bar.ts hooks/pane-shell.ts
```

2. Write the edits in `hooks/pane-survey.ts`, each `-` line replaced by its `+` line:

In `hooks/pane-survey.ts`:

```diff
-  const parts = m[2].split(' — ')
-  const last = parts.length > 1 ? parts[parts.length - 1].trim() : ''
+  const parts = m[2]!.split(' — ')
+  const last = parts.length > 1 ? parts[parts.length - 1]!.trim() : ''
-  const why = v && v[1] === 'wait' ? '等' + last.slice('waiting on'.length).trim() : paren ? paren[1] : bare(parts.slice(1, -1).join(' — '))
-  return { id: m[1], title: bare(parts[0]), why, verdict: v ? v[1] : 'other' }
+  const why = v && v[1] === 'wait' ? '等' + last.slice('waiting on'.length).trim() : paren ? paren[1]! : bare(parts.slice(1, -1).join(' — '))
+  return { id: m[1]!, title: bare(parts[0]!), why, verdict: v ? v[1] : 'other' }
-      group = h[1]
+      group = h[1]!
-      named = d[1].split('；').map(bare).filter(Boolean)
+      named = d[1]!.split('；').map(bare).filter(Boolean)
-    const hit = (lead ? byId.get(lead[1]) : undefined) ?? byTitle.get(t) ?? (lead ? byTitle.get(lead[2]) : undefined)
+    const hit = (lead ? byId.get(lead[1]!) : undefined) ?? byTitle.get(t) ?? (lead ? byTitle.get(lead[2]!) : undefined)
-    return lead ? { id: lead[1], title: lead[2], why: '', verdict: 'now' } : { id: null, title: t, why: '', verdict: 'now' }
+    return lead ? { id: lead[1]!, title: lead[2]!, why: '', verdict: 'now' } : { id: null, title: t, why: '', verdict: 'now' }
-    return { key, name: key ? KEYS.get(key[1].trim().toLowerCase()) : undefined }
+    return { key, name: key ? KEYS.get(key[1]!.trim().toLowerCase()) : undefined }
-      values.set(name, key[2])
+      values.set(name, key[2]!)
-    if (lead === null && !(key && /^[a-z]/.test(key[1])) && PROSE.test(line)) lead = line
+    if (lead === null && !(key && /^[a-z]/.test(key[1]!)) && PROSE.test(line)) lead = line
-  for (const raw of text.slice(marks[marks.length - 1].index).split(/\r?\n/).slice(1)) {
+  for (const raw of text.slice(marks[marks.length - 1]!.index).split(/\r?\n/).slice(1)) {
-    cls: (values.get('class') ?? '').trim().split(/\s+/)[0],
+    cls: (values.get('class') ?? '').trim().split(/\s+/)[0]!,
-    for (const line of m[1].split(/\r?\n/)) {
+    for (const line of m[1]!.split(/\r?\n/)) {
-      if (kv) fm.set(kv[1].toLowerCase(), kv[2].trim().replace(/^["']|["']$/g, ''))
+      if (kv) fm.set(kv[1]!.toLowerCase(), kv[2]!.trim().replace(/^["']|["']$/g, ''))
-    const first = (DONE.exec(body[at]) || ['', ''])[1].trim()
+    const first = (DONE.exec(body[at]!) || ['', ''])[1]!.trim()
```

3. Write the edits in `hooks/pane-bar.ts`. `hex` goes directly above `function step`; the TIERS fallback is the end of line 88:

In `hooks/pane-bar.ts`:

```diff
+// Every xterm number a ramp names is in XTERM; '' never draws.
+const hex = (n: number): string => XTERM[n] ?? ''
+
 function step(steps: Step[], value: number): { color: string; bold: boolean } {
-  let hit = steps[0]
+  let hit = steps[0]!
   for (const s of steps) if (s[0] <= value) hit = s
-  return { color: XTERM[hit[1]], bold: hit[2] === true }
+  return { color: hex(hit[1]), bold: hit[2] === true }
-  const [, purple, ramp] = TIERS.find((t) => window <= t[0]) ?? TIERS[TIERS.length - 1]
+  const [, purple, ramp] = TIERS.find((t) => window <= t[0]) ?? TIERS[TIERS.length - 1]!
-  let hit = ramp[0]
+  let hit = ramp[0]!
-  const color = purpled ? XTERM[201] : XTERM[hit[1]]
+  const color = purpled ? hex(201) : hex(hit[1])
-  if (used >= 95) return { color: XTERM[201], bold: true, mark: devMark(dev) }
+  if (used >= 95) return { color: hex(201), bold: true, mark: devMark(dev) }
-  const kinds = [...[...fill].map(() => 'fill' as const), ...[...track].map(() => 'track' as const)]
+  const kinds: ('fill' | 'track' | 'mark')[] = [...[...fill].map(() => 'fill' as const), ...[...track].map(() => 'track' as const)]
-    else runs.push({ text: ch, kind: kinds[i] })
+    else runs.push({ text: ch, kind: kinds[i]! })
```

4. Write the edits in `hooks/pane-shell.ts`:

In `hooks/pane-shell.ts`:

```diff
-  if (marks.length) return { ended: true, code: Number(marks[marks.length - 1][1]) }
+  if (marks.length) return { ended: true, code: Number(marks[marks.length - 1]![1]) }
-  return command.trim().split(/\r?\n/, 1)[0].replace(/\s+/g, ' ').trim()
+  return command.trim().split(/\r?\n/, 1)[0]!.replace(/\s+/g, ' ').trim()
-  const said = (description ?? '').trim().split(/\r?\n/, 1)[0].replace(/\s+/g, ' ').trim()
+  const said = (description ?? '').trim().split(/\r?\n/, 1)[0]!.replace(/\s+/g, ' ').trim()
```

5. Run the step 1 command again and watch it exit 0 with no output, then the three files' own tests:

```sh
cd F:/ymlab/fankeel && node --test tests/pane-survey.test.js tests/pane-bar.test.js tests/pane-shell.test.js
```

6. Commit: `fix(hooks): clear strict type warnings in pane-survey, pane-bar, pane-shell`.

## Task 2: Clear mod.ts and pane-agents.ts

Fourteen warnings: hooks/mod.ts (2 TS5097 on the `./compact.ts` and `./pane.ts` imports, 1 TS2488 at :72) and hooks/pane-agents.ts (11, in `agentTree`, `mainCalls` and `spendCats`). `ended[f.id]` is read once into a local so the `typeof` check narrows it; the other fixes assert in-range indexes.

**Files:**
- Modify: `hooks/mod.ts` — `// @ts-ignore TS5097` above each `.ts` import; `?? ''` on the first prompt line
- Modify: `hooks/pane-agents.ts` — :226, :228, :232, :306, :354, :356-357, :363
- Read: `tests/mod.test.js` — keeps passing unchanged
- Read: `tests/mod-decider.test.js` — keeps passing unchanged
- Read: `tests/pane-agents.test.js` — keeps passing unchanged
- Read: `tests/pane-spend.test.js` — keeps passing unchanged (covers `spendCats`)
- Read: `tests/agentends-stalled.test.js` — keeps passing unchanged
- Read: `tests/rewrite.test.js` — keeps passing unchanged
- Read: `station-ui/node_modules/typescript/bin/tsc` — the re-check compiler

**Interfaces:**
- Consumes: none
- Produces: `hooks/mod.ts` and `hooks/pane-agents.ts` with no strict warning; the TS5097 convention `// @ts-ignore TS5097: <why>` on the line above a `.ts` import, for any later file that needs it

**Dispatch:** implementer, haiku — a mechanical transcription of the diffs below.

1. Run the re-check on hooks/pane-agents.ts and watch it print its 11 errors (hooks/mod.ts needs the engine types, so the validator checks it in step 5):

```sh
cd F:/ymlab/fankeel && node station-ui/node_modules/typescript/bin/tsc --ignoreConfig --noEmit --strict --noUncheckedIndexedAccess --target es2023 --lib es2023 --module esnext --moduleResolution bundler --skipLibCheck --types "" hooks/pane-agents.ts
```

2. Write the edits at the top of `hooks/mod.ts` and in its `agent.spawn` handler:

In `hooks/mod.ts`:

```diff
 import type { Register, EngineInterface } from 'claude-code'
+// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
 import { register as compact, parentOf } from './compact.ts'
+// @ts-ignore TS5097: the engine loads a .ts import; the validator's compiler options have no allowImportingTsExtensions (2.1.332)
 import { register as pane } from './pane.ts'
-      const first = String(e.prompt ?? '').split(/\r?\n/, 1)[0]
+      const first = String(e.prompt ?? '').split(/\r?\n/, 1)[0] ?? ''
```

3. Write the edits in `hooks/pane-agents.ts` — `agentTree` (:226, :228, :232), `mainCalls` (:306), `spendCats` (:354-363):

In `hooks/pane-agents.ts`:

```diff
-    const model = ran && ran.model ? modelAlias(ran.model) : str(state.model) ? modelAlias(str(state.model)) : titled ? titled[1] : str(f.meta.model) || '?'
+    const model = ran && ran.model ? modelAlias(ran.model) : str(state.model) ? modelAlias(str(state.model)) : titled ? titled[1]! : str(f.meta.model) || '?'
-    const end = typeof ended[f.id] === 'number' && Number.isFinite(ended[f.id]) ? ended[f.id] : null
+    const was = ended[f.id]
+    const end = typeof was === 'number' && Number.isFinite(was) ? was : null
-    const node: AgentNode = { id: f.id, title: titled ? titled[3] : description, type: str(f.meta.agentType), model, effort, at, end, tokens, spend: f.spend ?? null, kids: [], stalled: false }
+    const node: AgentNode = { id: f.id, title: titled ? titled[3]! : description, type: str(f.meta.agentType), model, effort, at, end, tokens, spend: f.spend ?? null, kids: [], stalled: false }
-      const name = id ? named.get(id[1]) : ''
+      const name = id ? named.get(id[1]!) : ''
-  for (const i of exact.map((_, i) => i).sort((a, b) => exact[b] - share[b] - (exact[a] - share[a]))) {
+  for (const i of exact.map((_, i) => i).sort((a, b) => exact[b]! - share[b]! - (exact[a]! - share[a]!))) {
     if (left <= 0) break
-    if (sums[keys[i]] !== null) {
-      share[i]++
+    if (sums[keys[i]!] !== null) {
+      share[i] = share[i]! + 1
       left--
-    sums[k] === null ? null : { usd: sums[k] as number, share: total > 0 ? share[i] : null, reports: reports[k], ...(unpriced.has(k) ? { partial: true as const } : {}) }
+    sums[k] === null ? null : { usd: sums[k] as number, share: total > 0 ? share[i]! : null, reports: reports[k], ...(unpriced.has(k) ? { partial: true as const } : {}) }
```

4. Run the step 1 command again and watch it exit 0, then the tests that load these two files:

```sh
cd F:/ymlab/fankeel && node --test tests/mod.test.js tests/mod-decider.test.js tests/pane-agents.test.js tests/pane-spend.test.js tests/agentends-stalled.test.js tests/rewrite.test.js
```

5. Run the validator and check that neither `hooks\mod.ts` nor `hooks\pane-agents.ts` has a `Found <n> warnings` line under its `Validating hooks:` heading:

```sh
cd F:/ymlab/fankeel && env -u CLAUDE_CODE_CHILD_SESSION claude plugin validate . --strict 2>&1 | grep -E "^Validating hooks|Found [0-9]+ warn"
```

6. Commit: `fix(hooks): clear strict type warnings in mod.ts and pane-agents.ts`.

## Task 3: development.md carries --strict

Depends on Task 1, Task 2 and group F. mod-2's done condition is 0 type warnings on the hooks module and development.md:15 reading `claude plugin validate . --strict`. Writing `--strict` into the guide while a tracked file still warns would document a command that fails, so the edit waits on the count.

**Files:**
- Modify: `docs/01-guide/development.md` — :3 `last_verified`, :15 the validate line, and one paragraph after the command fence

**Interfaces:**
- Consumes: `hooks/pane-survey.ts`, `hooks/pane-bar.ts`, `hooks/pane-shell.ts` with no strict warning (Task 1); `hooks/mod.ts` and `hooks/pane-agents.ts` with no strict warning (Task 2)
- Produces: none

**Dispatch:** implementer, haiku — a guarded doc edit; the text is below.

1. Run the validator and list every file that still warns:

```sh
cd F:/ymlab/fankeel && env -u CLAUDE_CODE_CHILD_SESSION claude plugin validate . --strict 2>&1 | grep -E "^Validating hooks|Found [0-9]+ warn"
```

   If any file other than `hooks\pane-band.ts` (untracked; it goes at land) has a `Found <n> warnings` line, stop here: change nothing, and return those file names with their counts. mod-2 stays open and the parent records the rest at land.

2. Write the edits in `docs/01-guide/development.md`: the frontmatter date and the second command of the fence at :13-17:

In `docs/01-guide/development.md`:

```diff
-last_verified: 2026-11-14
+last_verified: 2026-11-26
 npm test
-claude plugin validate .
+claude plugin validate . --strict
 knip
```

3. Write the paragraph that says why, as a new paragraph after the blank line under the fence that closes at :17:

In `docs/01-guide/development.md`:

```md
`--strict` fails on any type warning in the hooks modules (CC 2.1.323 type-checks a plugin's TypeScript hooks module), so a new `.ts` file under `hooks/` has to pass `strict` with `noUncheckedIndexedAccess`. Run it with the child-session marker cleared — `env -u CLAUDE_CODE_CHILD_SESSION claude plugin validate . --strict` — since a terminal that inherits it writes no transcript. The validator uses its own compiler options and reads no tsconfig, so an import of another `.ts` file carries `// @ts-ignore TS5097: <why>` on the line above it (hooks/mod.ts) and keeps its `.ts` suffix, which the engine loads as written. The LICENSE and icon lines under `Plugin directory checks` do not change the result.
```

4. Run the step 1 command again and check that the `✘ Validation failed` line is gone from the full output:

```sh
cd F:/ymlab/fankeel && env -u CLAUDE_CODE_CHILD_SESSION claude plugin validate . --strict 2>&1 | tail -3
```

5. Commit: `docs(dev): validate with --strict once the hooks modules are clean`.

## Coverage

| spec | task |
|---|---|
| mod-2 mod｜strict 型別警告 — reader 實跑 `claude plugin validate . --strict` 得到 116 條警告 — the 45 in H's files (mod.ts 3, pane-agents.ts 11, pane-bar.ts 8, pane-shell.ts 3, pane-survey.ts 20) | Task 1, Task 2 |
| TS5097 找出正確設法 (check first whether it clears via tsconfig allowImportingTsExtensions) | Task 2 — tsconfig measured not to apply; `// @ts-ignore TS5097` on the import line |
| docs/01-guide/development.md:15 沒有 `--strict` | Task 3 |
| the 64 warnings in hooks/pane-status.ts (31), hooks/pane-svg.ts (11), hooks/pane.ts (22) | struck — group F owns those files; listed as left in the notes file, and Task 3 stops while they warn |
| hooks/pane-band.ts (7 warnings) | struck — untracked leftover, not this group's to delete; removed at land |
| 並考慮放進 suite | struck — a test running tsc needs a file under tests/, which this group does not own; see the notes file |
