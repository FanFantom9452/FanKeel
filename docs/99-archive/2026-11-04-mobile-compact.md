---
status: current
last_verified: 2026-11-04
---

# Mobile compact screens Implementation Plan

**Goal:** The phone page `/m` draws its eleven screens the approved mockup's way: compact one-line rows, sticky group heads, one 等你 badge, gate cards that open an answer sheet (2 steps instead of 3) with a 5 s undo, a one-line detail head with a 3 px TokenBar and a chip pane row, a machine sheet with 全部 / switch / 新增電腦, and pairing screens with 取消, tap-to-focus, an 8-cell code box and an offline page.
**Architecture:** Two tasks, not one a design section, because `lib/plantasks.js` `sharedFileFindings` (plantasks.js:630-660) lists any file written by three or more tasks and every section writes `assets/station/mobile.js`, `assets/station/mobile.css` and the shared tests. Task 1 owns the list side — STR strings and the sprite for both tasks, rows, gate cards, the answer sheet and undo toast as pure html, RC rows, the machine sheet; Task 2 owns the detail screen, the done rows, the pairing screens and every boot-time behaviour (open-gate, the deferred POST and its undo, switch-machine, cancel-pair, focus). `lib/mobile.js` `mobileModel` is not touched: every number on screen is read from the lists it already sends.
**Tech Stack:** Node `>=22.13` (`package.json` `engines`), `node:test`, `node:vm` for the boot harness; the page is one ES5 IIFE (`assets/station/mobile.js`) and one stylesheet (`assets/station/mobile.css`), no framework, no dependency.
**Spec:** ../../../.fankeel/build/task-20261103T191422/design.md

## Global Constraints

- `package.json`: `"engines": { "node": ">=22.13" }`, no `dependencies` block; nothing may be added.
- Tests are `node --test`. `npm test` is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js`; `npm run test:fast` adds `--test-skip-pattern=@slow`. An implementer runs only its own test command, `node --test tests/<its files>`, never the full suite; the parent runs `npm run test:fast` before committing a group.
- A new test file has to be staged (`git add`) before `tests/source.test.js` can see it; every exported name needs an importer — `focusAt` is imported by `tests/station-mobile-compact-flow.test.js`.
- Four-space indentation; `'use strict';` heads every `tests/` file. `assets/station/mobile.js` is ES5: `var`, `function`, no arrow functions, no template strings, no `let`/`const`.
- `lib/plantasks.js`: `READ_CAP` 1500 lines summed over a task's `Modify:` ranges, `FILE_CAP` 3 `Modify:` entries a task. The ranges below are at plan base `050e9992`; Task 2 runs after Task 1 has moved lines, so find code by function name, never by line number alone.
- `STR.zh` and `STR.en` keep the same keys and no `STR.en` value holds CJK (`tests/station-mobile-page.test.js:172-173`); an English screen holds no CJK (`:174-193`).
- Every class a screen draws has a rule in `mobile.css` or `station.css` (`tests/station-mobile-shell.test.js:163-173`, `tests/station-mobile-page.test.js:195-207`), and `mobile.css` never matches `/\.gest|\.mk|\.phone\{|\.cbar|\.shade|\.nt-|\.rm-|\.m-switch|\.sheet/` (`tests/station-mobile-page.test.js:214`) — so the mockup's `.shot-s` lines (they hold `.mk`) are never copied.
- Radii are the tokens `--r`, `--r-sm`, `--r-pill`, `--r-sheet`, or `50%` / `0`.
- `.cv` stays `<div class="cv"` first (`tests/mobile-dom.js:13-14` finds it by `/<div class="cv"[^>]*>/`).
- List rows stay `<div … data-row="…">` with balanced `<div>`s: `cut()` (mobile.js:1349-1379) and `tests/station-mobile-refresh.test.js` find rows by `/<div [^>]*data-row="([^"]*)"[^>]*>/` and the head by `/<header class="ab[^"]*">/` — so a list header is exactly `<header class="ab hd">` and its `data-block` sits on the `div.hd-r` inside it.
- The TokenBar fold redraws `.tkb`'s innerHTML in place (mobile.js:1855-1857; `tests/station-mobile-shell.test.js:203-212`).
- `assets/station/station.css`, `assets/station/session-page.js` and every other station file belong to the live token-composition session: no task touches them.
- `tests/station-mobile-shell.test.js` showed status `M` with an empty `git diff` at 2026-11-04 (line endings only). Each task that edits it first runs `git diff tests/station-mobile-shell.test.js`; non-empty output that is not this plan's own earlier task means another session's edit — stop and report it, do not edit the file.
- Version and release (`scripts/version.js`) are the parent's, after the plan lands; no task moves the version.

## Risks

- A page closed inside the 5 s undo window sends nothing — Task 2 — the toast says 已送出 only for those 5 s; the gate stays held on the station and the session still shows it, so the answer can be given again. Accepted by the design (m-undo).
- The 5 s poll redraws a list while the answer sheet is open and wipes what was picked — Task 2 — `patchList` returns early while `st.ui.gate` or `st.ui.undo` is set, and `refresh` keeps the detail screen while the sheet is open on a gate that still stands.
- `pointsOfInterest` focusing where the finger was is unverified on real devices (design `unverified:`) — Task 2 — `focusAt` asks for it only when `getCapabilities()` lists it and never fails the scan when `applyConstraints` rejects.
- About forty old assertions name the old markup (`.sc`, `sc-tog`, `m-remote-sheet`, `machines-sheet`, `pair-scan`, `pair-error`, `tkm-i`, `nav class="panes"`) — Tasks 1 and 2 — each task's old-markup table lists the replacement for every one, and each task runs every file it lists before it is done.
- `cut()`'s head regex `/<header class="ab[^"]*">/` would stop matching a header carrying `data-block`, and every refresh would draw the page whole — Task 1 — the block names go on `div.hd-r`, and `tests/station-mobile-refresh.test.js` runs in Task 1's test command.

## Task 1: Compact lists, gate cards, answer sheet html, RC rows, machine sheet

**Files:**
- Modify: `assets/station/mobile.js:18-722` — STR zh/en, SPRITE `i-plus`, `urCard`, `card`, `askCard`, `tabbar`, `homeHtml`, `rcHtml`, `askHtml`, `sheetHtml` (replaces `machinesHtml` too); new `waitingOf`, `gateFor`, `gateForm`, `askSheet`, `listSheet`, `undoHtml`
- Modify: `assets/station/mobile.css:300-699` — the `.sc` block (408-444) becomes the shared rules it still carries; the mockup's list, sheet and machine-sheet rules appended
- Modify: `docs/02-architecture/users.md` — the guest row's steps cell gains the phone path
- Read: `.fankeel/build/2026-11-04-mobile-compact/mockup.html` — CSS at lines 26-163, 195-200, 326-341, 610-656
- Read: `lib/mobile.js` — `mobileModel(model, now, host)`: `tasks` (`state: 'gate'` while a gate is held), `stopped` (a down session still holding a gate), `gates`
- Read: `tests/mobile-model.test.js` — the registry fixture shape the new test copies (:9-17)
- Read: `tests/station-mobile-refresh.test.js` — must keep passing; it reads rows through `cut()`
- Read: `tests/users-doc.test.js` — reads the users.md header and roles; must keep passing
- Test: `tests/station-mobile-compact-lists.test.js` — new: acceptance (1) and (2)
- Test: `tests/station-mobile-cards.test.js` — rewritten for `.cr`
- Test: `tests/station-mobile-shell.test.js` — home, 等你 and sheet tests (:42-97, :163-173)
- Test: `tests/station-mobile-page.test.js` — `sc ask` counts (:45-48)
- Test: `tests/station-mobile-route.test.js` — `sc ask` count (:202)
- Test: `tests/station-mobile-sources-list.test.js` — row helper, `account-rc`, `tabbar-rc` (:28, :74, :100, :104)
- Test: `tests/station-mobile-resize.test.js` — header markup (:22-24)
- Test: `tests/station-mobile-machines.test.js` — `machines-sheet` → `m-machine-sheet`
- Test: `tests/station-mobile-others.test.js` — the machines block regex (:135)
- Test: `tests/station-mobile-rows.test.js` — `.mm-row` → machine rows
- Test: `tests/station-mobile-peer-read.test.js` — `m-remote-sheet` → `m-machine-sheet` (:120)

**Interfaces:**
- Consumes: `lib/mobile.js` `mobileModel` output, unchanged; `optionHtml(q, qi, o, on)` (mobile.js:1195), `REC`, `ic`, `esc`, `t`, `clock`, `avatar`, `stwI`, `chip`, `mtag`, `rowKey`, `shash`, `hostHtml`, `filterHtml`, `offView`, `offNote`, `bgList`, `hostOf`
- Produces: `waitingOf(m)` → the rows 等你 counts: `tasks` with `state === 'gate' && !was`, then `stopped` with `!was`; `gateFor(m, x)` → that row's `m.gates` entry or `{}`; `gateForm(id, qs, u)` → `form#gate-card.qsh-f.gopts[data-id]` with the same input names, ids (`gc-own<qi>`), `data-own`, `data-mic`, `data-pic`, `data-say`, `.gc-st`, `.cta` that `answer()`/`collect()`/mic/diagram marks read; `askSheet(x, g, u)` → scrim (`data-act="gate-x"`) + `section.rs.qsh[data-block="m-ask-sheet"]` for row `x` (`id`, `task`) and gate `g` (`questions`); `listSheet(m, at, u)` → `askSheet` for `u.gate` on a list screen, else `''`; `undoHtml(u)` → `div.ut[data-block="m-undo"]` from `u.undo = { label, task, s }` with `button[data-act="undo"]`, else `''`; `ui.gate` (a session id: the sheet is open) and `ui.undo` are the two new ui fields; STR keys listed in step 3; sprite symbol `i-plus`
- Markup Task 2 relies on: gate cards `button.qk.qb[data-action="open-gate"][data-id]`; machine rows `a.cr-a[data-action="switch-machine"]`; 新增電腦 `button[data-act="repair"]`

**Dispatch:** implementer, sonnet, high — about thirty old assertions across ten test files have to be rewritten to the new markup by reading what each one meant to protect.

1. Run `git diff tests/station-mobile-shell.test.js`. Non-empty output: stop and report it — another session has edited the file.

2. Write the failing test.

In `tests/station-mobile-compact-lists.test.js`:

```js
'use strict';
// mobile-compact design §1 and §2 (.fankeel/build/task-20261103T191422/design.md): on the home and
// 等你 lists a gate card is one button (data-action="open-gate") with no answer on it, the answer
// sheet it opens lists every option's description, and the 等你 badge, the header counts and the
// group counts all come from one list, so two numbers for the same thing always agree.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../assets/station/mobile.js');
const mobile = require('../lib/mobile.js');

const NOW = Date.parse('2026-11-04T03:02:00.000Z');
const Q = [{ question: '核准這份 design？', multiSelect: false, options: [
    { label: '核准，進 plan (Recommended)', description: '照 mockup 改三個檔' },
    { label: '改 mockup', description: '回 design 再調一輪' }] }];
const row = (o) => Object.assign({
    sessionId: 's', task: 't', project: '', stage: 'build', route: ['survey', 'build'], state: 'live', updated: NOW - 60e3,
    ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null, claims: [], notes: [],
}, o);
const model = (sessions) => ({ registries: [{ root: '/ws/fankeel', profiles: {}, sessions }] });
const held = { questions: Q, at: NOW - 60e3, until: NOW + 600e3 };
// Two live gates, one idle session, one stopped session still holding its gate.
const M = mobile.mobileModel(model([
    row({ sessionId: 'g1', task: '等你一', pending: held }),
    row({ sessionId: 'g2', task: '等你二', stage: 'design', pending: held }),
    row({ sessionId: 'run1', task: '停一下' }),
    row({ sessionId: 'down1', task: '停了在等', state: 'down', pending: held }),
]), NOW, 'h');
const APP = (extra) => Object.assign({ mode: 'app', open: {} }, extra);
const home = (ui) => P.screen(M, P.parseRoute('#/'), NOW, APP(ui));
const ask = (ui) => P.screen(M, P.parseRoute('#/ask'), NOW, APP(ui));
const cards = (html) => html.match(/<div class="qkw" data-row="[^"]*">[\s\S]*?<\/button><\/div>/g) || [];
const groupN = (html, name) => {
    const m = new RegExp('data-block="' + name + '"><p class="gh">[\\s\\S]*?<span class="n">(\\d+)</span>').exec(html);
    return m ? Number(m[1]) : 0;
};
const sumN = (html, cls) => {
    const m = new RegExp('<span class="' + cls + '"><b>(\\d+)</b>').exec(html);
    return m ? Number(m[1]) : 0;
};

// red when: a list gate card grows an option button or loses data-action="open-gate"
test('home and 等你: every gate card is one open-gate button with no answer on it', () => {
    for (const html of [home(), ask()]) {
        const list = cards(html);
        assert.equal(list.length, 3, 'g1, g2 and down1');
        for (const c of list) {
            assert.equal((c.match(/<button\b/g) || []).length, 1, c);
            assert.match(c, /<button type="button" class="qk qb" data-action="open-gate" data-id="[^"]+" aria-haspopup="dialog"/);
            assert.doesNotMatch(c, /class="opt"|<input|<form/);
            assert.match(c, /2 個選項 ›/);
            assert.match(c, /<span class="qk-q">.*核准這份 design？/);
        }
        assert.doesNotMatch(html, /class="opt"/);
        assert.doesNotMatch(html, /data-block="m-ask-sheet"/);
    }
});

// red when: the sheet drops an option's description or loses its close and its send
test('{gate: id}: the m-ask-sheet lists every option with its full description, a close and a send', () => {
    for (const html of [home({ gate: 'g1' }), ask({ gate: 'g1' })]) {
        const sheet = html.slice(html.indexOf('data-block="m-ask-sheet"'));
        assert.ok(sheet.length > 30, 'the sheet is drawn');
        assert.match(sheet, /<span class="opt-d">照 mockup 改三個檔<\/span>/);
        assert.match(sheet, /<span class="opt-d">回 design 再調一輪<\/span>/);
        assert.match(sheet, /<form class="qsh-f gopts" id="gate-card" data-id="g1" aria-labelledby="qsh-t">/);
        assert.match(sheet, /data-act="gate-x"/);
        assert.match(sheet, /<button type="submit" class="cta" data-action="answer">送出答案<\/button>/);
        assert.match(sheet, /id="gc-own0" data-own="0"/);
    }
    assert.doesNotMatch(home({ gate: 'nope' }), /m-ask-sheet/);
});

// red when: the badge, the header or a group counts from a list of its own
test('the 等你 badge equals mobileModel\'s gates; the header counts equal the group counts', () => {
    assert.equal(M.gates.length, 3);
    for (const html of [home(), ask(), P.screen(M, P.parseRoute('#/done'), NOW, APP())]) {
        const badge = /<b class="tab-n"[^>]*>(\d+)<\/b>/.exec(html);
        assert.ok(badge, 'a badge while something waits');
        assert.equal(Number(badge[1]), M.gates.length);
        assert.match(html, /data-block="m-tab-badge"/);
    }
    const h = home();
    assert.equal(sumN(h, 'a'), groupN(h, 'm-home-ask') + groupN(h, 'm-home-gone'));
    assert.equal(sumN(h, 'a'), 3);
    assert.equal(sumN(h, 'r'), groupN(h, 'm-row-compact'));
    assert.equal(sumN(h, 'i'), groupN(h, 'm-home-idle'));
    assert.equal(sumN(h, 'i'), 1);
    const none = P.screen(Object.assign({}, M, { tasks: [], stopped: [], gates: [] }), P.parseRoute('#/'), NOW, APP());
    assert.doesNotMatch(none, /class="tab-n"/, 'no badge at 0');
});

// red when: a session row stops being the one-line compact row with a 48px expander
test('a session row is the compact row: title line, project · stage · state line, the expander only with more', () => {
    const live = mobile.mobileModel(model([row({ sessionId: 'r', task: '修改 mobile 手機頁畫面設計', project: 'fankeel', updated: NOW - 5e3 })]), NOW, 'h');
    live.tasks[0].state = 'running';
    const plain = P.screen(live, P.parseRoute('#/'), NOW, APP());
    assert.match(plain, /<div class="cr go" data-row="h\/r"><a class="cr-a" href="#\/s\/r"><span class="cr-b"><span class="cr-1"><span class="cr-t">修改 mobile 手機頁畫面設計<\/span><time>/);
    assert.match(plain, /<span class="cr-2"><span class="av"[^>]*>[^<]*<\/span><span class="pj">fankeel<\/span><span class="sep">·<\/span>/);
    assert.match(plain, /<span class="cr-go" aria-hidden="true">/);
    assert.doesNotMatch(plain, /sc-tog|class="sc /);
    live.tasks[0].last = { role: 'desktop', text: '跑測試', at: NOW };
    const more = P.screen(live, P.parseRoute('#/'), NOW, APP());
    assert.match(more, /<button type="button" class="cr-x" data-act="fold" data-key="sc:r" aria-expanded="false"/);
    assert.match(P.screen(live, P.parseRoute('#/'), NOW, APP({ open: { 'sc:r': true } })), /<div class="cr-more"><p class="sm-last">/);
});

// red when: the 等你 empty state loses its why or its way to the running list
test('等你 with nothing waiting: the empty block says why and links to what runs', () => {
    const live = mobile.mobileModel(model([row({ sessionId: 'r' })]), NOW, 'h');
    live.tasks[0].state = 'running';
    const html = P.screen(live, P.parseRoute('#/ask'), NOW, APP());
    assert.match(html, /<div class="empty" data-block="m-ask-empty"><h2>沒有在等你答的<\/h2><p>/);
    assert.match(html, /<a class="ghost" href="#\/">看 1 個在跑的<\/a>/);
});

// red when: the undo toast stops naming what was sent or loses 復原
test('{undo}: the m-undo toast names the answer and the task, counts down, and offers 復原', () => {
    const html = home({ undo: { label: '核准，進 plan', task: '等你一', s: 5 } });
    assert.match(html, /<div class="ut" role="status" data-block="m-undo">.*已送出<b>「核准，進 plan」<\/b>給 等你一.*<span class="ut-s">5 秒<\/span><button type="button" data-act="undo">復原<\/button><\/div>/);
    assert.doesNotMatch(home(), /m-undo/);
});

// red when: the machine sheet loses 全部, the 正在看 mark, switch-machine or 新增電腦
test('the machine sheet: 全部, one row a paired computer with the one being looked at marked, then 新增電腦', () => {
    const two = Object.assign({}, M, { machines: [
        { name: 'h', state: 'on', me: true, n: 4 },
        { name: 'lab', state: 'on', paired: NOW - 864e5, n: 2 },
        { name: 'far', state: 'unpaired', url: 'https://far.ts.net:8443' }] });
    const html = P.screen(two, P.parseRoute('#/?m=lab'), NOW, APP({ sheet: true }));
    assert.match(html, /<section class="rs mms" role="dialog" aria-modal="true" aria-labelledby="mms-t" data-block="m-machine-sheet">/);
    assert.match(html, /<a class="cr-a" href="#\/" data-action="switch-machine"[^>]*><span class="cr-b"><span class="cr-1"><span class="mms-allt">全部<\/span>/);
    assert.match(html, /<div class="cr cur"><a class="cr-a" href="#\/\?m=lab" data-action="switch-machine" aria-current="true"/);
    assert.match(html, /<span class="mms-cur">.*正在看<\/span>/);
    assert.equal((html.match(/data-action="switch-machine"/g) || []).length, 3);
    assert.match(html, /<button type="button" class="cr-a mms-new" data-act="repair">.*新增電腦.*掃桌機測站上的 QR，或輸入配對碼/);
    assert.match(html, /<div class="cr up">.*far.*data-act="fold" data-key="mm:far"/);
    assert.match(P.screen(two, P.parseRoute('#/'), NOW, APP({ sheet: true, open: { 'mm:far': true } })), /<form class="mm-pair" data-peer-form="far.ts.net">/);
    assert.match(html, /<a class="rs-row" href="\/\?full=1#\/settings">/);
});
```

3. Run it and watch it fail: `node --test tests/station-mobile-compact-lists.test.js` — no `qkw`, no `m-ask-sheet`, no `m-tab-badge`, no `.cr` rows.

4. In `assets/station/mobile.js`, in `STR.zh`, after the `'home.title': …` line, add:

```js
            'sum.a': '<b>{n}</b>等你', 'sum.r': '<b>{n}</b>在跑', 'sum.i': '<b>{n}</b>停', 'sum.u': '<b>{n}</b>未登記', 'sum.aria': '{a} 個等你，{r} 個在跑，{i} 個停下來',
            'ask.qs': '{n} 題', 'ask.open': '打開關卡：{task}，{what}', 'ask.emptyWhy': '有 gate 等你時會列在這裡，分頁上也會掛數字', 'ask.toRun': '看 {n} 個在跑的',
            'sh.one': '回答', 'sh.many': '回答 {n} 題', 'sh.send': '送出 {n} 個答案', 'sh.close': '關閉',
            'undo.sent': '已送出<b>「{a}」</b>給 {task}', 'undo.s': '{n} 秒', 'undo.go': '復原', 'undo.many': '{n} 個答案',
            'mm.cur': '正在看', 'mm.allWhy': '已連上的合起來 · {n} 個 session', 'mm.aria.all': '全部電腦合起來，{n} 個 session', 'mm.switch': '切到 {name}',
            'mm.add': '新增電腦', 'mm.addWhy': '掃桌機測站上的 QR，或輸入配對碼', 'mm.found': '測站看得到它，還沒配對',
            'tk.use': '用量', 'tk.aria2': '用量：context {c}；點開看 context、5 小時、7 天', 'gk.open': '打開關卡作答：{q}', 'shot.open': '看大圖：傳來的圖片',
            'pair.cancel': '取消', 'pair.cancelAria': '取消配對，回到上一頁', 'pair.focus': '點畫面重新對焦', 'pair.focusing': '對焦中', 'pair.focused': '已對焦',
            'pair.scan': '掃 QR', 'pair.whereType': '在桌機的 <b>設定</b> › <b>手機遠端</b> 看 8 位配對碼',
```

5. In `assets/station/mobile.js`, in `STR.en`, after the `'home.title': …` line, add:

```js
            'sum.a': '<b>{n}</b> need you', 'sum.r': '<b>{n}</b> running', 'sum.i': '<b>{n}</b> stopped', 'sum.u': '<b>{n}</b> unregistered', 'sum.aria': '{a} need you, {r} running, {i} stopped',
            'ask.qs': '{n} questions', 'ask.open': 'Open the gate: {task}, {what}', 'ask.emptyWhy': 'A gate waiting for you is listed here, and the tab shows a count', 'ask.toRun': 'See the {n} running',
            'sh.one': 'Answer', 'sh.many': 'Answer {n} questions', 'sh.send': 'Send {n} answers', 'sh.close': 'Close',
            'undo.sent': 'Sent <b>"{a}"</b> to {task}', 'undo.s': '{n} s', 'undo.go': 'Undo', 'undo.many': '{n} answers',
            'mm.cur': 'Viewing', 'mm.allWhy': 'Every connected one together · {n} sessions', 'mm.aria.all': 'All computers together, {n} sessions', 'mm.switch': 'Switch to {name}',
            'mm.add': 'Add a computer', 'mm.addWhy': 'Scan the QR on the desktop station, or type the pairing code', 'mm.found': 'The station sees it; not paired yet',
            'tk.use': 'usage', 'tk.aria2': 'Usage: context {c}; tap for context, 5 hours and 7 days', 'gk.open': 'Open the gate to answer: {q}', 'shot.open': 'Open the picture full size',
            'pair.cancel': 'Cancel', 'pair.cancelAria': 'Cancel pairing and go back', 'pair.focus': 'Tap to focus', 'pair.focusing': 'Focusing', 'pair.focused': 'Focused',
            'pair.scan': 'Scan QR', 'pair.whereType': 'The 8-character code is under <b>Settings</b> › <b>Phone remote</b> on the desktop',
```

6. In `assets/station/mobile.js`, in `SPRITE`, after the `i-check` symbol line, add:

```js
        + '<symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></symbol>'
```

7. In `assets/station/mobile.js`, after `wasName`, add the shared helpers:

```js
    // 等你's one list (mobile-compact design §1): the badge, the 等你 tab and the home header all count it.
    function waitingOf(m) {
        return (m.tasks || []).filter(function (x) { return x.state === 'gate' && !x.was; })
            .concat((m.stopped || []).filter(function (x) { return !x.was; }));
    }
    function gateFor(m, x) { return ((m.gates || []).filter(function (y) { return y.id === x.id; })[0]) || {}; }
```

8. In `assets/station/mobile.js`, replace `urCard` whole with:

```js
    // An unregistered session's row (list-unregistered), and an RC one's (m-rc-list, o.rc; o.ended
    // for the 已結束 half): the compact row. A registry session in the RC list opens its own screen.
    function urCard(m, x, at, u, o) {
        var busy = x.status === 'busy';
        var label = x.name || x.task || lastDir(x.cwd) || x.id;
        var via = VIA[x.entrypoint] || x.entrypoint || '';
        var stat = o.ended
            ? '<span class="end-s">' + (x.was ? ic('wifioff') + t('rc.was') : ic('check') + t('rc.ended')) + '</span>'
            : x.was ? '<span class="end-s">' + ic('clock') + t('ur.seen', { s: t(busy ? 'ur.busy' : 'ur.idle') }) + '</span>'
                : '<span class="end-s' + (busy ? ' live' : '') + '">' + ic(busy ? 'activity' : 'pause') + (o.rc ? t('rc.on') + ' · ' : '') + t(busy ? 'ur.busy' : 'ur.idle') + '</span>';
        var when = o.ended ? x.at : x.started;
        var href = x.kind === 'reg' ? shash(m, x) + esc(x.id) : '#/u/' + esc(x.machine || m.host || '') + '/' + esc(x.id);
        return '<div class="cr go' + (o.ended ? ' ended' : '') + '" data-row="' + rowKey(m, x) + (o.ended ? '/e' : '') + '"><a class="cr-a" href="' + href + '"><span class="cr-b">'
            + '<span class="cr-1"><span class="cr-t' + (x.name || x.task ? '' : ' un') + '">' + esc(label) + '</span>' + (num(when) ? '<time>' + ic('clock') + esc(ago(at - when)) + '</time>' : '') + '</span>'
            + '<span class="cr-2">' + (via ? '<span class="ent">' + esc(via) + '</span>' : '')
            + (!o.rc && x.bridge ? '<span class="rc' + (x.was ? ' gone' : '') + '">' + (x.was ? '' : '<i class="dot live" aria-hidden="true"></i>') + 'RC<span class="vh">' + t('ur.rcSr') + '</span></span>' : '')
            + '<span class="cwd">' + esc(x.cwd || '') + '</span>' + stat + mtag(m, x, u) + '</span></span>'
            + '<span class="cr-go" aria-hidden="true">' + ic('chev') + '</span></a></div>';
    }
```

9. In `assets/station/mobile.js`, in `offView`, replace `'<p class="ha-gh">' + ic('hist') + t('mo.list', { t: when }) + ' <span>' + n + '</span></p><div class="sc-list">'` with `'<p class="gh">' + ic('hist') + t('mo.list', { t: when }) + ' <span class="n">' + n + '</span></p><div class="cl">'`.

10. In `assets/station/mobile.js`, delete `stLine` (its one caller is `card`), then replace `card`, `askCard` and `tabbar` whole with:

```js
    // A session row (m-row-compact): the title on one line with its time, then project · stage · state;
    // the latest line and the background list behind the 48px expander, else the row is one link.
    function card(x, at, u, kind, m) {
        var key = 'sc:' + x.id;
        var open = Boolean(u.open && u.open[key]);
        var more = [];
        if (x.last && x.last.text) {
            more.push('<p class="sm-last">' + ic('msg') + '<span><b>' + t(x.last.role === 'assistant' ? 'who.ai' : x.last.role === 'phone' ? 'who.ph' : 'who.pc') + '</b>' + esc(x.last.text) + '</span></p>');
        }
        if ((x.background || []).length) more.push(bgList(x.background, at));
        var held = !x.was && (x.state === 'holding' || x.attached) && num(x.holdUntil) && x.holdUntil > at;
        var when = held ? '<time class="left">' + ic('phone') + t('home.left', { t: clock(x.holdUntil - at) }) + '</time>'
            : x.was && x.last && num(x.last.at) ? '<time>' + ic('clock') + md(x.last.at) + ' ' + hm(x.last.at) + '</time>'
                : num(x.updated) ? '<time>' + ic('clock') + esc(ago(at - x.updated)) + '</time>' : '';
        return '<div class="cr' + (kind ? ' ' + kind : '') + (more.length ? '' : ' go') + '" data-row="' + rowKey(m, x) + '"><a class="cr-a" href="' + shash(m, x) + esc(x.id) + '"><span class="cr-b">'
            + '<span class="cr-1"><span class="cr-t">' + esc(x.task) + '</span>' + when + '</span>'
            + '<span class="cr-2">' + avatar(x.project) + '<span class="pj">' + esc(x.project) + '</span><span class="sep">·</span>' + stwI(x.stage) + chip(x) + mtag(m, x, u) + '</span></span>'
            + (more.length ? '' : '<span class="cr-go" aria-hidden="true">' + ic('chev') + '</span>') + '</a>'
            + (more.length ? '<button type="button" class="cr-x" data-act="fold" data-key="' + esc(key) + '" aria-expanded="' + open + '" aria-label="' + t(open ? 'sc.less' : 'sc.more') + '">' + ic('down') + '</button>'
                + (open ? '<div class="cr-more">' + more.join('') + '</div>' : '') : '')
            + '</div>';
    }

    // A held gate on a list (m-home-ask, m-home-gone, m-ask-inline): the whole card is one button that
    // opens the answer sheet (design §2) — title and time left, project · stage, how much it asks, the
    // question in two lines. Nothing is answered on the list.
    function askCard(x, m, at, u) {
        var g = gateFor(m, x);
        var qs = g.questions || [];
        var q = qs[0];
        var opts = q && Array.isArray(q.options) ? q.options : [];
        var what = qs.length > 1 ? t('ask.qs', { n: qs.length }) : t('ask.opts', { n: opts.length });
        var left = num(g.until) ? '<time class="left">' + ic('timer') + t('home.left', { t: clock(g.until - at) }) + '</time>' : '';
        return '<div class="qkw" data-row="' + rowKey(m, x) + '"><button type="button" class="qk qb" data-action="open-gate" data-id="' + esc(x.id) + '" aria-haspopup="dialog" aria-label="' + esc(t('ask.open', { task: x.task || '', what: what })) + '">'
            + '<span class="cr-1"><span class="cr-t">' + esc(x.task) + '</span>' + left + '</span>'
            + '<span class="cr-2">' + avatar(x.project) + '<span class="pj">' + esc(x.project) + '</span><span class="sep">·</span>' + stwI(x.stage) + mtag(m, x, u) + '<span class="qk-n">' + what + ' ›</span></span>'
            + '<span class="qk-q">' + ic('ask') + '<span>' + esc((q && q.question) || '') + '</span></span></button></div>';
    }

    // The bottom tab bar: Session, 等你 with the one badge (m-tab-badge, waitingOf), RC, 完成.
    function tabbar(view, m) {
        var n = waitingOf(m).length;
        var tab = function (href, v, icon, label, badge) {
            return '<a href="' + href + '"' + (view === v ? ' aria-current="page"' : '') + '><span class="tab-ico">' + ic(icon) + (badge || '') + '</span><span>' + label + '</span></a>';
        };
        return '<nav class="tabbar" aria-label="' + t('tab.nav') + '">' + tab('#/', 'home', 'list', t('home.title'))
            + tab('#/ask', 'ask', 'gate', t('tab.ask'), n ? '<b class="tab-n" data-block="m-tab-badge" aria-label="' + esc(t('tab.n', { n: n })) + '">' + n + '</b>' : '')
            + tab('#/rc', 'rc', 'link', t('tab.rc'))
            + tab('#/done', 'done', 'hist', t('done.title')) + '</nav>';
    }

    // The answer sheet's form (m-ask-sheet): every question, every option with its whole description,
    // 自己寫答案 with its 48px mic and photo, one send stuck to the bottom. The ids and data- hooks are the
    // ones answer(), collect(), the mic and the diagram marks read.
    function gateForm(id, qs, u) {
        var body = qs.map(function (q, qi) {
            var opts = Array.isArray(q.options) ? q.options : [];
            var type = q.multiSelect ? 'checkbox' : 'radio';
            return (qs.length > 1 ? '<p class="gc-q" id="gc-q' + qi + '">' + esc(q.question || '') + '</p>' : '')
                + '<fieldset class="opts" data-voice><legend class="vh">' + t(q.multiSelect ? 'gate.pickMany' : 'gate.pick') + '</legend>'
                + opts.map(function (o) { return optionHtml(q, qi, o, REC.test(String((o && o.label) || ''))); }).join('')
                + '<label class="opt other"><input type="' + type + '" name="q' + qi + '" value="__other"><span class="rd" aria-hidden="true"></span>'
                + '<textarea class="own" id="gc-own' + qi + '" data-own="' + qi + '" rows="1" placeholder="' + t('gate.own') + '" aria-label="' + t('gate.own') + '"></textarea>'
                + (u.mic ? '<button type="button" class="gmic" data-mic="gc-own' + qi + '" aria-label="' + t('mic.answer') + '">' + ic('mic') + '</button>' : '')
                + '</label><label class="gmic" aria-label="' + t('pic.label') + '"><input type="file" accept="image/*" hidden data-pic>' + ic('image') + '</label><p class="gc-say" data-say>' + (u.mic ? t('mic.hint') : '') + '</p></fieldset>';
        }).join('');
        return '<form class="qsh-f gopts" id="gate-card" data-id="' + esc(id) + '" aria-labelledby="qsh-t">' + body
            + '<p class="gc-st" role="status"></p><button type="submit" class="cta" data-action="answer">' + (qs.length > 1 ? t('sh.send', { n: qs.length }) : t('gate.send')) + '</button></form>';
    }
    // x: the row (id, task); g: its gate (questions). One .rs sheet, a close, at most 76% high.
    function askSheet(x, g, u) {
        var qs = g.questions || [];
        return '<div class="rs-scrim" data-act="gate-x" aria-hidden="true"></div><section class="rs qsh" role="dialog" aria-modal="true" aria-labelledby="qsh-t" data-block="m-ask-sheet"><span class="rs-grab" aria-hidden="true"></span>'
            + '<div class="rs-h"><h2 id="qsh-t">' + (qs.length > 1 ? t('sh.many', { n: qs.length }) : t('sh.one')) + '</h2><span class="sp"></span>'
            + '<button type="button" class="qsh-x" data-act="gate-x">' + ic('x') + t('sh.close') + '</button></div>'
            + '<p class="qsh-s"><span class="cr-t">' + esc(x.task) + '</span></p>' + gateForm(x.id, qs, u) + '</section>';
    }
    // The sheet over a list screen, for the gate u.gate names while it still waits.
    function listSheet(m, at, u) {
        if (!u.gate) return '';
        var x = waitingOf(m).filter(function (y) { return y.id === u.gate; })[0];
        var g = x ? gateFor(m, x) : null;
        return x && g && (g.questions || []).length ? askSheet(x, g, u) : '';
    }
    // What was just sent, for the 5 s it can still be taken back (m-undo; boot counts u.undo.s down).
    function undoHtml(u) {
        var x = u.undo;
        if (!x) return '';
        return '<div class="ut" role="status" data-block="m-undo">' + ic('check') + '<span class="ut-t">' + t('undo.sent', { a: esc(x.label), task: esc(x.task) }) + '</span>'
            + '<span class="ut-s">' + t('undo.s', { n: x.s }) + '</span><button type="button" data-act="undo">' + t('undo.go') + '</button></div>';
    }
```

11. In `assets/station/mobile.js`, replace `homeHtml` from `var ask = function (x) …` to its end with:

```js
        var waits = asks.concat(gone);
        var ask = function (x) { return askCard(x, m, at, u); };
        var one = function (x) { return card(x, at, u, x.state === 'idle' ? 'idle' : '', m); };
        // A group: its sticky head with the count, then a .cl of rows (gate cards stand on their own).
        function group(block, icon, key, list, draw, gates) {
            return list.length ? '<div class="grp-b" data-block="' + block + '"><p class="gh">' + ic(icon) + t(key) + ' <span class="n">' + list.length + '</span></p>'
                + (gates ? list.map(draw).join('') : '<div class="cl">' + list.map(draw).join('') + '</div>') + '</div>' : '';
        }
        var any = tasks.length || gone.length || unreg.length;
        var body;
        if (mc && mc.state === 'off') body = offView(m, mc, tasks.concat(gone), unreg, at, u);
        else if (!any) body = '<div class="empty"><h2>' + t('home.empty') + '</h2></div>';
        else {
            body = '<div data-block="list-merged">' + group('m-home-ask', 'ask', 'grp.ask', asks, ask, true) + group('m-row-compact', 'activity', 'grp.run', live, one)
                + group('m-home-idle', 'pause', 'grp.idle', idle, one) + group('m-home-gone', 'gate', 'grp.gone', gone, ask, true) + '</div>'
                + (unreg.length ? '<div class="grp-b" data-block="list-unregistered"><p class="gh">' + ic('term') + t('grp.unreg') + ' <span class="n">' + unreg.length + '</span></p><p class="ur-why">' + t('ur.why') + '</p>'
                    + '<div class="cl">' + unreg.map(function (x) { return urCard(m, x, at, u, {}); }).join('') + '</div></div>' : '');
        }
        body += offNote(m, u);
        // One line of counts (m-group-head), each the length of the group it names.
        var sum = any && !(mc && mc.state === 'off') ? '<p class="sum" aria-label="' + esc(t('sum.aria', { a: waits.length, r: live.length, i: idle.length })) + '">'
            + '<span class="a">' + t('sum.a', { n: waits.length }) + '</span><span class="r">' + t('sum.r', { n: live.length }) + '</span><span class="i">' + t('sum.i', { n: idle.length }) + '</span>'
            + (unreg.length ? '<span class="u">' + t('sum.u', { n: unreg.length }) + '</span>' : '') + '</p>' : '';
        return '<div class="pg" data-block="m-home-a"><header class="ab hd"><div class="hd-r" data-block="m-group-head"><h1>' + t('home.title') + '</h1>' + sum
            + '<span class="sp"></span>' + hostHtml(m, u) + '</div>' + filterHtml(m, u, 'home') + '</header>'
            + '<div class="ha-body" data-block="m-home-list">' + body + '</div>' + undoHtml(u) + '</div>' + tabbar('home', m) + listSheet(m, at, u);
    }
```

12. In `assets/station/mobile.js`, replace `rcHtml`'s `return` and `askHtml` whole with:

```js
        return '<div class="pg" data-block="m-rc-a"><header class="ab hd"><div class="hd-r" data-block="m-rc-head"><h1>' + t('rc.title') + '</h1>' + (n ? '<span class="n">' + n + '</span>' : '')
            + '<span class="sp"></span>' + hostHtml(m, u) + '</div>' + filterHtml(m, u, 'rc') + '</header>'
            + '<div class="ha-body" data-block="m-rc-list"><p class="rcx">' + ic('info') + '<span>' + t('rc.why') + '</span></p>'
            + (live.length ? '<div class="grp-b" data-block="m-rc-live"><p class="gh"><i class="dot live" aria-hidden="true"></i>' + t('rc.live') + ' <span class="n">' + live.length + '</span></p><div class="cl">' + live.map(row({ rc: true })).join('') + '</div></div>' : '')
            + (ended.length ? '<div class="grp-b" data-block="m-rc-ended"><p class="gh">' + ic('hist') + t('rc.endedH') + ' <span class="n">' + ended.length + '</span></p><div class="cl">' + ended.map(row({ rc: true, ended: true })).join('') + '</div></div>' : '')
            + (n ? '' : '<div class="empty"><h2>' + t('rc.empty') + '</h2></div>')
            + '<div class="rcfoot" data-block="m-rc-foot"><p>' + ic('info') + '<span>' + t('rc.foot') + '</span></p><a class="ghost" href="https://claude.ai/code" target="_blank" rel="noopener">' + ic('out') + t('rc.more') + '</a></div>'
            + '</div></div>' + tabbar('rc', m);
    }

    // 等你 (m-ask-a): waitingOf's cards, the same count as the badge; empty, why and a way to what runs.
    function askHtml(m, at, u) {
        var list = waitingOf(m);
        var run = (m.tasks || []).filter(function (x) { return !x.was && x.state !== 'gate' && x.state !== 'idle'; }).length;
        return '<div class="pg" data-block="m-ask-a"><header class="ab hd"><div class="hd-r" data-block="m-ask-head"><h1>' + t('grp.ask') + '</h1>' + (list.length ? '<span class="n">' + list.length + '</span>' : '')
            + '<span class="sp"></span>' + hostHtml(m, u) + '</div></header><div class="ha-body">'
            + (list.length ? '<div class="grp-b" data-block="m-ask-inline">' + list.map(function (x) { return askCard(x, m, at, u); }).join('') + '</div>'
                : '<div class="empty" data-block="m-ask-empty"><h2>' + t('ask.empty') + '</h2><p>' + t('ask.emptyWhy') + '</p>' + (run ? '<a class="ghost" href="#/">' + t('ask.toRun', { n: run }) + '</a>' : '') + '</div>')
            + '</div>' + undoHtml(u) + '</div>' + tabbar('ask', m) + listSheet(m, at, u);
    }
```

