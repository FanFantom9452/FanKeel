---
status: design-intent
last_verified: 2026-11-28
---

# gate 只印 station 連結 Implementation Plan

**Goal:** 主控在七站 gate 前對人只印 `gate page:` 與 `phone:` 兩行（station 沒開時只印一行啟動提示），不再印 md 路徑或報告全文。
**Architecture:** `scripts/await.js` 的 `pageLine` 改用 `lib/render.js` 的 `gateLinks` 組兩行，probe 不通時印一行 `station 沒開，啟動：…`；`lib/stages.js` 的回傳路徑規則換成「只印 await 的這幾行」，`SURVEY_LINKS_RULE` 刪掉；`lib/profile.js` 的 `station.link` 預設七站全列；skill 裡叫主控印報告的句子跟著改。
**Tech Stack:** Node.js CommonJS，`node:test`，無新相依。
**Spec:** [2026-11-28-gate-report-design.md](2026-11-28-gate-report-design.md)
**Planned at:** 27f1c673b

## Global Constraints

- `lib/`、`scripts/` 用 4 格縮排、單引號、`'use strict'`；測試檔照各檔現有縮排（`tests/stages.test.js`、`tests/inject-machine.test.js` 2 格，`tests/await*.test.js`、`tests/survey-gate-url.test.js`、`tests/profile.test.js` 4 格）。
- 不加相依；測試用 `node:test` 與 `node:assert/strict`，暫存目錄用 `tests/tmp.js`。
- 每個受控站的規則區塊在 `sizeAtReference` 下 `< 2400`（`tests/render.test.js:826`，`BLOCK_CAP`）；2026-11-28 量到 build renderResume 2384、survey renderResume 2392。新 `LINK_RULE` 81 字，比舊路徑規則 `Print a returned path and its \`page:\` line as written, else the report`（70 字）多 11（build 2384+11=2395 < 2400；survey 少了 `SURVEY_LINKS_RULE`）；新 `REPORT_RULE` 106 字比舊的 97 字多 9，只用在不在 `station.link` 上的站，Task 2 Step 5 的 `tests/render.test.js` 在 `station.link: []` 下也要每塊 < 2400。
- skill 位元組上限（`tests/skill-size.test.js:21`、`:22`、`:28`）：fankeel-survey 27100（現 27091）、fankeel-land 34900（現 34883）、fankeel-ask 14400（現 14369）。改句不得讓檔案超過上限；本計畫的改法 survey 淨減、land +3、ask +25（14,394 B，只剩 6 B）。不提高上限。
- `docs/01-guide/profile.md` 是 `node scripts/profile-table.js` 產出的（`tests/profile-table.test.js:13`），不手改表格；`skills/registry.json` 是 `node scripts/stage-registry.js` 產出的（`tests/stage-registry.test.js`）。
- `lib/render.js` 只讀（`gateLinks` 在 :299，B/C/D 組也不改它）。
- 實作者只跑自己任務列出的測試指令，不跑全套。

## Risks

- `pageLine` 在沒有 station 時多印一行 `station 沒開…`，其他 `tests/await-*.test.js` 若斷言整段輸出或行數會紅 — Task 1 — Step 4 跑 `node --test tests/await*.test.js`，紅的只會是 `lines.length`／`equal(out.text` 斷言；2026-11-28 掃過，handoff 狀態下斷言行數的只有 `tests/await.test.js:542`、`:561`（station 開著，行數不變）。
- group brain、workflow、fanout 交回時 `pageLine` 不印連結，靠 E 組讓每站都注入 `gateLinks`；station 沒開時注入是空的，所以 `pageLine` 對這三種交回仍印 `station 沒開` 一行 — Task 1 — Step 1 有 group brain 兩種情況的測試。
- `hooks/gate.js:613` 註解提到 `lib/stages.js SURVEY_LINKS_RULE`，Task 2 刪掉這個符號 — Task 3 — Step 2 把那句註解改成 `LINK_RULE`。
- `lib/render.js:759` 給 brain 的句子仍說「The user sees the path and the station page, your report's text only when the station is down」，改完後與實際不符 — Task 2 — 不在本組 owns，記在 notes；`tests/brief.test.js:381`、`:573` 照過。
- `skills/registry.json` 的 `prompt_bytes` 量的是非受控站的 render，不含 `controlRules`，所以 Task 2 改規則不會讓它過期；2026-11-28 在 27f1c673b 重跑 `node scripts/stage-registry.js` 後 `git status` 無變化 — Task 3 — Step 3 的 `git diff --stat` 若顯示 `prompt_bytes` 變了，照產出提交，`tests/stage-registry.test.js` 會說是否仍在 budget 內。
- 本組要改的既有測試檔（`tests/await.test.js`、`tests/await-idle-fresh.test.js`、`tests/stages.test.js`、`tests/survey-gate-url.test.js`、`tests/profile.test.js`、`tests/inject-machine.test.js`、`tests/render-machine.test.js`）不在 index 的 owns 欄 — 全部 — 見 notes，index 需把它們加進 A 列；其他組都不碰這些檔。

