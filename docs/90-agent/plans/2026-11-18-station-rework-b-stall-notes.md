# B stall — notes for the index owner

## ~~`tests/stall-snap.test.js` needs to join B's owns~~ — resolved

~~Adding `parent` to every `top` row turns one existing assertion red at
`tests/stall-snap.test.js:73`; asked to add the file to row B's `owns`.~~

Granted: the index row now owns `tests/stall-snap.test.js`, and the one-line
fix to line 73 (the row gains `parent: { name: 'proc1', cmd: 'proc1' }`) is
Task 1 step 5 of the plan. No other test asserts a whole `top` row
(`tests/stall-snap.test.js:250` and `tests/suite-stall.test.js:58` pick fields).

Nothing open.
