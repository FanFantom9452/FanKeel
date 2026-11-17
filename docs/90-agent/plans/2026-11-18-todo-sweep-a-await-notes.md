# A await — notes for the session holding the plan stage

## 1. `tests/await-timeout.test.js` must change with await-29, and it is not in A's owns

`tests/await-timeout.test.js:56-66` (`a timeout while a subagent file moved during the wait is busy`) moves `agent-a2.jsonl` — the stage agent's **own** transcript (the mark's `agentId` is `a2`). await-29's fix (Task 1) leaves `o.own` out of the busy snapshot, so that test turns red: it will print `timeout`, not `busy`. No other row owns the file.

Ask: add `tests/await-timeout.test.js` to row A's `owns`, and Task 1 changes line 61 to move a child's file instead:

```js
    setTimeout(() => at(path.join(config, 'projects', 'F--x', SID, 'subagents', 'agent-c7.jsonl'), Date.now() + 5000), 100);
```

and the comment on line 60 to `// Written after the wait began: a subagent the stage agent dispatched is working.`

Resolved 2026-11-18: the index now gives row A the file; Task 1 step 8 makes this change and step 9 expects all green.

## 2. Lint lines left: all other-group

`ledger.js --plan … lint` prints 21 findings: 13 `promise with no task` (design §1–§4, Pane — P1/P2) and 8 `flow F1…F8` (Pane flows — P1/P2). The plan's `**Spec:**` is design.md because the index names it; A's own spec is the four TODO files, covered in its `## Coverage`.

## 3. Dispatch

Both tasks are `implementer, sonnet` (the profile has no `dispatch.floor`, so the builtin `sonnet` is the floor). The survey marked the task `class: architectural`; if `dispatchFor` is meant to apply that class here, it raises the floor to `opus, high` and both lines change to match.
