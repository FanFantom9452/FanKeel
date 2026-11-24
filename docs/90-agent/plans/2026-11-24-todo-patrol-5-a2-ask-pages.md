---
status: design-intent
task: task-20261124T130719
---

# TODO 全表盤點（第五輪）A2 ask-pages Implementation Plan

**Goal:** 判決旁進 git 的截圖在判決頁畫成 `<img>`、手機頁放行這類圖檔，`/fankeel-ask` 第 1 步照 `judge.images` 抽圖、逐張問、在 brief 寫文字描述；最後由使用者帶真的截圖跑三種 profile 值，關掉 ask-4。
**Architecture:** `lib/judgepage.js` 的 `inline()` 先切開 code span，只在 code 之外把「不含斜線、不帶 scheme」的 `![..](..)` 畫成 `<img>`，其餘照舊落到連結規則；`lib/gatepage.js` 的 `judged` 多放行 `-img-<數字>.(png|jpg|jpeg|webp|gif)`。skill 只消費 A1 的 `judge.js images` 輸出與 `record --git-images`、`images --record --git`（index `## 共用介面` 前兩列），不自己寫檔。Task 3 是 `user`：貼圖這件事只有人做得到。
**Tech Stack:** Node >=22.13（`package.json:8`）、CommonJS、`node:test` + `node:assert/strict`，不加依賴。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)
**Planned at:** bb829ffeb

## Global Constraints

- Node `>=22.13`（`package.json:8`）；不加新依賴、`hooks/` 下不加新檔（`CONTRIBUTING.md:41`）。
- `lib/` 是 `'use strict'` 的 CommonJS，四格縮排、單引號；新測試放 `tests/<name>.test.js`，暫存目錄一律用 `tests/tmp.js`（`const tmp = require('./tmp.js')`）。
- implementer 只跑自己的測試檔：`node --test tests/<file>.test.js`，不跑整套；parent 在 commit 一組前跑 `suite.js --fast`。
- 判決頁必須能從磁碟直接打開：`tests/judge-page.test.js:71` 斷言頁面沒有 `<script`、`<link`、`src="http`。不內嵌 data URI（判決 108:175、107:129）：judgements 的 html 是追蹤檔。
- `tests/judge-page.test.js:50-60` 斷言 `[ok](docs/x.md)` 畫成 `<a href="docs/x.md">ok</a>`、`javascript:` 不成連結；連結規則的行為一字不改。
- `tests/gatepage.test.js:45-51` 斷言 `.fankeel/build/m/notes.md`、`assets/app.js`、隱藏目錄、`node_modules` 等一律回 `null`；放寬只加 judgements 資料夾的圖檔這一條。
- `skills/fankeel-ask/SKILL.md` 現在 10727 bytes，`tests/skill-size.test.js:27` 的上限是 10800。A2 只改那個檔的 `:27`（`fankeel-ask` 那一行），而且排在 C 組之後；C 改同一檔的 `:20`、`:22`，行號不變。上限照檔頭註解的規則：同一個 commit 裡量實際大小、取整到下一個 100，理由接在那一行註解後面。`tests/agents.test.js:647-649` 斷言 skill 有 `effort: xhigh` 與 `ultrathink`，`tests/inflight-text.test.js:38-65` 斷言第 2 步的 inflight 句，`tests/fanout-text.test.js:22` 斷言 workflow 句：這三處的字不動，只插入新段落。
- `SKILL.md:44` 的 `**It never opens the gate.**` 不動（判決 108:152）。
- 新加進 skill 的中文題目與選項說明各寫在同一行，不折行：測試把空白壓成一格再比對，CJK 字串中間折行會多出一格空白。
- commit 訊息用 `feat:` / `fix:` / `docs:` 前綴；版本號不在 task 裡加，land 時統一跑 version.js。
- 關 TODO：在 `F:/ymlab/fankeel` 下跑 `node F:/ymlab/fankeel/scripts/todo.js done <id> --sha <sha>`；`docs/90-agent/todo/*.md` 只透過 `scripts/todo.js` 改。

## Risks

- skill 第 1 步加上去約 3.1 KB（plan 寫的段落量起來 3127 B），超過 `tests/skill-size.test.js:27` 的 10800 — Task 2 — 插入後用 `wc -c skills/fankeel-ask/SKILL.md` 量，取整到下一個 100（預計 10727 + 3127 = 13854 → 13900），在同一個 commit 把 `:27` 改成那個數；C 組先 land，A2 改之前先讀 `:27` 確認那一行還是 `'fankeel-ask': 10800`。
- A1 的 `judge.js images` 每張圖印兩行：`<絕對路徑>` 與 `url: <stationUrl>`（index `## 共用介面`）；判決 108:134 要的是題目上方印「每張圖的網址」 — Task 2 — skill 寫明印 `url:` 那一行、不印路徑，有一個斷言守住；路徑只寫進 brief 的 Paths to read。
- `inline()` 今天先換 code、再換連結，所以 code 裡的 `[x](y)` 也會變成連結；判決 108 自己的正文就有一段 code `` `![圖 k](<判決檔名>-img-<k>.<ext>)` ``，重畫時不能變成一張壞圖 — Task 1 — 圖片規則只套在 code span 之外，測試有一案守住；連結規則照舊套全字串，行為不變。
- A1 還沒落地時，`judge.js record` 不會寫 `## Images` — Task 1 — 測試自己寫一份帶 `## Images` 的判決 md，再跑既有的 `judge.js html <md>`，不依賴 A1。
- `lib/gatepage.js:58` 的 `type` 在 `.svg` 也是圖片型別，svg 可以帶 script — Task 1 — 放行條件用檔名 regex，副檔名只認 png、jpg、jpeg、webp、gif；svg 有一案斷言回 `null`。
- 第 0 步（transcript 寫入時序）測不過時，判決的退路是只寫文字描述、不問存放那一題（107:67、108:76） — Task 2、Task 3 — 第 0 步歸 A1；Task 2 寫字前先讀 A1 的 build 報告，第 0 步測不過，就只寫 brief 的文字描述那一段，不寫問題與 `--git-images`，並在報告寫明。
- ask-4:56-62 列了判決留下、build 前要先確認的四點：`judge.js` 複製 png 過不過得了受控階段的寫入檢查、`land.js` 會不會把判決旁的 png 加進去、`lib/seen.js:101` 與 `lib/taskcard.js:36` 遇到 judgements 裡的 png 會不會壞、docs 檢查與 todo-check 跳不跳過圖檔 — Task 1 — 第 1 步在 git 忽略的資料夾寫一份預檢，每一點在暫存 root 放一份判決 md 加一張 `-img-1.png` 跑一次；有一案不過就停，回報原文輸出，那個檔不歸 A2 改。

