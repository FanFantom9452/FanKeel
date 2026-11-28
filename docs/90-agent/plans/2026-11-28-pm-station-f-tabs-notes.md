# F tabs — notes for the plan stage

Names F needs that the index's 共用介面 does not list:

1. **Mounting the tabs (F → E).** `station-ui/src/v3/pm-tabs/index.ts` calls `registerPage('pm-projects' | 'pm-reqs' | 'pm-commits' | 'pm-evidence' | 'pm-spend', PageView)` on the existing `station-ui/src/v3/pages.ts` registry. E's `main.tsx` has to eager-glob `./pm-tabs/index.ts`, the way it globs `./review/index.ts` today (station-ui/src/v3/main.tsx:11), and render `pageOf('pm-' + tab)` with `{ id, query }` as `<PmShell tab={tab}>`'s children for every tab except `tasks`. Suggested 共用介面 row: `pm-<tab>` pages | F | E | `registerPage('pm-' + tab, PageView)` from `station-ui/src/v3/pm-tabs/index.ts`.
2. **花費 stays in the shell.** F's `SpendTab` wraps `ReviewSpend` unchanged, and its controls write `#/review/spend?…` through `goV3('spend', …)` (station-ui/src/v3/review/Spend.tsx:163). Unless E's router sends `#/review/spend` (as well as `#/pm/spend`) to `<PmShell tab="spend">` with `pageOf('pm-spend')` and the hash query, the first click on 期間, 依什麼分 or 帳號 leaves the shell.
3. **API types.** E's exported type names for `fetchTasks` and `fetchThreads` are not in 共用介面. F declares structural copies in `pm-tabs/model.ts` and casts each promise once, assuming both return `Promise<{ rows, next }>`.
4. **缺 filter.** §3 R16 says 需求、Commit、證據 filter by 缺, but only an `R` item carries `gaps` in the `/station/v3/threads` row shape. F draws 只看缺 on 需求 only. On Commit, an empty `why` shows `缺` in its cell, and on 證據 an empty `proof` does.
