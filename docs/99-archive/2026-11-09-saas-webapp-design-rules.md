---
status: current
last_verified: 2026-11-09
---

# SaaS 與網頁版 App 設計規則 Implementation Plan

**Goal:** mockup 畫桌面 SaaS 或可安裝的網頁版 App 時，有帶來源、可逐條檢查的頁型規則。
**Architecture:** 新增 `saas` 規則模組，由 `design-traits.js --saas` 載入；`mobile-web` 模組補 installable web app 規則。規則文字由研究表 `saas-sources.md` 以腳本產生，不手抄。
**Tech Stack:** Node >=22.13，`node:test`，零 runtime dependency。
**Spec:** [2026-11-09-saas-webapp-design-rules-design.md](2026-11-09-saas-webapp-design-rules-design.md)

## Global Constraints

- `package.json` `engines.node` 為 `>=22.13`，`dependencies` 為空，不得新增依賴。
- 程式碼縮排 4 空格，`'use strict'`，CommonJS，測試用 `node:test` 與 `node:assert/strict`（`tests/design-rules.test.js:1-7`）。
- `skills/fankeel-design/rules/` 下的模組清單由 `tests/design-rules.test.js:11,16` 鎖定，新增模組必須同時更新 `MODULES`。
- 每條規則以來源 tag 結尾，tag 必須在 `tests/design-rules.test.js:12` 的 `TAGS` 內。
- 規則模組不得設定 line-height 或 letter-spacing 的數值（`tests/design-rules.test.js:28-29`）。
- commit 訊息第一行符合 profile 的 `commit.format`：`^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`。
- `skills/fankeel-design/SKILL.md` 上限 16900 bytes（`tests/skill-size.test.js:25`），目前 16893，淨增不得超過 7。

## Risks

- 研究表某列含多餘的 ` | ` 導致欄位切錯 — Task 1、Task 3 — 產生腳本對列數做 assert，數量不符即失敗。
- 研究檔位於 gitignored 的 `.fankeel/build/`，worktree 內不存在 — Task 1、Task 3 — 腳本用絕對路徑 `F:/ymlab/fankeel/.fankeel/build/...` 讀取。
- `SKILL.md` 只剩 7 bytes 額度 — Task 2 — 同一步刪掉與 `agents/fankeel-mockup.md:18` 重複的句子，再跑 `tests/skill-size.test.js`。
- `operate.md` 的五項導覽上限與側欄規則衝突 — Task 1 — `saas.md` 開頭聲明五項上限只適用水平列，`operate.md` 不改。

## Task 1: saas 規則模組

**Files:**
- Modify: `skills/fankeel-design/rules/saas.md` — 新檔，由步驟 4 建立；SaaS 頁型的 Draw 與 Review
- Modify: `tests/design-rules.test.js` — `MODULES` 加 `saas`，`TAGS` 加來源
- Test: `tests/design-rules-saas.test.js`
- Read: `.fankeel/build/task-20261108T232717/saas-sources.md` — 規則來源表，第 1 至第 8 節

**Interfaces:**
- Consumes: none
- Produces: `skills/fankeel-design/rules/saas.md`，模組名 `saas`

**Dispatch:** implementer, sonnet — 腳本已寫在 plan 內，執行加測試。

1. Write the failing test. In `tests/design-rules-saas.test.js`, write:

```js
'use strict';
// skills/fankeel-design/rules/saas.md: rules for a SaaS product's screens.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules', 'saas.md');
const COVERED = [/sortable/, /filter/i, /bulk/i, /column/i, /step/i, /valid/i, /password/i, /recovery/i, /expir/i, /invoice/i, /seat/i, /cancel/i, /danger/i, /sidebar/i, /breadcrumb/i, /search/i, /palette/i, /notification/i, /toast|success message/i, /dark/i, /density/i, /600/, /rows-per-page/, /URL/, /factor/i, /sign-in/, /sign-up/, /billing/i];
const DRAW_ONLY = [/top bar/, /plan change/];

test('saas has Draw and Review, every rule tagged', () => {
    const text = fs.readFileSync(FILE, 'utf8');
    assert.match(text, /^## Draw$/m);
    assert.match(text, /^## Review$/m);
    const bullets = text.split('\n').filter((l) => l.startsWith('- '));
    assert.equal(bullets.length, 168);
    for (const b of bullets) assert.match(b, /\[[a-z0-9-]+\]\s*$/, 'untagged: ' + b);
});

test('every covered topic appears in both Draw and Review', () => {
    const [draw, review] = fs.readFileSync(FILE, 'utf8').split(/^## Review$/m);
    for (const re of COVERED) {
        assert.match(draw, re, 'Draw lacks ' + re);
        assert.match(review, re, 'Review lacks ' + re);
    }
    for (const re of DRAW_ONLY) assert.match(draw, re, 'Draw lacks ' + re);
});

test('saas says the sidebar rules win over the five-item cap', () => {
    assert.match(fs.readFileSync(FILE, 'utf8'), /five-item cap applies to horizontal bars/);
});
```