## Task 1: 進 git 的圖在判決頁與手機頁看得到

**Files:**
- Modify: `lib/judgepage.js` — `inline()`（`:38-45`）切開 code span，code 之外的 `IMG` 規則畫 `<img>`；連結規則抽成 `LINK` 與 `link()`；`CSS`（`:103-113`）加一行 `main img`
- Modify: `lib/gatepage.js` — `:56-58` 加 `JUDGED_IMG`，`judged` 放行判決旁的圖檔
- Read: `lib/askhuman.js` — `pageOf` 用到的 `parse`、`parseAnswered`，不改
- Read: `scripts/judge.js` — `html` verb（`:369-372`）重畫頁面的路徑，不改
- Read: `lib/guard.js` — `writesFiles`（`:445-455`），`hooks/guard.js:265` 的受控階段寫入檢查用它判斷指令，第 1 步的預檢
- Read: `scripts/land.js` — `:146-149` 與 `:179-182` 遇到未 commit 的檔就拒絕、整支沒有 `git add`，第 1 步的預檢
- Read: `lib/seen.js` — `:100-104` `judgementFiles` 只收 `.md`，`sightings`、`candidates` 由它讀，第 1 步的預檢
- Read: `lib/taskcard.js` — `:33-43` `judgementsOf` 只收 `.md`，經 `cardOf` 讀，第 1 步的預檢
- Read: `scripts/docs-check.js` — `scan`（`:435-520`）只讀 `.md`、`declaredSymbols` 只讀 `CODE_EXT`，第 1 步的預檢
- Read: `scripts/todo-check.js` — `:261` 用 `lib/tracked.js:146-149` 的 `SKIP_EXT` 跳過圖檔，第 1 步的預檢
- Read: `tests/judge-page.test.js` — `run()` 與 `seed()` 的寫法，照抄形狀
- Read: `tests/gatepage.test.js` — `project()` 的 fixture 寫法
- Test: `tests/judge-page-images.test.js`
- Test: `tests/gatepage-images.test.js`
- Test: `.fankeel/build/a2-preflight/preflight.test.js` — 第 1 步的預檢，git 忽略、不 commit

**Interfaces:**
- Consumes: 判決 md 的圖片清單（index `## 共用介面`，A1）：`## Images` 段，進 git 的一行 `![圖 k](<判決檔名>-img-<k>.<ext>) — <描述> — <session>:<行號>`，只存本機的一行 `[圖 k](<相對於判決資料夾的路徑>) — <描述> — <session>:<行號>`
- Produces: `mdToHtml(md)` 對不含斜線、不帶 scheme 的 `![alt](file)` 輸出 `<img src="file" alt="alt" loading="lazy">`；`pageFile(root, rel)` 對 judgements 資料夾裡 `-img-<n>` 結尾的 png、jpg、jpeg、webp、gif 回 `{ file, type }`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Check what the judgement left unverified (ask-4:56-62, 108:194-201) before any test is written. Write this file in the git-ignored build directory — it is a check, not a test the repo keeps — in `.fankeel/build/a2-preflight/preflight.test.js`, and run it from the repository root:

```js
'use strict';

// ask-4:56-62 (judgement 108:194-201): four points the judgement did not run.
// Each case puts a judgement md and a `-img-1.png` beside it in a fresh root
// that carries this repo's docs tree, so the judgements bucket has its real role.
// A case that fails is not A2's to fix: stop and report its exact output.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO = process.cwd();
const tmp = require(path.join(REPO, 'tests', 'tmp.js'));
const NAME = '2026-11-23-ramp';
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const MD = '---\njudged: 2026-11-23\nsession: s-1\nsources: github.com/a/b\n---\n\n# Which ramp?\n\n'
    + '## Question\n\nsee https://example.com/x\n\n## Images\n\n'
    + '- ![圖 1](' + NAME + '-img-1.png) — 錯誤訊息 — s-1:12\n'
    + '- [圖 2](../../../.fankeel/build/ask/1-ramp/1-ramp-img-2.png) — 只存這台電腦 — s-1:12\n\n'
    + '## Answer\n\npick: a\nwhy: x\n';

function seed(prefix) {
    const root = tmp(prefix);
    fs.mkdirSync(path.join(root, '.fankeel'));
    fs.copyFileSync(path.join(REPO, '.fankeel', 'docs.json'), path.join(root, '.fankeel', 'docs.json'));
    const dir = path.join(root, 'docs', '90-agent', 'judgements');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, NAME + '.md'), MD);
    fs.writeFileSync(path.join(dir, NAME + '-img-1.png'), PNG);
    return root;
}

test('1. the controlled-stage write check lets the judge.js image commands through', () => {
    const { writesFiles } = require(path.join(REPO, 'lib', 'guard.js'));
    const plugin = path.join(REPO, 'scripts', 'judge.js').replace(/\\/g, '/');
    for (const cmd of [
        'node ' + plugin + ' images --session s-1 --out .fankeel/build/ask/1-ramp',
        'node ' + plugin + ' record --session s-1 --brief .fankeel/build/ask/1-ramp.md --transcript t.jsonl --slug ramp --git-images 1,2',
        'node ' + plugin + ' images --record docs/90-agent/judgements/' + NAME + '.md --git 1',
    ]) assert.equal(writesFiles(cmd), false, cmd);
});

test('2. land.js stages nothing and refuses a worktree with an uncommitted file', () => {
    const src = fs.readFileSync(path.join(REPO, 'scripts', 'land.js'), 'utf8');
    assert.ok(!/\[\s*'add'/.test(src), 'land.js runs git add: read which paths it takes');
    assert.ok(src.includes("['status', '--porcelain']"), 'land.js no longer checks for uncommitted files');
    assert.ok(src.includes("'land.js: uncommitted in '"), 'land.js no longer refuses uncommitted files');
});

test('3. seen.js and taskcard.js read only the md beside the png', () => {
    const root = seed('fankeel-a2-pre-seen-');
    const seen = require(path.join(REPO, 'lib', 'seen.js'));
    const rels = seen.sightings(root).map((s) => s.rel).concat(seen.candidates(root).map((c) => c.rel));
    assert.ok(rels.length > 0, 'the fixture md was not read at all');
    for (const rel of rels) assert.ok(rel.endsWith('.md'), rel);
    const { cardOf } = require(path.join(REPO, 'lib', 'taskcard.js'));
    const card = cardOf(root, 's-1', { task: 'x', started: '2026-11-23T00:00:00Z' }, () => '');
    assert.deepEqual(card.judgements, [NAME + '.md']);
});

test('4. docs-check and todo-check skip the png', () => {
    const root = seed('fankeel-a2-pre-docs-');
    for (const args of [['init', '-q'], ['add', '-A']]) {
        const r = spawnSync('git', args, { cwd: root, encoding: 'utf8', windowsHide: true });
        assert.equal(r.status, 0, 'git ' + args.join(' ') + ': ' + r.stderr);
    }
    const { scan } = require(path.join(REPO, 'scripts', 'docs-check.js'));
    const result = scan(root, []);
    assert.ok(result, 'docs-check read nothing');
    assert.equal(result.markdown, 1);
    const named = result.findings.filter((f) => JSON.stringify(f).includes('-img-'));
    assert.deepEqual(named, [], JSON.stringify(named));
    const { SKIP_EXT } = require(path.join(REPO, 'lib', 'tracked.js'));
    for (const ext of ['.png', '.jpg', '.jpeg', '.webp', '.gif']) assert.ok(SKIP_EXT.has(ext), ext);
});
```

```
node --test .fankeel/build/a2-preflight/preflight.test.js
```

