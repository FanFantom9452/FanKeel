# group E foreign — notes for the index

The first planner named three paths group E needed and did not own. All three are now settled.

1. **`docs/01-guide/profile.md`: resolved.** The index added it to E's `owns`. Task 3 step 5 regenerates it with `node scripts/profile-table.js`, and step 6 runs tests/profile-table.test.js.

2. **`docs/90-agent/reference/profile-keys.md`: resolved.** The index added it to E's `owns`. Task 3 step 5 inserts the five `foreign.*` rows under `security.local`'s row, in that table's format. Each row's `lib/profile.js:<n>` comes from the line of `foreignFor` that reads the key, so none of the numbers is guessed. Step 6 runs tests/hook-reads-profile.test.js, then all of `node --test` (foreign-model-2's 「node --test 全綠」).

3. **`scripts/task.js:1600`, `cmdProfile` set: resolved, and it is group F's.** The index's 共用介面 row `profile.write` confirm names E as producer and F as user. E's Task 3 makes `profile.write(file, key, raw, opts)` refuse a non-local `foreign.url` unless `opts.confirm` is set. F's task.js change forwards `{ confirm: opts.confirm }` from `--confirm`. E's plan has no step that edits scripts/task.js; it lists the file under `Read:` only. Until F lands, a non-local url is refused from the CLI, which is safe.

   One thing for the plan stage to check. Line 20 of the index gives the shape as `write(root, key, value, opts)`, but lib/profile.js's `write` takes a file path as its first argument (`profile.write(profile.machineFile(cfg), …)`), not a root. E's Task 3 keeps that first argument a file. F's plan should forward `opts` only and leave the first argument as it is today.