13. In `assets/station/mobile.js`, replace `machinesHtml` and `sheetHtml` (with the comments over them) by one `sheetHtml` — `screen()` keeps calling `sheetHtml(m, at, v)`:

```js
    // The machine sheet from the host pill (m-machine-sheet, design §5): this phone on one line, 全部 and
    // one row a paired computer — a tap switches the list to it (switch-machine), the one looked at says
    // 正在看 — then 新增電腦 and any station found but not paired (its code box behind 去配對), and at the
    // foot the session this phone holds and the desktop settings. Only an https url is offered for pairing.
    function sheetHtml(m, at, u) {
        var me = m.device || null;
        var held = (m.tasks || []).filter(function (x) { return here(m, x) && num(x.holdUntil) && x.holdUntil > at; })[0] || null;
        var list = Array.isArray(m.machines) && m.machines.length ? m.machines
            : (Array.isArray(m.others) ? m.others : []).map(function (o) { return { name: o.name, url: o.url, state: 'unpaired', me: false }; });
        var https = function (x) { return typeof x.url === 'string' && /^https:\/\//.test(x.url); };
        var paired = list.filter(function (x) { return x.state !== 'unpaired' && !x.refused; });
        var pick = u.pick || null;
        var total = paired.reduce(function (s, x) { return s + (x.state === 'on' && num(x.n) ? x.n : 0); }, 0);
        var curMark = '<span class="mms-cur">' + ic('check') + t('mm.cur') + '</span>';
        var all = paired.length > 1 ? '<div class="cr all' + (pick ? '' : ' cur') + '"><a class="cr-a" href="#/" data-action="switch-machine"' + (pick ? '' : ' aria-current="true"') + ' aria-label="' + esc(t('mm.aria.all', { n: total })) + '">'
            + '<span class="cr-b"><span class="cr-1"><span class="mms-allt">' + t('mf.all') + '</span><span class="mms-alld">' + t('mm.allWhy', { n: total }) + '</span>' + (pick ? '' : curMark) + '</span></span></a></div>' : '';
        var rows = paired.map(function (x) {
            var cur = paired.length > 1 ? pick === x.name : true;
            var n = num(x.n) ? t('mm.n', { n: x.n }) : '';
            var d = x.me ? '<b>' + t('mm.me') + '</b>' + (n ? ' · ' + n : '')
                : x.state === 'on' ? (num(x.paired) ? t('rs.paired', { d: md(x.paired) }) + (n ? ' · ' + n : '') : n)
                    : x.state === 'off' ? (num(x.seen) ? t('mm.seen', { t: md(x.seen) + ' ' + hm(x.seen) }) : t('mm.never')) : t('mm.wait');
            var st = x.state === 'on' ? '<span class="st run">' + ic('wifi') + t('mm.on') + '</span>'
                : x.state === 'off' ? '<span class="st lost">' + ic('wifioff') + t('mm.off') + '</span>' : '<span class="st">' + ic('clock') + t('mm.waitS') + '</span>';
            return '<div class="cr' + (cur ? ' cur' : '') + (x.state === 'off' ? ' mms-off' : '') + '"><a class="cr-a" href="#/?m=' + esc(x.name || '') + '" data-action="switch-machine"' + (cur ? ' aria-current="true"' : '') + ' aria-label="' + esc(t('mm.switch', { name: x.name || '' })) + '">'
                + '<span class="cr-b"><span class="cr-1"><span class="cr-t">' + esc(x.name || '') + '</span>' + (cur ? curMark : '') + '</span><span class="cr-2"><span class="mms-d">' + d + '</span>' + st + '</span></span></a></div>';
        }).join('');
        var found = list.filter(function (x) { return (x.state === 'unpaired' || x.refused) && https(x); }).map(function (x) {
            var key = 'mm:' + (x.name || '');
            var open = Boolean(u.open && u.open[key]);
            var id = 'mm-c-' + esc(x.name || '');
            return '<div class="cr up"><span class="cr-a"><span class="mms-ico">' + ic('laptop') + '</span><span class="cr-b"><span class="cr-t">' + esc(x.name || '') + '</span><span class="mms-new-d">' + t(x.refused ? 'mm.refused' : 'mm.found') + '</span></span></span>'
                + '<button type="button" class="mms-pair" data-act="fold" data-key="' + esc(key) + '" aria-expanded="' + open + '">' + ic('qr') + t('mm.pair') + '</button>'
                + (open ? '<form class="mm-pair" data-peer-form="' + esc(hostOf(x.url)) + '"><label for="' + id + '">' + t('mm.code', { name: esc(x.name || '') }) + '</label>'
                    + '<input id="' + id + '" name="code" autocomplete="one-time-code" autocapitalize="characters" maxlength="8" inputmode="text"><button type="submit" class="cta">' + t('pair.go') + '</button></form>' : '') + '</div>';
        }).join('');
        function row(key, icon, k, v, side, body) {
            var open = Boolean(u.open && u.open[key]);
            return '<li class="rs-i' + (open ? ' open' : '') + '"><button type="button" class="rs-row" data-act="fold" data-key="' + key + '" aria-expanded="' + open + '">' + ic(icon)
                + '<span class="rs-m"><span class="rs-k">' + k + '</span><span class="rs-v">' + v + '</span></span><span class="rs-side">' + side + '</span>' + ic('down', 'tgl') + '</button>'
                + (open ? '<div class="rs-x">' + body + '</div>' : '') + '</li>';
        }
        var meLine = me ? ic('phone') + esc(me.name) + (num(me.paired) ? ' · ' + t('rs.paired', { d: md(me.paired) }) : '') + ' · ' + esc(t('mm.via', { host: m.host || '' }))
            : ic('laptop') + t('rs.local');
        return '<div class="rs-scrim" data-act="sheet" aria-hidden="true"></div><section class="rs mms" role="dialog" aria-modal="true" aria-labelledby="mms-t" data-block="m-machine-sheet"><span class="rs-grab" aria-hidden="true"></span>'
            + '<div class="rs-h"><h2 id="mms-t">' + t('mm.title') + (paired.length ? '<span class="n">' + paired.length + '</span>' : '') + '</h2><span class="sp"></span>'
            + '<button type="button" class="qsh-x" data-act="sheet">' + ic('x') + t('sh.close') + '</button></div>'
            + '<p class="mms-me">' + meLine + '</p><div class="mms-f">'
            + (all || rows ? '<div class="cl">' + all + rows + '</div>' : '<p class="mm-empty">' + ic('info') + '<span>' + t('rs.noOthers') + '</span></p>')
            + '<div class="cl mms-add"><div class="cr"><button type="button" class="cr-a mms-new" data-act="repair"><span class="mms-ico">' + ic('plus') + '</span>'
            + '<span class="cr-b"><span class="mms-new-t">' + t('mm.add') + '</span><span class="mms-new-d">' + t('mm.addWhy') + '</span></span>' + ic('chev', 'go') + '</button></div>' + found + '</div></div>'
            + '<ul class="rs-list mms-foot">' + (held ? row('rs:held', 'link', t('st.held'), esc(held.task), t('home.left', { t: clock(held.holdUntil - at) }),
                '<p>' + ic('hourglass') + '<span>' + t('rs.hold') + '</span></p><button type="button" class="give" data-act="detach" data-id="' + esc(held.id) + '">' + ic('laptop') + t('give') + '</button>') : '')
            + '<li class="rs-i"><a class="rs-row" href="/?full=1#/settings">' + ic('laptop') + '<span class="rs-m"><span class="rs-v">' + t('rs.full') + '</span></span>' + ic('chev', 'go') + '</a></li></ul>'
            + (u.note ? '<p class="note" role="status">' + esc(u.note) + '</p>' : '') + '</section>';
    }
```

14. In `assets/station/mobile.css`, replace lines 408-444 (from the `/* ---- a session card` comment through `.sc-pv .ic{…}`; `.gopt` at 445-449 stays) with the rules other screens still use:

```css
/* ---- shared by the rows and the panes (the .sc card is gone: mobile-compact .cr rows below) ---- */
body.m .ch-m .av{width:24px;height:24px;border-radius:var(--r-sm);font-size:12px;flex:none}
.st .ic{width:13px;height:13px}
.tgl{transition:transform 180ms cubic-bezier(.16,1,.3,1)}
[aria-expanded="true"] .tgl,details[open]>summary .tgl{transform:rotate(180deg)}
.sm-last{display:flex;gap:7px;margin:0;font-size:14px;line-height:1.6;color:var(--ink2)}
.sm-last .ic{width:16px;height:16px;margin-top:3px;color:var(--muted)}
.sm-last b{margin-right:6px;font-weight:600;color:var(--ink)}
```

Then check with `grep -n "sc-btn\|sc-left\|sc-list" assets/station/mobile.js`: `sc-btn` and `sc-left` are still drawn by `gateInner` (關卡 pane) — keep a rule for each by adding, under the block above, `.sc-left{display:flex;align-items:center;gap:6px;margin:0 4px 8px;font:600 12.5px var(--f-mono);color:var(--signal-ink)}` only if `grep -n "^\.sc-left" assets/station/mobile.css` (it is at :567 at base) comes back empty, and `.sc-btn{display:inline-flex;align-items:center;gap:2px;min-height:44px;padding:0 10px 0 18px;border-radius:var(--r-pill);background:var(--ink);color:var(--panel);font-weight:600;text-decoration:none}` with `.sc-btn .ic{width:18px;height:18px}`.

15. Append the mockup's list, gate-card, sheet and machine-sheet rules to `assets/station/mobile.css` (lines trimmed, nothing dropped — none of these ranges holds `.mk` or `.sheet`):

```
node -e "const fs=require('fs');const L=fs.readFileSync('.fankeel/build/2026-11-04-mobile-compact/mockup.html','utf8').split(/\r?\n/);const take=(a,b)=>L.slice(a-1,b).map((s)=>s.trim()).filter(Boolean);const out=['','/* ---- mobile-compact (.fankeel/build/2026-11-04-mobile-compact/mockup.html): rows, gate cards, undo, answer sheet, machine sheet ---- */'].concat(take(26,163),take(195,200),take(326,341),take(610,656));fs.appendFileSync('assets/station/mobile.css',out.join('\n')+'\n')"
```

16. In `assets/station/mobile.css`, at the end, add the rules the markup above draws that the mockup does not carry:

```css
/* ---- mobile-compact: what the real markup adds to the mockup ---- */
body.m .ab.hd{flex-wrap:wrap}
.hd-r{flex:1 1 100%;display:flex;align-items:center;gap:6px;min-width:0}
.hd .mf{flex:1 1 100%}
.hd .sum .u{color:var(--muted)}
.qkw+.qkw{margin-top:8px}
.qk .cr-1,.qk .cr-2{min-width:0}
.cr-1 .left{color:var(--signal-ink);font-weight:600}
.cr.was .cr-t{color:var(--ink2)}
.cr-t.un{font-family:var(--f-mono);font-weight:500;color:var(--ink2)}
.qsh .opt-d{display:block;-webkit-line-clamp:none;overflow:visible}
.qsh-f .cta{position:sticky;bottom:0}
.mms .cr.up .mm-pair{grid-column:1 / -1;margin:0 12px 12px}
.mms-add .cr.up .cr-a{grid-template-columns:32px minmax(0,1fr)}
.mms-new>.go{width:16px;height:16px;color:var(--muted)}
```

17. In `docs/02-architecture/users.md`, in the guest row (line 20), in the steps cell, replace `without the float, home → the session → 關卡 → option (3)` with `without the float, home → the session → 關卡 → option (3); on the phone at \`/m\`, 首頁 or 等你 → tap the gate card (\`data-action="open-gate"\`) → pick and 送出 in the sheet (2)`. Keep the table's columns as they are (`tests/users-doc.test.js` reads the header and the roles).

18. Rewrite `tests/station-mobile-cards.test.js` whole:

```js
'use strict';
// The /m rows after the 2026-11-04 compact redesign (.fankeel/build/2026-11-04-mobile-compact/mockup.html):
// one .cl panel of .cr rows — the title on one line, project · stage · state on the next — and a gate
// is a .qk card that is one button.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../assets/station/mobile.js');

const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
const NOW = new Date(2026, 9, 26, 11, 2).getTime();
const rule = (sel) => {
    const at = CSS.indexOf('\n' + sel + '{');
    assert.ok(at >= 0, sel + ' rule');
    const from = at + sel.length + 2;
    return CSS.slice(from, CSS.indexOf('}', from));
};
const HOME = { host: 'h', at: NOW, gates: [], done: [], tasks: [
    { id: 'aaaaaaaa-1', root: '/w', task: 'a task', project: 'proj', stage: 'build', route: [], updated: NOW, state: 'running', background: [], last: null }] };

// red when: the row panel loses its background, radius or ring
test('.cl is one panel with its own background, radius and ring', () => {
    const r = rule('.cl');
    assert.match(r, /background:var\(--panel\)/);
    assert.match(r, /border-radius:var\(--r\)/);
    assert.match(r, /box-shadow:inset 0 0 0 1px var\(--rule\)/);
});

// red when: the title wraps instead of ellipsing on one line
test('.cr-t keeps the title on one line', () => {
    const r = rule('.cr-t');
    assert.match(r, /white-space:nowrap/);
    assert.match(r, /text-overflow:ellipsis/);
});

// red when: the expander or a row's tap target drops under 48px
test('the expander and the row link are at least 48px', () => {
    assert.match(rule('.cr-x'), /width:48px;min-height:48px/);
    assert.match(rule('.cr-a'), /min-height:48px/);
    assert.match(rule('.qk.qb'), /min-height:48px/);
});

// red when: the sticky group head stops sticking
test('.gh is sticky', () => {
    assert.match(rule('.gh'), /position:sticky;top:0/);
});

// red when: a running session is drawn as anything but one compact link row
test('a running session is one .cr.go row whose link holds the title and the meta line', () => {
    const html = P.screen(HOME, P.parseRoute('#/'), NOW, { mode: 'app', open: {} });
    assert.match(html, /<div class="cl"><div class="cr go" data-row="h\/aaaaaaaa-1"><a class="cr-a" href="#\/s\/aaaaaaaa-1"><span class="cr-b"><span class="cr-1"><span class="cr-t">a task<\/span>/);
    assert.doesNotMatch(html, /class="sc[ "-]/);
});
```