Expected: four pass. Case 4 also covers the local-only link (圖 2), whose file does not exist in the fixture: under this repo's docs tree the judgements bucket raises no `gone` for it (probed at plan time). A root with no docs tree does report it `gone` — that concerns A1's `## Images` line, not this check. If any case fails, stop before step 2: write nothing in `lib/`, and report the case name with the full `node --test` output. The file at fault belongs to its own group (A1 for `scripts/judge.js`; `lib/guard.js`, `scripts/land.js`, `lib/seen.js`, `lib/taskcard.js`, `scripts/docs-check.js`, `scripts/todo-check.js` are no group's in this index), not to A2. Leave the preflight file uncommitted; the build directory is git-ignored.

2. Write the failing tests for the page. In `tests/judge-page-images.test.js`:

```js
'use strict';

// ask-4 A10, A11, A13 (docs/90-agent/todo/ask-4.md; judgement 108:172-177):
// an image filed beside its judgement — a bare file name — is drawn as <img>;
// a path with a slash, a scheme or a data URI stays what it was; the page
// still opens from disk with nothing inlined.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const registry = require('../lib/registry.js');
const tmp = require('./tmp.js');
const { mdToHtml, pageOf } = require('../lib/judgepage.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'judge.js');
const NAME = '2026-11-23-ramp';
const IMAGES = '## Images\n\n'
    + '- ![圖 1](' + NAME + '-img-1.png) — 設定頁的錯誤訊息 — 31f404f6:277\n'
    + '- [圖 2](../../../.fankeel/build/ask/1-ramp/1-ramp-img-2.png) — 只存這台電腦 — 31f404f6:277\n';
const RECORD = '---\njudged: x\n---\n\n# Which ramp?\n\n## Question\n\nwhich?\n\n' + IMAGES + '\n## Answer\n\npick: a\nwhy: x\n';

test('a bare file name in ![..](..) is drawn as <img>, with no ! left over', () => {
    const html = mdToHtml('- ![圖 1](' + NAME + '-img-1.png) — 錯誤訊息\n');
    assert.ok(html.includes('<li><img src="' + NAME + '-img-1.png" alt="圖 1" loading="lazy"> — 錯誤訊息</li>'), html);
    assert.ok(!html.includes('!<'), html);
});

test('a path with a slash stays a link, and a local image is a plain link', () => {
    const html = mdToHtml('![圖 3](img/x-img-3.png) and [圖 2](../../../.fankeel/build/ask/1-ramp/1-ramp-img-2.png)\n');
    assert.ok(!html.includes('<img'), html);
    assert.ok(html.includes('<a href="img/x-img-3.png">圖 3</a>'), html);
    assert.ok(html.includes('<a href="../../../.fankeel/build/ask/1-ramp/1-ramp-img-2.png">圖 2</a>'), html);
});

test('no scheme and no data URI becomes an image or a link', () => {
    const html = mdToHtml('![a](data:image/png;base64,AAAA) ![b](javascript:alert(1)) ![c](https:x.png)\n');
    assert.ok(!html.includes('<img'), html);
    assert.ok(!/href="(data|javascript):/i.test(html), html);
    assert.ok(!html.includes('src="data:'), html);
});

test('an image inside a code span is left as code', () => {
    const html = mdToHtml('寫成 `![圖 k](<判決檔名>-img-<k>.<ext>)` 這樣\n');
    assert.ok(!html.includes('<img'), html);
    assert.ok(html.includes('<code>!'), html);
});

test('alt text and file name reach the tag escaped', () => {
    const html = mdToHtml('![a"<b>](x&y-img-1.png)\n');
    assert.ok(html.includes('<img src="x&amp;y-img-1.png" alt="a&quot;&lt;b&gt;" loading="lazy">'), html);
    assert.ok(!html.includes('<b>'), html);
});

test('pageOf draws the ## Images list and stays self-contained', async () => {
    const html = await pageOf(RECORD, {});
    assert.ok(html.includes('<img src="' + NAME + '-img-1.png" alt="圖 1"'), 'the tracked image is not drawn');
    assert.ok(html.includes('<a href="../../../.fankeel/build/ask/1-ramp/1-ramp-img-2.png">圖 2</a>'), 'the local image is not a link');
    assert.ok(!html.includes('data:image'), 'an image was inlined');
    assert.ok(!/<script|<link|src="http/i.test(html), 'the page reaches outside itself');
    assert.match(html, /main img\{max-width:100%/);
});

test('judge.js html redraws a filed record with its image', () => {
    const root = tmp('fankeel-judgepage-img-');
    registry.ensureLayout(root);
    const dir = path.join(root, 'docs', 'judgements');
    fs.mkdirSync(dir, { recursive: true });
    const md = path.join(dir, NAME + '.md');
    fs.writeFileSync(md, RECORD);
    fs.writeFileSync(path.join(dir, NAME + '-img-1.png'), 'png');
    execFileSync(process.execPath, [SCRIPT, 'html', md, '--root', root], { encoding: 'utf8' });
    const page = fs.readFileSync(md.replace(/\.md$/, '.html'), 'utf8');
    assert.ok(page.includes('<img src="' + NAME + '-img-1.png" alt="圖 1"'), page.slice(0, 400));
});
```

3. Write the failing tests for the phone route. In `tests/gatepage-images.test.js`:

```js
'use strict';

// ask-4 A12 (docs/90-agent/todo/ask-4.md; judgement 108:176): the phone page
// serves an image filed beside a judgement, `<name>-img-<n>.<png|jpg|jpeg|webp|gif>`,
// and nothing else new; the local copy is served by the .fankeel/build route,
// reached from the judgement page's relative link.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const gp = require('../lib/gatepage.js');
const tmp = require('./tmp.js');

const SERVED = [
    ['docs/90-agent/judgements/2026-11-23-x-img-1.png', 'image/png'],
    ['docs/90-agent/judgements/2026-11-23-x-2-img-2.jpg', 'image/jpeg'],
    ['docs/90-agent/judgements/2026-11-23-x-img-3.jpeg', 'image/jpeg'],
    ['docs/90-agent/judgements/2026-11-23-x-img-4.webp', 'image/webp'],
    ['docs/90-agent/judgements/2026-11-23-x-img-12.gif', 'image/gif'],
    ['docs/judgements/2026-11-23-y-img-1.PNG', 'image/png'],
    ['docs/90-agent/judgements/2026-11-23-x.html', 'text/html; charset=utf-8'],
    ['.fankeel/build/ask/1-ramp/1-ramp-img-2.png', 'image/png'],
];
const REFUSED = [
    'docs/90-agent/judgements/2026-11-23-x.png',
    'docs/90-agent/judgements/2026-11-23-x-img-1.svg',
    'docs/90-agent/judgements/2026-11-23-x-img-a.png',
    'docs/90-agent/judgements/sub/2026-11-23-x-img-1.png',
    'docs/90-agent/other/2026-11-23-x-img-1.png',
    '.hidden/judgements/2026-11-23-x-img-1.png',
    'node_modules/judgements/2026-11-23-x-img-1.png',
];

function project() {
    const root = tmp('fankeel-gatepage-img-');
    for (const rel of SERVED.map((s) => s[0]).concat(REFUSED)) {
        const f = path.join(root, rel);
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, 'img');
    }
    return root;
}

test('a judgement\'s own image is served with its type, beside the html that already was', () => {
    const root = project();
    for (const [rel, type] of SERVED) {
        const got = gp.pageFile(root, rel);
        assert.ok(got, rel);
        assert.equal(got.type, type, rel);
    }
});

test('no other image in or near judgements is served: no plain name, no svg, no sub-directory, nothing hidden', () => {
    const root = project();
    for (const rel of REFUSED) assert.equal(gp.pageFile(root, rel), null, rel);
});

test('the judgement page\'s relative link to the local copy lands on a file the build route serves', () => {
    const root = project();
    const rel = path.posix.join('docs/90-agent/judgements', '../../../.fankeel/build/ask/1-ramp/1-ramp-img-2.png');
    assert.equal(rel, '.fankeel/build/ask/1-ramp/1-ramp-img-2.png');
    const id = 'ffffffff-8888-4888-8888-888888888881';
    assert.deepEqual(gp.parseRoute(gp.pagePath(id, rel)), { id, rel });
    assert.equal(gp.pageFile(root, rel).type, 'image/png');
});
```

4. Run both and watch them fail:

```
node --test tests/judge-page-images.test.js tests/gatepage-images.test.js
```

Expected: the `<img` assertions fail (today `![圖 1](…)` draws `!<a href=…>`), the `main img` CSS assertion fails, and the judgements `.png`/`.jpg`/`.jpeg`/`.webp`/`.gif` rows return `null`. The refused list, the slash and scheme cases and the build-route case already pass.

5. Write the image rule. In `lib/judgepage.js`, replace lines 38-45 (the comment and `inline()`) with:

```js
// Escaped first, so every tag below is ours; a link keeps a relative path or
// an http(s) url and leaves any other scheme as text.
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const link = (all, t, href) => (SCHEME.test(href) && !/^https?:/i.test(href) ? all : '<a href="' + href + '">' + t + '</a>');
// ask-4 A11 (judgement 108:175): an image filed beside the record is a bare
// file name, no slash and no scheme, and is drawn; any other ![..](..) falls
// to the link rule. Never a data URI: the page is a tracked file, so an
// inlined image would be in git. Code spans are left alone, so a record that
// quotes the syntax in backticks does not draw a broken image.
const IMG = /!\[([^\]]*)\]\(([^)\s/\\]+)\)/g;
const image = (all, alt, src) => (SCHEME.test(src) ? all : '<img src="' + src + '" alt="' + alt + '" loading="lazy">');
function inline(s) {
    return esc(s)
        .split(/(`[^`]+`)/)
        .map((part, i) => (i % 2 ? '<code>' + part.slice(1, -1) + '</code>' : part.replace(IMG, image)))
        .join('')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(LINK, link);
}
```

6. In `lib/judgepage.js`, in the `CSS` array, after the line `'figure.board{margin:1em 0;overflow:auto}figure.board svg{max-width:100%;height:auto}',` add:

```js
    'main img{max-width:100%;height:auto;border:1px solid var(--line,#d8d6cf);border-radius:var(--r,10px)}',