## Task 1: await 印 gate page: 與 phone:，沒開時印啟動提示；land、ask skill 改句

**Files:**
- Modify: `scripts/await.js` — `pageLine` 改用 `gateLinks`、印 station 沒開行，handoff 行拿掉「print this path」，`PAGE_OPEN` 改字，export `pageLine`
- Modify: `skills/fankeel-land/SKILL.md` — :566 一句
- Modify: `skills/fankeel-ask/SKILL.md` — :164、:167 兩句
- Read: `lib/render.js` — `gateLinks(serve, sessionId)` 在 :299，回 `['gate page: …', 'phone: …'?, GATE_LINKS_RULE]` 或 `[]`
- Read: `lib/serve.js` — `readServeRecord`、`probe(record)` 比對 `body.pid === record.pid`
- Read: `lib/handoff.js` — `workflowOf`、`fanoutOf` 對不存在的檔回 null
- Test: `tests/await-gate-rules.test.js`
- Test: `tests/await.test.js`
- Test: `tests/await-idle-fresh.test.js`

**Interfaces:**
- Consumes: `gateLinks(serve: object, sessionId: string) → string[]`（`lib/render.js`）；`configDirOf(env) → string`（`lib/profile.js`，已在 await.js:30 require；本組只改 `station.link` 一項，不動它）
- Produces: `pageLine(o: { stage, group?, handoff, configDir, session }) → Promise<string>` — 回 `''`（非 gate 站；或 group、workflow、fanout 且 station 開著，連結由注入行給），或 `'\ngate page: <url>f/<sid>/gate'` 加可選 `'\nphone: <remote>m#/s/<sid>/gate'`，或 `'\nstation 沒開，啟動：`node <plugin>/scripts/station.js serve`'`；await 的 handoff 行改為 `handoff <path> — ask its gate as your rules say, unless you already asked it and the file has not changed since.`

**Components:** none
**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code.

1. Write the failing tests. In `tests/await-gate-rules.test.js`, change the require line and add the helpers and tests below at the end of the file:

In `tests/await-gate-rules.test.js`, replace `const { questionsLine } = require('../scripts/await.js');` with:

```js
const http = require('node:http');
const { questionsLine, pageLine, lineFor } = require('../scripts/await.js');
```

In `tests/await-gate-rules.test.js`, append:

```js
// gate-report §1: await prints the gate page on the desk and on the phone,
// both from lib/render.js gateLinks, or one line saying how to start the
// station; never the handoff path.
function station() {
    const server = http.createServer((req, res) => {
        if (req.url !== '/station/health') { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ station: true, pid: process.pid }));
    });
    return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({
        port: server.address().port,
        url: 'http://127.0.0.1:' + server.address().port + '/',
        close: () => new Promise((r) => { server.closeAllConnections(); server.close(r); }),
    })));
}
function config(record) {
    const dir = tmp('fankeel-await-gate-cfg-');
    fs.mkdirSync(path.join(dir, 'fankeel'), { recursive: true });
    if (record) fs.writeFileSync(path.join(dir, 'fankeel', 'serve.json'), JSON.stringify(record));
    const handoff = path.join(dir, 'plan.md');
    fs.writeFileSync(handoff, 'report\n');
    return { dir, handoff };
}
const STATION_JS = path.join(__dirname, '..', 'scripts', 'station.js').replace(/\\/g, '/');

test('a station with a remote url: gate page: then phone:, the urls gateLinks builds', async () => {
    const s = await station();
    try {
        const c = config({ pid: process.pid, port: s.port, url: s.url, remote: { url: 'https://box.tail1.ts.net/' } });
        const got = await pageLine({ stage: 'plan', handoff: c.handoff, configDir: c.dir, session: SID });
        assert.equal(got, '\ngate page: ' + s.url + 'f/' + SID + '/gate\nphone: https://box.tail1.ts.net/m#/s/' + SID + '/gate');
    } finally {
        await s.close();
    }
});

test('a station with no remote: the gate page: line alone', async () => {
    const s = await station();
    try {
        const c = config({ pid: process.pid, port: s.port, url: s.url });
        assert.equal(await pageLine({ stage: 'audit', handoff: c.handoff, configDir: c.dir, session: SID }), '\ngate page: ' + s.url + 'f/' + SID + '/gate');
    } finally {
        await s.close();
    }
});

test('no station answering: one line naming the command that starts it', async () => {
    const c = config(null);
    assert.equal(await pageLine({ stage: 'survey', handoff: c.handoff, configDir: c.dir, session: SID }), '\nstation 沒開，啟動：`node ' + STATION_JS + ' serve`');
});

test('a group brain with no station: the station 沒開 line, since nothing is injected either', async () => {
    const c = config(null);
    assert.equal(await pageLine({ stage: 'build', group: 1, handoff: c.handoff, configDir: c.dir, session: SID }), '\nstation 沒開，啟動：`node ' + STATION_JS + ' serve`');
});

test('a group brain with a station up prints nothing; the injected links cover it', async () => {
    const s = await station();
    try {
        const c = config({ pid: process.pid, port: s.port, url: s.url });
        assert.equal(await pageLine({ stage: 'build', group: 1, handoff: c.handoff, configDir: c.dir, session: SID }), '');
    } finally {
        await s.close();
    }
});

test('the handoff line no longer tells the controller to print the path', () => {
    const c = config(null);
    const line = lineFor('handoff', { handoff: c.handoff });
    assert.equal(line, 'handoff ' + c.handoff + ' — ask its gate as your rules say, unless you already asked it and the file has not changed since.');
    assert.ok(!line.includes('print this path'), line);
});
```

2. Run it and watch it fail:

```sh
node --test tests/await-gate-rules.test.js
```

Expected: the five new tests fail (`pageLine` is not exported; the handoff line still says `print this path`).

3. Write the implementation in `scripts/await.js`.

In `scripts/await.js`, replace line 27 `const { newestPlan } = require('../lib/render.js');` with:

```js
const { newestPlan, gateLinks } = require('../lib/render.js');
```

In `scripts/await.js`, below `const AWAIT_SCRIPT = …` (line 38), add:

```js
const STATION_SCRIPT = path.join(__dirname, 'station.js').replace(/\\/g, '/');
```

In `scripts/await.js`, in `lineFor`, replace the `return tag + 'handoff ' + o.handoff + …` line (366) with:

```js
        return tag + 'handoff ' + o.handoff + ' — ask its gate as your rules say, unless you already asked it and the file has not changed since.';
```

In `scripts/await.js`, replace lines 398-415 (the gate tab comment, `PAGE_TAB`, `PAGE_OPEN` and `pageLine`) with:

```js
// gate tab §1 (docs/90-agent/plans/2026-10-18-gate-tab-design.md) and
// gate-report §1 (docs/90-agent/plans/2026-11-28-gate-report-design.md): a
// stage that stops at a gate the station draws gets its gate page on the desk
// and on the phone, the two lines lib/render.js gateLinks builds, with a
// station answering (the record in `<configDir>/fankeel/serve.json`, probed
// for half a second). No answer: one line naming the command that starts it,
// so the controller prints that instead of the path or the report. A group
// brain's report, or a workflow or fan-out hand-over, prints nothing with a
// station up (lib/render.js injects the links at every stage) and the same
// one line with none, since nothing is injected then.
const PAGE_TAB = { survey: 'gate', design: 'gate', plan: 'gate', build: 'gate', verify: 'gate', audit: 'gate', land: 'gate' };
const PAGE_OPEN = ' Open its `gate page:` line below in a browser pane first, if you have one.';
const STATION_DOWN = 'station 沒開，啟動：`node ' + STATION_SCRIPT + ' serve`';
function pageLine(o) {
    const tab = PAGE_TAB[o.stage];
    if (!tab) return Promise.resolve('');
    const quiet = Number.isInteger(o.group) || Boolean(workflowOf(o.handoff)) || Boolean(fanoutOf(o.handoff));
    const record = readServeRecord(o.configDir);
    // probe resolves false for no record or a url that is not a string, and
    // never rejects; gateLinks' last line is its own rule, which the stage
    // rules already carry, so only the two url lines are kept.
    return probe(record).then((up) => {
        const links = (up ? gateLinks(record, o.session) : []).filter((l) => /^(gate page|phone): /.test(l));
        if (!links.length) return '\n' + STATION_DOWN;
        return quiet ? '' : '\n' + links.join('\n');
    });
}
```

