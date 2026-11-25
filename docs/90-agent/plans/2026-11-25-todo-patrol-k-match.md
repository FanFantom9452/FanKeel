---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 group K — crop and mockup match Implementation Plan

**Goal:** `render.js --clip` shoots one region so the render reviewer can crop small text before judging it (render-12), and `scripts/mockup-match.js` proves block by block that every pressable thing a mockup draws is pressable on the real screen (mockup-2, design §8).
**Architecture:** `--clip` rides the DevTools path render.js already has (`runAct`, `Page.captureScreenshot` with a `clip`), taking a rectangle or a selector's box. mockup-match reads the mockup's DOM after its script ran (the `render.html` render.js dumps), takes each mapped `data-block`'s rows and their `data-action`/`data-open` pressables, and draws the real side from real data: for the Pane, `parseSurvey` (group A) and the Pane's own row builder, exported from hooks/pane-status.ts; for a station page, its live DOM through render.js. The map lives in a new `.fankeel/mockup-match.json`, because `.fankeel/render.json` is group B's.
**Tech Stack:** Node >= 22.13 (machine has v24.21.0), CommonJS scripts, hooks in TypeScript loaded by plain `import()`, Chromium over CDP, `node:test`. No dependencies.
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md) §6 render-12, §8, `## Upstream binds`
**Planned at:** aceb1ea65

## Global Constraints