2. Run it and watch it fail:

```
node --test tests/design-rules-saas.test.js
```

3. Update the module list. In `tests/design-rules.test.js`, replace lines 11 and 12 with:

```js
const MODULES = ['operate', 'saas', 'mobile-web', 'motion', 'a11y', 'data-extremes'];
const TAGS = new Set(['interface-design', 'build-dashboard', 'better-layout', 'refactoring-ui', 'taste', 'impeccable', 'mobile-native', 'ios-hig', 'emil', 'animation-performance', 'addy-a11y', 'better-accessibility', 'wcag', 'break-ui', 'owasp', 'nist', 'govuk', 'nngroup', 'baymard', 'mdn', 'webdev', 'apg', 'material', 'primer', 'cloudscape', 'patternfly', 'github', 'linear', 'stripe', 'workbox', 'pleo']);
```

Also rename that file's test title `the five modules exist` to `the modules exist`.

4. Generate the module from the research table. Run from the repository root:

```bash
node - <<'EOF'
const fs = require('fs');
const src = fs.readFileSync('F:/ymlab/fankeel/.fankeel/build/task-20261108T232717/saas-sources.md', 'utf8');
const titles = { 1: 'Data tables', 2: 'Forms', 3: 'Sign-in and accounts', 4: 'Settings and billing', 5: 'Navigation shell', 6: 'Notifications', 7: 'Theme and density', 8: 'Breakpoints' };
const counts = { 1: 11, 2: 12, 3: 16, 4: 11, 5: 12, 6: 7, 7: 10, 8: 5 };
const clean = (s) => s.replace(/\s*\(See Conflicts[^)]*\)/, '').trim();
const parts = src.split(/^### (\d+)\. .*$/m);
const draw = [], review = [];
for (let i = 1; i < parts.length; i += 2) {
    const n = Number(parts[i]);
    if (!titles[n]) continue;
    const rows = [...parts[i + 1].matchAll(/^\| [A-Z]\d+ \| (.+?) \| (.+?) \| ([a-z]+) \| /gm)];
    if (rows.length !== counts[n]) throw new Error(`section ${n}: ${rows.length} rows`);
    draw.push(`\n### ${titles[n]}\n`, ...rows.map((r) => `- ${clean(r[1])} [${r[3]}]`));
    review.push(`\n### ${titles[n]}\n`, ...rows.map((r) => `- ${clean(r[2])} [${r[3]}]`));
}
const head = `---
status: current
last_verified: 2026-11-09
source_of_truth: distilled on 2026-11-09 from the sources named by each tag (OWASP, NIST 800-63B, WCAG 2.2, WAI-ARIA APG, GOV.UK, NN/g, Baymard, MDN, web.dev, Cloudscape, Primer, PatternFly, GitHub, Linear, Stripe, Android window size classes, Pleo); see docs/90-agent/plans/2026-11-09-saas-webapp-design-rules-design.md
---

# saas — rules for a SaaS product's screens

Loaded by a mockup when \`scripts/design-traits.js --saas\` returns \`saas\`, after the guide and \`operate\`. The guide's Type rules for CJK text win over every line here; this module sets no line-height, letter-spacing or font size.
Where this module and \`operate\` differ on navigation, the rules here win: the five-item cap applies to horizontal bars, and a sidebar is grouped instead.

## Draw
`;
fs.writeFileSync('skills/fankeel-design/rules/saas.md', head + draw.join('\n') + '\n\n## Review\n' + review.join('\n') + '\n');
EOF
```

5. Run it and watch it pass:

```
node --test tests/design-rules-saas.test.js tests/design-rules.test.js
```

6. Commit: `feat: saas design rule module`

## Task 2: --saas 載入

**Files:**
- Modify: `lib/designtraits.js` — `traits` 接受 `opts.saas`
- Modify: `scripts/design-traits.js` — 新增 `--saas`
- Modify: `skills/fankeel-design/SKILL.md:109-113` — 說明 `--saas` 與使用時機
- Test: `tests/design-traits-saas.test.js`

**Interfaces:**
- Consumes: none
- Produces: `traits(dir, { saas: true })` 回傳的陣列含 `{ name: 'saas', why: '--saas' }`，排在 `operate` 之後；CLI 旗標 `--saas`

**Dispatch:** implementer, sonnet — 三處小改，plan 附完整內容。

1. Write the failing test. In `tests/design-traits-saas.test.js`, write:

```js
'use strict';
// lib/designtraits.js and scripts/design-traits.js: the saas module.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { traits } = require('../lib/designtraits.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'design-traits.js');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'traits-saas-'));