```

7. Write the phone route. In `lib/gatepage.js`, replace lines 56-58 (the comment and `const judged = …`) with:

```js
    // A judgement's page (scripts/judge.js record) sits beside its record in a
    // directory named judgements, wherever the project's docs bucket puts it,
    // and so do the images record copied there (ask-4 A12, judgement 108:176):
    // `<name>-img-<n>.<png|jpg|jpeg|webp|gif>`, never an svg.
    const near = parts.length > 1 && parts[parts.length - 2] === 'judgements' && !hidden;
    const judged = near && (type === TYPES['.html'] || JUDGED_IMG.test(parts[parts.length - 1]));
```

Then in `lib/gatepage.js`, after the `ROUTE` constant (line 21), add:

```js
const JUDGED_IMG = /-img-\d+\.(?:png|jpe?g|webp|gif)$/i;
```

8. Run them and watch them pass, then the two suites they sit beside:

```
node --test tests/judge-page-images.test.js tests/gatepage-images.test.js tests/judge-page.test.js tests/gatepage.test.js tests/gatepage-records.test.js
```

Expected: every test passes.

9. Commit:

```
git add lib/judgepage.js lib/gatepage.js tests/judge-page-images.test.js tests/gatepage-images.test.js
git commit -m "feat: judgement pages draw the images filed beside them, phone serves them"
```

## Task 2: `/fankeel-ask` 第 1 步抽圖、逐張問、brief 寫描述

**Files:**
- Modify: `skills/fankeel-ask/SKILL.md` — `:52` 之後插入 **Pasted images.** 與 **Describing each image.** 兩段
- Modify: `tests/skill-size.test.js:27` — 只改 `fankeel-ask` 那一行的上限與註解；C 組之後
- Test: `tests/judge-page-images.test.js` — 在 Task 1 寫好的檔尾加 skill 的斷言

**Interfaces:**
- Consumes: `judge.js images` 的輸出（index `## 共用介面`，A1）：每張圖兩行，`<絕對路徑>` 接著 `url: <stationUrl 給這個檔的網址>`，最後一行 `images: ask|local|git`，沒圖時什麼都不印；`judge.js record --git-images <k,...>` 與 `judge.js images --record <md> --git <k,...>` 每張印一行 `tracked: <repo 相對路徑>`
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the text; transcription plus tests.

