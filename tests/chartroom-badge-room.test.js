'use strict';
// Render review 2026-11-08: the category glyph board-look draws in a node's
// top-right corner sat on the last characters of a centred label.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const look = require('../lib/board-look.js');
const { renderViews } = require('../lib/board.js');
const { wrapDoc } = require('../lib/diagram/wrap.js');
const { measure, lineWidth } = require('../lib/diagram/measure.js');

const geometry = () => import(pathToFileURL(path.join(__dirname, '..', 'lib', 'chartroom', 'geometry', 'measure.js')).href);
const fixture = (f) => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
// 8 from the edge + the 16 glyph + 4 of air, on both sides of a centred label.
const ROOM = 2 * 28;

test('a node with a corner glyph is sized around it; one without keeps its width', async () => {
    const { nodeSize } = await geometry();
    const label = 'a label long enough to pass the minimum';
    const plain = nodeSize({ label }, measure).w;
    assert.equal(plain, measure(label).w + 24);
    assert.equal(nodeSize({ label, glyph: true }, measure).w, measure(label).w + ROOM);
    assert.equal(nodeSize({ label, detail: 'v' }, measure).w, measure(label).w + 68, 'the wider › room still wins');
    assert.equal(nodeSize({ label, detail: 'v', glyph: true }, measure).w, measure(label).w + 68);
    assert.equal(nodeSize({ label, glyph: true, w: 200 }, measure).w, 200, 'a written width stays written');
});

test('prepare marks exactly the categorised nodes for that room', () => {
    const { doc } = look.prepare({ recs: {
        a: { kind: 'node', id: 'a', icon: 'fk:step' },
        b: { kind: 'node', id: 'b' },
        c: { kind: 'node', id: 'c', icon: 'other' },
    } });
    assert.equal(doc.recs.a.glyph, true);
    assert.equal(doc.recs.b.glyph, undefined);
    assert.equal(doc.recs.c.glyph, undefined);
});

test('a written width wraps inside the glyph room', () => {
    const label = 'one two three four five six';
    const out = wrapDoc({ recs: { a: { kind: 'node', id: 'a', w: 120, glyph: true, label } } });
    for (const line of out.recs.a.label.split('\n')) assert.ok(lineWidth(line) <= 120 - ROOM, line);
    const bare = wrapDoc({ recs: { a: { kind: 'node', id: 'a', w: 120, label } } });
    assert.ok(bare.recs.a.label.split('\n').some((l) => lineWidth(l) > 120 - ROOM), 'without a glyph the old limit stands');
});

test('a node with both a "›" badge and a glyph draws them apart, the label clear of each', async () => {
    const seen = [];
    for (const f of ['lanes-fork.board', 'design-flow.board']) {
        for (const v of (await renderViews(fixture(f))).views) {
            for (const m of v.svg.matchAll(/<g[^>]*data-badge="([^"]+)"[^>]*transform="translate\(([\d.-]+) ([\d.-]+)\)"/g)) {
                const [, id, bx, by] = m;
                const g = new RegExp('data-glyph-for="' + id + '"><g transform="translate\\(([\\d.-]+) ([\\d.-]+)\\)').exec(v.svg);
                if (!g) continue;
                seen.push(id);
                const [gx, gy] = [Number(g[1]), Number(g[2])];
                // nearest point of the 16 glyph box to the badge's 16-radius hit circle
                const dx = Number(bx) - Math.max(gx, Math.min(Number(bx), gx + 16));
                const dy = Number(by) - Math.max(gy, Math.min(Number(by), gy + 16));
                assert.ok(Math.hypot(dx, dy) >= 16, f + ' ' + id + ' glyph under its badge');
                const node = new RegExp('<g[^>]*data-id="' + id + '"[^>]*>[^]*?<rect[^>]*\\bx="([\\d.-]+)"[^>]*\\bwidth="([\\d.]+)"').exec(v.svg);
                assert.ok(node, id);
                const [x, w] = [Number(node[1]), Number(node[2])];
                const label = new RegExp('<g[^>]*data-id="' + id + '"[^>]*>[^]*?>([^<>]+)</t').exec(v.svg)[1];
                const textLeft = x + (w - lineWidth(label)) / 2;
                assert.ok(gx + 16 <= textLeft + 0.01 || gx >= textLeft + lineWidth(label) - 0.01, f + ' ' + id + ' glyph on its label');
            }
        }
    }
    assert.ok(seen.length >= 6, 'the overview nodes were checked: ' + seen.join());
});

test('every categorised label in the drawn boards clears its glyph', async () => {
    for (const f of ['lanes-fork.board', 'design-flow.board']) {
        for (const v of (await renderViews(fixture(f))).views) {
            const glyphs = [...v.svg.matchAll(/data-glyph-for="([^"]+)"/g)].map((m) => m[1]);
            for (const id of glyphs) {
                const g = new RegExp('<g[^>]*data-id="' + id + '"[^>]*>[^]*?</g>').exec(v.svg);
                assert.ok(g, id);
                if (/data-shape="diamond"/.test(g[0])) continue;
                const rect = /<rect[^>]*\bwidth="([\d.]+)"/.exec(g[0]);
                if (!rect) continue; // a diamond's glyph sits outside its slanted edge
                const w = Number(rect[1]);
                const lines = [...g[0].matchAll(/<text[^>]*>([^<]*)<\/text>|<tspan[^>]*>([^<]*)<\/tspan>/g)].map((m) => m[1] || m[2]).filter(Boolean);
                assert.ok(lines.length, id);
                for (const t of lines) {
                    const raw = t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
                    assert.ok(lineWidth(raw) <= w - ROOM + 0.01, f + ' ' + id + ': "' + raw + '" in ' + w);
                }
            }
        }
    }
});