test('saas comes after operate only when asked for', () => {
    const dir = tmp();
    assert.deepEqual(traits(dir, { surface: 'operate', saas: true }).map((t) => t.name), ['operate', 'saas', 'a11y', 'data-extremes']);
    assert.deepEqual(traits(dir, { surface: 'operate' }).map((t) => t.name), ['operate', 'a11y', 'data-extremes']);
});

test('--saas prints the module path, and that file exists', () => {
    const out = execFileSync(process.execPath, [SCRIPT, '--project', tmp(), '--saas'], { encoding: 'utf8' });
    const line = out.split('\n').map((l) => l.split('\t')).find((l) => l[0] === 'saas');
    assert.ok(line, out);
    assert.equal(line[2], '--saas');
    assert.ok(fs.existsSync(line[1]), line[1]);
});

test('the design skill names --saas', () => {
    const file = path.join(__dirname, '..', 'skills', 'fankeel-design', 'SKILL.md');
    assert.match(fs.readFileSync(file, 'utf8'), /--saas/);
});
```

2. Run it and watch it fail:

```
node --test tests/design-traits-saas.test.js
```

3. In `lib/designtraits.js`, after the `if` block that pushes `operate`, add:

```js
    if (opts.saas) out.push({ name: 'saas', why: '--saas' });
