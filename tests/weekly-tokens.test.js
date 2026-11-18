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
    // #10151d is also HEAT.dark's heat-3/4 ink, so only the --ground declaration is checked.
    assert.doesNotMatch(css, /--ground:(?:#f2f4f3|#10151d)/, 'no keel ground left');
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