In `scripts/await.js`, in `main`, replace `(page ? PAGE_OPEN : '')` (line 652) with:

```js
            text: line + (questions.startsWith('\nquestions: ') ? QUESTIONS_SAID : '') + (page.startsWith('\ngate page: ') ? PAGE_OPEN : '') + page + questions + resumeLine(o) + wakeLine(o),
```

In `scripts/await.js`, replace line 6's `survey, design, plan, build or land handoff, \`page:\` under it if a station answers. The` with:

```js
// gate handoff, `gate page:` and `phone:` under it if a station answers. The
```

In `scripts/await.js`, replace the last line (667) with:

```js
module.exports = { main, already, questionsLine, pageLine, lineFor, hungAsks };
```

4. Update the existing await tests to the new words, then run every await test.

In `tests/await.test.js`, line 96, replace the regex with:

```js
    assert.match(handoff.text, new RegExp('^handoff ' + f.task + '/build\\.md — ask its gate'));
```

In `tests/await.test.js`, line 256, replace the expected text with:

```js
    assert.equal(out.text, 'group 2, agent a2: handoff ' + g2 + ' — ask its gate as your rules say, unless you already asked it and the file has not changed since.');
```

In `tests/await.test.js`, line 269, replace the assertion with:

```js
    assert.ok(out.text.split('\n')[0].endsWith(plain + ' — ask its gate as your rules say, unless you already asked it and the file has not changed since.'), out.text);
```

In `tests/await.test.js`, replace the test at :528-533 with:

```js
test('plan page: no serve.json prints the station-down line under the handoff, no page', async () => {
    const { f } = await planWith(false, 'x\n');
    const out = await awaitCli.main(['--session', SID, '--root', f.root], f.env);
    const lines = out.text.split('\n');
    assert.match(lines[0], new RegExp('^handoff ' + f.task + '/plan\\.md — '));
    assert.match(lines[1], /^station 沒開，啟動：`node .*\/scripts\/station\.js serve`$/);
    assert.doesNotMatch(out.text, /page: /);
});
```

In `tests/await.test.js`, at :540, :558 and :575, replace `'page: ' + s.url` with `'gate page: ' + s.url`; at :559 replace the expected tail with:

```js
        assert.ok(lines[0].endsWith(' Open its `gate page:` line below in a browser pane first, if you have one.'), lines[0]);
```

In `tests/await-idle-fresh.test.js`, line 88, replace the regex with:

```js
    assert.match(lines[0], /^handoff .*\/plan\.md — ask its gate/, out.text);
```

```sh
node --test tests/await-gate-rules.test.js tests/await.test.js tests/await-idle-fresh.test.js
node --test tests/await-*.test.js
```

Expected: all pass. A failure elsewhere in `tests/await-*.test.js` is an exact-text or line-count assertion meeting the new `station 沒開` line; stop and report it rather than editing a file this task does not list.

5. Edit `skills/fankeel-land/SKILL.md` and `skills/fankeel-ask/SKILL.md` — the two skill sentences that tell the controller what to print. Sizes first:

```sh
node scripts/input-check.js --skills | grep -E "land|ask"
```

Expected: `34,883 B` land, `14,369 B` ask.

In `skills/fankeel-land/SKILL.md`, line 566, replace `The report above the gate is the commit line, the six lines as \`record.js\`` with:

```md
The gate page shows the report: the commit line, the six lines as `record.js`
```

In `skills/fankeel-ask/SKILL.md`, line 164, replace `It prints \`html: <path>\` per record;` with:

```md
It prints `html: <path>` per record, not for the user;
```

In `skills/fankeel-ask/SKILL.md`, replace lines 167-168 (from `**3b. If record prints` through `` `questions` copied``; line 169, `verbatim — the gate refuses a paraphrase. Pipe the`, stays) with:

```md
   **3b. If record prints `questions:`**, print the `page:` line, open it in the
   browser pane, then `AskUserQuestion` once with the `questions` copied
```

Then the caps:

```sh
node scripts/input-check.js --skills | grep -E "land|ask"
node --test tests/skill-size.test.js
```

Expected: land 34,886 B (≤ 34900), ask about 14,394 B (≤ 14400, 6 B to spare); the test passes. Over a cap: shorten the new sentence in that file — do not raise the cap in `tests/skill-size.test.js`.

6. Commit: `feat: await prints gate page: and phone: from gateLinks, or how to start the station`.

## Task 2: 規則只印連結，station.link 預設七站