```

4. In `scripts/design-traits.js`, replace the `traits(...)` call's options so the loop line reads:

```js
for (const t of traits(dir, { surface: opt('--surface'), motion: args.includes('--motion'), saas: args.includes('--saas') })) {
```

5. In `skills/fankeel-design/SKILL.md`, change `[--motion]`` to `[--motion] [--saas]`` in the `design-traits.js` command, and change `` `--motion` when it changes motion) `` to `` `--motion` when it changes motion, `--saas` when the screens belong to a SaaS product) ``. Delete the sentence `` Every mockup reads [design-guide.md](design-guide.md) first; the agent file says so. `` from the same paragraph, since `agents/fankeel-mockup.md:18` already requires it and the file has only 7 bytes of room.

6. Run it and watch it pass:

```
node --test tests/design-traits-saas.test.js tests/design-traits.test.js tests/skill-size.test.js
```

7. Commit: `feat: design-traits loads the saas module`

## Task 3: 網頁版 App 規則

**Files:**
- Modify: `skills/fankeel-design/rules/mobile-web.md` — 補 installable web app 規則，表格轉卡片的邊界改 600px
- Test: `tests/design-rules-webapp.test.js`
- Read: `.fankeel/build/task-20261108T232717/saas-sources.md` — 規則來源表，第 9 至第 13 節

**Interfaces:**
- Consumes: none
- Produces: `mobile-web.md` 的 `### Installable web app` 小節，Draw 與 Review 各一

**Dispatch:** implementer, sonnet — 腳本已寫在 plan 內，執行加測試。

1. Write the failing test. In `tests/design-rules-webapp.test.js`, write:

```js
'use strict';
// skills/fankeel-design/rules/mobile-web.md: the installable web app rules.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const FILE = path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules', 'mobile-web.md');

test('manifest, standalone, install, offline and update are in Draw and Review', () => {
    const [draw, review] = fs.readFileSync(FILE, 'utf8').split(/^## Review$/m);
    for (const part of [draw, review]) {
        assert.match(part, /^### Installable web app$/m);
        for (const re of [/manifest/i, /standalone/, /install/i, /offline/i, /Reload/]) assert.match(part, re);
    }
});

test('every rule is tagged and the card edge matches the saas breakpoint', () => {
    const text = fs.readFileSync(FILE, 'utf8');
    const bullets = text.split('\n').filter((l) => l.startsWith('- '));
    for (const b of bullets) assert.match(b, /\[[a-z0-9-]+\]\s*$/, 'untagged: ' + b);
    assert.match(text, /Below 600px a table turns into cards/);
    assert.doesNotMatch(text, /640px/);
});
```

2. Run it and watch it fail:

```
node --test tests/design-rules-webapp.test.js
```

3. Generate the additions. Run from the repository root:

```bash
node - <<'EOF'
const fs = require('fs');
const src = fs.readFileSync('F:/ymlab/fankeel/.fankeel/build/task-20261108T232717/saas-sources.md', 'utf8');
const counts = { 9: 5, 10: 5, 11: 5, 12: 3, 13: 3 };
const parts = src.split(/^### (\d+)\. .*$/m);
const draw = [], review = [];
for (let i = 1; i < parts.length; i += 2) {
    const n = Number(parts[i]);
    if (!counts[n]) continue;
    const rows = [...parts[i + 1].matchAll(/^\| [A-Z]\d+ \| (.+?) \| (.+?) \| ([a-z]+) \| /gm)];
    if (rows.length !== counts[n]) throw new Error(`section ${n}: ${rows.length} rows`);
    draw.push(...rows.map((r) => `- ${r[1].trim()} [${r[3]}]`));
    review.push(...rows.map((r) => `- ${r[2].trim()} [${r[3]}]`));
}
const file = 'skills/fankeel-design/rules/mobile-web.md';
let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
if (!text.includes('Below about 640px a table')) throw new Error('card edge not found');
text = text.replace('Below about 640px a table', 'Below 600px a table');
const [a, b] = text.split('\n## Review\n');
fs.writeFileSync(file, a.trimEnd() + '\n\n### Installable web app\n\n' + draw.join('\n') + '\n\n## Review\n' + b.trimEnd() + '\n\n### Installable web app\n\n' + review.join('\n') + '\n');
EOF
```

4. Run it and watch it pass:

```
node --test tests/design-rules-webapp.test.js tests/design-rules-mobile-web.test.js tests/design-rules.test.js
```

5. Commit: `feat: installable web app design rules`

## Coverage

| promise | task |
|---|---|
| 新增 `skills/fankeel-design/rules/saas.md`，格式與 `operate.md` 相同：`## Draw`、`## Review`，每條結尾標來源 tag。 | Task 1 |
| 涵蓋資料表格：排序、篩選、分頁、欄位顯示、批次操作，以及篩選狀態寫進 URL。 | Task 1 |
| 涵蓋表單：欄位分組、多步驟、驗證時機。 | Task 1 |
| 涵蓋登入流程：登入、註冊、重設密碼、MFA、session 過期。 | Task 1 |
| 涵蓋設定與帳務：設定頁結構、方案、發票、席次、取消訂閱、危險操作區。 | Task 1 |
| 涵蓋導覽外殼：側欄、頂欄、麵包屑、全域搜尋、指令面板。 | Task 1 |
| 涵蓋通知：通知中心與 toast 的分工。 | Task 1 |
| 涵蓋主題與密度：深色模式 token 與切換、密度切換。 | Task 1 |
| 涵蓋桌面優先的命名斷點表。 | Task 1 |
| 每個涵蓋項目在 `## Review` 至少有一條可檢查的題目。 | Task 1 |
| 模組不設定 line-height、letter-spacing，CJK 字體規則仍以 guide 為準。 | Task 1 |
| `lib/designtraits.js` 的 `traits` 接受 `opts.saas`，回傳 `{ name: 'saas', why: '--saas' }`，排在 `operate` 之後。 | Task 2 |
| `scripts/design-traits.js` 新增 `--saas` 旗標，與 `--motion` 同樣由 approach 決定。 | Task 2 |
| `skills/fankeel-design/SKILL.md` 的 design-traits 指令說明加上 `--saas` 及使用時機。 | Task 2 |
| 既有的「每個模組派一位 reviewer」流程不改，saas 模組自動納入。 | struck — 流程不變，沒有要做的事 |
| `skills/fankeel-design/rules/mobile-web.md` 增加 installable web app 規則：manifest 與圖示、`display: standalone` 下的返回與 safe area、安裝提示時機、離線頁、新版本更新提示。 | Task 3 |
| 每條新規則在 `## Review` 有對應題目。 | Task 3 |
| 載入條件不變，仍由 `.fankeel/render.json` 宣告手機決定。 | struck — 不改載入條件 |
| `tests/design-rules.test.js` 的 `MODULES` 加入 `saas`，`TAGS` 加入實際採用的來源。 | Task 1 |
| 新增 `tests/design-rules-saas.test.js`：有 Draw 與 Review，每條有 tag，第 1 節每個涵蓋項目的關鍵字在 Draw 與 Review 都出現。 | Task 1 |
| `tests/design-traits.test.js` 增加：帶 `saas: true` 時回傳 `saas`，不帶時不回傳。 | Task 2，測試放在 `tests/design-traits-saas.test.js` |
| `tests/design-rules-mobile-web.test.js` 增加：manifest、standalone、離線、更新提示都在 Draw 與 Review 出現。 | Task 3，測試放在 `tests/design-rules-webapp.test.js` |