19. Edit the old tests to the new markup. Every row below is an assertion that names the old markup and what it becomes; the meaning each protects stays.

| file:line (base) | old | new |
|---|---|---|
| `tests/station-mobile-shell.test.js:47` | `/<b class="tab-n" aria-label="1 個等你">1<\/b>/` | `/<b class="tab-n" data-block="m-tab-badge" aria-label="1 個等你">1<\/b>/` |
| `tests/station-mobile-shell.test.js:56` | `'m-home-run'` | `'m-row-compact'` |
| `tests/station-mobile-shell.test.js:58-59` | count `<div class="sc ask"[ >]` is 1; `<span class="sc-q">.*版面照原樣排？` | count `<div class="qkw" data-row=` is 1; `<span class="qk-q">.*版面照原樣排？` |
| `tests/station-mobile-shell.test.js:60-61` | no `sc-more`; `class="sc-tog" data-act="fold" data-key="sc:aaaaaaaa-2" aria-expanded="false"` | no `cr-more`; `class="cr-x" data-act="fold" data-key="sc:aaaaaaaa-2" aria-expanded="false"` |
| `tests/station-mobile-shell.test.js:62` | `/手機接著 · 剩 28:10/` | `/<time class="left">.*剩 28:10<\/time>/` |
| `tests/station-mobile-shell.test.js:69-79` (test 等你) | `sc-left` 剩 12:40 · 之後轉回電腦; `2 個選項`; `gopt` behind `gp:` fold; `sc-btn` 去答 | title `等你: each held gate is one open-gate card with its time left and how much it asks`; `/<time class="left">.*剩 12:40<\/time>/`; `/2 個選項 ›/`; `/data-action="open-gate" data-id="aaaaaaaa-1"/`; no `class="gopt"` and no `sc-btn`; with `APP({ gate: 'aaaaaaaa-1' })` the screen matches `/data-block="m-ask-sheet"/` and `/收成三種版型/`; the empty case stays `/沒有在等你答的/` |
| `tests/station-mobile-shell.test.js:81-97` (test 測站 sheet) | `m-remote-sheet`; `已連上 sh-pro6000`; `<span class="rs-v">iPhone</span></span><span class="rs-side">10/22 配對</span>`; held `rs-v`/`rs-side`; `<a class="ghost" href="/?full=1#/settings">`; header `ghost ab-full`; `rs-x` closed; `rs:held` opens detach; `這台電腦` | title `the host pill opens the machine sheet …`; `m-machine-sheet`; `/<p class="mms-me">.*iPhone · 10\/22 配對 · 經由 sh-pro6000<\/p>/`; held row unchanged (`<span class="rs-v">task aaaaaaaa-5</span></span><span class="rs-side">剩 28:10</span>`); `/<a class="rs-row" href="\/\?full=1#\/settings">.*到完整測站的設定頁/`; the home header has no `full=1` (drop the `ab-full` assertion and keep the `device: null` one as `doesNotMatch(home, /ab-full/)`); `rs-x` closed and `rs:held` open unchanged; `device: null` → `/<p class="mms-me">.*這台電腦<\/p>/`; never on a session: `m-machine-sheet` |
| `tests/station-mobile-shell.test.js:168-169` | `APP({ open: { 'gp:aaaaaaaa-1': true } })` on `#/ask` | `APP({ gate: 'aaaaaaaa-1' })` on `#/ask`, and add `APP({ undo: { label: 'x', task: 'y', s: 5 } })` on `#/` |
| `tests/station-mobile-page.test.js:45-48` | count of `sc ask` | count of `data-action="open-gate"` |
| `tests/station-mobile-route.test.js:202` | count of `sc ask` | count of `data-action="open-gate"` |
| `tests/station-mobile-sources-list.test.js:28` | the `cards` helper counting `.sc` cards | count `/ data-row="/g` |
| `tests/station-mobile-sources-list.test.js:74` | `data-block="account-rc"` | `data-block="m-rc-list"` |
| `tests/station-mobile-sources-list.test.js:100` | a gate card's `sc-btn` / options | `data-action="open-gate"` and no `class="opt"` |
| `tests/station-mobile-sources-list.test.js:104` | `data-block="tabbar-rc"` | `data-block="m-tab-badge"` on a screen with a gate waiting |
| `tests/station-mobile-resize.test.js:22-24` | header `ab ab2` / `ab-2` / `ha-sum` | `<header class="ab hd">`, `data-block="m-group-head"`, `<p class="sum"` |
| `tests/station-mobile-machines.test.js` | `machines-sheet`; `mm-row` links to a computer's url | `m-machine-sheet`; paired rows are `a.cr-a[data-action="switch-machine"]` with `href="#/?m=<name>"`; the unpaired code box is still `form.mm-pair[data-peer-form=<dnsName>]` once `open: { 'mm:<name>': true }`; 重新配對 is now `data-act="repair"` on `mms-new` (新增電腦) |
| `tests/station-mobile-others.test.js:135` | the `machines-sheet` section regex | `/<section class="rs mms"[^>]*data-block="m-machine-sheet">[\s\S]*?<\/section>/` |
| `tests/station-mobile-rows.test.js` | `.mm-row` rows | `.mms .cr` rows (`<div class="cr[^"]*"><a class="cr-a" href="#/?m=`); the held `rs-row` button still has 4 children |
| `tests/station-mobile-peer-read.test.js:120` | `m-remote-sheet` | `m-machine-sheet` |

20. Run `node --test tests/station-mobile-compact-lists.test.js tests/station-mobile-cards.test.js tests/station-mobile-shell.test.js tests/station-mobile-page.test.js tests/station-mobile-route.test.js tests/station-mobile-sources-list.test.js tests/station-mobile-resize.test.js tests/station-mobile-machines.test.js tests/station-mobile-others.test.js tests/station-mobile-rows.test.js tests/station-mobile-peer-read.test.js tests/station-mobile-refresh.test.js tests/users-doc.test.js` and watch it pass. A failure in a detail-screen assertion (TokenBar, panes, gate card, pairing) is Task 2's and must not appear yet: Task 1 does not touch those functions. `git add tests/station-mobile-compact-lists.test.js`.

## Task 2: Detail screen, deferred answer with undo, done rows, pairing, focus

**Files:**
- Modify: `assets/station/mobile.js:769-1280` — `shotsHtml`, `bubble`, `cvInner`, `gateCard` (deleted; `gkCard` instead), `gpinHtml`, `tokenInner`, `panesNav`, `chatHtml`, `composer`, `doneRow`, `doneScreen`, `doneHtml`, `pairHtml` (+ `codeHtml`), `offHtml`; new `focusAt`
- Modify: `assets/station/mobile.js:1481-1976` — `scan`, `patchList`, `refresh`, `gateOf`, `answer` (+ `send`, `reopen`), the click / keydown / hashchange / input handlers, `api`
- Modify: `assets/station/mobile.css:261-699` — the mockup's detail, composer, camera, code and offline rules appended, plus the real markup's own
- Read: `.fankeel/build/2026-11-04-mobile-compact/mockup.html` — CSS at lines 412-445, 477-486, 734-781, 860-880, 928-937
- Read: `.fankeel/build/task-20261103T191422/research-focus.md` — what `focusMode` / `pointsOfInterest` do on Android Chrome
- Read: `tests/mobile-dom.js` — `span()` finds `.cv` by `/<div class="cv"[^>]*>/`
- Read: `tests/station-mobile-unreg.test.js` — keeps `nav class="panes two"`; must keep passing
- Read: `tests/station-mobile-diagram-marks.test.js` — reads `#gc-own0`; must keep passing
- Test: `tests/station-mobile-compact-flow.test.js` — new: acceptance (3) and (4), open-gate, the deferred POST and undo
- Test: `tests/station-mobile-shell.test.js` — the session screen test (:99-119) and the class sweep (:163-173)
- Test: `tests/station-mobile-page.test.js` — gate form, pairing and answer harness (:62-63, :126-142, :183-189, :240-288, :449-482)
- Test: `tests/station-mobile-resize.test.js` — the gate form's `aria-labelledby` (:69), long replies (:41, :49)
- Test: `tests/station-mobile-peer-read.test.js` — `pair-error` → `m-offline` (:43, :94)
- Test: `tests/station-mobile-peer-links.test.js` — done rows (:17)
- Test: `tests/station-mobile-shots.test.js` — `img.shot` inside `a.shot-b`
- Test: `tests/station-mobile-diagram.test.js` — diagrams before `class="gk"` (:25)

**Interfaces:**
- Consumes: from Task 1 — `askSheet(x, g, u)`, `undoHtml(u)`, `gateForm`'s ids, `ui.gate`, `ui.undo`, STR keys `ask.qs`, `gk.open`, `tk.use`, `tk.aria2`, `shot.open`, `pair.cancel`, `pair.cancelAria`, `pair.focus`, `pair.focusing`, `pair.focused`, `pair.scan`, `pair.whereType`, `undo.many`, the markup `data-action="open-gate"` / `"switch-machine"`
- Produces: `focusAt(track, x, y)` → `null` when `track.getCapabilities().focusMode` lacks `'single-shot'` (nothing is called), else the promise of `applyConstraints({ advanced: [{ focusMode: 'single-shot', pointsOfInterest: [{ x, y }] }] })` (`pointsOfInterest` only when the capabilities list it) followed by `{ focusMode: 'continuous' }` when listed; exported on `api` (and `window.FK_M`)

**Dispatch:** implementer, opus — the 5 s deferred POST, its undo and the 5 s list poll / patchList / draw interplay have to be reasoned about, and the camera focus has no device here to try it on.

1. Run `git diff tests/station-mobile-shell.test.js`. Output other than Task 1's own edits (the rows of its old-markup table): stop and report it.

2. Write the failing test.

In `tests/station-mobile-compact-flow.test.js`:

```js
'use strict';
// mobile-compact design §2, §3 and §5 (.fankeel/build/task-20261103T191422/design.md): a gate card
// opens the answer sheet, 送出 waits 5 s with 復原 before POST /answer, the camera page has a way back
// (cancel-pair) and a tap focuses once only on a camera that can, and the detail head is one line.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const P = require('../assets/station/mobile.js');
const mobile = require('../lib/mobile.js');

const NOW = Date.parse('2026-11-04T03:02:00.000Z');
const Q = [{ question: '核准這份 design？', multiSelect: false, options: [{ label: '核准', description: '照 mockup 改' }, { label: '改 mockup', description: '再調' }] }];
const row = (o) => Object.assign({
    sessionId: 's', task: 't', project: '', stage: 'build', route: ['survey', 'build'], state: 'live', updated: NOW - 60e3,
    ended: null, cost: null, agentCost: null, stages: [], pending: null, gateAt: null, claims: [], notes: [],
}, o);
const M = mobile.mobileModel({ registries: [{ root: '/ws/fankeel', profiles: {}, sessions: [
    row({ sessionId: 'g1', task: '等你一', pending: { questions: Q, at: Date.now() - 60e3, until: Date.now() + 600e3 } })] }] }, Date.now(), 'h');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', 'mobile.js'), 'utf8');
const reply = (status, body) => Promise.resolve({
    status, ok: status >= 200 && status < 300,
    json: () => Promise.resolve(body), text: () => Promise.resolve(typeof body === 'string' ? body : JSON.stringify(body)),
});
const settle = () => new Promise((r) => setTimeout(r, 30));
const tap = (attrs, extra) => {
    const el = Object.assign({ getAttribute: (a) => (Object.prototype.hasOwnProperty.call(attrs, a) ? attrs[a] : null) }, extra);
    el.closest = () => el;
    return { target: el, clientX: 30, clientY: 60, preventDefault() {} };
};

// The page in a context of its own, its one-second timers held until a test runs them.
function boot(o) {
    const app = { innerHTML: '' };
    const calls = [];
    const timers = [];
    const on = {};
    const doc = {
        getElementById: (id) => (id === 'app' ? app : null), documentElement: {}, body: { insertAdjacentHTML() {} },
        addEventListener: (type, fn) => { (on[type] = on[type] || []).push(fn); },
        querySelector: (s) => (o.query ? o.query(s) : null), createElement: () => ({ setAttribute() {}, play() {} }), visibilityState: 'visible',
    };
    const win = Object.assign({
        document: doc, location: { hash: o.hash || '' },
        navigator: { language: 'zh-TW', userAgent: 'Mozilla/5.0 (Linux; Android 10; K) Chrome/141.0 Mobile Safari/537.36' },
        localStorage: { getItem: () => null, setItem() {} },
        addEventListener() {}, setInterval() {}, URLSearchParams,
        setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, clearTimeout() {},
        fetch: (url, init) => { calls.push({ url, init: init || {} }); return o.fetch(url, init || {}); },
    }, o.win);
    vm.runInNewContext(SRC, { window: win });
    const fire = (type, e) => { (on[type] || []).forEach((fn) => fn(e)); return e; };
    const second = () => timers.splice(0).filter((x) => x.ms === 1000).forEach((x) => x.fn());
    return { app, calls, win, fire, second, posts: () => calls.filter((c) => c.url === '/answer').length };
}
const routed = (url) => (url === '/station/mobile.json' ? reply(200, M) : reply(201, ''));
// The sheet's form as answer() reads it: data-id, .gc-st, .cta, the picked radio.
const sheetForm = (id) => {
    const say = { textContent: '' };
    const input = { name: 'q0', value: '核准', checked: true, getAttribute: () => null };
    return { id: 'gate-card', say, getAttribute: (a) => (a === 'data-id' ? id : null),
        querySelector: (s) => (s === '.gc-st' ? say : s === '.cta' ? { disabled: false } : null), querySelectorAll: () => [input] };
};
const submit = (target) => ({ target, preventDefault() {} });

// red when: the scan page loses its way back
test('the camera page carries data-action="cancel-pair" and data-action="focus"', () => {
    const html = P.screen(null, null, NOW, { mode: 'pair', camera: true });
    assert.match(html, /data-block="m-pair-camera"/);
    assert.match(html, /<button type="button" class="pcam-bk" data-action="cancel-pair" aria-label="取消配對，回到上一頁">/);
    assert.match(html, /<button type="button" class="pcam-tap" data-action="focus"/);
    const code = P.screen(null, null, NOW, { mode: 'pair', camera: false, manual: true, say: '配對碼是 8 個英文字母或數字' });
    assert.match(code, /data-block="m-pair-code"/);
    assert.match(code, /data-action="cancel-pair"/, 'no camera: the code page is the first page and goes back the same way');
    assert.equal((code.match(/<i><\/i>/g) || []).length, 8);
    assert.match(code, /<p class="pcode-err" id="pcode-err" role="alert">配對碼是 8 個英文字母或數字<\/p><button type="submit" class="cta" data-action="pair">/);
    assert.match(P.screen(null, null, NOW, { mode: 'pair', camera: true, manual: true }), /<button type="button" class="pcode-bk" data-act="scan">/);
    const off = P.screen(null, null, NOW, { mode: 'off', host: 'ymlab-pc' });
    assert.match(off, /data-block="m-offline".*<span class="tsx" role="status">.*Tailscale 未連線.*data-act="retry".*data-act="repair"/);
});

// red when: focusAt asks a camera that cannot single-shot, or asks one that can more than once
test('focusAt: no single-shot, no call; single-shot, one call at the point, then back to continuous', async () => {
    const track = (caps) => ({ calls: [], getCapabilities: () => caps, applyConstraints(c) { this.calls.push(c); return Promise.resolve(); } });
    const plain = track({ focusMode: ['continuous', 'manual'] });
    assert.equal(P.focusAt(plain, 0.5, 0.5), null);
    assert.equal(plain.calls.length, 0);
    const can = track({ focusMode: ['continuous', 'single-shot'], pointsOfInterest: true });
    await P.focusAt(can, 0.25, 0.75);
    assert.deepEqual(can.calls, [{ advanced: [{ focusMode: 'single-shot', pointsOfInterest: [{ x: 0.25, y: 0.75 }] }] }, { advanced: [{ focusMode: 'continuous' }] }]);
    assert.equal(P.focusAt({}, 0, 0), null, 'no getCapabilities');
});

// red when: a tap on the camera page skips focusAt or focuses a camera that cannot
for (const [name, modes, want] of [['without single-shot', ['continuous'], 0], ['with single-shot', ['continuous', 'single-shot'], 1]]) {
    test('boot: a tap on the camera ' + name + ' asks single-shot focus ' + want + ' time(s)', async () => {
        const calls = [];
        const t = { getCapabilities: () => ({ focusMode: modes }), applyConstraints: (c) => { calls.push(c); return Promise.resolve(); }, stop() {} };
        const stream = { getTracks: () => [t], getVideoTracks: () => [t] };
        const tapBox = { insertBefore() {}, firstChild: null };
        const capBox = { textContent: '' };
        const page = boot({
            fetch: () => reply(401, 'pair this phone first'),
            query: (s) => (s === '.pcam-tap' ? tapBox : s === '.pcam-cap' ? capBox : null),
            win: {
                BarcodeDetector: function () { this.detect = () => Promise.resolve([]); },
                navigator: { language: 'zh-TW', userAgent: 'Android Chrome', mediaDevices: { getUserMedia: () => Promise.resolve(stream) } },
            },
        });
        await settle();
        assert.match(page.app.innerHTML, /data-block="m-pair-camera"/);
        // red when: 點畫面重新對焦 shows on a camera that cannot single-shot, or hides on one that can
        assert.equal(capBox.textContent, want ? '點畫面重新對焦' : '');
        page.fire('click', tap({ 'data-action': 'focus' }, { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) }));
        await settle();
        assert.equal(calls.filter((c) => c.advanced[0].focusMode === 'single-shot').length, want);
    });
}

// red when: open-gate stops opening the sheet, or 送出 posts before the 5 s or posts after 復原
test('boot: open-gate opens the sheet; 送出 shows m-undo and posts after five seconds; 復原 posts nothing', async () => {
    const page = boot({ hash: '#/ask', fetch: routed });
    await settle();
    assert.doesNotMatch(page.app.innerHTML, /m-ask-sheet/);
    page.fire('click', tap({ 'data-action': 'open-gate', 'data-id': 'g1' }));
    assert.match(page.app.innerHTML, /data-block="m-ask-sheet"/);
    page.fire('submit', submit(sheetForm('g1')));
    assert.doesNotMatch(page.app.innerHTML, /m-ask-sheet/, 'the sheet closes on 送出');
    assert.match(page.app.innerHTML, /data-block="m-undo".*已送出<b>「核准」<\/b>給 等你一.*5 秒/);
    for (let i = 0; i < 4; i++) page.second();
    assert.equal(page.posts(), 0, 'nothing goes inside the five seconds');
    page.second();
    assert.equal(page.posts(), 1);
    assert.match(String(page.calls.filter((c) => c.url === '/answer')[0].init.body), /id=g1/);

    const back = boot({ hash: '#/ask', fetch: routed });
    await settle();
    back.fire('click', tap({ 'data-action': 'open-gate', 'data-id': 'g1' }));
    back.fire('submit', submit(sheetForm('g1')));
    back.second();
    back.fire('click', tap({ 'data-act': 'undo' }));
    assert.match(back.app.innerHTML, /data-block="m-ask-sheet"/, '復原 opens the sheet again');
    assert.doesNotMatch(back.app.innerHTML, /m-undo/);
    for (let i = 0; i < 6; i++) back.second();
    assert.equal(back.posts(), 0);
    back.fire('click', tap({ 'data-act': 'gate-x' }));
    assert.doesNotMatch(back.app.innerHTML, /m-ask-sheet/);
});

// red when: the detail head stops being one line with usage in the corner and chip panes
test('the detail head: back, one-line title, NN% 用量 over a 3px bar, chip panes; a gate shows its card, not a form', () => {
    const sess = (state, extra) => Object.assign({ id: 'g1', root: '/w', task: '修改 mobile 手機頁畫面設計', project: 'fankeel', stage: 'design', route: [], state, attached: false, waiting: null, chat: [], gate: null, background: [], at: NOW,
        context: { tokens: 380000, at: 350000, window: 1000000 }, limits: null }, extra);
    const R = P.parseRoute('#/s/g1');
    const html = P.screen(M, R, NOW, { mode: 'app', open: {} }, sess('gate', { gate: { questions: Q, since: NOW - 60e3, until: NOW + 600e3 } }));
    assert.match(html, /<div class="dt-top" data-block="m-detail-head"><header class="ch-h dh"><a class="bk"/);
    assert.match(html, /<button type="button" class="tku" data-act="fold" data-key="tk" aria-expanded="false" aria-controls="tkx"[^>]*><b>.*38%<\/b><span>用量<\/span><\/button><span class="tkl" aria-hidden="true">/);
    assert.match(html, /<nav class="mf pc" aria-label="[^"]+" data-block="m-pane-tabs"><a href="#\/s\/g1\/talk" aria-current="true"><span class="chip">/);
    assert.match(html, /<div class="cv" data-block="m-detail-cv"/);
    assert.match(html, /<button type="button" class="gk" data-action="open-gate" data-id="g1"/);
    assert.doesNotMatch(html, /id="gate-card"|id="composer"/);
    const open = P.screen(M, R, NOW, { mode: 'app', open: {}, gate: 'g1' }, sess('gate', { gate: { questions: Q, since: NOW - 60e3, until: NOW + 600e3 } }));
    assert.match(open, /data-block="m-ask-sheet".*<span class="opt-d">照 mockup 改<\/span>/);
    const held = P.screen(M, R, NOW, { mode: 'app', open: {}, mic: true }, sess('holding', { attached: true }));
    assert.match(held, /<form class="cmp" id="composer" data-block="m-detail-att">/);
});

// red when: the composer's mic, send or attach-in-field drop below 48px
test('the composer controls are 48px: mic, send, the field\'s gmic, the textarea', () => {
    const css = require('fs').readFileSync(require('path').join(__dirname, '..', 'assets', 'station', 'mobile.css'), 'utf8');
    assert.match(css, /\[data-block="m-detail-att"\] \.mic,body\.m \[data-block="m-detail-att"\] \.send\{width:48px;height:48px\}/);
    assert.match(css, /\[data-block="m-detail-att"\] \.cmp-row\.v2\{grid-template-columns:48px minmax\(0,1fr\) 48px/);
    assert.match(css, /\[data-block="m-detail-att"\] \.cmp-field \.gmic\{width:48px;height:48px/);
    assert.match(css, /\[data-block="m-detail-att"\] textarea\{min-height:48px/);
});
```

3. Run it and watch it fail: `node --test tests/station-mobile-compact-flow.test.js` — `P.focusAt` is not a function, no `m-pair-camera`, no `m-detail-head`, `open-gate` does nothing.

4. In `assets/station/mobile.js`, replace `shotsHtml` with:

```js
    // A photo the phone sent: its thumbnail, a link to the picture itself.
    function shotsHtml(names, img) {
        return '<span class="shots">' + names.map(function (n) {
            var src = (img.via || '') + '/phone/img?root=' + encodeURIComponent(img.root) + '&amp;id=' + encodeURIComponent(img.id) + '&amp;name=' + encodeURIComponent(n);
            return '<a class="shot-b" href="' + src + '" target="_blank" rel="noopener" aria-label="' + t('shot.open') + '"><img class="shot" loading="lazy" alt="' + t('chat.shot') + '" src="' + src + '"></a>';
        }).join('') + '</span>';
    }
```

5. In `assets/station/mobile.js`, in `bubble`, replace the `var more = …` line with:

```js
            var more = fold ? '<button type="button" class="rep-more" data-act="more"' + (fold.key ? ' data-key="' + esc(fold.key) + '"' : '') + ' aria-expanded="' + (fold.open ? 'true' : 'false') + '">' + t(fold.open ? 'rep.less' : 'rep.more') + '</button>' : '';
```

6. In `assets/station/mobile.js`, delete `gateCard` and add in its place:

```js
    // A gate at the end of the conversation (design §2, §3): one button opening the answer sheet.
    function gkCard(p, at) {
        var g = p.gate || {};
        var qs = g.questions || [];
        var q = qs[0] || {};
        var opts = Array.isArray(q.options) ? q.options : [];
        var what = qs.length > 1 ? t('ask.qs', { n: qs.length }) : t('ask.opts', { n: opts.length });
        return '<button type="button" class="gk" data-action="open-gate" data-id="' + esc(p.id) + '" aria-haspopup="dialog" aria-label="' + esc(t('gk.open', { q: q.question || '' })) + '">'
            + '<span class="gk-h">' + ic('gate') + '<b>' + t('gc.head', { stage: esc(p.stage) }) + '</b>'
            + (num(g.until) ? '<span class="gk-t">' + ic('timer') + t('home.left', { t: clock(g.until - at) }) + '</span>' : '')
            + '<span class="gk-n">' + what + ' ›</span></span><span class="gk-q"><span>' + esc(q.question || '') + '</span></span></button>';
    }
```

7. In `assets/station/mobile.js`, in `cvInner`, replace the `var fold = …` line and the gate line:

```js
        // The gate's last reply folds on u.rep as before; any other long reply folds to three lines on its own key.
        var fold = function (i, g) {
            if (p.state === 'gate' && i === lastAi) return { open: Boolean(u.rep) };
            var text = String(g.text || '');
            if (g.role !== 'assistant' || (text.length <= 120 && !/\n\s*\n/.test(text))) return null;
            var key = 'rep:' + g.at;
            return { open: Boolean(u.open && u.open[key]), key: key };
        };
```

and in the `turns.map` callback pass `fold(i, g)` instead of `fold(i)`, and replace `if (p.state === 'gate') out += diagramsHtml(p) + gateCard(p, at, u);` with `if (p.state === 'gate') out += diagramsHtml(p) + gkCard(p, at);`.

8. In `assets/station/mobile.js`, in `gpinHtml`, the 看選項 button keeps `data-act="gate"` (boot now opens the sheet with it); nothing else changes there.

9. In `assets/station/mobile.js`, replace `tokenInner` and `panesNav` with:

```js
    // The TokenBar, folded (design §3): NN% 用量 in the head's corner over a 3px bar of the three meters;
    // a tap opens the three labelled rows under the head.
    function tokenInner(p, at, u) {
        var ms = meters(p, at);
        var open = Boolean(u.open && u.open.tk);
        var val = function (v) { return v === null ? '—' : v + '%'; };
        return '<button type="button" class="tku" data-act="fold" data-key="tk" aria-expanded="' + open + '" aria-controls="tkx" aria-label="' + esc(t('tk.aria2', { c: val(ms[0].v) })) + '">'
            + '<b>' + ic('brain') + val(ms[0].v) + '</b><span>' + t('tk.use') + '</span></button>'
            + '<span class="tkl" aria-hidden="true">' + ms.map(function (x) { return '<i style="--v:' + (x.v || 0) + '%"></i>'; }).join('') + '</span>'
            + (open ? '<div class="tkx" id="tkx">' + ms.map(function (x) {
                return '<div class="tkx-r">' + ic(x.icon) + '<span class="tkx-l">' + x.label + '</span><b class="tk-v">' + val(x.v) + '</b>'
                    + '<span class="tk-bar"><i style="--v:' + (x.v || 0) + '%"></i>' + (x.mark === null ? '' : '<b style="--p:' + x.mark + '%"></b>') + '</span>'
                    + '<span class="tk-s">' + esc(x.sub) + '</span></div>';
            }).join('') + '</div>' : '');
    }

    // The six panes as a chip row that scrolls sideways and sticks under the head (m-pane-tabs).
    function panesNav(p, pane, m) {
        var bg = (p.background || []).length;
        return '<nav class="mf pc" aria-label="' + t('pn.nav') + '" data-block="m-pane-tabs">' + PANES.map(function (x) {
            return '<a href="' + shash(m, p) + esc(p.id) + '/' + x[0] + '"' + (x[0] === pane ? ' aria-current="true"' : '') + '><span class="chip">' + ic(x[1]) + t('pn.' + x[0])
                + (x[0] === 'dispatch' && bg ? '<i class="dot live" aria-label="' + esc(t('pn.bg', { n: bg })) + '"></i>' : '') + '</span></a>';
        }).join('') + '</nav>';
    }
```

