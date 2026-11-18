---
status: design-intent
last_verified: 2026-11-18
---

# TODO 全表盤點（第三輪）— J 組：週報改讀 React station 的 token Implementation Plan

**Goal:** 週報 HTML 的核心配色、圓角與字型改取 React station（`station-ui/src/index.css` 的 `:root` 與 `.dark`），`assets/weekly/report.css` 只留 `--aud-*` 與版面。
**Architecture:** `lib/weekly-render.js` 的 `tokens()` 不帶參數時，把 station-ui 的 shadcn token 對到 report.css 一直在讀的舊名字（`--ground`、`--ink`、`--keel`…），值是字面值；這組值以 `STATION_UI` 存在 lib 裡，因為 release clone 不帶 `station-ui/`（`.fankeel/map.md:88`），新測試解析 `index.css` 並在兩者分岔時失敗。`tokens(stationCss)` 帶參數時照舊讀退役的 keel 表，`lib/judgepage.js:11` 的審判頁還在用它（design「Review fixes」第三條）。`render()` 改呼叫 `tokens()`，不再看 `o.stationCss`。
**Tech Stack:** Node.js `>=22.13`（`package.json` engines），`node:test`，沒有任何依賴套件。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`，也沒有 `AGENTS.md`；慣例寫在 `CONTRIBUTING.md:8-10`。`node F:/ymlab/fankeel/scripts/map.js` 在 HEAD d33c7abd4 產生 `.fankeel/map.md`（2906 markdown files，11 planned）。
- `lib/*.js` 是純函式，直接測；`lib/` 不往 `scripts/` 或 `hooks/` 伸手（`CONTRIBUTING.md:20`）。執行期不讀 `station-ui/` 底下任何檔：release clone 不帶這個目錄（`.fankeel/map.md:88`）。
- 不加依賴：`package.json` 沒有 `dependencies`／`devDependencies`，engines `node >=22.13`。
- 全套測試指令：`node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`（`package.json:11`）。implementer 只跑自己的測試檔：`node --test tests/weekly-tokens.test.js tests/weekly-render.test.js`。
- 每個 export 的名字都要有人 import；新測試檔要先 `git add`，`tests/source.test.js` 才看得到（`CONTRIBUTING.md:24`）。新測試檔用 4 個空白縮排、`'use strict';` 開頭（與 `tests/weekly-render.test.js` 相同）。
- 週報是一個自足檔案：不得有 `src=`、`href=`（`tests/weekly-render.test.js:56`）；report.css 不得定義 `--heat-0:`（`tests/weekly-render.test.js:132`）；`.proj-chip` 規則不得 `white-space: nowrap` 且要有 `min-width: 0`，`.page` 要 `grid-template-columns: minmax(0, 1fr)`（`tests/weekly-render.test.js:135-139`）。
- `assets/station/station.css` 不刪不改：`scripts/judge.js:172` 與 `lib/judgepage.js:281` 照舊讀它（design「Review fixes」第三條）；`tokens(stationCss)` 帶參數的輸出逐字不變（`tests/weekly-render.test.js:64-69`、`tests/judge-page.test.js:64`）。
- commit 標題 `type: what changed, under 60 characters`（`tests/skills.test.js:915`）；升版不在任何一組，land 時在 main 合併後做。

## Risks

- `tests/weekly-render.test.js:71` 斷言 `render()` 的輸出含 `tokens(stationCss)`，render 改呼叫 `tokens()` 後這一行必紅 — Task 1 — 第 5 步把 :71 改成 `assert.ok(html.includes(wr.tokens()));`，:64-69 不動（它們測審判頁還在用的 keel 路徑）。
- K 組同時改 `station-ui/src/index.css`（K owns 它，build order 與 J 同批）— Task 1 — 第 4 步的快照測試（`uiTokens(index.css)` 對 `STATION_UI`）若紅，照它印出的現值改 `STATION_UI`；K 在 J 之後才落地時，同一個測試在 K 的套件跑出分岔（notes 第 3 條）。
- 週報當檔案寄出時，舊郵件客戶端不認 `oklch()`／`color-mix()` — Task 1 — 不處理：主要讀的地方是 station 與瀏覽器，React station 本身就是 oklch；寄送端的退化不在 §3 的範圍。
- `--muted` 在 shadcn 是底色、在 report.css 是次要文字色 — Task 1 — 輸出只寫舊名字、值用字面值（不寫 `var(--muted-foreground)`），所以同名不會互蓋；測試釘 `--muted:oklch(0.556 0 0)`。

## Task 1: 週報 token 改取 React station，report.css 只留 --aud-* 與版面

**Files:**
- Modify: `lib/weekly-render.js` — 檔頭註解；:116-152 的 tokens 段換成 `STATION_UI`、`uiTokens`、`aliases`、`frame`、`keelTokens`、`tokens`；:542 改 `tokens()`；:573 exports 加 `uiTokens`、`STATION_UI`
- Modify: `assets/weekly/report.css` — :1-3 檔頭註解；:6-13 `body` 拿掉點紙背景
- Read: `station-ui/src/index.css` — :7-51 `@theme inline` 的 `--font-sans`，:53-90 `:root`，:92-128 `.dark`（K 組 owns，只讀）
- Read: `lib/board-look.js` — :39 `HEAT` 的 light／dark 熱度色階（`heatVars` 照舊用它）
- Read: `lib/judgepage.js` — :11 import `tokens`、:281 `tokens(o.stationCss)`，帶參數的路徑要原樣保留
- Read: `assets/station/station.css` — :1325-1366 keel 色票，舊路徑的測試用它
- Read: `scripts/weekly.js` — :255-262 照舊傳 `stationCss`，render 之後不看它
- Test: `tests/weekly-tokens.test.js`
- Test: `tests/weekly-render.test.js` — :71 改斷言 `tokens()`；:64-69 照舊測 keel 路徑

**Interfaces:**
- Consumes: `HEAT`（`lib/board-look.js`，`{ light, dark }` 各五階 `{ fill, stroke, ink }`）
- Produces: `tokens(stationCss?: string) → string` — 不帶參數時四條規則（light `:root`、`prefers-color-scheme: dark`、`:root[data-theme="dark"]`、`@media print`），變數名與先前相同（`--ground --panel --inset --ink --ink2 --muted --faint --rule --rule2 --wash --dot --keel --lift --pass-ink --pass-tint --signal-ink --signal-tint --fail-ink --fail-tint --r --r-sm --r-pill --f-ui --f-mono` 加 `--heat-<n>`、`--heat-<n>-line`、`--heat-<n>-ink`），值取 `STATION_UI`；帶參數時照舊讀 keel 表。`uiTokens(css: string) → { light: Record<string, string>, dark: Record<string, string>, font: string }`；`STATION_UI` 同形狀。這就是索引 `## 共用介面`「週報 token」那一列（Q 組用）。

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

**Flows:** F8

1. Write the failing test. 新檔 `tests/weekly-tokens.test.js`：

```js
'use strict';
// design §3 (task-20261118T051205): the weekly report takes its core tokens
// from the React station (station-ui/src/index.css :root and .dark) under the
// names report.css reads, and report.css keeps only the --aud-* colours.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const wr = require('../lib/weekly-render.js');

const ROOT = path.join(__dirname, '..');
const UI_CSS = path.join(ROOT, 'station-ui', 'src', 'index.css');
const keelCss = fs.readFileSync(path.join(ROOT, 'assets', 'station', 'station.css'), 'utf8');
const reportCss = fs.readFileSync(path.join(ROOT, 'assets', 'weekly', 'report.css'), 'utf8');

test('STATION_UI is what station-ui/src/index.css says today', { skip: !fs.existsSync(UI_CSS) && 'release clone: no station-ui/' }, () => {
    assert.deepEqual(wr.uiTokens(fs.readFileSync(UI_CSS, 'utf8')), wr.STATION_UI);
});

test('uiTokens resolves a var() and falls back to :root for a name .dark leaves out', () => {
    const css = ':root {\n    --foreground: red;\n    --radius: 1rem;\n    --sd-muted-ink: blue;\n}\n\n.dark {\n    --foreground: white;\n    --sd-muted-ink: var(--foreground);\n}\n\n@theme inline {\n    --font-sans: Foo, sans-serif;\n}\n';
    const t = wr.uiTokens(css);
    assert.deepEqual(t.light, { foreground: 'red', radius: '1rem', 'sd-muted-ink': 'blue' });
    assert.deepEqual(t.dark, { foreground: 'white', radius: '1rem', 'sd-muted-ink': 'white' });
    assert.equal(t.font, 'Foo, sans-serif');
});

test('tokens() carries the React station values under the report names, light, dark and print', () => {
    const css = wr.tokens();
    const [light, media, dark, print] = css.split('\n');
    assert.match(light, /^:root\{color-scheme:light;--ground:oklch\(1 0 0\);/);
    for (const want of [
        ';--ink:oklch(0.145 0 0);',
        ';--muted:oklch(0.556 0 0);',
        ';--ink2:oklch(0.46 0 0);',
        ';--keel:oklch(0.205 0 0);',
        ';--pass-ink:oklch(0.5 0.13 155);',
        ';--fail-tint:color-mix(in oklch, oklch(0.577 0.245 27.325) 12%, transparent);',
        ';--r-sm:calc(0.625rem * 0.6);',
        ';--f-ui:ui-sans-serif, system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif;',
    ]) assert.ok(light.includes(want), want);
    assert.match(light, /--heat-4:#1c3a8c;--heat-4-line:#152c6b;--heat-4-ink:#fbfcfc/);
    assert.match(media, /^@media \(prefers-color-scheme: dark\)\{:root:not\(\[data-theme="light"\]\)\{color-scheme:dark;--ground:oklch\(0\.145 0 0\);/);
    assert.ok(dark.startsWith(':root[data-theme="dark"]{color-scheme:dark;'));
    assert.ok(dark.includes(';--panel:oklch(0.205 0 0);'));
    assert.ok(dark.includes(';--ink2:oklch(0.708 0 0);'), '.dark says --sd-muted-ink: var(--muted-foreground)');
    assert.ok(dark.includes(';--rule:oklch(1 0 0 / 10%);'));
    assert.match(print, /^@media print\{.*;--ground:oklch\(1 0 0\)\}\}$/);
    assert.doesNotMatch(css, /#f2f4f3|#10151d/, 'no keel ground left');
});

test('every token report.css reads is defined in the light and the dark rule', () => {
    const used = new Set([...reportCss.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1])
        .filter((n) => !/^--(aud|heat)-/.test(n) && n !== '--days' && n !== '--w'));
    assert.ok(used.size > 15, [...used].join(' '));
    const lines = wr.tokens().split('\n');
    for (const n of used) {
        assert.match(lines[0], new RegExp('[{;]' + n + ':'), n + ' light');
        assert.match(lines[2], new RegExp('[{;]' + n + ':'), n + ' dark');
    }
});

test('tokens(stationCss) still reads the keel sheet: the judge page passes it until it moves', () => {
    assert.match(wr.tokens(keelCss), /^:root\{color-scheme:light;[^}]*--ground:#f2f4f3/);
});

test('render inlines tokens() whatever stationCss it is handed', async () => {
    const data = { since: '2026-01-01', until: '2026-01-01', days: ['2026-01-01'], previous: null, repos: [] };
    const html = await wr.render(data, {}, { stationCss: keelCss, reportCss, generated: '2026-01-01' });
    assert.ok(html.includes(wr.tokens()));
    assert.doesNotMatch(html, /#f2f4f3/);
});

test('report.css keeps only the --aud-* colours; the rest is layout', () => {
    const rest = reportCss.replace(/--aud-[a-z-]+:\s*[^;]+;/g, '');
    assert.doesNotMatch(rest, /#[0-9a-f]{3,8}\b|rgba?\(|oklch\(/i);
    assert.doesNotMatch(reportCss, /radial-gradient|var\(--dot\)/, 'no dot paper: the React station has none');
    const own = [...reportCss.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)].map((m) => m[1]);
    assert.ok(own.length > 0 && own.every((n) => n.startsWith('--aud-')), own.join(' '));
});
```

2. Run it and watch it fail: `node --test tests/weekly-tokens.test.js` — `wr.uiTokens is not a function`，`tokens()` 的值還是空的 keel 解析。

3. Write the minimal implementation. In `lib/weekly-render.js`, 把檔頭 :1-8 的註解換成：

```js
'use strict';
// The weekly report as one self-contained page (docs/90-agent/plans/
// 2026-10-27-weekly-skill-design.md, 頁面區塊): the React station's tokens
// (tokens(), design §3 of task-20261118T051205) and assets/weekly/report.css
// inline, every project's architecture drawn by lib/board.js, and the blocks
// of the approved mockup (.fankeel/build/2026-10-27-weekly-skill/mockup.html).
// No src=, no href=, no external font: the file is mailed as it is. `guard`
// runs before any of it — scripts/weekly.js refuses to write a page that
// carries an internal word.
```

In `lib/weekly-render.js`, 把 :116-152（`// ---- tokens: the station's own values` 到 `tokens()` 結束的 `}`）整段換成：

```js
// ---- tokens: the React station's values under the names report.css reads
// (design §3). STATION_UI is station-ui/src/index.css's :root and .dark with
// every var() resolved; the release clone leaves station-ui/ out
// (.fankeel/map.md), so the values ship here, and tests/weekly-tokens.test.js
// parses index.css and fails the day the two part. tokens(stationCss) still
// reads the retired keel sheet: lib/judgepage.js passes it until the judge
// page moves.

const UI_NAMES = ['background', 'card', 'foreground', 'muted', 'muted-foreground', 'primary', 'destructive', 'border', 'input', 'ring', 'radius', 'sd-ok', 'sd-warn', 'sd-muted-ink'];
const STATION_UI = {
    light: {
        background: 'oklch(1 0 0)', card: 'oklch(1 0 0)', foreground: 'oklch(0.145 0 0)',
        muted: 'oklch(0.97 0 0)', 'muted-foreground': 'oklch(0.556 0 0)', primary: 'oklch(0.205 0 0)',
        destructive: 'oklch(0.577 0.245 27.325)', border: 'oklch(0.922 0 0)', input: 'oklch(0.922 0 0)',
        ring: 'oklch(0.708 0 0)', radius: '0.625rem',
        'sd-ok': 'oklch(0.5 0.13 155)', 'sd-warn': 'oklch(0.52 0.12 70)', 'sd-muted-ink': 'oklch(0.46 0 0)',
    },
    dark: {
        background: 'oklch(0.145 0 0)', card: 'oklch(0.205 0 0)', foreground: 'oklch(0.985 0 0)',
        muted: 'oklch(0.269 0 0)', 'muted-foreground': 'oklch(0.708 0 0)', primary: 'oklch(0.922 0 0)',
        destructive: 'oklch(0.704 0.191 22.216)', border: 'oklch(1 0 0 / 10%)', input: 'oklch(1 0 0 / 15%)',
        ring: 'oklch(0.556 0 0)', radius: '0.625rem',
        'sd-ok': 'oklch(0.74 0.09 155)', 'sd-warn': 'oklch(0.8 0.1 80)', 'sd-muted-ink': 'oklch(0.708 0 0)',
    },
    font: 'ui-sans-serif, system-ui, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif',
};
// index.css sets no --font-mono: Tailwind's default stack, what var(--font-mono) falls to there.
const MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';

function blocks(css, selector) {
    const re = new RegExp('(?:^|[\\n}])\\s*' + reEsc(selector) + '\\s*\\{([^}]*)\\}', 'g');
    const out = [];
    let m;
    while ((m = re.exec(css))) out.push(m[1]);
    return out.join(';');
}

function decls(text) {
    const map = new Map();
    for (const part of text.split(';')) {
        const i = part.indexOf(':');
        if (i < 0) continue;
        const k = part.slice(0, i).trim();
        if (k.startsWith('--')) map.set(k, part.slice(i + 1).trim());
    }
    return map;
}

// index.css's :root and .dark, the UI_NAMES only, each var() resolved and a
// name .dark leaves out taken from :root; the font from @theme inline.
function uiTokens(css) {
    const text = String(css || '');
    const light = decls(blocks(text, ':root'));
    const pick = (map) => {
        const out = {};
        for (const n of UI_NAMES) {
            let v = map.get('--' + n) || light.get('--' + n);
            const ref = v && /^var\((--[a-z0-9-]+)\)$/.exec(v);
            if (ref) v = map.get(ref[1]) || light.get(ref[1]);
            if (v) out[n] = v;
        }
        return out;
    };
    return { light: pick(light), dark: pick(decls(blocks(text, '.dark'))), font: decls(blocks(text, '@theme inline')).get('--font-sans') || '' };
}

// The report's names, literal values: shadcn's --muted is a fill where the
// report's --muted is secondary ink, so nothing here may point at a shadcn name.
function aliases(t, font) {
    const mix = (v, pct) => `color-mix(in oklch, ${v} ${pct}%, transparent)`;
    return new Map([
        ['--ground', t.background], ['--panel', t.card], ['--inset', t.muted],
        ['--ink', t.foreground], ['--ink2', t['sd-muted-ink']], ['--muted', t['muted-foreground']], ['--faint', t.ring],
        ['--rule', t.border], ['--rule2', t.input], ['--wash', mix(t.foreground, 4.5)], ['--dot', 'transparent'],
        ['--keel', t.primary], ['--lift', '0 0 0 1px ' + t.border],
        ['--pass-ink', t['sd-ok']], ['--pass-tint', mix(t['sd-ok'], 12)],
        ['--signal-ink', t['sd-warn']], ['--signal-tint', mix(t['sd-warn'], 14)],
        ['--fail-ink', t.destructive], ['--fail-tint', mix(t.destructive, 12)],
        ['--r', t.radius], ['--r-sm', `calc(${t.radius} * 0.6)`], ['--r-pill', '999px'],
        ['--f-ui', font], ['--f-mono', MONO],
    ]);
}

const joinDecls = (map) => [...map].map(([k, v]) => k + ':' + v).join(';');
const heatVars = (ramp) => ramp.map((h, n) => `--heat-${n}:${h.fill};--heat-${n}-line:${h.stroke};--heat-${n}-ink:${h.ink}`).join(';');

function frame(light, dark) {
    const lightAll = joinDecls(light) + ';' + heatVars(HEAT.light);
    const darkAll = joinDecls(dark) + ';' + heatVars(HEAT.dark);
    return [
        ':root{color-scheme:light;' + lightAll + '}',
        '@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){color-scheme:dark;' + darkAll + '}}',
        ':root[data-theme="dark"]{color-scheme:dark;' + darkAll + '}',
        '@media print{:root,:root[data-theme="dark"],:root:not([data-theme="light"]){color-scheme:light;' + lightAll + ';--ground:' + (light.get('--panel') || '#ffffff') + '}}',
    ].join('\n');
}

function keelTokens(css) {
    const light = decls(blocks(css, ':root') + ';' + blocks(css, ':root[data-style=keel]'));
    const dark = decls(blocks(css, ':root[data-theme=dark]') + ';' + blocks(css, ':root[data-style=keel][data-theme=dark]'));
    return frame(light, dark);
}

function tokens(stationCss) {
    if (stationCss != null) return keelTokens(String(stationCss));
    return frame(aliases(STATION_UI.light, STATION_UI.font), aliases(STATION_UI.dark, STATION_UI.font));
}
```

In `lib/weekly-render.js`, `render()` 的 `<style>` 裡 :542 那一行 `${tokens(o.stationCss)}` 換成：

```js
${tokens()}
```

In `lib/weekly-render.js`, :573 的 `module.exports` 換成：

```js
module.exports = { BUILTIN_WORDS, DEFAULT_FACETS, STATION_UI, guard, guardData, shapeHits, tokens, uiTokens, render, questionsSection, modelLabel, costSection, archiveOf };
```

In `assets/weekly/report.css`, 把 :1-3 的檔頭註解換成：

```css
/* The weekly report (lib/weekly-render.js inlines this after tokens()).
   Lifted from the approved mockup, .fankeel/build/2026-10-27-weekly-skill/mockup.html;
   every colour, radius and font is a token from the React station (tokens(), design §3
   of task-20261118T051205) — this sheet sets only the --aud-* colours and the layout. */
