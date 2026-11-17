# F suite — notes for the plan session

## 2. docs-check wiring sits in Task 3, not Task 2

The index now gives F `scripts/docs-check.js`, so it runs the docs tier. It
does this by calling `suite.js --docs` as a child process, only when the tree
declares a docs tier and no `--role` is given. The reviewer asked for it in
Task 2. With it there, Task 2's three `Modify:` files read 1928 lines, which
is over READ_CAP (1500), and `.fankeel/suite.json` would make a fourth
`Modify:` past FILE_CAP (3). So Task 2 builds the mechanism: `lib/suite.js`
and `scripts/suite.js`. Task 3 does this repo's wiring: `.fankeel/suite.json`,
`scripts/docs-check.js`, the `@docs` names in `tests/sources-doc.test.js` and
the bench shards. The docs-check test (red docs tier exits 1, no tier prints
no `suite:` line) goes at the end of `tests/suite-docs-tier.test.js` in Task 3.
K reads the gone/moved lines, and they do not change. The report only gains a
trailing `suite: … (docs: not recorded)` line.

The land and verify skill text is still not F's. Land already runs the docs
tests, because the whole run covers `tests/*.test.js`.

## 3. Other live-docs tests left in the fast run

The 2026-11-17 suite-speed judgement counts three more standing reds that read
the live tree: frontmatter path (143 runs), TODO index (117 runs) and
`tests/skill-size.test.js` (59 runs). They stay in the fast run this time.
Their files are not F's, and this writer did not work out which files hold the
first two. The Coverage table has a struck row for this. Tagging them `@docs`
is one name each, and F's `DOCS_TAG`/`--docs` already support it. That would
take a follow-up TODO.