- Zero dependencies: package.json has no `"dependencies"`, and scripts/render.js:4-5 says "Zero dependencies, like everywhere else in this repository". HTML is read with regexes and tag counting, as lib/tune.js:26-59 does; no parser package.
- `"engines": { "node": ">=22.13" }` (package.json:7-9). A `.ts` hook is loaded with `import(pathToFileURL(...).href)` exactly as tests/pane-status.test.js:9 and tests/pane-survey.test.js:14 do.
- hooks/pane-status.ts makes no engine call and runs under plain node (pane-status.ts:1-3); it imports pane-survey.ts types only (`import type`, :17-18). The engine cannot require lib/ (pane-survey.ts:2-3), so nothing in hooks/ may import lib/ or scripts/.
- scripts/*.js: `'use strict'`, CommonJS, 4-space indent, flags through `parseArgsOrExit` (lib/cli.js:11-19) — an unknown flag prints `<prog>: unknown argument <flag>` and exits 2 (render.js:99-102). `--session <id>` is accepted and ignored (render.js:113-115).
- hooks/*.ts: 2-space indent, no semicolons, single quotes.
- render.js writes only under `.fankeel/build/render/` when run by the reviewer (agents/fankeel-render-reviewer.md:21); its usage errors exit 2, a failed shot exits 1 (render.js:121-137, :690-692).
- Tests take scratch directories from `tests/tmp.js` (never the system temp by hand). A test that needs a browser is named `… @slow` and skips with `{ skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }` (tests/render-act.test.js:75); `npm run test:fast` skips `@slow` (package.json:12).
- An implementer runs only its own test file; the parent runs `suite.js --fast` before committing the group.
- `.fankeel/render.json` belongs to group B: read it, never write it. `hooks/pane-survey.ts` belongs to group A: read it, never write it.
- TODO entries render-12 and mockup-2 close through `record.js write` at land, not by editing their files (index :43).
- Upstream binds: each task's implementer reads its TODO file and the judgement lines named under its `Read:` first; where render-12.md's 完成條件 or the judgement says more than the design bullet, they win.

## Risks

- Group A's `parseSurvey` could take a leading token shaped like an id that is not an entry — line 1 item 6 reads `design-2 的 F1 F2 改成 TODO 分頁` — as the pick's id, making the "before" count 24 rather than 25 — Task 2 — before writing the test, run `parseSurvey` on the frozen text (step 1) and look at `picks[5].id`; `design-2` there is A breaking 共用介面 ("the entry id"), reported as `blocked:` naming it, not absorbed by changing 25.
- Refactoring the pick row out of `surveyBlock` could change what the TODO tab draws — Task 2 — runs tests/pane-todo-press.test.js and tests/pane-status.test.js unchanged after the edit; both must pass.
- `Page.captureScreenshot` with a `clip` below the fold needs `captureBeyondViewport` — Task 1 — the slow test checks the PNG's IHDR size equals the clip; a block below the fold is not in the test, so the reviewer's rule says to give `--viewport` from the cell.
- The mockup html draws the picks from script, so its source file holds `data-block="survey-picks"` only inside strings — Task 2 — `bare()` drops `<script>` bodies and the CLI exits 2 naming the block, so the source file can never pass as "no rows, nothing to compare".
- `.fankeel/mockup-match.json` is not in this row's owns cell (the caller named it) — Task 2 — written in the notes file beside this plan for the index.

## Task 1: `render.js --clip` and the reviewer's crop rule

**Files:**
- Modify: `scripts/render.js` — `--clip <x,y,w,h|selector>` and `--ready <selector>` flags, `parseClip`, `clipRect`, the clipped final shot in `runAct`, exports
- Modify: `agents/fankeel-render-reviewer.md` — step 4: crop named blocks and small text before judging, cite the crop
- Read: `lib/cli.js` — `parseArgsOrExit`
- Read: `tests/tmp.js` — scratch directories
- Read: `tests/render-act.test.js` — the slow-test skip form (:75)
- Read: `docs/90-agent/todo/render-12.md` — 完成條件 (:19)
- Read: `docs/90-agent/judgements/2026-11-25-claude-cookbook-borrow.md` — rank 3 row (:108)
- Test: `tests/render-clip.test.js`

**Interfaces:**
- Consumes: none
- Produces: `node scripts/render.js <url-or-file> --clip <x,y,w,h|selector> [--ready <selector>] [--viewport W,H] [--out <dir>]` writes `<out>/render.png` cropped to the region and `<out>/render.html`; `--ready <selector>` waits for that selector on any single-page run through DevTools; `parseClip(value) → null | { rect: [x, y, w, h] } | { sel: string } | { error: string }`; `clipRect(cdp, clip) → Promise<null | { x, y, width, height, scale: 1 }>`; `pngSize(file) → { width, height }` exported.
**Flows:** none
**Dispatch:** implementer, opus — architectural floor

1. Write the failing test.

In `tests/render-clip.test.js`, write:

```js
'use strict';
// scripts/render.js --clip (render-12, docs/90-agent/todo/render-12.md:19): one shot of a region — a rectangle or
// a selector's box — so the render reviewer reads small text, icons and rules off a crop rather than a shrunk page
// (cookbook multimodal-crop-tool: uncropped 36 of 40 wrong, cropped 40 of 40 right).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { findBrowser, parseClip, clipRect, pngSize } = require('../scripts/render.js');
const tmp = require('./tmp.js');

const RENDER = path.join(__dirname, '..', 'scripts', 'render.js');
const run = (args) => spawnSync(process.execPath, [RENDER, ...args], { encoding: 'utf8', windowsHide: true, timeout: 120000 });

test('parseClip reads a rectangle or a selector and refuses the rest', () => {
    assert.equal(parseClip(undefined), null);
    assert.deepEqual(parseClip('10,20,300,40'), { rect: [10, 20, 300, 40] });
    assert.deepEqual(parseClip(' 0, 0, 50, 40 '), { rect: [0, 0, 50, 40] });
    assert.deepEqual(parseClip('[data-block="survey-picks"]'), { sel: '[data-block="survey-picks"]' });
    for (const bad of ['1,2,3', '1,2,0,4', '1,2,3,0', '-1,2,3,4', '1,2,3,4,5', '   ']) assert.ok(parseClip(bad).error, bad);
});

test('a bad --clip, and --clip with --config, exit 2 before any browser is looked for', () => {
    const bad = run(['page.html', '--clip', '1,2,0,4']);
    assert.equal(bad.status, 2, bad.stderr);
    assert.match(bad.stderr, /^render: --clip takes x,y,w,h/);
    const cfg = run(['--config', '--clip', '1,2,3,4']);
    assert.equal(cfg.status, 2, cfg.stderr);
    assert.match(cfg.stderr, /^render: --clip takes one page, not --config/);
});

test('clipRect: a rectangle as given; a selector is its box in page coordinates; nothing matched or no size throws', async () => {
    assert.equal(await clipRect(null, null), null);
    assert.deepEqual(await clipRect(null, { rect: [1, 2, 3, 4] }), { x: 1, y: 2, width: 3, height: 4, scale: 1 });
    const cdp = (value) => ({ send: async () => ({ result: { value } }) });
    assert.deepEqual(await clipRect(cdp([5, 600, 120, 30]), { sel: '#t' }), { x: 5, y: 600, width: 120, height: 30, scale: 1 });
    await assert.rejects(clipRect(cdp(null), { sel: '#t' }), /--clip: no element matches #t/);
    await assert.rejects(clipRect(cdp([0, 0, 0, 10]), { sel: '#t' }), /--clip: #t has no size/);
    await assert.rejects(clipRect({ send: async () => ({ exceptionDetails: { text: 'x' } }) }, { sel: '##' }), /--clip: bad selector ##/);
});

test('with a browser, --clip shoots only the named region @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const dir = tmp('fankeel-render-clip-');
    const page = path.join(dir, 'page.html');
    fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><body style="margin:0">'
        + '<div id="t" style="position:absolute;left:40px;top:60px;width:120px;height:30px;background:#c00;font-size:9px">small</div>');
    for (const [clip, w, h] of [['#t', 120, 30], ['0,0,50,40', 50, 40]]) {
        const out = path.join(dir, 'out-' + w);
        const r = run([page, '--clip', clip, '--out', out]);
        assert.equal(r.status, 0, r.stderr);
        assert.deepEqual(pngSize(path.join(out, 'render.png')), { width: w, height: h }, clip);
        assert.ok(fs.existsSync(path.join(out, 'render.html')), clip);
    }
});

test('the render reviewer crops a named block before judging it, and cites the crop', () => {
    const text = fs.readFileSync(path.join(__dirname, '..', 'agents', 'fankeel-render-reviewer.md'), 'utf8');
    assert.match(text, /--clip '\[data-block="<block>"\]'/);
    assert.match(text, /clip-<block>\/render\.png/);
});
```

2. Run it and watch it fail.

```sh
node --test tests/render-clip.test.js
```

Expected: `parseClip is not a function` and the reviewer test failing on the missing `--clip` line.

3. Write the minimal implementation.

In `scripts/render.js`, in the header comment after the `--layout` usage line (:15), add:

```js
//   node scripts/render.js <url-or-file> --clip <x,y,w,h|selector> [--ready <selector>] [--out <dir>]
//
// `--clip` (render-12) crops the one shot to a region: `x,y,w,h` in CSS pixels
// of the page (w and h above 0), or a selector, the box of the first element it
// matches, in page coordinates. It shoots through DevTools like `--layout`, and
// `render.png` is then the crop alone. `--ready <selector>` waits for that
// selector before the shot on any single page shot through DevTools, as a
// render.json page's `ready` does under `--config`.
```

In `scripts/render.js`, in `OPTIONS` beside `wait:` (:112), add:

```js
    clip: { type: 'string' },
    ready: { type: 'string' },
```

In `scripts/render.js`, above `function parseArgs(argv)` (:119), add:

```js
// `--clip x,y,w,h` or `--clip <selector>`: null when absent, `{ error }` when
// it is neither four numbers with a width and height above 0 nor a selector.
const CLIP_SAYS = 'render: --clip takes x,y,w,h with w and h above 0, or a CSS selector\n';
function parseClip(value) {
    if (value === undefined) return null;
    const v = String(value).trim();
    if (!v) return { error: CLIP_SAYS };
    if (/^[-0-9.,\s]+$/.test(v)) {
        const n = v.split(',').map((s) => Number(s.trim()));
        if (n.length !== 4 || n.some((x) => !Number.isFinite(x) || x < 0) || !(n[2] > 0) || !(n[3] > 0)) return { error: CLIP_SAYS };
        return { rect: n };
    }
    return { sel: v };
}
```

In `scripts/render.js`, in `parseArgs`, after the `--wait` check (:134-138) and before `return {`, add:

```js
    const clip = parseClip(values.clip);
    if (clip && clip.error) {
        process.stderr.write(clip.error);
        process.exit(2);
    }
```

In `scripts/render.js`, in the object `parseArgs` returns, beside `wait,`, add:

```js
        clip,
        ready: values.ready,
```

In `scripts/render.js`, replace `shotTo` (:495-499) with:

```js
// The region `--clip` names, as Page.captureScreenshot takes it: the rectangle
// as given, or the box of the first element the selector matches in page
// coordinates (scroll added), so a block below the fold is still that block.
async function clipRect(cdp, clip) {
    if (!clip) return null;
    if (clip.rect) {
        const [x, y, width, height] = clip.rect;
        return { x, y, width, height, scale: 1 };
    }
    const r = await cdp.send('Runtime.evaluate', {
        returnByValue: true,
        expression: '(() => { const e = document.querySelector(' + JSON.stringify(clip.sel) + '); if (!e) return null;'
            + ' const b = e.getBoundingClientRect(); return [b.left + scrollX, b.top + scrollY, b.width, b.height]; })()',
    });
    if (r.exceptionDetails) throw new Error('--clip: bad selector ' + clip.sel);
    const box = r.result.value;
    if (!box) throw new Error('--clip: no element matches ' + clip.sel);
    if (!(box[2] > 0) || !(box[3] > 0)) throw new Error('--clip: ' + clip.sel + ' has no size');
    return { x: box[0], y: box[1], width: box[2], height: box[3], scale: 1 };
}

async function shotTo(cdp, file, clip) {
    const r = await cdp.send('Page.captureScreenshot', clip ? { format: 'png', clip, captureBeyondViewport: true } : { format: 'png' });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
    return file;
}
```

In `scripts/render.js`, in `runAct`, change the destructuring line (:515) to:

```js
    const { viewport, theme, stem = 'render', layout: measure, ready, profile, probes = [], clip = null } = look || {};
```

In `scripts/render.js`, in `runAct`, change the final shot (:592) to:

```js
        wrote.push(await shotTo(cdp, path.join(outDir, stem + '.png'), await clipRect(cdp, clip)));
```

In `scripts/render.js`, in `main`, after the `--act` block (:659-671) and before `if (args.config) {`, add:

```js
    if (args.clip && args.config) {
        process.stderr.write('render: --clip takes one page, not --config\n');
        process.exit(2);
    }
```

In `scripts/render.js`, in `main`, replace the single-page DevTools branch (:687-688) with:

```js
    if (steps || args.viewport || args.theme || args.layout || args.probes.length || args.clip || args.ready) {
        runAct(browser, toUrl(target), steps || [], outDir, args.size, { viewport: args.viewport, theme: args.theme, layout: args.layout, probes: args.probes, clip: args.clip, ready: args.ready }).then((files) => {
```

In `scripts/render.js`, replace the last line (:722) with:

```js
module.exports = { findBrowser, toUrl, connect, centre, loadProbes, browserEnv, launchArgs, parseClip, clipRect, pngSize };
```

In `agents/fankeel-render-reviewer.md`, after step 3 (:79-81, ending "inherits whatever the change dropped."), add:

```md
4. Crop before judging anything small. For every block a `layout` names
   (`overflow`, `clipped`, `overlap`) and every block whose text, icon or rule
   you would otherwise read off the full-page shot, shoot that block alone:
   `node scripts/render.js <the cell's url> --clip '[data-block="<block>"]' --out .fankeel/build/render/clip-<block>`,
   with the cell's `--viewport`, `--theme` and `--ready <its ready>` where it
   has them. Open `clip-<block>/render.png` and cite that path in the block's
   matrix row and in any fix naming the block. A verdict on small text taken
   from the full-page shot alone is not evidence (render-12: uncropped, 36 of
   40 wrong; cropped, 40 of 40 right). `--clip` exiting 1 with `no element
   matches` is that block `missing` in the change, not a recapture.
```

4. Run it and watch it pass.

```sh
node --test tests/render-clip.test.js
node --test tests/render-act.test.js tests/render-cli.test.js
```

Expected: all pass (the `@slow` test skips without a browser; with `FANKEEL_BROWSER` set it runs).

5. Commit.

```sh
git add scripts/render.js agents/fankeel-render-reviewer.md tests/render-clip.test.js
git commit -m "feat: render.js --clip crops one region; render reviewer crops before judging (render-12)"
```

## Task 2: `scripts/mockup-match.js` and the Pane's exported pick rows

**Files:**
- Modify: `hooks/pane-status.ts:567-611` — the pick row out of `surveyBlock` into exported `todoRows`, plus exported `pickRows`
- Modify: `scripts/mockup-match.js` — new file — the compare script
- Modify: `.fankeel/mockup-match.json` — new file — which real block each mockup `data-block` is, and which blocks are named but not compared
- Read: `hooks/pane-survey.ts` — `parseSurvey`, `Survey`, `SurveyTodo` (group A; 共用介面 `parseSurvey`, survey line 1)
- Read: `.fankeel/render.json` — page `url`, `viewport`, `ready` for `--page` (group B's; not written)
- Read: `.fankeel/build/2026-11-25-pane-survey/mockup.html` — `survey-picks` at :292-296, `tRows` at :282, the fixture's shape
- Read: `.fankeel/build/task-20261125T124742/survey.md` — the frozen copy's source, lines 1 and 15-57
- Read: `station-ui/src/components/GatePage.tsx` — `gate-todos` rows at :283-317, the station fixture's shape
- Read: `lib/cli.js` — `parseArgsOrExit`
- Read: `tests/tmp.js` — scratch directories
- Read: `docs/90-agent/todo/mockup-2.md` — 完成條件 (:10)
- Test: `tests/mockup-match.test.js`

**Interfaces:**
- Consumes: `parseSurvey(text: string): Survey` in hooks/pane-survey.ts (group A, 共用介面); survey line 1 `- do now：<id> <title>；<id> <title>；…` (group A, 共用介面); `node scripts/render.js <url> --out <dir> [--viewport W,H] [--ready <selector>]` writing `<dir>/render.html` (Task 1)
- Produces: `todoRows(t: SurveyTodo, mark: string, inner: number, cur: string | null): Row[]` and `pickRows(survey: Survey, inner: number): Row[][]` exported from hooks/pane-status.ts; `node scripts/mockup-match.js --pair <name> --mockup <dom.html> (--survey <survey.md> | --real <dom.html> | --page <render.json page>) [--map <json>]` printing one line per gap — `<block>: not in map`, `<block> row <n>: mockup pressable, real not` or `<block>: mockup <a> rows, real <b>` — and exiting 1, else `mockup-match: <pair> — ok, <n> blocks, every mockup pressable has a real one` and 0, 2 on a usage error; `.fankeel/mockup-match.json` `{ pairs: [{ name, mockup, blocks: [{ mockup, row, list, real: { pane: 'picks' } | { block, row } }], skip: [<data-block>] }] }` — a mockup `data-block` in neither `blocks` nor `skip` is a gap (design §8)
**Flows:** F1
**Dispatch:** implementer, opus — architectural floor

1. Check group A's parser on the frozen text before writing anything (Risks, first line).

```sh
node -e "import('./hooks/pane-survey.ts').then(m=>{const fs=require('fs');const t=fs.readFileSync('.fankeel/build/task-20261125T124742/survey.md','utf8');const p=m.parseSurvey(t).picks;console.log(p.length,p.filter(x=>!x.id).length,p[5].id)})"
```

Expected: `30 25 null`. Anything else is reported as `blocked:` with the printed line, not worked around.

2. Write the failing test.

In `tests/mockup-match.test.js`, write:

```js
'use strict';
// scripts/mockup-match.js (mockup-2, design §8): the design-2 mockup's picks against this task's real survey.md
// exit 1 naming the 25 picks that open nothing before pane-35's fix, and 0 with line 1 in group A's `<id> <title>`
// shape; a station gate page with one row missing its link exits 1 (docs/90-agent/todo/mockup-2.md:10).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const tmp = require('./tmp.js');
const { blockOf, blockNames, rowsIn, compare } = require('../scripts/mockup-match.js');

const ROOT = path.join(__dirname, '..');
const CLI = path.join(ROOT, 'scripts', 'mockup-match.js');
const MAP = path.join(ROOT, '.fankeel', 'mockup-match.json');
const run = (args) => spawnSync(process.execPath, [CLI, '--map', MAP, ...args], { cwd: ROOT, encoding: 'utf8', windowsHide: true, timeout: 60000 });

// Frozen copy of .fankeel/build/task-20261125T124742/survey.md at aceb1ea65: line 1 as written (short titles, no
// ids) and the `## Ready` and `## Needs a decision` rows verbatim; the prose, map and scanner lines left out.
const SURVEY = [
    '- do now：多題一次收進 /fankeel-ask；巡檢記住上次找到什麼；build review 補兩項檢查；濃縮保留使用者糾正；規則文字段落級去重；design-2 的 F1 F2 改成 TODO 分頁；說明一次研究很多題的指南段；評測問哪裡難用；外部模型傳輸加逾時；外部模型開關 foreign.*；週額度快滿派工前提醒；連線被改道檢查；guard 擋 find 全碟掃描；判決 HTML 頁把全文收起來；land 收掉自己開的程序；發版檢查認得 chore: release；Pane TODO 其餘畫面；截圖可以放大局部；回顧證據引句核對；stall 報告列孤兒程序；Shell.tsx 大字溢出；station 新 bundle 重拍；盤點五頁面 render 到 ship；tune done 巢狀請求回滾；遠端桌面卡頓那筆關檔；檔案頁語法色那筆關檔；gate 開出時手機收不到；禁用寫法表自己先開 task 層；Pane 遠端 chip 沒反應；Pane TODO survey 開著卻空白',
    '',
    '## Ready',
    '',
    '- ask-4 ask 截圖事後查不回 — 查了 lib/profile.js:47、scripts/judge.js:197：`judge.images` 和三種模式都已做好，只剩用真截圖跑一次三種模式 — waiting on 一次真截圖驗證',
    '- ask-5 ask 一次只收一題 — 查了 skills/fankeel-ask/SKILL.md:36：規則仍寫一次一題，多題收件沒做；使用者已選調度台做法 — do now（先設計）',
    '- ask-6 一批判決沒有對照頁 — 查了 lib/judgepage.js:294-306：頁面一次只畫一份判決 — waiting on ask-5 落地',
    '- audit-15 巡檢不記上次找到什麼 — 查了 skills/fankeel-audit/SKILL.md:53-57：audit.json 只記日期 — do now',
    '- build-22 build review 漏兩項檢查 — grep 過 build skill 與 reviewer：兩項檢查都沒寫 — do now（補句子和釘住它的測試）',
    '- compact-9 濃縮不保留使用者糾正 — 查了 hooks/compact.ts:48-57：保留清單沒有糾正這一行 — do now（先量）',
    '- dedup-1 規則文字去重只比整份記憶檔 — 查了 scripts/memory-check.js:67-81：只比整份檔 — do now',
    '- design-20 F1 F2 寫錯分頁 — 查了 docs/90-agent/records/task-20261125T080438/design-2.md:29-30：仍寫「切到 tasks 分頁」 — do now',
    '- docs-23 一次研究很多題沒有說明 — grep 過 docs/01-guide：沒有這一段 — do now',
    '- eval-4 評測不問哪裡難用 — 查了 lib/eval.js:134-141：評分只回 pass 和 detail — do now',
    '- foreign-model-1 外部模型傳輸沒有逾時 — 查了 scripts/security-local.js:60：post() 沒有逾時 — do now（2、3 都要用它）',
    '- foreign-model-2 外部模型開關還沒有 — 查了 lib/profile.js:110：沒有 foreign.* 鍵 — do now',
    '- foreign-model-3 外部模型量測只認 Claude — 查了 lib/bench.js:537：arm 只認 Claude — waiting on foreign-model-1、foreign-model-2 和這台裝好 ollama',
    '- foreign-model-6 週額度快滿派工前沒提醒 — 查了 hooks/dispatch-gate.js:166：沒有讀額度 — do now',
    '- foreign-model-7 連線被改道沒有檢查 — 查了 scripts/task.js:2339：沒有查 ANTHROPIC_BASE_URL — do now',
    '- guard-20 find -name 放行全碟 — 查了 lib/guard.js:1223：帶 -name 就算有範圍而放行 — do now',
    '- judge-9 判決 HTML 頁打開看不懂 — 查了 lib/judgepage.js:294-306：全文直接攤開，沒有收起來 — do now',
    '- land-21 land 自己開的程序沒收 — 查了 scripts/land.js:59-75：只收 node.exe 且只比路徑 — do now（先設計 PID 清單做法）',
    '- land-22 發版檢查漏認 release — 查了 scripts/version.js:103：只認 `chore: x.y.z` — do now',
    '- notify-3 gate 開出時手機收不到 — 查了 scripts/station.js:113：沒有推播；送達的路你選了 /m 頁輪詢加聲音 — do now（/m 頁輪詢加聲音）',
    '- pane-21 Pane Desktop 實機沒點過 — 查了 docs/90-agent/todo/pane-21.md:15：第 5 項要人在 Desktop 上親手點 — needs the user（親手點一次）',
    '- pane-33 Pane TODO 其餘畫面沒畫 — 查了 .fankeel/render.json:30：沒有 states — do now',
    '- pane-34 Pane TODO survey 開著卻空白 — 查了 hooks/pane.ts:834 和 hooks/gate.js:147-166：gate.station 為 off 時沒有 pending 檔，TODO 分頁就不畫 — do now',
    '- render-12 截圖不能放大局部 — 查了 scripts/render.js:255-259：只拍整頁 — do now',
    '- retro-3 回顧證據引句沒人核對 — 查了 scripts/cite-check.js:7-43：不查 turn 引句 — do now',
    '- stall-3 stall 報告漏看孤兒程序 — 查了 lib/stall.js:26、:92：沒有孤兒程序段 — do now',
    '- station-117 Shell.tsx 大字溢出 — 查了 station-ui/src/components/Shell.tsx:130：固定高度又不換行 — do now',
    '- station-ui-10 手機 /m 離開列 305 寬破版 — 查了 station-ui/src/components/Mobile.css:61：修正已在 — waiting on 盤點五頁面的重拍',
    '- station-ui-12 station 新 bundle 沒重拍 — 查了 git log e780470f5、d2a8f95b8：和盤點五頁面是同一次重拍 — do now（併入盤點五頁面）',
    '- station-ui-21 k-ready 計畫第三項沒做 — 查了 agents/fankeel-brain.md:134、docs/02-architecture/users.md:11：只剩在 Desktop 按遠端 chip — needs the user（親手按一次）',
    '- station-ui-24 盤點五頁面 render 沒到 ship — 查了 d2a8f95b8、dbe4b61ca：修正已落地，沒有 ship 紀錄 — do now',
    '- survey-8 盤點 gate 只給 md 無頁 — 查了 lib/stages.js:896：連結規則已在 — waiting on 盤點五頁面 ship 和一次真 survey',
    '- tune-11 tune done 巢狀請求整頁回滾 — 查了 scripts/tune.js:499-518：只比一個請求的快照 — do now',
    '- verify-11 禁用寫法表自己先開 task 層 — 查了 .fankeel/suite.json：沒有 task 層；你選先做 task 層 — do now（先做 task 層，放 writeSession( 和 renameSync(）',
    '',
    '## Needs a decision',
    '',
    '- land-23 任務卡格式、架構圖、分層 — 查了 scripts/land.js:290-298：你已經定了做法，要等看板任務 — waiting on task-20261125T045906 落地',
    '- pane-30 Pane 遠端 chip 沒反應 — 查了 hooks/pane.ts:1044：被拒時只寫紀錄；你選顯示原因幾秒 — do now（顯示原因幾秒）',
    '- stall-2 遠端桌面卡頓三因待處理 — 查了 docs/90-agent/todo/stall-2.md 最後一筆：元凶是孤兒 find，已經處理 — do now（關檔）',
    '- station-ui-17 檔案頁語法色深色看不清 — 查了 station-ui/src/components/FileViewer.tsx:60-80 和 8fdcc775d：深淺兩套色已做 — do now（關檔）',
    '',
].join('\n');

// The 30 picks of line 1 in order, each with the entry id its row carries.
const IDS = ['ask-5', 'audit-15', 'build-22', 'compact-9', 'dedup-1', 'design-20', 'docs-23', 'eval-4', 'foreign-model-1', 'foreign-model-2',
    'foreign-model-6', 'foreign-model-7', 'guard-20', 'judge-9', 'land-21', 'land-22', 'pane-33', 'render-12', 'retro-3', 'stall-3',
    'station-117', 'station-ui-12', 'station-ui-24', 'tune-11', 'stall-2', 'station-ui-17', 'notify-3', 'verify-11', 'pane-30', 'pane-34'];

// Line 1 in group A's shape (共用介面 survey line 1): each item opens with its entry id, then a space.
function withIds(text) {
    const titles = /^- do now：(.*)$/m.exec(text)[1].split('；');
    assert.equal(titles.length, IDS.length);
    return text.replace(/^- do now：.*$/m, '- do now：' + titles.map((t, i) => IDS[i] + ' ' + t).join('；'));
}

// Frozen from the design-2 mockup's DOM after its script ran (mockup.html:292-296, rows from tRows at :282): the
// head, three sample picks, each a button data-action="open-todo", then the more-picks press. A <script> holding a
// block name in a string, as the mockup's own script does, must not count.
const MOCK_PANE = '<!doctype html><body><section data-block="todo-tab"><div class="svp" data-block="survey-picks" data-job="first">'
    + '<div class="hd static rail"><span class="hl">survey 挑的這輪任務</span><span class="hc">3 條</span></div><ol class="tl">'
    + '<li><button class="trow" type="button" data-action="open-todo" data-id="pane-35">Pane 本輪 TODO｜點不開</button></li>'
    + '<li><button class="trow" type="button" data-action="open-todo" data-id="survey-8">盤點 gate 只給 md 無頁</button></li>'
    + '<li><button class="trow" type="button" data-action="open-todo" data-id="pane-34">Pane TODO survey 開著卻空白</button></li>'
    + '</ol><div class="r more"><button class="press" type="button" data-action="more-picks">展開其餘 22 條</button></div></div></section>'
    + '<script>var s = \'<div data-block="survey-groups"><li><button data-action="open-group">\';</script></body>';

// The station gate page's gate-todos as GatePage.tsx:310-317 draws it: one <li> per TODO, a button data-action="todo-open".
const gate = (rows) => '<!doctype html><body><main data-block="gate-page"><section data-block="gate-todos"><h2>本輪盤點的 TODO</h2><ul>'
    + rows + '</ul></section></main></body>';
const gateRow = (i) => '<li><button type="button" data-action="todo-open" data-index="' + i + '" data-todo="x-' + i + '">x-' + i + '</button></li>';

function files(over) {
    const dir = tmp('fankeel-mockup-match-');
    const out = {};
    for (const [name, text] of Object.entries(over)) fs.writeFileSync((out[name] = path.join(dir, name + '.html')), text);
    return out;
}

test('the mockup picks against the real survey.md as written: exit 1, one line for each of the 25 picks that open nothing', () => {
    const f = files({ mock: MOCK_PANE, survey: SURVEY });
    const r = run(['--pair', 'pane-todo', '--mockup', f.mock, '--survey', f.survey]);
    assert.equal(r.status, 1, r.stderr);
    const lines = r.stdout.trim().split('\n');
    assert.equal(lines.length, 25, r.stdout);
    const named = lines.map((l) => Number(/^survey-picks row (\d+): mockup pressable, real not$/.exec(l)[1]));
    // station-117, notify-3, verify-11, pane-30 and pane-34: the five whose line-1 title is their row's title.
    assert.deepEqual(IDS.map((_, i) => i + 1).filter((n) => !named.includes(n)), [21, 27, 28, 29, 30]);
});

test('the same survey with line 1 in group A\'s `<id> <title>` shape: every pick opens, exit 0', () => {
    const f = files({ mock: MOCK_PANE, survey: withIds(SURVEY) });
    const r = run(['--pair', 'pane-todo', '--mockup', f.mock, '--survey', f.survey]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /^mockup-match: pane-todo — ok, 1 blocks, every mockup pressable has a real one$/m);
});

test('a station gate page with one row missing its link: exit 1 naming that row', () => {
    const f = files({ mock: gate(gateRow(0) + gateRow(1) + gateRow(2)), real: gate(gateRow(0) + '<li><span>x-1</span></li>' + gateRow(2)) });
    const r = run(['--pair', 'f-gate-survey', '--mockup', f.mock, '--real', f.real]);
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.stdout, 'gate-todos row 2: mockup pressable, real not\n');
    const whole = files({ mock: gate(gateRow(0) + gateRow(1)), real: gate(gateRow(0) + gateRow(1) + gateRow(2)) });
    assert.equal(run(['--pair', 'f-gate-survey', '--mockup', whole.mock, '--real', whole.real]).status, 0);
});

test('a block that is only inside the mockup\'s script, or a mockup source file, is not in the mockup: exit 2', () => {
    const f = files({ mock: '<!doctype html><body><script>var s = \'<div data-block="survey-picks"><li><button data-action="open-todo">\';</script></body>', survey: SURVEY });
    const r = run(['--pair', 'pane-todo', '--mockup', f.mock, '--survey', f.survey]);
    assert.equal(r.status, 2, r.stdout);
    assert.match(r.stderr, /^mockup-match: survey-picks: not in the mockup/);
    assert.equal(run(['--pair', 'nope', '--mockup', f.mock]).status, 2);
});

test('a mockup data-block the map does not name: exit 1, one `<block>: not in map` line, even when every mapped block matches', () => {
    const mock = gate(gateRow(0)).replace('</main>', '<aside data-block="stray-panel"><button data-action="x">x</button></aside></main>');
    assert.deepEqual(blockNames(mock + '<script>var s = \'<p data-block="in-script">\';</script>'), ['gate-page', 'gate-todos', 'stray-panel']);
    const f = files({ mock, real: gate(gateRow(0)) });
    const r = run(['--pair', 'f-gate-survey', '--mockup', f.mock, '--real', f.real]);
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.stdout, 'stray-panel: not in map\n');
});

test('compare: a list holds every real row to the mockup\'s; a fixed block also counts rows; a real side with none is a count gap', () => {
    const P = { pressable: true };
    const N = { pressable: false };
    assert.deepEqual(compare('b', [P], [P, N, P], true), ['b row 2: mockup pressable, real not']);
    assert.deepEqual(compare('b', [P, P], [], true), ['b: mockup 2 rows, real 0']);
    assert.deepEqual(compare('b', [P, N], [P, N, N], false), ['b: mockup 2 rows, real 3']);
    assert.deepEqual(compare('b', [N, P], [N, N], false), ['b row 2: mockup pressable, real not']);
    assert.deepEqual(compare('b', [], [], true), []);
});

test('blockOf and rowsIn: the first block outside scripts, its outermost rows, pressable by data-action or data-open', () => {
    const html = '<script>"<div data-block=\\"x\\"></div>"</script><div data-block="x"><ul><li><a data-open="1">a</a><ul><li>in</li></ul></li><li>b</li></ul></div>';
    const block = blockOf(html, 'x');
    assert.ok(block.startsWith('<div data-block="x">'));
    assert.deepEqual(rowsIn(block, 'li'), [{ pressable: true }, { pressable: false }]);
    assert.equal(blockOf(html, 'y'), null);
});

test('pickRows: a pick with an id presses open-todo on its title and its reason; one without has no press', async () => {
    const m = await import(pathToFileURL(path.join(ROOT, 'hooks', 'pane-status.ts')).href);
    const survey = { picks: [{ id: 'pane-35', title: 'Pane 本輪 TODO', why: '點不開', verdict: 'now' }, { id: null, title: '沒有 id', why: '', verdict: 'now' }],
        groups: [], conclusion: '', cls: '', next: '', reads: [], counts: { notFound: 0, unknown: 0, skipped: 0 } };
    const rows = m.pickRows(survey, 40);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].length, 2);
    for (const r of rows[0]) assert.ok(r.segs.some((s) => s.press === 'open-todo' && s.arg === 'pane-35'));
    assert.ok(!rows[1].some((r) => r.segs.some((s) => s.press)));
});
```

3. Run it and watch it fail.

```sh
node --test tests/mockup-match.test.js
```

Expected: `Cannot find module '../scripts/mockup-match.js'`.

4. Write the minimal implementation.

In `hooks/pane-status.ts`, above `function surveyBlock(` (:576), add:

```ts
// One TODO of the survey list: `○ id title` and the reason under it, both the press that opens it when it has an
// id. scripts/mockup-match.js reads the press off these rows (mockup-2), so the tab and the check build a row one way.
export function todoRows(t: SurveyTodo, mark: string, inner: number, cur: string | null): Row[] {
  const pad: Seg = { text: ' ' }
  const indent: Seg = { text: '   ' }
  const open: Partial<Seg> = t.id ? { press: 'open-todo', arg: t.id } : {}
  // 7: the pad, the mark and the pad before a title, and the four cells fit() gives a press.
  const out: Row[] = [row('survey', pad, { text: mark, color: TODO }, pad, { text: cut(`${t.id ? `${t.id} ` : ''}${t.title}`, inner - 7), bold: !!t.id && t.id === cur, ...open })]
  if (t.why) out.push(row('survey', indent, { ...dim(cut(t.why, inner - 7)), ...open }))
  return out
}

// Every pick of a survey as todoRows draws it: all of them, not the eight the tab shows, one array of rows a pick.
export function pickRows(survey: Survey, inner: number): Row[][] {
  return survey.picks.map((t) => todoRows(t, '○', inner, null))
}
```

In `hooks/pane-status.ts`, in `surveyBlock`, replace the comment and `item` (:581-586) with:

```ts
  const item = (t: SurveyTodo, mark: string): void => {
    rows.push(...todoRows(t, mark, inner, cur))
  }
```

In `scripts/mockup-match.js`, write:

```js
#!/usr/bin/env node
'use strict';
// scripts/mockup-match.js (mockup-2, design §8): does every pressable thing a
// mockup draws have a pressable counterpart on the real screen, block by block?
//
//   node scripts/mockup-match.js --pair <name> --mockup <dom.html> --survey <survey.md> [--map <json>]
//   node scripts/mockup-match.js --pair <name> --mockup <dom.html> --real <dom.html> [--map <json>]
//   node scripts/mockup-match.js --pair <name> --mockup <dom.html> --page <render.json page> [--map <json>]
//
// `--mockup` is the mockup's DOM after its own script ran — the `render.html`
// render.js writes beside the mockup's shot (fankeel-render-reviewer step 2) —
// because a mockup draws its rows from script and its source holds them only
// inside strings. <script> bodies are dropped before reading, so a block that is
// only there is "not in the mockup" (exit 2). The map, `.fankeel/mockup-match.json`
// (`--map`), names per pair every mockup `data-block`: in `blocks`, compared, or
// in `skip`, named and not compared; any other is `<block>: not in map`, a gap
// (design §8), so nothing is guessed. In `blocks`, which real block it is: `real.pane:
// "picks"` is the Pane's survey picks, drawn from `--survey` through parseSurvey
// (hooks/pane-survey.ts) and the Pane's own row builder (hooks/pane-status.ts
// pickRows); `real.block` is a `data-block` of a page's DOM, from `--real` or
// from `--page`, which runs render.js on that render.json page. A row is the
// outermost `row` element in the block; it is pressable when it or anything in
// it carries data-action or data-open; a Pane row when any segment has a press.
// One line per gap and exit 1; `mockup-match: <pair> — ok, …` and exit 0.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const { parseArgsOrExit } = require('../lib/cli.js');

const ROOT = path.join(__dirname, '..');
const OPTIONS = {
    pair: { type: 'string' }, mockup: { type: 'string' }, survey: { type: 'string' }, real: { type: 'string' },
    page: { type: 'string' }, map: { type: 'string' },
    // Accepted and ignored, as render.js does.
    session: { type: 'string' },
};
const PRESS = /<[A-Za-z][\w-]*\b[^>]*\sdata-(?:action|open)\s*=/;
const PANE_INNER = 40;
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const usage = (message) => Object.assign(new Error(message), { usage: true });

// The markup with every <script>…</script> and <!-- … --> taken out.
function bare(html) {
    return String(html).replace(/<script\b[\s\S]*?<\/script\s*>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
}

// [start, end) of the element whose open tag begins at `start`, counting open
// and close tags of its own name; null when it never closes.
function elementAt(html, start) {
    const tag = /^<([A-Za-z][\w-]*)/.exec(html.slice(start));
    if (!tag) return null;
    const re = new RegExp('<(/?)' + esc(tag[1]) + '\\b[^>]*>', 'gi');
    re.lastIndex = start;
    let depth = 0;
    let m;
    while ((m = re.exec(html))) {
        if (!m[1] && m[0].endsWith('/>')) continue;
        depth += m[1] ? -1 : 1;
        if (depth === 0) return [start, re.lastIndex];
    }
    return null;
}

// The first element outside any script carrying data-block="<name>", as text; null when none.
function blockOf(html, name) {
    const src = bare(html);
    const hit = new RegExp('data-block\\s*=\\s*["\']' + esc(name) + '["\']').exec(src);
    if (!hit) return null;
    const r = elementAt(src, src.lastIndexOf('<', hit.index));
    return r ? src.slice(r[0], r[1]) : null;
}

// Every distinct data-block name outside any script, in document order.
function blockNames(html) {
    const out = [];
    for (const m of bare(html).matchAll(/\sdata-block\s*=\s*["']([^"']+)["']/g)) if (!out.includes(m[1])) out.push(m[1]);
    return out;
}

// The outermost <tag> elements inside a block, in order, each `{ pressable }`.
function rowsIn(block, tag) {
    const out = [];
    const re = new RegExp('<' + esc(tag) + '\\b', 'gi');
    re.lastIndex = 1;
    let m;
    while ((m = re.exec(block))) {
        const r = elementAt(block, m.index);
        if (!r) break;
        out.push({ pressable: PRESS.test(block.slice(r[0], r[1])) });
        re.lastIndex = r[1];
    }
    return out;
}

// One block's gaps. A `list` block's mockup rows are samples: real row n is held
// to mockup row n, or to the last one past its end, and only an empty side is a
// count gap. Any other block is held row by row and its row count must match.
function compare(name, mock, real, list) {
    const gaps = [];
    if (list ? !mock.length !== !real.length : mock.length !== real.length) gaps.push(name + ': mockup ' + mock.length + ' rows, real ' + real.length);
    if (!mock.length) return gaps;
    const n = list ? real.length : Math.min(mock.length, real.length);
    for (let i = 0; i < n; i++) {
        if (mock[Math.min(i, mock.length - 1)].pressable && !real[i].pressable) gaps.push(name + ' row ' + (i + 1) + ': mockup pressable, real not');
    }
    return gaps;
}

// The Pane's survey picks from a survey.md's text, one `{ pressable }` a pick.
async function paneRows(text) {
    const { parseSurvey } = await import(pathToFileURL(path.join(ROOT, 'hooks', 'pane-survey.ts')).href);
    const { pickRows } = await import(pathToFileURL(path.join(ROOT, 'hooks', 'pane-status.ts')).href);
    return pickRows(parseSurvey(text), PANE_INNER).map((rows) => ({ pressable: rows.some((r) => r.segs.some((s) => !!s.press)) }));
}

// A render.json page's live DOM through scripts/render.js, with its viewport and
// ready selector, dumped to .fankeel/build/mockup-match/<page>/render.html.
function pageDom(name, renderJson) {
    const conf = JSON.parse(fs.readFileSync(renderJson, 'utf8'));
    const page = (conf.pages || []).find((p) => p.name === name);
    if (!page) throw usage('--page: no page ' + name + ' in ' + renderJson);
    const out = path.resolve('.fankeel', 'build', 'mockup-match', name);
    const url = /^https?:\/\//.test(page.url) ? page.url : path.resolve(path.dirname(renderJson), page.url);
    const args = [path.join(ROOT, 'scripts', 'render.js'), url, '--out', out];
    if (page.viewport) args.push('--viewport', page.viewport);
    if (page.ready) args.push('--ready', page.ready);
    const r = spawnSync(process.execPath, args, { encoding: 'utf8', windowsHide: true, timeout: 600000 });
    if (r.status !== 0) throw new Error('render.js ' + name + ': ' + String(r.stderr || (r.error && r.error.message) || r.status).trim());
    return fs.readFileSync(path.join(out, 'render.html'), 'utf8');
}

// Every gap of one pair. `real` is `{ survey }` for a Pane block, `{ html }` for a page block.
async function match(pair, mockHtml, real) {
    const named = new Set([...pair.blocks.map((b) => b.mockup), ...(pair.skip || [])]);
    const gaps = blockNames(mockHtml).filter((n) => !named.has(n)).map((n) => n + ': not in map');
    for (const b of pair.blocks) {
        const block = blockOf(mockHtml, b.mockup);
        if (block === null) throw usage(b.mockup + ': not in the mockup — give its DOM after script (render.js render.html), not its source');
        const mock = rowsIn(block, b.row);
        let got;
        if (b.real.pane === 'picks') {
            if (real.survey === undefined) throw usage(pair.name + ': the Pane side needs --survey <survey.md>');
            got = await paneRows(real.survey);
        } else {
            if (real.html === undefined) throw usage(pair.name + ': a page side needs --real <dom.html> or --page <name>');
            const r = blockOf(real.html, b.real.block);
            got = r === null ? [] : rowsIn(r, b.real.row || b.row);
        }
        gaps.push(...compare(b.mockup, mock, got, !!b.list));
    }
    return gaps;
}

async function main() {
    const { values: a } = parseArgsOrExit('mockup-match', process.argv.slice(2), OPTIONS);
    const map = JSON.parse(fs.readFileSync(path.resolve(a.map || path.join('.fankeel', 'mockup-match.json')), 'utf8'));
    const pairs = map.pairs || [];
    const pair = pairs.find((p) => p.name === a.pair);
    if (!pair) throw usage('--pair names one of: ' + pairs.map((p) => p.name).join(', '));
    const mockFile = a.mockup || pair.mockup;
    if (!mockFile) throw usage('--mockup <dom.html> is missing');
    const real = {};
    if (a.survey) real.survey = fs.readFileSync(path.resolve(a.survey), 'utf8');
    if (a.real) real.html = fs.readFileSync(path.resolve(a.real), 'utf8');
    else if (a.page) real.html = pageDom(a.page, path.resolve('.fankeel', 'render.json'));
    const gaps = await match(pair, fs.readFileSync(path.resolve(mockFile), 'utf8'), real);
    for (const g of gaps) process.stdout.write(g + '\n');
    if (gaps.length) return 1;
    process.stdout.write('mockup-match: ' + pair.name + ' — ok, ' + pair.blocks.length + ' blocks, every mockup pressable has a real one\n');
    return 0;
}

if (require.main === module) {
    main().then((code) => { process.exitCode = code; }, (e) => {
        process.stderr.write('mockup-match: ' + e.message + '\n');
        process.exitCode = e.usage || e.code === 'ENOENT' ? 2 : 1;
    });
}
module.exports = { bare, blockOf, blockNames, rowsIn, compare, match };
```

In `.fankeel/mockup-match.json`, write (the `pane-todo` skip list is every other `data-block` name in `.fankeel/build/2026-11-25-pane-survey/mockup.html`, read with `grep -o 'data-block="[^"]*"'`; a name added to the mockup later fails the run until the map names it):

```json
{
  "pairs": [
    {
      "name": "pane-todo",
      "mockup": ".fankeel/build/render/mockup/render.html",
      "blocks": [{ "mockup": "survey-picks", "row": "li", "list": true, "real": { "pane": "picks" } }],
      "skip": ["ask", "controls", "foot", "frame-extreme", "frame-extreme-detail", "frame-f1", "frame-f1b", "frame-f2", "frame-phone",
        "frame-phone-detail", "frame-phones", "frame-states", "frame-tasks", "gate", "page-head", "pane", "pane-body", "picks",
        "survey-groups", "survey-reads", "survey-verdict", "tabs", "task", "task-notes", "todo-detail", "todo-tab"]
    },
    {
      "name": "f-gate-survey",
      "mockup": ".fankeel/build/render/mockup/render.html",
      "blocks": [{ "mockup": "gate-todos", "row": "li", "list": true, "real": { "block": "gate-todos", "row": "li" } }],
      "skip": ["gate-page"]
    }
  ]
}
```

5. Run it and watch it pass.

```sh
node --test tests/mockup-match.test.js
node --test tests/pane-todo-press.test.js tests/pane-status.test.js
```

Expected: all pass; the second test passes only with group A's `parseSurvey` in place (build order: K after A).

6. Commit.

```sh
git add hooks/pane-status.ts scripts/mockup-match.js .fankeel/mockup-match.json tests/mockup-match.test.js
git commit -m "feat: mockup-match.js compares mockup pressables with the real Pane and station rows (mockup-2)"
```

## Task 3: verify and the render reviewer run mockup-match

**Files:**
- Modify: `skills/fankeel-verify/SKILL.md` — after the render reviewer paragraph (:279-292): run mockup-match per pair, the real survey.md for the Pane, a gap is a defeated row
- Modify: `agents/fankeel-render-reviewer.md` — Tools allows `scripts/mockup-match.js`; a `## Mockup match` section; `## Return` counts an exit 1 as `fix`
- Read: `scripts/mockup-match.js` — the CLI and its printed lines (Task 2)
- Read: `.fankeel/mockup-match.json` — pair names (Task 2)
- Read: `docs/90-agent/todo/mockup-2.md` — 要做成 (:9): verify and the render reviewer's brief both run it
- Test: `tests/mockup-match.test.js`

**Interfaces:**
- Consumes: `node scripts/mockup-match.js --pair <name> --mockup <dom.html> (--survey <survey.md> | --real <dom.html> | --page <render.json page>)` exit 0, 1 or 2 (Task 2)
- Produces: none
**Flows:** F1
**Dispatch:** implementer, opus — architectural floor

1. Write the failing test.

In `tests/mockup-match.test.js`, append:

```js
test('verify and the render reviewer both run mockup-match beside the shots, and a gap is never ship', () => {
    const verify = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-verify', 'SKILL.md'), 'utf8');
    const reviewer = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-render-reviewer.md'), 'utf8');
    for (const [name, text] of [['verify', verify], ['reviewer', reviewer]]) {
        assert.match(text, /scripts\/mockup-match\.js --pair <name> --mockup /, name);
        assert.match(text, /--survey/, name);
        assert.ok(text.includes('A non-zero mockup-match exit is never `ship`.'), name);
    }
    assert.match(reviewer, /^## Mockup match$/m);
    assert.match(reviewer, /`Bash` is here for `node\s+scripts\/render\.js` and `node scripts\/mockup-match\.js`/);
});
```

2. Run it and watch it fail.

```sh
node --test tests/mockup-match.test.js
```

Expected: the new test fails on `verify`.

3. Write the minimal implementation.

In `skills/fankeel-verify/SKILL.md`, after the paragraph ending "without it the fix is refused." (:292), add:

```md
Beside the render reviewer, run `node <plugin>/scripts/mockup-match.js --pair <name> --mockup <the mockup's render.html>`
for each pair in `.fankeel/mockup-match.json` whose page the change touches: the Pane pair with `--survey` naming
this task's real survey.md — never a fixture-fed page; design-2 passed verify on one while 25 of 30 rows of the
real Pane opened nothing — and a station pair with `--page <render.json page>`. One evidence row per pair, its
printed lines as the evidence; a gap line is a defeated row, exit 2 a missing input to supply, not a pass.
A non-zero mockup-match exit is never `ship`.
```

The paragraph under `## Tools` (:19-22) opens "`Read`, `Grep`, `Glob` and `Bash`." and says Bash is for render.js "and nothing else".

In `agents/fankeel-render-reviewer.md`, replace that whole paragraph with:

```md
`Read`, `Grep`, `Glob` and `Bash`. `Bash` is here for `node
scripts/render.js` and `node scripts/mockup-match.js` and nothing else — no `git` write, no redirect, no file
of your own. `scripts/render.js` writes only under `.fankeel/build/render/`,
`scripts/mockup-match.js` only under the mockup-match directory beside it.
```

In `agents/fankeel-render-reviewer.md`, before `## Return` (:140), add:

```md
## Mockup match

Beside the shots, for each pair the brief names from `.fankeel/mockup-match.json`, run
`node scripts/mockup-match.js --pair <name> --mockup .fankeel/build/render/mockup/render.html`
— the mockup's DOM from step 2, not its source file — with `--survey <the task's survey.md>`
for the Pane pair (the real report the user is looking at, never a generated page) or
`--page <render.json page>` for a station pair. Exit 1: each printed line,
`<block>: not in map`, `<block> row <n>: mockup pressable, real not` or
`<block>: mockup <a> rows, real <b>`, is a fix naming that block, quoted as printed;
for `not in map` the fix is a map entry, compared or in `skip`. Exit 2: a missing input, said on
the top line, and the disposition is `recapture`. A brief that names no pair while
the mockup has a block `.fankeel/mockup-match.json` maps is a missing input too.
A non-zero mockup-match exit is never `ship`.
```

In `agents/fankeel-render-reviewer.md`, in `## Return`, change "or any walk ended in a `stuck:` line; `ship` only when none is." to:

```md
or any walk ended in a `stuck:` line, or mockup-match exited 1; `ship` only when none is.
```

4. Run it and watch it pass.

```sh
node --test tests/mockup-match.test.js tests/render-clip.test.js tests/agents.test.js tests/skills.test.js
```

Expected: all pass.

5. Commit.

```sh
git add skills/fankeel-verify/SKILL.md agents/fankeel-render-reviewer.md tests/mockup-match.test.js
git commit -m "docs: verify and the render reviewer run mockup-match beside the shots (mockup-2)"
```

## Coverage

| promise | task |
|---|---|
| render-12: scripts/render.js shoot() takes a clip region; the render reviewer crops small text first. | Task 1 — `--clip` on the DevTools shot (`shoot()`'s `--screenshot=` flag has no clip; the TODO's own route, render-12.md:17, is the CDP path at :543), reviewer step 4 |
| scripts/mockup-match.js reads every `data-block` in a mockup html (a block the map does not name is a gap, exit 1) and, inside each, the pressable elements (`data-action`, `data-open`) in order. | Task 2 — `blockNames`, `blockOf`, `rowsIn`, `PRESS`; a block in neither the pair's `blocks` nor `skip` prints `<block>: not in map` and exits 1 (test `a mockup data-block the map does not name`) |
| It draws the real screen from real data: for the Pane, a survey.md through `parseSurvey` (hooks/pane-survey.ts) and the Pane's row builder (hooks/pane-status.ts), each row's `press` taken as pressable; for a station page, the live DOM through scripts/render.js. | Task 2 — `paneRows` (`parseSurvey` + exported `pickRows`/`todoRows`), `pageDom` (render.js `--ready`, Task 1) |
| A map in `.fankeel/mockup-match.json` (its own file, so render.js's config schema stays unchanged) names which real block each mockup `data-block` is (e.g. `picks` → the Pane's `survey` rows), so nothing is guessed. | Task 2 — `.fankeel/mockup-match.json` (Create), `blocks` compared and `skip` named-not-compared |
| It compares block by block and exits 1 with one line per gap — `<block> row <n>: mockup pressable, real not`, `<block>: mockup <a> rows, real <b>` — and 0 when every mockup pressable has a real one. | Task 2 — `compare`, `main` |
| skills/fankeel-verify/SKILL.md and the render reviewer's brief run it beside the shots; a non-zero exit is a fix, never `ship`. | Task 3 — exit 1 is a fix, exit 2 a recapture, both never `ship` |
| Proves it done: tests/mockup-match.test.js — the design-2 mockup against this task's real survey.md exits 1 naming the 25 rows before pane-35's fix and 0 after; a station gate page fixture with one row missing its link exits 1. | Task 2 — frozen copy of survey.md, before (25 lines) and line 1 in A's shape (0); gate-todos fixture |
| render-12.md 完成條件: `render.js --clip` 拍出指定區塊的圖，有一支測試；render-reviewer 的回報在點名區塊引用的是局部圖。 | Task 1 — tests/render-clip.test.js; reviewer step 4 cites `clip-<block>/render.png` |
| mockup-2.md 完成條件: 修 pane-35 前印出缺 press 的列並非零結束，修後零結束；station gate 頁同樣跑一次。 | Task 2 (tests); the run against the live f-gate-survey page with `--page` is verify's, Task 3 |