**Files:**
- Modify: `lib/stages.js:883-944` — `LINK_RULE`／`REPORT_RULE` 改字、刪 `SURVEY_LINKS_RULE`、`:939` 路徑規則改用新字、`CONTROL_TEMPLATE` 首行改字
- Modify: `lib/profile.js:57-63` — `station.link` 預設七站、desc 與註解改字
- Modify: `docs/01-guide/profile.md` — `node scripts/profile-table.js` 重產
- Read: `scripts/await.js` — Task 1 印的 `gate page:`／`phone:`／`station 沒開` 行是規則指的那幾行
- Read: `lib/render.js` — `HUMAN_ONLY`（:207）不篩路徑規則；`gateLinks`（:299）
- Test: `tests/await-gate-rules.test.js`
- Test: `tests/stages.test.js`
- Test: `tests/survey-gate-url.test.js`
- Test: `tests/profile.test.js`
- Test: `tests/inject-machine.test.js`
- Test: `tests/render-machine.test.js`

**Interfaces:**
- Consumes: Task 1 的 await 輸出行 `gate page: …`、`phone: …`、`station 沒開，啟動：…`
- Produces: `controlFor(stage, values, subs).rules` 的路徑規則以 `Print the \`gate page:\`/\`phone:\` lines, await's else the injected, or \`station 沒開\`` 開頭；`controlFor(...).template === '<gate page: and phone: lines>\nthen AskUserQuestion'`；`profile.KEYS['station.link'].builtin === 'survey,design,plan,build,verify,audit,land'`

**Components:** none
**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code.

1. Write the failing tests.

In `tests/await-gate-rules.test.js`, below the requires, add:

```js
const { controlFor } = require('../lib/stages.js');
```

In `tests/await-gate-rules.test.js`, append:

```js
test('no controlled stage tells the controller to print a path; each names await\'s gate lines', () => {
    const all = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
    for (const stage of all) {
        const rules = controlFor(stage, { 'stage.agents': all }, { handoff: '/r/h.md' }).rules.join('\n');
        assert.ok(!rules.includes('Print a returned path'), stage);
        assert.ok(!rules.includes('print this path'), stage);
        assert.ok(rules.includes('Print the `gate page:`/`phone:` lines, await\'s else the injected, or `station 沒開`, then read /r/h.md'), stage);
    }
});
```

In `tests/stages.test.js`, replace the comment and test at :960-985 with:

```js
// gate-report §1 (docs/90-agent/plans/2026-11-28-gate-report-design.md): a
// stage in profile `station.link` — all seven by default — prints only
// await's gate page:, phone: or station-down lines; a stage taken off the
// list also prints the report's text above its gate.
test('a stage in station.link prints only await\'s gate lines; a stage off it adds the report', () => {
  const { controlFor, linked } = require('../lib/stages.js');
  const all = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
  const ruleOf = (stage, values) => controlFor(stage, Object.assign({ 'stage.agents': all }, values), { handoff: '/r/h.md' }).rules.find((r) => r.startsWith('Print the `gate page:`/'));
  const LINK_TEXT = 'Print the `gate page:`/`phone:` lines, await\'s else the injected, or `station 沒開`, then read /r/h.md';
  const REPORT_TEXT = 'Print the `gate page:`/`phone:` lines, await\'s else the injected, or `station 沒開` and the report\'s text above its gate block, then read /r/h.md';
  for (const stage of all) {
    const rule = ruleOf(stage, {});
    assert.ok(rule && rule.startsWith(LINK_TEXT), stage + ': ' + rule);
    assert.equal(linked(stage, {}), true, stage);
  }
  const without = { 'station.link': ['survey', 'design', 'build', 'verify', 'audit', 'land'] };
  assert.ok(ruleOf('plan', without).startsWith(REPORT_TEXT), ruleOf('plan', without));
  assert.ok(ruleOf('build', without).startsWith(LINK_TEXT), ruleOf('build', without));
  for (const stage of all) assert.ok(ruleOf(stage, { 'station.link': [] }).startsWith(REPORT_TEXT), stage);
});
```

In `tests/stages.test.js`, line 913, replace the template assertion with:

```js
  assert.equal(c.template, '<gate page: and phone: lines>\nthen AskUserQuestion');
```

In `tests/stages.test.js`, replace the comment and test at :1270-1281 with:

```js
// gate tab §1 and gate-report §1: every controlled stage's gate has a station
// page, so every controlled block names await's gate page: line in one rule.
test('every controlled stage prints await\'s gate page: line, in one rule', () => {
  const { controlFor } = require('../lib/stages.js');
  const all = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
  for (const stage of all) {
    const rules = controlFor(stage, { 'stage.agents': all }, { handoff: '/r/h.md' }).rules;
    assert.equal(rules.filter((r) => r.includes('`gate page:`')).length, 1, stage);
    assert.ok(!rules.some((r) => /Plan only/.test(r)), stage);
  }
});
```

In `tests/survey-gate-url.test.js`, replace lines 1-45 (header comment through the third test) with:

```js
'use strict';

// gate-report §1: the survey-only links rule is gone — await.js prints both
// gate page: and phone: for every stage (lib/render.js gateLinks), and the
// path rule tells the controller to print just those. The survey stage
// template also carries the `scale:` line right after `users:`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { controlFor, templateFor } = require('../lib/stages.js');
const { render, renderResume, gateLinks, sizeAtReference } = require('../lib/render.js');

const ALL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const SUBS = { task: 't.js', await: 'a.js', handoff: '/r/h.md', answer: '/r/a.md', session: 'sid-1' };
const rulesOf = (stage, values) => controlFor(stage, Object.assign({ 'stage.agents': ALL }, values), SUBS).rules;
const linksOf = (stage, values) => rulesOf(stage, values).find((r) => r.startsWith('Survey gate links:'));

test('a controlled survey names await\'s gate lines in its path rule, with no survey-only links rule', () => {
    const rules = rulesOf('survey', {});
    assert.equal(linksOf('survey', {}), undefined, rules.join('\n'));
    assert.ok(rules.some((r) => r.startsWith('Print the `gate page:`/`phone:` lines, await\'s else the injected, or `station 沒開`, then read /r/h.md')), rules.join('\n'));
});

test('no stage carries a survey links rule, on station.link or off it', () => {
    for (const stage of ALL) assert.equal(linksOf(stage, {}), undefined, stage);
    assert.equal(linksOf('survey', { 'station.link': ['design', 'plan'] }), undefined);
    assert.equal(linksOf('survey', { 'station.link': [] }), undefined);
});
```

In `tests/survey-gate-url.test.js`, replace the test `the rendered controlled survey block carries the rule, …` with:

```js
test('the rendered controlled survey block carries no links rule and no path rule, starts no line with gate page:, and stays under 2400 from render and renderResume', () => {
    const NOW = Date.parse('2026-08-21T12:00:00.000Z');
    const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
    const mine = { sessionId: MINE, data: { task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage: 'survey', class: 'architectural', route: ALL.slice(),
        active: true, started: '2026-09-19T09:30:12.345Z', updated: new Date(NOW - 60e3).toISOString() } };
    const profile = { values: { 'stage.agents': ALL.slice() }, sources: {}, unreadable: [] };
    const outs = { render: render({ mine, others: [], now: NOW, root: '/r', profile }), renderResume: renderResume({ mine, profile, root: '/r' }) };
    for (const from of Object.keys(outs)) {
        const out = outs[from];
        assert.ok(!out.includes('Survey gate links:'), from);
        assert.ok(!out.includes('Print a returned path'), from);
        assert.ok(out.includes('Print the `gate page:`'), from);
        assert.doesNotMatch(out, /^gate page:/m, from);
        assert.ok(sizeAtReference(out) < 2400, 'a controlled survey block from ' + from + ' is ' + sizeAtReference(out) + ' chars');
    }
});
```

In `tests/profile.test.js`, replace :452 and :459-461 with:

```js
test('station.link is false or a stage list in canonical order, every hand-off stage by default, and not a wizard key', () => {
```

In `tests/profile.test.js`, lines 459-461:

```js
    assert.deepEqual(values['station.link'], ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land']);
    assert.equal(sources['station.link'], 'builtin');
    assert.equal(profile.display(values['station.link']), 'survey,design,plan,build,verify,audit,land');
```

In `tests/inject-machine.test.js`, replace lines 47-48 with:

```js
const isShort = (ctx) => ctx.split(PLUGIN_ROOT).join('<plugin>').length < 1600 && ctx.includes('Print the `gate page:`/') && !ctx.includes('TODO wanted');
const isFull = (ctx) => ctx.includes('TODO wanted') && ctx.includes('Print the `gate page:`/');
```

In `tests/render-machine.test.js`, replace lines 24 and 27 with:

```js
    for (const kept of ['You are the controller for build.', 'One Agent per ready', 'On `commit <file>`', 'After the dispatch, each SendMessage', 'Print the `gate page:`/']) {
```

