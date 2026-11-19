# C guard — notes

`tests/guard.test.js:716-722` (test 'any other subagent is let through on a stage nobody controls') asserts, with an active task seeded:

    assert.equal(run(root, dispatch(root, 'general-purpose')), '');

Its `dispatch` helper (`tests/guard.test.js:672-677`) sends no `model`, so once group C's guard lands this assertion fails: §4 denies exactly that call. `tests/guard.test.js` is now in C's `owns`, and C's Task 1 step 6 applies this one-line replacement (line 721 only), with step 7 running `tests/guard.test.js` beside `tests/guard-model.test.js`:

    assert.equal(run(root, Object.assign(dispatch(root, 'general-purpose'), { tool_input: { subagent_type: 'general-purpose', model: 'sonnet', description: 'stage agent', prompt: 'design' } })), '');

The test's point (a non-brain subagent passes the brain check) stays intact; the model-less case is covered by `tests/guard-model.test.js`.

No other existing test sends a model-less general-purpose/claude/untyped Agent call through hooks/guard.js with an active task (grep of tests/ for `tool_name: 'Agent'|'Task'` and `general-purpose`, at c6588d8).
