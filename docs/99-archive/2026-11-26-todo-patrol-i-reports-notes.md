# group I reports — notes

1. `docs/README.md` index rows for the two new reports. The file is not in group I's `owns`, so this group does not edit it. Whoever holds it at land adds, beside line 610:

   | 快取重寫重量（11-26）：等子 agent、等背景指令歸零，cache-2、cache-3 關檔 | [reports/2026-11-26-cache-rewrites.md](90-agent/reports/2026-11-26-cache-rewrites.md) — *繁體中文* |
   | 別專案試跑：Trovara 一週的四個崩壞數字 | [reports/2026-11-26-trovara-trial.md](90-agent/reports/2026-11-26-trovara-trial.md) — *繁體中文* |

2. Report file name: the foreign-1 entry's 完成條件 named `2026-11-26-foreign-week.md`; the index row owns `2026-11-26-trovara-trial.md`. The plan follows the index and rewrites the entry's path (Task 2 step 4).

3. A finding outside this group, for a new TODO at land: `scripts/sessions.js` `hookErrors` counts every entry of a `system` line's `hookErrors` array, and on Trovara all 20 in the week were fankeel's own Stop-hook nudge (`fankeel: <stage> is open and nothing in the background will wake this session…`), with one non-fankeel `Failed with non-blocking status code: No stderr output` seen in the folder outside the window. So `--breakdowns` reports fankeel's own block as a hook error. Fix: skip items starting `fankeel: ` in `hookErrors` (they are blocks, not errors), and update the comment at `scripts/sessions.js:34-38` with the shape now seen (a plain string).

4. Measurements were run at plan time (read-only) into `.fankeel/build/task-20261126T085711/scratch/i-breakdowns.json` and `i-rewrites.txt`; the plan's numbers come from them. Refusal categories in the conclusion come from a separate parse of the same 14 files that counted 110 matches against the script's 83 (it reads tool results the script does not dedupe the same way), so only the order of the top two kinds is used, not counts.