In `tests/render-machine.test.js`, line 27:

```js
    assert.match(out, /output shape:\n {2}<gate page: and phone: lines>\n {2}then AskUserQuestion$/);
```

2. Run them and watch them fail:

```sh
node --test tests/await-gate-rules.test.js tests/stages.test.js tests/survey-gate-url.test.js tests/profile.test.js tests/inject-machine.test.js tests/render-machine.test.js
```

Expected: the new and rewritten assertions fail on the old rule words, the old template and the six-stage builtin.

3. Write the implementation.

In `lib/stages.js`, replace lines 883-900 (the station focus comment, `LINK_RULE`, `REPORT_RULE`, the survey links comment and `SURVEY_LINKS_RULE`) with:

```js
// gate-report §1 (docs/90-agent/plans/2026-11-28-gate-report-design.md): a
// stage in profile `station.link` — all seven by default — prints only the
// lines await.js prints under a handoff: `gate page:` and `phone:` (both from
// lib/render.js gateLinks), or its one `station 沒開` line when no station
// answers; never the handoff path or the report. A stage taken off the list
// also prints the report's text above its gate. LINK_RULE is 81 characters
// against the old link rule's 70 (build renderResume 2384 → about 2395 of
// 2400); REPORT_RULE is 106 against 97, checked with station.link empty.
const LINK_RULE = 'Print the `gate page:`/`phone:` lines, await\'s else the injected, or `station 沒開`';
const REPORT_RULE = LINK_RULE + ' and the report\'s text above its gate block';
```

In `lib/stages.js`, replace lines 938-940 (the path-rule comment, the `'Print a returned path' + …` rule and the `SURVEY_LINKS_RULE` spread) with:

```js
    // LINK_RULE or REPORT_RULE opens the path rule, at every controlled stage.
    (linked(stage, values) ? LINK_RULE : REPORT_RULE) + ', then read {{HANDOFF}}\'s last `json gate` block and call AskUserQuestion with `questions` copied verbatim; hooks/gate.js adds its `plain` lines to the card. A `relay-<id>.md` path: dispatch a fresh one, prompt plus that path; no path: wait.',
```

In `lib/stages.js`, replace line 944 with:

```js
const CONTROL_TEMPLATE = ['<gate page: and phone: lines>', 'then AskUserQuestion'].join('\n');
```

In `lib/profile.js`, replace lines 57-63 (the station focus comment and the `station.link` entry) with:

```js
    // docs/90-agent/plans/2026-11-28-gate-report-design.md §1: the stages
    // whose controller prints only await.js's `gate page:` and `phone:` lines,
    // or its one station-down line; a stage off the list also prints the
    // report's text. A list like `stage.agents`, so `values` is empty and
    // `parseStationLink` is the check; off the wizard, which has no list
    // field. The builtin is all seven: audit has a gate page too.
    'station.link': { values: [], builtin: 'survey,design,plan,build,verify,audit,land', free: '`false`，或逗號分隔的站名清單', desc: '哪幾站的主控只印 station gate 頁連結（gate page:、phone:），station 沒開時只印一行啟動提示，不印交接路徑與報告全文；不在清單上的站另把報告全文印在 gate 上方' },
```

Then regenerate the guide table:

```sh
node scripts/profile-table.js
git diff --stat docs/01-guide/profile.md
```

Expected: one row changed, the `station.link` row, now reading 內建 `survey,design,plan,build,verify,audit,land`.

4. Run them and watch them pass, then the block caps:

```sh
node --test tests/await-gate-rules.test.js tests/stages.test.js tests/survey-gate-url.test.js tests/profile.test.js tests/inject-machine.test.js tests/render-machine.test.js tests/profile-table.test.js tests/render.test.js tests/brief.test.js
```

Then the same cap with every stage off `station.link`, where `REPORT_RULE` (9 characters longer than before) is the rule used:

```sh
node -e "const r=require('./lib/render.js');const n=['survey','design','plan','build','verify','audit','land'];const s=r.blockSizes({values:{'stage.agents':n,'station.link':[]},sources:{},unreadable:[]},'/r');console.log(s);process.exit(Object.values(s).every((v)=>v<r.BLOCK_CAP)?0:1)"
```

Expected: all pass; every controlled block < 2400 (build about 2395 with the default list); the `node -e` line prints seven sizes and exits 0. Over the cap with `station.link` empty: shorten `REPORT_RULE`'s tail, not `LINK_RULE`.

5. Commit: `feat: controller prints only the gate page links; station.link covers all seven stages`.