```

In `assets/weekly/report.css`, 把 :6-13 的 `body` 規則（連同上面那行 dot paper 註解）換成：

```css
/* the station's ground: plain, as the React station draws it */
body {
  background: var(--ground);
  color: var(--ink);
  font: 400 16px/1.6 var(--f-ui);
  -webkit-font-smoothing: antialiased;
  -webkit-text-size-adjust: 100%;
}
```

4. Run it and watch it pass: `node --test tests/weekly-tokens.test.js`。若只剩 `STATION_UI is what station-ui/src/index.css says today` 紅，是 K 組已改過 index.css 的值：照 deepEqual 印出的 actual 改 `STATION_UI` 的值與第 1 步測試裡寫死的對應字面值，再跑一次。

5. In `tests/weekly-render.test.js`, :71 的 `assert.ok(html.includes(css));`（`css` 是 :64 的 `wr.tokens(stationCss)`，render 已不再用它）換成：

```js
    assert.ok(html.includes(wr.tokens()));
```

:64-69 不動。然後跑相鄰的週報與審判頁測試：

```
node --test tests/weekly-render.test.js tests/weekly-facets.test.js tests/weekly-cost.test.js tests/weekly-questions.test.js tests/station-weekly-reply.test.js tests/judge-page.test.js
```

全部要綠；任何紅都是這次的錯。

6. Commit：

```
git add tests/weekly-tokens.test.js tests/weekly-render.test.js lib/weekly-render.js assets/weekly/report.css
git commit -m "feat: weekly report reads the React station tokens"
```

## Coverage

| promise | task |
|---|---|
| 報告 HTML 的核心 token 改從 React station 的 token 取（現在 `lib/weekly-render.js:140` `tokens()` 抄的是已退役的 `assets/station/station.css:7`）。 | Task 1 |
| `assets/weekly/report.css` 只留報告專屬的 `--aud-*` 與版面。 | Task 1 |