10. In `assets/station/mobile.js`, in `chatHtml`, replace the `side` declaration, the `.cv` line and the `return` with:

```js
        var side = attached ? '<button type="button" class="give" data-act="detach">' + ic('laptop') + t('give') + '</button>'
            : p.state === 'idle' ? '<span class="ro">' + ic('eye') + t('ro') + '</span>' : '';
```

In `assets/station/mobile.js`, the 對話 body's `.cv` line:

```js
                + '<div class="cv" data-block="m-detail-cv" role="log" aria-label="' + t('chat.log') + '">' + cvInner(p, at, u, peerPre(m, machine)) + '</div>'
```

In `assets/station/mobile.js`, `chatHtml`'s `return`:

```js
        return '<div class="pg dt" ' + SCREEN[attached ? 'attached' : p.state] + '><div class="dt-top" data-block="m-detail-head"><header class="ch-h dh' + (side ? ' sd' : '') + '">' + back
            + '<div class="dh-m"><p class="ch-t">' + esc(p.task) + '</p><p class="ch-m">' + avatar(p.project) + esc(p.project) + stwI(p.stage) + chip(p) + '</p></div>' + side
            + '<div class="tkb tkb-c" data-block="m-tokenbar">' + tokenInner(p, at, u) + '</div></header>' + panesNav(p, pane, m) + '</div>'
            + peerNote(u) + body + undoHtml(u) + (u.gate === p.id && p.gate ? askSheet(p, p.gate, u) : '') + '</div>';
```

11. In `assets/station/mobile.js`, in `composer`, replace `data-block="m-composer-a"` with `data-block="m-detail-att"`.

12. In `assets/station/mobile.js`, replace `doneRow`, `doneScreen` and `doneHtml` with:

```js
    // A finished stage (m-done-rows): the compact row — task and its USD, then stage · 完成 · project · time.
    function doneRow(x, m) {
        var st = x.kind === 'end' ? '<span class="end-s dn fin">' + ic('flag') + t('done.end') + '</span>'
            : stw(x.stage) + '<span class="end-s dn">' + ic('cc') + t('done.dn') + '</span>';
        var tag = here(m, x) ? 'a' : 'span';
        return '<div class="cr go' + (x.kind === 'end' ? ' fin' : '') + '"><' + tag + ' class="cr-a"' + (tag === 'a' ? ' href="/f/' + esc(x.id) + '/' + esc(x.stage || 'gate') + '"' : '') + '>'
            + '<span class="cr-b"><span class="cr-1"><span class="cr-t">' + esc(x.task) + '</span><span class="usd">' + usd(x.usd) + '</span></span>'
            + '<span class="cr-2">' + st + '<span class="pj">' + esc(x.project) + '</span><time class="t-r">' + hm(x.at) + '</time></span></span>'
            + (tag === 'a' ? '<span class="cr-go" aria-hidden="true">' + ic('chev') + '</span>' : '') + '</' + tag + '></div>';
    }

    function doneScreen(m, at, u) {
        return '<div class="pg" data-block="m-done-a"><header class="ab hd"><div class="hd-r" data-block="m-done-head"><h1>' + t('done.title') + '</h1><span class="sp"></span>' + hostHtml(m, u) + '</div></header>'
            + doneHtml(m, at) + '</div>' + tabbar('done', m);
    }

    // Newest first as mobile.json sends it, under one sticky head per day.
    function doneHtml(M, now) {
        var done = M.done || [];
        if (!done.length) return '<div class="ha-body" data-block="m-done-rows"><div class="empty"><h2>' + t('done.empty') + '</h2></div></div>';
        var today = dayOf(now);
        var yday = dayOf(now - 864e5);
        var out = '';
        var open = null;
        done.forEach(function (x) {
            var day = dayOf(x.at);
            if (day !== open) {
                var d = new Date(x.at);
                var head = day === today ? t('done.today') + '<span class="n">' + t('done.upTo', { t: hm(now) }) + '</span>'
                    : day === yday ? t('done.yesterday') : (d.getMonth() + 1) + '/' + d.getDate();
                out += (open === null ? '' : '</div>') + '<p class="gh">' + ic('calclock') + head + '</p><div class="cl">';
                open = day;
            }
            out += doneRow(x, M);
        });
        return '<div class="ha-body" data-block="m-done-rows">' + out + '</div></div>';
    }
```

13. In `assets/station/mobile.js`, replace `pairHtml` and `offHtml` with, and add `focusAt` after them:

```js
    // Pairing (design §5): the camera with 取消 and tap-to-focus (m-pair-camera), or, with no camera or
    // after 輸入配對碼, the 8-cell code page (m-pair-code). The video goes into .pcam-tap (scan()).
    function pairHtml(ui) {
        var u = ui || {};
        if (u.manual || !u.camera) return codeHtml(u);
        return '<div class="pcam" data-block="m-pair-camera"><button type="button" class="pcam-tap" data-action="focus" aria-label="' + t('pair.focus') + '"></button>'
            + '<div class="vf" role="img" aria-label="' + t('pair.frame') + '"><i></i><i></i><i></i><i></i><span class="scan"></span></div>'
            + '<span class="pcam-ret" hidden><span></span></span>'
            + '<div class="pcam-top"><h2>' + t('pair.title') + '</h2><p>' + t('pair.where') + '</p></div>'
            + '<button type="button" class="pcam-bk" data-action="cancel-pair" aria-label="' + t('pair.cancelAria') + '">' + ic('x') + t('pair.cancel') + '</button>'
            + '<div class="pcam-bot"><p class="pcam-cap"></p><div class="pcam-acts"><button type="button" class="ghost" data-act="manual">' + ic('kbd', 'g24') + t('pair.type') + '</button></div></div></div>';
    }
    function codeHtml(u) {
        var back = u.camera ? '<button type="button" class="pcode-bk" data-act="scan">' + ic('back') + t('pair.scan') + '</button>'
            : '<button type="button" class="pcode-bk" data-action="cancel-pair" aria-label="' + t('pair.cancelAria') + '">' + ic('back') + t('pair.cancel') + '</button>';
        var cells = '';
        for (var i = 0; i < 8; i++) cells += '<i></i>';
        var bad = u.say && u.say !== t('pair.busy');
        return '<div class="pg pcode" data-block="m-pair-code"><header class="pcode-h">' + back + '</header><div class="pcode-b"><h2>' + t('pair.type') + '</h2><p>' + t('pair.whereType') + '</p>'
            + '<form class="pcode-f" data-pair-form="1"><label for="pcode-in">' + t('pair.code') + '</label><div class="pcode-box' + (bad ? ' bad' : '') + '">'
            + '<input id="pcode-in" class="pcode-in" name="code" autocapitalize="characters" autocomplete="one-time-code" maxlength="8" aria-describedby="pcode-err">'
            + '<span class="pcode-cells" aria-hidden="true">' + cells + '</span></div>'
            + '<p class="pcode-err" id="pcode-err" role="alert">' + (u.say ? esc(u.say) : '') + '</p><button type="submit" class="cta" data-action="pair">' + t('pair.go') + '</button></form></div></div>';
    }

    // The station cannot be reached (m-offline): the Tailscale badge, then 重試 and 重新配對.
    function offHtml(host) {
        return '<div class="pg ofl" data-block="m-offline"><header class="ab hd"><div class="hd-r"><h1>' + t('home.title') + '</h1><span class="sp"></span>'
            + '<span class="tsx" role="status"><i class="dot"></i>' + t('off.badge') + '</span></div></header>'
            + '<div class="ofl-b"><div class="mo"><h2>' + ic('wifioff') + '<span>' + t('off.title', { host: esc(host || t('host.station')) }) + '</span></h2><p>' + t('off.hint') + '</p></div></div><span class="sp"></span>'
            + '<div class="ofl-acts"><button type="button" class="cta" data-act="retry">' + ic('refresh', 'g24') + t('off.retry') + '</button>'
            + '<button type="button" class="ghost" data-act="repair">' + t('off.repair') + '</button></div></div>';
    }

    // A tap on the camera (design §5): one single-shot focus at the tapped point (0..1), then back to
    // continuous. A camera that cannot single-shot is left alone: null, and nothing is called.
    function focusAt(track, x, y) {
        var caps = track && track.getCapabilities ? track.getCapabilities() : null;
        var modes = (caps && caps.focusMode) || [];
        if (modes.indexOf('single-shot') < 0 || !track.applyConstraints) return null;
        var one = { focusMode: 'single-shot' };
        if (caps.pointsOfInterest) one.pointsOfInterest = [{ x: x, y: y }];
        return Promise.resolve(track.applyConstraints({ advanced: [one] })).then(function () {
            if (modes.indexOf('continuous') >= 0) return track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
        });
    }
```

14. In `assets/station/mobile.js`, replace `scan` with:

```js
        // The camera in .pcam-tap, read by BarcodeDetector every 300 ms until a pairing url turns up;
        // refused or absent, the typed code instead. 點畫面重新對焦 shows only on a camera that can.
        function scan() {
            var box = d.querySelector ? d.querySelector('.pcam-tap') : null;
            if (!box || st.stream || !st.ui.camera || st.ui.manual) return;
            win.navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(function (stream) {
                st.stream = stream;
                var v = d.createElement('video');
                v.setAttribute('playsinline', '');
                v.muted = true;
                v.srcObject = stream;
                box.insertBefore(v, box.firstChild);
                v.play();
                var tr = stream.getVideoTracks ? stream.getVideoTracks()[0] : null;
                var caps = tr && tr.getCapabilities ? tr.getCapabilities() : null;
                var cap = d.querySelector('.pcam-cap');
                if (cap && caps && (caps.focusMode || []).indexOf('single-shot') >= 0) cap.textContent = t('pair.focus');
                var det = new win.BarcodeDetector({ formats: ['qr_code'] });
                (function tick() {
                    if (!st.stream) return;
                    det.detect(v).then(function (codes) {
                        var hit = null;
                        (codes || []).forEach(function (c) { hit = hit || codeIn(c.rawValue); });
                        if (hit) { stopScan(); pairWith(hit); } else win.setTimeout(tick, 300);
                    }, function () { win.setTimeout(tick, 300); });
                }());
            }, function () { st.ui = pairUi({ camera: false, manual: true }); draw(); });
        }
```

15. In `assets/station/mobile.js`, at the top of `patchList`, add:

```js
            // The answer sheet or the undo toast is up: what is picked, and the count, stay as they are.
            if (st.ui.gate || st.ui.undo) return;
```

and in `assets/station/mobile.js`, in `refresh`, after `if (sameKey(before) === sameKey(P)) return;`, add:

```js
            if (st.ui.gate === P.id && P.state === 'gate' && P.gate) return;
```

16. In `assets/station/mobile.js`, in `gateOf`, replace the `if (p) return { id: p.id, root: p.root, questions: p.gate.questions };` line with `if (p) return { id: p.id, root: p.root, task: p.task, questions: p.gate.questions };`, then replace `answer` with:

```js
        // 送出答案 (design §2, m-undo): checked as before, then held for UNDO_S seconds under the toast;
        // 復原 inside them opens the sheet again and nothing is sent. A refusal or a lost station opens
        // the sheet again with the reason on its one line.
        var UNDO_S = 5;
        function answer(f) {
            var say = f.querySelector('.gc-st');
            var g = gateOf(f.getAttribute('data-id'));
            if (!g) { say.textContent = t('gate.gone'); return; }
            var got = collect(f.querySelectorAll('input,textarea'), (g.questions || []).length);
            var answers = answersOf(g.questions, got.picks, got.others);
            if (!answers) { say.textContent = t('gate.needAll'); return; }
            var keys = Object.keys(answers);
            var h = { g: g, answers: answers, left: UNDO_S, timer: null };
            st.held = h;
            st.ui.gate = null;
            st.ui.undo = { label: keys.length === 1 ? String(answers[keys[0]]) : t('undo.many', { n: keys.length }), task: g.task || '', s: UNDO_S };
            draw();
            (function tick() {
                h.timer = win.setTimeout(function () {
                    if (st.held !== h) return;
                    h.left -= 1;
                    if (h.left > 0) {
                        st.ui.undo.s = h.left;
                        var s = d.querySelector ? d.querySelector('.ut .ut-s') : null;
                        if (s) s.textContent = t('undo.s', { n: h.left });
                        tick();
                        return;
                    }
                    st.held = null;
                    st.ui.undo = null;
                    send(h);
                }, 1000);
            }());
        }
        function reopen(g, why) {
            st.ui.gate = g.id;
            draw();
            var line = d.querySelector ? d.querySelector('#gate-card .gc-st') : null;
            if (line) line.textContent = why;
        }
        function send(h) {
            var g = h.g;
            post('/answer', { root: g.root, id: g.id, answers: JSON.stringify(h.answers) }).then(function (r) {
                if (r.status === 201) { draw(); return talking(route()) ? loadChat() : load(); }
                return r.text().then(function (text) { reopen(g, t('gate.refused', { code: r.status, why: String(text || '').trim() })); });
            }, function () { reopen(g, t('gate.failed')); });
        }
```

17. In `assets/station/mobile.js`, in the `keydown` listener, replace the Escape line with:

```js
            if (e.key === 'Escape' && (st.ui.sheet || st.ui.gate)) { st.ui.sheet = false; st.ui.gate = null; draw(); return; }
```

