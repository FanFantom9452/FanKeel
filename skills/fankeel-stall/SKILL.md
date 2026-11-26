---
name: fankeel-stall
description: Find what is making this computer stall — take a snapshot now, compare it with the watchdog's last two hours, name the three likeliest culprits and send the report to the phone. Use for /fankeel-stall, "幫我查卡頓", "電腦好卡", or when the user says the machine, the terminal or Remote Control has gone slow.
version: 0.261.2
status: current
last_verified: 2026-11-25
source_of_truth: scripts/stall.js, lib/stall.js, lib/stall-watch.js, lib/stall-report.js
---

# fankeel-stall

`<plugin>` is two directories up from this file. This skill proposes; it
changes nothing on the machine by itself.

1. Run `node <plugin>/scripts/stall.js watch status`. When its first line is
   `watch: not installed`, or a line starts `stale:`, the first line of your
   answer says so and gives the command that installs it for this platform,
   `node <plugin>/scripts/stall.js watch install` — no administrator needed.
   Without it there is no calm baseline: the report shows what is high now,
   not what rose.
2. Run `node <plugin>/scripts/stall.js snap`, then
   `node <plugin>/scripts/stall.js report --since 2h`, which prints the
   report's path.
3. Dispatch one `fankeel:fankeel-reader` with `model: "sonnet"`. Its prompt:
   the report's path, the `<YYYY-MM-DD>.jsonl` snapshot files beside it, and
   the question *which three processes or causes most likely made this
   machine stall, orphans and root scans first, each with the report or
   snapshot line that shows it*. It returns three culprits, one evidence
   line each. Say how many and on which model in the answer: one reader,
   sonnet.
4. Send the report file with `SendUserFile`; where that tool is not offered,
   give its path instead. In the chat write only the watchdog line from
   step 1 when there is one, the report's 可疑的長命程序 first, the three
   culprits, one line each, and its 建議.
5. Ending a process, pausing a sync or changing a setting happens only after
   the user says yes to that one action in this conversation, and one at a
   time: name the process or setting and what it will affect, wait for the
   yes, do it, then run `snap` again and give its line. A suggestion the user
   has not answered stays a suggestion.
