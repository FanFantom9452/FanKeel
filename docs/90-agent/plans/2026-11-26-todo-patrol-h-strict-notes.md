# group H strict — notes

Measured 2026-11-26 at cf4e5fd27 with CC 2.1.332, `env -u CLAUDE_CODE_CHILD_SESSION claude plugin validate . --strict`: 116 warnings, split by file as mod.ts 3, pane-agents.ts 11, pane-bar.ts 8, pane-shell.ts 3, pane-survey.ts 20 (group H, 45 in all); pane-status.ts 31, pane-svg.ts 11, pane.ts 22 (group F, 64); pane-band.ts 7 (untracked).

## Left for others

- **Group F's 64 warnings.** hooks/pane-status.ts, hooks/pane-svg.ts and hooks/pane.ts are F's. The index's 共用介面 row says "H fixes strict warnings in it only after F lands", but H's owns cell names only the `.ts` files F does not own, so H cannot list them under `Modify:`. Either F's plan clears them, or the index gives H those three files after F lands (a fourth task would also break `TASK_CAP`), or a new TODO carries them. 16 of the 64 are TS5097 on `.ts` imports (pane-status.ts :6, :8, :10, :12; pane-svg.ts :9, :11, :13, :15; pane.ts :2, :3, :5, :7, :10, :12, :14, :17, :19, :20). Use the same fix as H: `// @ts-ignore TS5097: <why>` on the line above each import. pane.ts:1469 (TS2774, `got.Svg`) is a run-time check on purpose (mod-2.md:9). It needs a `// @ts-ignore` or a `typeof got.Svg === 'function'` form, not a removal. Until these are cleared, Task 3 stops at its step 1 and mod-2 stays open.
- **hooks/pane-band.ts, 7 warnings.** It is untracked and was removed in 5ce39390e. Deleting it is a land-time 收工清單 item, not H's. Task 3 ignores it by name.

## TS5097 and tsconfig

The validator does not read any tsconfig. Four scratch copies each still printed 22 TS5097 and 116 warnings: the root tsconfig.json as is; the root one with `compilerOptions.allowImportingTsExtensions: true`; .claude-plugin/types/tsconfig.json with it; and a new hooks/tsconfig.json with it. Both tsconfig.json and .claude-plugin/types/ are gitignored as well. So H's plan does not edit `tsconfig.json`, even though the owns cell lists it.

## Suite

mod-2 says 「並考慮放進 suite」. TypeScript 7.0.2 at station-ui/node_modules/typescript reproduces the validator's findings exactly on the pure files:

```
tsc --ignoreConfig --noEmit --strict --noUncheckedIndexedAccess --target es2023 --lib es2023 --module esnext --moduleResolution bundler --skipLibCheck --types "" <files>
```

A `tests/hooks-strict.test.js` running that line, and skipping when station-ui has no node_modules, would pin it. tests/ is outside H's owns cell, so no such test is planned. It needs a row that owns the test file.

## Verified in scratch

`.fankeel/build/task-20261126T144538/scratch/h/apply.js` applies exactly the edits in Tasks 1–2 to a copy (`tf/`). On that copy, tsc over the four pure files exited 0, and the validator listed no warning for any H file (71 left = F's 64 + pane-band's 7). The 7 test files touching those modules passed 79 of 80, with 1 skipped and 0 failed.