1. Check the starting point. Group C lands first and edits `tests/skill-size.test.js:20` and `:22`; line 27 must still read as below, and the skill must still be 10727 bytes:

```
wc -c skills/fankeel-ask/SKILL.md
```

In `tests/skill-size.test.js`, line 27 reads:

```js
    'fankeel-ask': 10800, // raised by the open-ended-question paragraph in step 1 (11-08 altitude); +station: line (11-09 patrol); + the sources: rule, seen.js find before fetching an account (11-14 todo-sweep：sources: 規則); + the workflow line (11-16 dispatch.workflow), then the upstream cold-read rule (11-24 handoff-upstream D)
```

If either differs, still go on: step 5 measures the real size and the cap is set from that.

2. Write the failing test. In `tests/judge-page-images.test.js`, at the end of the file, add:

```js
// ask-4 A3-A9, A14 (judgement 108 §二, 107:126-148): step 1 of the ask skill.
const SKILL = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-ask', 'SKILL.md'), 'utf8').replace(/\s+/g, ' ');

test('step 1 runs judge.js images after open and before the brief is dispatched', () => {
    const open = SKILL.indexOf('judge.js open --session <id>');
    const images = SKILL.indexOf('judge.js images --session <id> --out .fankeel/build/ask/<n>-<slug>');
    const dispatch = SKILL.indexOf('2. **Dispatch it once**');
    assert.ok(open >= 0 && images > open && dispatch > images, 'order: open ' + open + ', images ' + images + ', dispatch ' + dispatch);
    assert.ok(SKILL.includes('`images: ask|local|git`'));
    assert.ok(SKILL.includes('`local`: ask nothing'));
    assert.ok(SKILL.includes('`git`: ask nothing'));
    assert.ok(SKILL.includes('it prints nothing when there is none, and nothing is asked'));
});

test("above the questions ask prints each image's url: line, not its path (judgement 108:134)", () => {
    assert.ok(SKILL.includes('`url: <station url>`'));
    assert.ok(SKILL.includes("print each image's `url:` line, not its path, one line each, above the question"));
    assert.ok(!SKILL.includes("print each image's path"));
});

test('ask asks one single-choice question per image, in the judgement\'s words, four to a call', () => {
    for (const s of [
        'header `圖 k`',
        '`圖 k（<一句描述>）要不要跟答案紀錄一起存進 git？`',
        '`只存這台電腦 (Recommended)` — 圖留在這台電腦的 fankeel 暫存資料夾，不會被 push；別台電腦只看得到文字描述；之後還能補進 git',
        '`存進 git` — 圖複製到答案紀錄旁邊，一起 commit、一起 push；敏感字檢查讀不了圖，進了歷史很難拿掉',
        'at most four per call',
        'Never one multi-select question with an option per image',
        'one line each, above the question',
    ]) assert.ok(SKILL.includes(s), s);
});

test('the image questions stay apart from ask human:, and record or images --record takes the answer', () => {
    assert.ok(SKILL.includes('Nor fold them into `ask human:`'));
    assert.ok(SKILL.includes('a second brief does not ask again'));
    assert.ok(SKILL.includes('`--git-images <k,...>`'));
    assert.ok(SKILL.includes('judge.js images --record <judgement.md> --git <k,...>'));
    assert.ok(SKILL.includes('every `tracked:` path'));
    assert.ok(SKILL.includes('**It never opens the gate.**'), 'SKILL.md:44 changed');
});

test('away keeps every image local, notes later:, and does not ask again', () => {
    assert.ok(SKILL.includes('one image is answered `只存這台電腦 (Recommended)` by the hook; two or more are refused'));
    assert.ok(SKILL.includes('keep every image on this machine'));
    assert.ok(SKILL.includes('task.js note "later: 圖 k 要不要存進 git → 只存這台電腦 <path>"'));
    assert.ok(SKILL.includes('do not ask again'));
});

test('the brief describes each image, off its first line, copies no key, and lists the file for a reader', () => {
    for (const s of [
        'never on its first line',
        'the words on it that bear on the question, copied exactly',
        '畫面上有一組金鑰（未抄錄）',
        'the commit\'s sensitive-word check reads it; no check reads pixels',
        'under Paths to read',
        'another git-ignored directory',
        'only the description, with the session and the message line',
    ]) assert.ok(SKILL.includes(s), s);
});
```

3. Run it and watch it fail:

```
node --test tests/judge-page-images.test.js
```

Expected: the six new tests fail on their first `includes` (the url test on its first assertion); the seven from Task 1 pass.

4. Write the step. In `skills/fankeel-ask/SKILL.md`, after line 52 (`to read, what counts as an answer, and the answer's shape.`) and before line 53 (`Where the question turns on why something is the way it is, run`), insert:

```md

   **Pasted images.** Once `<n>-<slug>` is set, and before the brief, run
   `node <plugin>/scripts/judge.js images --session <id> --out .fankeel/build/ask/<n>-<slug>`.
   It prints two lines per image the user pasted — its path, then
   `url: <station url>` — skipping tool results and meta messages, then
   `images: ask|local|git`, the profile's `judge.images`; it prints nothing
   when there is none, and nothing is asked.
   `local`: ask nothing; every image stays on this machine. `git`: ask
   nothing; say the paths — `record` copies every image beside the judgement.
   `ask`: print each image's `url:` line, not its path, one line each, above
   the question, so the phone shows which image it is; then one
   `AskUserQuestion` with one single-choice question per image, at most
   four per call, a second call from the fifth:

   - header `圖 k`, question `圖 k（<一句描述>）要不要跟答案紀錄一起存進 git？`
   - `只存這台電腦 (Recommended)` — 圖留在這台電腦的 fankeel 暫存資料夾，不會被 push；別台電腦只看得到文字描述；之後還能補進 git
   - `存進 git` — 圖複製到答案紀錄旁邊，一起 commit、一起 push；敏感字檢查讀不了圖，進了歷史很難拿掉

   Never one multi-select question with an option per image: one image
   leaves a single option, five do not fit, and away a multi-select is not
   answered for you. Nor fold them into `ask human:` (3b): those are the
   judge's, asked verbatim after `record`; these come first, once per image —
   a second brief does not ask again. Pass the images answered `存進 git` to
   `record` as `--git-images <k,...>`; add every `tracked:` path it prints to
   the commit that carries the judgement. Away, one image is answered `只存這台電腦 (Recommended)` by the hook; two or more are refused. Either
   way the user is not there: keep every image on this machine, run
   `node <plugin>/scripts/task.js note "later: 圖 k 要不要存進 git → 只存這台電腦 <path>" --session <id>`
   per image, and do not ask again. One added to git later goes through
   `node <plugin>/scripts/judge.js images --record <judgement.md> --git <k,...>`,
   which prints `tracked:` lines the same way. Should a clean-up ever empty
   `.fankeel/build/ask/`, the images move to another git-ignored directory
   (2026-11-23-ask-image-retention.md, would flip if).

   **Describing each image.** The brief gives each image one paragraph
   opening `圖 k：<描述>` (record reads that line), never on its first line
   (`judge.js` titles the record from it): what the
   screen is, the words on it that bear on the question, copied exactly, and
   where the user points. A key or password on screen is not copied — write
   畫面上有一組金鑰（未抄錄）. The description sits in a tracked file and
   the commit's sensitive-word check reads it; no check reads pixels. List
   each image under Paths to read, so a reader opens it and the judge
   compares that reader's description with yours. Where no transcript holds
   the images, write only the description, with the session and the message line, and ask nothing.
```

Check by eye after inserting: the line beginning `the commit that carries the judgement. Away, one image is answered` holds `只存這台電腦 (Recommended)` whole, and each of the three bullet lines is one line.

5. Measure and raise the cap. Run:

```
wc -c skills/fankeel-ask/SKILL.md
```

Expected 13854 (10727 + 3127, the block above as written, LF). Round the measured number up to the next multiple of 100 — 13900 for 13854; if the measure differs, use its own round-up. In `tests/skill-size.test.js`, replace line 27 with (the number is that round-up):

```js
    'fankeel-ask': 13900, // raised by the open-ended-question paragraph in step 1 (11-08 altitude); +station: line (11-09 patrol); + the sources: rule, seen.js find before fetching an account (11-14 todo-sweep：sources: 規則); + the workflow line (11-16 dispatch.workflow), then the upstream cold-read rule (11-24 handoff-upstream D), then the pasted-images step and the image description rule in step 1 (11-24 todo-patrol-5 A2)
```

6. Run it and watch it pass, with the skill suites that read this file:

```
node --test tests/judge-page-images.test.js tests/agents.test.js tests/inflight-text.test.js tests/fanout-text.test.js tests/skill-size.test.js
```

Expected: every test passes, `every SKILL.md has its own byte cap` included.

7. Commit:

```
git add skills/fankeel-ask/SKILL.md tests/skill-size.test.js tests/judge-page-images.test.js
git commit -m "feat: ask step 1 extracts pasted images, asks per image, describes them in the brief"
```

## Task 3: 帶真的截圖跑三種 `judge.images`，關 ask-4

**Files:**
- Modify: `docs/90-agent/todo/ask-4.md` — 透過 `scripts/todo.js done` 關掉，不手改
- Read: `lib/profile.js` — A1 加的 `judge.images` 鍵
- Read: `scripts/judge.js` — A1 的 `images` verb 與 `record --git-images`

**Interfaces:**
- Consumes: Task 1 的 `<img>` 規則與手機頁放行；Task 2 的 skill 第 1 步；A1 的 `judge.js images` 與 `record --git-images` 輸出
- Produces: none

**Dispatch:** user — a pasted screenshot exists only when a person pastes it into the session, and the phone view needs your phone; no subagent can do either.

1. 在這個 session 設成 `ask`，貼一張真的截圖，打 `/fankeel-ask <一句問題>`：

```
node F:/ymlab/fankeel/scripts/task.js profile set judge.images ask
```

看到每張圖的 `url:` 網址印在題目上方（不是路徑），在手機上點得開、`圖 1` 那一題的兩個選項與說明照判決原文；選 `存進 git`，`record` 印出 `tracked:`，判決旁有 `<判決檔名>-img-1.<ext>`，判決 md 的 `## Images` 在 `## Question` 之後、`## Answer` 之前。

2. 在電腦上打開 `record` 印的 `html:`，看到那張圖；在手機上打開 `station:` 那一行的網址，也看到那張圖。只存本機的圖點連結打得開。

3. 改成 `local` 再跑一次（不問、`## Images` 只有一般連結），改成 `git` 再跑一次（不問、印出每張圖的追蹤路徑），最後改回 `ask`：