18. In `assets/station/mobile.js`, in the `click` listener, replace `closest('[data-act],[data-mic]')` with `closest('[data-act],[data-mic],[data-action]')`, and directly after the `if (mic) { … }` block add:

```js
            var action = el.getAttribute('data-action');
            if (action === 'open-gate') { st.ui.gate = el.getAttribute('data-id'); st.ui.sheet = false; draw(); return; }
            if (action === 'cancel-pair') { stopScan(); st.ui = APP; draw(); load(); return; }
            if (action === 'switch-machine') {
                if (e.preventDefault) e.preventDefault();
                st.ui.sheet = false;
                var to = el.getAttribute('href') || '#/';
                if (win.location.hash === to) draw(); else win.location.hash = to;
                return;
            }
            if (action === 'focus') {
                var tr = st.stream && st.stream.getVideoTracks ? st.stream.getVideoTracks()[0] : null;
                var r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
                var fx = r && r.width ? Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) : 0.5;
                var fy = r && r.height ? Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) : 0.5;
                var asked = tr ? focusAt(tr, fx, fy) : null;
                var ret = asked && d.querySelector ? d.querySelector('.pcam-ret') : null;
                if (ret) {
                    ret.hidden = false;
                    if (ret.style && ret.style.setProperty) { ret.style.setProperty('--x', (e.clientX || 0) + 'px'); ret.style.setProperty('--y', (e.clientY || 0) + 'px'); }
                    if (ret.firstChild) ret.firstChild.textContent = t('pair.focusing');
                }
                if (asked) asked.then(function () { if (ret && ret.firstChild) ret.firstChild.textContent = t('pair.focused'); }, function () { if (ret) ret.hidden = true; });
                return;
            }
```

then in `assets/station/mobile.js`, in the `what` chain add, before `else if (what === 'retry')`:

```js
            if (what === 'scan') { st.ui = pairUi({ manual: false }); draw(); return; }
            if (what === 'gate-x') { st.ui.gate = null; draw(); return; }
            if (what === 'undo' && st.held) {
                var hold = st.held;
                st.held = null;
                if (win.clearTimeout) win.clearTimeout(hold.timer);
                st.ui.undo = null;
                st.ui.gate = hold.g.id;
                draw();
                return;
            }
```

in `assets/station/mobile.js`, replace the `what === 'more'` branch with:

```js
            } else if (what === 'more') {
                var rk = el.getAttribute('data-key');
                if (rk) st.ui.open[rk] = !st.ui.open[rk]; else st.ui.rep = !st.ui.rep;
                if (st.P) patch(); else draw();
```

and replace the `what === 'gate'` branch body (the `scrollIntoView`) with `st.ui.gate = p ? p.id : null; draw();`.

19. In `assets/station/mobile.js`, in the `hashchange` listener, beside `st.ui.sheet = false;`, add `st.ui.gate = null;`. In `typed`, before `if (el.getAttribute('data-own') === null) return;`, add:

```js
            if (el.id === 'pcode-in') {
                var v = String(el.value || '').toUpperCase();
                var cs = d.querySelectorAll ? d.querySelectorAll('.pcode-cells i') : [];
                Array.prototype.forEach.call(cs, function (c, i) { c.textContent = v.charAt(i); c.className = i === Math.min(v.length, 7) ? 'at' : ''; });
                return;
            }
```

20. In `assets/station/mobile.js`, in `api`, replace `shrink: shrink, fitEdge: fitEdge,` with `shrink: shrink, fitEdge: fitEdge, focusAt: focusAt,`.

21. Append the mockup's detail, composer, camera, code and offline rules to `assets/station/mobile.css`, without the `.shot-s` lines (they hold `.mk`, which `tests/station-mobile-page.test.js:214` forbids):

```
node -e "const fs=require('fs');const L=fs.readFileSync('.fankeel/build/2026-11-04-mobile-compact/mockup.html','utf8').split(/\r?\n/);const take=(a,b)=>L.slice(a-1,b).map((s)=>s.trim()).filter((s)=>s&&!/^\.shot-s\b/.test(s));const out=['','/* ---- mobile-compact (.fankeel/build/2026-11-04-mobile-compact/mockup.html): detail, composer, camera, code, offline ---- */'].concat(take(412,445),take(477,486),take(734,781),take(860,880),take(928,937));fs.appendFileSync('assets/station/mobile.css',out.join('\n')+'\n')"
```

22. In `assets/station/mobile.css`, at the end, add the rules the real markup needs beyond the mockup:

```css
/* ---- mobile-compact: the real detail and pairing markup ---- */
.ch-h.dh{position:relative}
body.m .dt .ch-h.dh.sd{grid-template-columns:48px minmax(0,1fr) auto 60px}
.dh .tkx{position:absolute;left:0;right:0;top:100%;z-index:3}
.dt-top .mf.pc{position:sticky;top:0;z-index:2;background:var(--ground)}
.pcam-tap video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.pcam .vf{left:50%;top:50%;transform:translate(-50%,-50%)}
.pcam-acts{grid-template-columns:minmax(0,1fr)}
.pcam-cap:empty{display:none}
.pcode{display:flex;flex-direction:column;min-height:100%}
.pcode-bk{border:0;background:none;cursor:pointer}
.ofl{display:flex;flex-direction:column;min-height:100%}
.cr.fin .cr-t{font-weight:700}
```

23. Edit the old tests to the new markup:

| file:line (base) | old | new |
|---|---|---|
| `tests/station-mobile-shell.test.js:102-103` | slice from `<div class="dt-top">`; `<header class="ch-h">` before `class="tkb"` before `<nav class="panes"` | slice from `<div class="dt-top" data-block="m-detail-head">`; `<header class="ch-h dh` before `class="tkb tkb-c"` before `<nav class="mf pc"` |
| `tests/station-mobile-shell.test.js:104-107` | 3 `<span class="tkm-i">`; `<b>38%</b>.*<b>4%</b>.*<b>46%</b>` | 1 `<button type="button" class="tku"`; `/<b>.*38%<\/b><span>用量<\/span>/`; 3 `<i style="--v:` inside `<span class="tkl"`; `data-key="tk" aria-expanded="false"` and no `tkx` unchanged |
| `tests/station-mobile-shell.test.js:108-109` | `<nav class="panes"…>(<a …>…</a>){6}</nav>`; `aria-current="page"` on talk | `<nav class="mf pc"…>(<a …>…</a>){6}</nav>`; `<a href="#/s/aaaaaaaa-5/talk" aria-current="true">` |
| `tests/station-mobile-shell.test.js:117` | 3 `<b>—</b>` | 3 `<b class="tk-v">—</b>` |
| `tests/station-mobile-shell.test.js:170-171` | the six panes at a gate | the same, plus one more screen with `APP({ open, gate: 'aaaaaaaa-5' })` on `talk` so the sheet's classes are swept |
| `tests/station-mobile-page.test.js:62-63` | the gate form inside `.cv` | the `.cv` holds `class="gk"` and no `id="gate-card"`; the form is in `data-block="m-ask-sheet"` when the ui has `gate: 'aaaaaaaa-2'` |
| `tests/station-mobile-page.test.js:126-142` | `pair-scan`, `pair-error`, `<input class="code"` | `m-pair-camera` (camera) or `m-pair-code` (no camera / manual), `m-offline`, `<input id="pcode-in" class="pcode-in"` |
| `tests/station-mobile-page.test.js:183, :189` | the gate screen's `Send answer` | that screen gets `gate: 'aaaaaaaa-2'` in its ui so the sheet (and `Send answer`) is drawn |
| `tests/station-mobile-page.test.js:240-288` | `answer()` posts at once; boot screens `pair-scan` / `pair-error` | boot with `win: { setTimeout: tick.setTimeout }` from the helper below and call `tick.run()` five times before reading `/answer` calls; `pair-scan` → `m-pair-code` (no BarcodeDetector in the harness), `pair-error` → `m-offline` |
| `tests/station-mobile-page.test.js:449-482` | block names `pair-scan` / `pair-error` / `m-composer-a` | `m-pair-code` / `m-offline` / `m-detail-att` |
| `tests/station-mobile-resize.test.js:69` | the gate form `aria-labelledby="gpin-q"` on the session screen | `aria-labelledby="qsh-t"`, drawn with `gate` set in the ui |
| `tests/station-mobile-resize.test.js:41, :49` | an assistant reply with no `rep-more` | where the fixture's reply is longer than 120 characters or has two paragraphs, it now carries `rep-more` with `data-key="rep:<at>"`; assert that instead |
| `tests/station-mobile-peer-read.test.js:43, :94` | `pair-error` | `m-offline` |
| `tests/station-mobile-peer-links.test.js:17` | done row `<div class="row"` (another computer's) | `<div class="cr go"><span class="cr-a">` |
| `tests/station-mobile-shots.test.js` | `<img class="shot"` | `<a class="shot-b" href="…/phone/img?…" target="_blank" rel="noopener" aria-label="看大圖：傳來的圖片"><img class="shot"` |
| `tests/station-mobile-diagram.test.js:25` | diagrams before the gate form | diagrams before `class="gk"` |

The `tick` helper, added to `tests/station-mobile-page.test.js` beside `settle`:

```js
// answer() sends after five one-second ticks (mobile-compact design §2, m-undo): a test holds the page's
// timers and runs them.
function ticker() {
    const timers = [];
    return { setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; }, run: () => timers.splice(0).forEach((x) => x.fn()) };
}
```

24. Run `node --test tests/station-mobile-compact-flow.test.js tests/station-mobile-compact-lists.test.js tests/station-mobile-shell.test.js tests/station-mobile-page.test.js tests/station-mobile-resize.test.js tests/station-mobile-peer-read.test.js tests/station-mobile-peer-links.test.js tests/station-mobile-shots.test.js tests/station-mobile-shots-css.test.js tests/station-mobile-diagram.test.js tests/station-mobile-diagram-marks.test.js tests/station-mobile-unreg.test.js tests/station-mobile-refresh.test.js tests/station-mobile-say-clear.test.js tests/station-mobile-photos.test.js tests/station-mobile-harness-turns.test.js tests/mobile-diagrams.test.js` and watch it pass. `git add tests/station-mobile-compact-flow.test.js`.

## Coverage

| promise | task |
|---|---|
| session 列改緊湊列（m-row-compact）：標題單行省略、第二行 project · stage · 狀態 chip、時間在標題行；拿掉 44px .sc-tog，改 48px 尾端箭頭展開；列高約 67px（原約 140） | Task 1 |
| 首頁分組標頭 sticky（m-group-head）；頂部計數縮成一行，數字與分組實際筆數一致 | Task 1 |
| 只在「等你」分頁掛數字 badge（m-tab-badge），數字＝等你的 gate 數，0 時不顯示 | Task 1 |
| 清單上的 gate 卡片（m-home-ask、m-ask-inline）整張是一顆 button（data-action="open-gate"）：標題＋倒數、project·stage、「N 個選項 ›」或「N 題 ›」、問題兩行截斷；清單上不能直接作答 | Task 1 (markup), Task 2 (the tap) |
| 點卡片開作答面板（m-ask-sheet，沿用 .rs 單層 sheet、有關閉鈕、≤76% 高、送出鈕貼底）：每個選項顯示 label 與完整 description；「自己寫答案」列與 48px 麥克風保留（沿用 .gmic、mic.* 字串） | Task 1 (sheet html, CSS), Task 2 (open / close) |
| 送出走既有 answer()→POST /answer；送出後 5 秒可復原提示（m-undo） | Task 1 (toast html), Task 2 (deferred POST, 復原) |
| 詳情頁停在 gate 時照現在藏輸入框，只留 gate 卡片 | Task 2 |
| 頂部（m-detail-head）一行：返回、標題、「NN% 用量」；TokenBar 預設收成 3px 細條，點開展開；六個窗格改可橫滑 chip 列並貼頂；左右滑切窗格保留 | Task 2 |
| 對話區（m-detail-cv）照 mockup：電腦訊息、手機訊息（含圖片縮圖可點開）、長回覆收成 3 行、步驟摘要列、尾端 gate 卡片 | Task 2 |
| 輸入區（m-detail-att）：手機接手後為 麥克風、文字框內附圖片、送出，皆 48px | Task 2 |
| 兩頁改用同一種緊湊列（m-rc-list、m-done-rows） | Task 1 (m-rc-list), Task 2 (m-done-rows) |
| 機器面板（m-machine-sheet）：「全部」列、已配對電腦（正在看者標示，點列切換 data-action="switch-machine"）、底部固定「＋ 新增電腦 · 掃 QR 或輸入配對碼」與找到未配對的電腦 | Task 1 (sheet), Task 2 (the switch) |
| 掃 QR（m-pair-camera）：左上「✕ 取消」回上一頁；點畫面重新對焦（data-action="focus"）：track.getCapabilities().focusMode 含 'single-shot' 時 applyConstraints({advanced:[{focusMode:'single-shot', pointsOfInterest?}]}) 後回 'continuous'；不支援時不做事、不顯示對焦提示 | Task 2 |
| 手動輸入碼（m-pair-code）：8 格、錯誤提示、配對鈕緊接其下、可回掃 QR；iPhone（無 BarcodeDetector）直接進這頁 | Task 2 |
| 連不到（m-offline）：Tailscale 未連線 badge、重試、重新配對 | Task 2 |
| proves it done: 新測試現在失敗、做完通過——(1) screen() 的首頁與等你頁裡 gate 卡片沒有任何選項按鈕、整張是 data-action="open-gate"，點下去 sheet 列出每個選項的 description；(2) 等你分頁 badge 數字等於 mobileModel 的等你筆數，且頂部計數與各分組列數一致 | Task 1 (`tests/station-mobile-compact-lists.test.js`) |
| (3) 掃 QR 畫面有 data-action="cancel-pair"；(4) focusMode 不含 single-shot 的假 track 上點畫面不呼叫 applyConstraints、含的呼叫一次。全套 npm test 綠。 | Task 2 (`tests/station-mobile-compact-flow.test.js`); the full suite is the parent's |
| docs/02-architecture/users.md 的 guest 答 gate 步數 3 → 2 | Task 1 |