## Task 3: survey skill 改句，registry 重產

**Files:**
- Modify: `skills/fankeel-survey/SKILL.md` — :396-398、:416-417 兩句
- Modify: `hooks/gate.js:613` — 註解裡的 `lib/stages.js SURVEY_LINKS_RULE` 改成 `LINK_RULE`（Task 2 刪掉了這個符號）
- Read: `skills/registry.json` — `node scripts/stage-registry.js` 重產，預期無 diff（`promptBytes` 量的是沒有 `stage.agents` 的 render，`lib/stage-registry.js:30-32`）
- Read: `lib/stage-registry.js` — `buildRegistry` 讀每站 SKILL.md 的 `**Done when**` 句與非受控 render 的 `prompt_bytes`；本任務不動 `**Done when**`

**Interfaces:**
- Consumes: none
- Produces: none

**Components:** none
**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code.

1. Write the failing check: the skill sizes today, so the edits can be shown not to grow past the caps.

```sh
node scripts/input-check.js --skills | grep -E "survey"
```

Expected: `27,091 B` survey.

2. Edit `skills/fankeel-survey/SKILL.md` and `hooks/gate.js`.

In `hooks/gate.js`, replace line 613's `on a controlled survey (whose rule, lib/stages.js SURVEY_LINKS_RULE, asks the` with:

```js
// on a controlled survey (whose rule, lib/stages.js LINK_RULE, asks the
```

In `skills/fankeel-survey/SKILL.md`, replace lines 396-398 (`named under it. A controlled survey's controller prints the report above its` … `what the user reads before the gate.`) with:

```md
named under it. A controlled survey's controller prints only the gate page
links (`controlRules` in `lib/stages.js`), so this list is what the user
reads on that page.
```

In `skills/fankeel-survey/SKILL.md`, replace lines 416-417 (`gate page open an item by it. Print the report as written; \`hooks/gate.js\`` and `sends the gate back once with the gate page lines to print above it.`) with:

```md
gate page open an item by it. The report is read on the gate page;
`hooks/gate.js` sends the gate back once with the gate page lines to print
above it.
```

3. Regenerate the registry and run the checks:

```sh
node scripts/stage-registry.js
git diff --stat skills/registry.json
node scripts/input-check.js --skills | grep -E "survey"
node --test tests/skill-size.test.js tests/stage-registry.test.js tests/build-review-checks.test.js
```

Expected: survey about 27,077 B (≤ 27100); `skills/registry.json` unchanged (`git diff --stat` prints nothing; if it prints a change, commit the regenerated file); all three test files pass. If a size is over its cap, shorten the new sentence in that file — do not raise the cap in `tests/skill-size.test.js`.

4. Commit: `docs: survey skill says the report is read on the gate page`.

## Coverage

| promise | task |
|---|---|
| 主控在七站（含 audit）gate 前對人只印 `gate page:` 與 `phone:` 兩行；兩行都由 `lib/render.js` 的 `gateLinks`（:299）組出，`scripts/await.js` 的 `pageLine`（:405-413）改用它，所以 await 也印 `phone:`。 | Task 1, Task 2 |
| `pageLine` 現在回空字串的情況（group brain、workflow、fanout 交回，或 probe 不通）維持不印；那時主控照每個 prompt 注入的 `gate page:`／`phone:` 行印（`gateLinks` 已注入）。 | Task 1 — group、workflow、fanout 在 station 開著時回 `''`，連結由 E 組在每站注入；station 沒開時印 `station 沒開` 一行 |
| station 沒開（`gateLinks` 回空）時，主控只印一行「station 沒開，啟動：`node <plugin>/scripts/station.js serve`」，不印 md 路徑、不印全文。 | Task 1（`pageLine` 每種交回都印這行）, Task 2（規則） |
| `lib/stages.js` 的 `LINK_RULE`、`REPORT_RULE`、`SURVEY_LINKS_RULE`（:891-900）與「Print a returned path」（:939）改成上面三條；`scripts/await.js:366` 的「print this path」拿掉。 | Task 1, Task 2 |
| `lib/profile.js:63` 的 `station.link` 保留這個鍵，預設改成七站全列，說明句刪掉「station 沒開時照樣印報告」。 | Task 2 |
| skill 裡叫主控印 md 路徑的句子跟著改（fankeel-survey :396、:416，fankeel-land :566-572，fankeel-ask :164、:167），`skills/registry.json` 重產；md 檔照舊寫在磁碟上，留作原稿。 | Task 1（land、ask），Task 3（survey、registry） |
