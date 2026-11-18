# group I spend — notes for the index owner

Task 1 lists two paths under `Modify:` that are not in row I's `owns` cell. No other row owns them, so nothing collides, but the index row should be widened to:

`station-ui/src/lib/spend.ts`, `station-ui/src/lib/spend.test.ts`, `assets/station-v2/app.js`, `tests/station-spend-account-name.test.js`

Why each one is needed:

- `station-ui/src/lib/spend.test.ts` — station-ui's unit tests are vitest files beside the source (`station-ui/src/**/*.test.ts(x)`), and the repo suite runs them all through `tests/station-v2-ui.test.js:13` (@slow, when `station-ui/node_modules` is installed — it is). `spend.ts` imports `@/lib/model.js` (a vite alias), so a plain `node --test` file cannot import `accountsOf`. The behavioural test therefore lives here. It also has to change regardless: `:62` and `:65` assert the old `'03:00 帳號'` and turn red the moment `spend.ts` changes.
- `assets/station-v2/app.js` — the bundle is committed (`station-ui/vite.config.ts:4`) and is what the station serves; it currently contains `name:t[e.key]||e.hm+\` 帳號\``. Without `npm --prefix station-ui run build` the user never sees the new name. A rebuild writes all three files in `assets/station-v2/`; the plan expects only `app.js` to differ and stops if `app.css` or `index.html` change.

`tests/station-spend-account-name.test.js` (in owns) is kept as a node test that checks the source text and that the committed bundle was rebuilt — the one thing the vitest cannot see.

Lint's 6 findings are all group H's (§1, §2, F1, F2).