```
node F:/ymlab/fankeel/scripts/task.js profile set judge.images local
node F:/ymlab/fankeel/scripts/task.js profile set judge.images git
node F:/ymlab/fankeel/scripts/task.js profile set judge.images ask
```

4. 補存一張：對第 3 步 `local` 那份判決跑 `judge.js images --record <判決.md> --git 1`，看到 `tracked:` 一行、判決 md 的圖片行變成 `![圖 1](…)`、頁面重畫後看得到圖。

5. 三種值與補存都看到了，再關 ask-4（`<sha>` 是 A1、A2 最後一個 commit）：

```
node F:/ymlab/fankeel/scripts/todo.js done ask-4 --sha <sha>
```

哪一步沒看到，就照實記下看到了什麼，ask-4 不關。

## ask-4 驗收對照

| 驗收 | 誰做 | 證據 |
|---|---|---|
| A1 抽圖 | A1 | `tests/judge-images.test.js`；`.fankeel/build/ask/` 被清時的翻案條件寫進 skill：Task 2 |
| A2 設定鍵 | A1 | `tests/profile-judge-images.test.js` |
| A3 印 `images: <值>`、三種值的分支 | A1 印；Task 2 照它分支 | Task 2 第 1 個 skill 測試；Task 3 第 1、3 步 |
| A4 問的時間點 | Task 2 | 第 1 個 skill 測試的 open < images < dispatch |
| A5 問法 | Task 2 | 第 2 個 skill 測試；題目上方印 `url:`：`above the questions ask prints each image's url: line` |
| A6 不併進 `ask human:` | Task 2 | 第 3 個 skill 測試 |
| A7 離開模式 | Task 2 | 第 4 個 skill 測試 |
| A8 `images --record --git` | A1 實作；Task 2 寫入口 | 第 3 個 skill 測試；Task 3 第 4 步 |
| A9 `record --git-images` | A1 實作；Task 2 寫怎麼傳 | 第 3 個 skill 測試；Task 3 第 1 步 |
| A10 判決 md 的圖片清單 | A1 寫；Task 1 畫 | `pageOf draws the ## Images list` |
| A11 judgepage `<img>` | Task 1 | `tests/judge-page-images.test.js` 前五案 |
| A12 手機頁 | Task 1 | `tests/gatepage-images.test.js` |
| A13 不進 git 的圖 | A1 寫；Task 1 畫成連結 | `a path with a slash stays a link` |
| A14 文字描述規則 | Task 2 | 第 5 個 skill 測試 |

## Coverage

| promise | task |
|---|---|
| 第 0 步（build 第一件事）：先實測使用者訊息在 controller 跑第一個指令時，是否已經寫進 transcript。 | A1 group（2026-11-24-todo-patrol-5-a1-ask-images.md）；測不過時的退路寫進 skill：Task 2 |
| `lib/profile.js:43` 的 `judge.model` 旁邊加 `judge.images` 鍵，值是 `ask`、`local`、`git`，預設 `ask` | A1 group |
| `scripts/judge.js` 加 `images` verb，有兩種用法 | A1 group；skill 怎麼用兩種用法：Task 2 |
| 抽圖的程式放在新的 `lib/askimages.js`；transcript 用 `lib/detail.js:842` 的 `transcriptOf` 讀。 | A1 group |
| `record --git-images <k,...>`：沒給這個旗標時一張都不進 git；profile 是 `git` 時 `record` 自己全部複製，是 `local` 時一張都不複製。檔名照 `freePath` 取，存成判決檔旁邊平鋪的 `<判決檔名>-img-<k>.<ext>`，並印出追蹤路徑，讓這些圖和判決一起 commit。
 | A1 group；skill 傳旗標：Task 2 |
| 判決 md 的圖片清單：放在 `## Question` 之後、`## Answer` 之前，不放在 brief 第一行 | A1 group 寫；頁面畫圖與連結：Task 1 |
| `lib/judgepage.js` 的 `inline()`：只有檔名、不含斜線的 `![..](..)` 畫成 `<img>`。`lib/gatepage.js:58` 的 `judged` 放行 `-img-<數字>.(png\|jpg\|jpeg\|webp\|gif)`。 | Task 1 |
| `skills/fankeel-ask/SKILL.md` 第 1 步：照 profile 決定問不問 | Task 2 |
| 一次呼叫最多四題，超過四張再呼叫一次；題目上方先印每張圖的網址，一行一個。 | Task 2（印 `judge.js images` 給的 `url:` 行）；上限放寬：Task 2 第 5 步 |
| brief 的寫法：每張圖寫一段文字描述，包含畫面是什麼、和問題有關的字照抄、使用者指的是哪裡；Paths to read 列出圖檔，讓 reader 打開來比對。畫面上的金鑰和密碼不抄錄，只寫「畫面上有一組金鑰（未抄錄）」。描述寫在會被追蹤的檔案裡，照常會被 commit 的敏感字檢查掃到。
 | Task 2 |
| `.fankeel/build/ask/` 如果日後被清理流程清掉，圖要改存到另一個 git 忽略的資料夾；這是判決寫明的翻案條件，build 要記在 skill 裡。
 | Task 2 |
| 驗收：新的 `tests/judge-images.test.js` 用一份 fixture transcript | A1 group 寫那個測試；逐條對照 ask-4 A1 到 A14：上表與 Task 1、Task 2 的測試；三種 profile 值與 `--record --git` 各一案：Task 3 |
