'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);
const NOW = Date.parse('2026-10-14T06:00:00.000Z');
const M = 60000;
const entry = {
    task: 'Pane 視覺化改版', next: 'task 5 的 agent 回來後跑 pane 測試', stage: 'build', active: true,
    route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
    clock: { survey: [NOW - 118 * M, NOW - 107 * M], design: [NOW - 106 * M, NOW - 69 * M], plan: [NOW - 68 * M, NOW - 48 * M], build: [NOW - 47 * M, null] },
    moves: [['survey', NOW - 118 * M], ['design', NOW - 106 * M], ['plan', NOW - 68 * M], ['build', NOW - 47 * M]],
    waited: { design: 6 * M, plan: 2 * M, build: 4 * M },
    claims: ['hooks/pane.ts', 'hooks/pane-status.ts'],
    inflight: { stage: 'build', at: NOW - 12 * M, group: 2 },
    notes: ['終端維持文字'],
    updated: new Date(NOW - M).toISOString(),
};
const others = [
    { id: 'b41e07d2-0000-4000-8000-000000000001', entry: { task: 'band 倒數改秒數', stage: 'build', active: true, claims: ['hooks/pane.ts', 'hooks/pane-status.ts'], updated: new Date(NOW - 12 * M).toISOString() } },
    { id: 'c9a2f310-0000-4000-8000-000000000002', entry: { task: 'TODO 歸檔', stage: 'verify', active: true, claims: ['hooks/pane-status.ts'], updated: new Date(NOW - 3 * M).toISOString() } },
];
const context = { tokens: 372000, at: 450000, window: 1000000 };
const limits = [
    { kind: 'five_hour', percentUsed: 46, resetsAt: new Date(NOW + 2.4 * 3600e3).toISOString() },
    { kind: 'seven_day', percentUsed: 64, resetsAt: new Date(NOW + 2.8 * 86400e3).toISOString() },
];
const bandInput = (over) => Object.assign({ entry, others, gateUntil: null, gateAt: null, context, limits, tasks: { done: 4, total: 9 }, cols: 80, now: NOW }, over);
// The route's dots in order, each with its state and its colour: the one hollow ring of r 5 is the station the
// task is at, and a filled r 5 reads as a done dot, so the state list catches a here-dot that is filled again.
function dots(source) {
    return [...source.matchAll(/<circle cx="[\d.]+" cy="11" r="([\d.]+)" fill="(#[0-9a-f]{6}|none)"(?: stroke="(#[0-9a-f]{6})")?/g)]
        .map((m) => ({ r: m[1], fill: m[2], stroke: m[3] })).filter((c) => c.r !== '6.5')
        .map((c) => (c.r === '5' && c.fill === 'none' ? { state: 'here', colour: c.stroke } : c.fill === 'none' ? { state: 'ahead', colour: c.stroke } : { state: 'done', colour: c.fill }));
}
// The text of every <text> element, in order.
const words = (source) => [...source.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);

test('altOf is the rows as the terminal draws them, without the rail, one line a row', async () => {
    const { altOf } = await load('pane-svg');
    assert.equal(altOf([[{ text: '▌' }, { text: 'FANKEEL PLAN' }, { text: '●●', gap: 2 }], [{ text: ' ' }, { text: 'ctx ' }, { text: '212k' }]]), 'FANKEEL PLAN  ●●\nctx 212k');
});

test('each dot of the band\'s route is its own station\'s colour, and the state is the shape', async () => {
    const { bandRow1Svg } = await load('pane-svg');
    const { RAMP } = await load('pane-band');
    const short = Object.assign({}, entry, { stage: 'plan', route: ['survey', 'plan', 'build', 'verify', 'land'] });
    const seen = dots(bandRow1Svg(bandInput({ entry: short, tasks: null })));
    assert.deepEqual(seen, [
        { state: 'done', colour: RAMP.survey },
        { state: 'here', colour: RAMP.plan },
        { state: 'ahead', colour: '#878787' },
        { state: 'ahead', colour: '#878787' },
        { state: 'ahead', colour: '#878787' },
    ]);
    // The station the task is at is one hollow ring: no filled dot inside it.
    assert.equal((bandRow1Svg(bandInput({ entry: short, tasks: null })).match(/cy="11" r="3\.5"/g) || []).length, 1);
    assert.notEqual(seen[1].colour, RAMP.design);
    // A stage off the route draws every station hollow.
    assert.ok(dots(bandRow1Svg(bandInput({ entry: Object.assign({}, entry, { stage: 'init' }) }))).every((d) => d.state === 'ahead'));
});

test('the band\'s tasks are one cell a task with the count beside them, the same count the text row has', async () => {
    const { bandRow1Svg } = await load('pane-svg');
    const { bandRows } = await load('pane-band');
    const source = bandRow1Svg(bandInput());
    const cells = [...source.matchAll(/<rect x="[\d.]+" y="7" width="[\d.]+" height="8" rx="1" fill="(#[0-9a-f]{6})"\/>/g)].map((m) => m[1]);
    assert.deepEqual(cells, [...Array(4).fill('#87af5f'), ...Array(5).fill('#585858')]);
    assert.ok(words(source).includes('4/9'));
    assert.ok(bandRows(bandInput())[0].some((seg) => seg.text === '4/9'));
    assert.ok(!bandRow1Svg(bandInput({ tasks: null })).includes('y="7"'), 'cells drawn with no ledger');
});

test('past ten tasks the band draws one bar as wide as the 5h track, and the band stops growing', async () => {
    const { bandRow1Svg } = await load('pane-svg');
    const cells = (source) => (source.match(/<rect x="[\d.]+" y="7" width="[\d.]+" height="8" rx="1" fill="#[0-9a-f]{6}"\/>/g) || []).length;
    const countAt = (source, n) => Number(new RegExp(`<text x="([\\d.]+)"[^>]*>${n}</text>`).exec(source)[1]);
    const four = bandRow1Svg(bandInput({ tasks: { done: 2, total: 4 } }));
    assert.equal(cells(four), 4);
    const ten = bandRow1Svg(bandInput({ tasks: { done: 3, total: 10 } }));
    assert.equal(cells(ten), 10);
    const twenty = bandRow1Svg(bandInput({ tasks: { done: 20, total: 20 } }));
    assert.equal(cells(twenty), 0);
    assert.ok(/<rect x="[\d.]+" y="6" width="96" height="10" rx="2"/.test(twenty), 'no 96px track');
    assert.ok(/<rect x="[\d.]+" y="7" width="94" height="8" rx="1\.5" fill="#87af5f"\/>/.test(twenty), 'the bar is not full at 20/20');
    assert.ok(words(twenty).includes('20/20'));
    const eleven = bandRow1Svg(bandInput({ tasks: { done: 0, total: 11 } }));
    const sixty = bandRow1Svg(bandInput({ tasks: { done: 37, total: 60 } }));
    const fill = /<rect x="[\d.]+" y="7" width="([\d.]+)" height="8" rx="1\.5" fill="#87af5f"\/>/;
    assert.equal(Number(fill.exec(sixty)[1]), Math.round(37 / 60 * 94 * 10) / 10);
    assert.ok(!fill.test(eleven), 'a fill at 0/11');
    assert.equal(countAt(eleven, '0/11'), countAt(twenty, '20/20'));
    assert.equal(countAt(sixty, '37/60'), countAt(twenty, '20/20'));
});

test('a waiting gate is a badge and a ring full at the whole wait, with the seconds left beside it', async () => {
    const { bandRow1Svg } = await load('pane-svg');
    const source = bandRow1Svg(bandInput({ gateAt: NOW - 18000, gateUntil: NOW + 42000 }));
    assert.ok(words(source).includes('gate 在等'));
    assert.ok(words(source).includes('42 秒'));
    // 42 of 60 seconds left: seven tenths of a circle of r 6.5.
    assert.match(source, /stroke-dasharray="28\.6 40\.8"/);
    // With no `at` the ring is full.
    assert.match(bandRow1Svg(bandInput({ gateAt: null, gateUntil: NOW + 42000 })), /stroke-dasharray="40\.8 40\.8"/);
    assert.ok(!bandRow1Svg(bandInput()).includes('stroke-dasharray'));
});

test('the band\'s second row draws ctx, 5h and 7d as meters, the compact point in ctx, the pace in 7d and ⚑N last', async () => {
    const { bandRow2Svg } = await load('pane-svg');
    const { bandRows } = await load('pane-band');
    const source = bandRow2Svg(bandInput());
    assert.deepEqual(words(source), ['ctx', '372k', '/1M', '5h', '46%', '7d', '64%', '+4%', '⚑2']);
    // The text row carries the same count.
    assert.ok(bandRows(bandInput())[1].some((seg) => seg.text === '372k'));
    // The compact point: a grey line taller than the well, at 450k of 1M.
    assert.match(source, /<rect x="[\d.]+" y="2" width="2" height="18" rx="1" fill="#8a8a8a"\/>/);
    assert.match(source, /<rect x="[\d.]+" y="3" width="1\.5" height="16" fill="#8a8a8a"\/>/);
    // The pace tick sits in both 5h and 7d: two of them.
    assert.equal(source.match(/<rect x="[\d.]+" y="3" width="1\.5" height="16" fill="#8a8a8a"\/>/g).length, 2);
});

test('a narrow band draws ⚑N right after the rail, inside the width, when the row would run past it', async () => {
    const { bandRow2Svg } = await load('pane-svg');
    // cols 24 is 192px; ctx, 5h and 7d alone run past it, so the flag moves to the front.
    const source = bandRow2Svg(bandInput({ cols: 24 }));
    const got = words(source);
    assert.ok(got.includes('⚑2'), 'the flag is not drawn: ' + JSON.stringify(got));
    assert.equal(got[0], '⚑2', 'the flag is not first: ' + JSON.stringify(got));
    const at = /<text x="([\d.]+)"[^>]*>⚑2<\/text>/.exec(source);
    assert.ok(at, 'no <text> for ⚑2');
    // ⚑ is one em (12px) wide and the digit three fifths of one (7.2px): hooks/pane-svg.ts px().
    assert.ok(Number(at[1]) + 12 + 7.2 <= 192, 'the flag ends at ' + (Number(at[1]) + 19.2) + 'px, past 192');
});

test('compact.at off leaves no compact point; with no window it is the count alone; with nothing to draw there is no row', async () => {
    const { bandRow2Svg } = await load('pane-svg');
    const off = bandRow2Svg(bandInput({ context: { tokens: 212000, at: Infinity, window: 1000000 }, limits: [], others: [] }));
    assert.deepEqual(words(off), ['ctx', '212k', '/1M']);
    assert.ok(!off.includes('height="18" rx="1"'), 'a compact point drawn while compact is off');
    const bare = bandRow2Svg(bandInput({ context: { tokens: 212000, at: Infinity }, limits: [], others: [] }));
    assert.deepEqual(words(bare), ['ctx', '212k']);
    assert.ok(!bare.includes('height="10"'), 'a well drawn with nothing to measure against');
    assert.equal(bandRow2Svg(bandInput({ context: null, limits: [], others: [] })), '');
});

// Route G read back from its Svg: each outer arc (class="stop") as the angles its outer edge runs between, its fill or
// stroke and the minutes its <title> says; the inner ring's work and wait arcs as spans; the centre and the side text.
const deg = (x, y) => ((Math.atan2(x - 32, 32 - y) * 180) / Math.PI + 360) % 360;
function ringOf(source) {
    const stops = [...source.matchAll(/<path d="M ([\d.]+) ([\d.]+) A 30 30 0 [01] 1 ([\d.]+) ([\d.]+) [^"]*" class="stop" ([^>]*)><title>([^<]*)<\/title>/g)].map((m) => {
        const a0 = deg(+m[1], +m[2]);
        const span = (deg(+m[3], +m[4]) - a0 + 360) % 360;
        const min = /· (\d+)(?:分|m)/.exec(m[6]);
        return { a0, span, attrs: m[5], min: min ? Number(min[1]) : null, title: m[6] };
    });
    const arcSpan = (cls) => {
        const m = new RegExp(`<path d="M ([\\d.]+) ([\\d.]+) A 19 19 0 ([01]) 1 ([\\d.]+) ([\\d.]+)" fill="none" class="${cls}"`).exec(source);
        if (!m) return 0;
        const s = (deg(+m[4], +m[5]) - deg(+m[1], +m[2]) + 360) % 360;
        return m[3] === '1' && s < 180 ? s + 360 : s;
    };
    const centre = /<text x="32" y="37" fill="([^"]+)"[^>]*>(\d+)%<\/text>/.exec(source);
    const work = /作業 (\d+) 分/.exec(source);
    const wait = /等 gate (\d+) 分（(\d+)%）/.exec(source);
    return { stops, work: arcSpan('work'), wait: arcSpan('wait'), centre: centre && { fill: centre[1], pct: Number(centre[2]) }, said: { work: work ? Number(work[1]) : 0, wait: wait ? Number(wait[1]) : 0 } };
}

test('route G: one outer arc a station, each as long as its minutes but never under 6°, ahead grey, the current one thicker', async () => {
    const { routeSvg } = await load('pane-svg');
    const { RAMP } = await load('pane-band');
    const source = routeSvg(entry, NOW, 41);
    assert.match(source, /^<svg [^>]*width="328" height="64"/);
    const { stops } = ringOf(source);
    assert.equal(stops.length, entry.route.length);
    // survey 11, design 37, plan 20, build 47 (to now): the degrees a minute are one figure across the reached stations.
    assert.deepEqual(stops.slice(0, 4).map((s) => s.min), [11, 37, 20, 47]);
    const rate = stops[0].span / 11;
    for (const s of stops.slice(0, 4)) assert.ok(Math.abs(s.span / s.min - rate) < 0.05, `${s.title}: ${s.span}° for ${s.min} min`);
    assert.deepEqual(stops.slice(0, 4).map((s) => /fill="(#[0-9a-f]{6})"/.exec(s.attrs)[1]), [RAMP.survey, RAMP.design, RAMP.plan, RAMP.build]);
    assert.ok(stops.slice(4).every((s) => s.attrs.includes('fill="none" stroke="#878787"')));
    // The station the task is at reaches 2px further in: its inner edge is r 22, the others' 24.
    assert.equal((source.match(/A 22 22 0 [01] 0 [\d.]+ [\d.]+ Z" class="stop"/g) || []).length, 1);
    // A station of no minutes still draws 6°, and the others stay proportional.
    const quick = Object.assign({}, entry, { clock: Object.assign({}, entry.clock, { survey: [NOW - 118 * M, NOW - 118 * M] }) });
    const q = ringOf(routeSvg(quick, NOW, 41)).stops;
    assert.ok(Math.abs(q[0].span - 6) < 0.5, String(q[0].span));
    assert.ok(Math.abs(q[1].span / 37 - q[3].span / 47) < 0.05);
    assert.equal(routeSvg(Object.assign({}, entry, { stage: 'init' }), NOW, 41), '');
});

test('route G: the inner ring is yellow for the wait\'s share, the centre the share of stations done, and the side text adds up to the arcs', async () => {
    const { routeSvg } = await load('pane-svg');
    const { GUARD, CONNECTED } = await load('pane-band');
    const source = routeSvg(entry, NOW, 41);
    const r = ringOf(source);
    // 115 minutes in all, 12 of them waiting on gates (design 6, plan 2, build 4).
    const share = (r.wait + 2) / 360;
    assert.ok(Math.abs(share - 12 / 115) < 0.01, String(share));
    assert.ok(source.includes(`class="wait" stroke="${GUARD}"`));
    // Three of six stations done.
    assert.deepEqual(r.centre, { fill: CONNECTED, pct: 50 });
    assert.match(source, />完成 3\/6 站 · build 進行中</);
    // The self-check: work plus wait on the right is every outer arc's minutes summed.
    assert.equal(r.said.work + r.said.wait, r.stops.reduce((n, s) => n + (s.min ?? 0), 0));
    assert.deepEqual(r.said, { work: 103, wait: 12 });
    assert.match(source, /等 gate 12 分（10%）/);
});

test('route G: the INK scan line circles the ring in six seconds, slowest at the current station, and stands there under reduced motion', async () => {
    const { routeSvg } = await load('pane-svg');
    const { INK } = await load('pane-band');
    const source = routeSvg(entry, NOW, 41);
    const spin = /<g class="ro-fx">.*?<line [^>]*stroke="([^"]+)"[^>]*\/><animateTransform [^>]*values="([\d.]+) 32 32;([\d.]+) 32 32"[^>]*calcMode="spline" keySplines="0\.7 0 0\.3 1" dur="6s" repeatCount="indefinite"\/>/.exec(source);
    assert.ok(spin, 'no scan line');
    assert.equal(spin[1], INK);
    assert.equal(Number(spin[3]) - Number(spin[2]), 360);
    // It sets out from the middle of build's arc, where the spline is slowest, and parks there.
    // The middle of build's arc, read off the drawn arc's own edges (not from the scan's numbers).
    const build = ringOf(source).stops[3];
    const middle = build.a0 + build.span / 2;
    assert.ok(Math.abs(Number(spin[2]) - middle) < 0.5, `scan starts at ${spin[2]}, build's arc middle is ${middle}`);
    const still = /<g class="ro-still" display="none"><g transform="rotate\(([\d.]+) 32 32\)">/.exec(source);
    assert.ok(Math.abs(Number(still[1]) - middle) < 0.5, `still at ${still[1]}, build's arc middle is ${middle}`);
    assert.equal(still[1], spin[2]);
    assert.match(source, /@media \(prefers-reduced-motion: reduce\) \{ \.ro-fx \{ display: none; \} \.ro-still \{ display: inline; \} \}/);
    assert.ok(build.span > 0);
});

// A route of `minutes.length` stations, the last the one the task is at, each having run the minutes given.
function routeOf(minutes) {
    const route = minutes.map((_, i) => 'st' + i);
    const clock = {};
    let at = NOW - minutes.reduce((n, v) => n + v, 0) * M;
    minutes.forEach((v, i) => { clock[route[i]] = [at, i === minutes.length - 1 ? null : at + v * M]; at += v * M; });
    return { task: 't', stage: route[route.length - 1], route, clock, waited: {} };
}

test('route G: one station is one arc of the ring less its gap; seven with four under the floor settle at 6° each and the rest share what is left; the arcs and gaps make 360', async () => {
    const { routeSvg } = await load('pane-svg');
    const one = ringOf(routeSvg(routeOf([30]), NOW, 41)).stops;
    assert.equal(one.length, 1);
    assert.ok(Math.abs(one[0].span - 357) < 0.5, String(one[0].span));
    assert.ok(Math.abs(one[0].a0 - 1.5) < 0.3, String(one[0].a0));
    // Four of the seven run no time, and fixing them at 6° takes the 4-minute one under 6° as well: the loop goes on until none is.
    const seven = ringOf(routeSvg(routeOf([0, 0, 4, 108, 0, 108, 0]), NOW, 41)).stops;
    assert.deepEqual(seven.map((s) => s.min), [0, 0, 4, 108, 0, 108, 0]);
    for (const i of [0, 1, 2, 4, 6]) assert.ok(Math.abs(seven[i].span - 6) < 0.3, `stop ${i}: ${seven[i].span}`);
    // 339° of arcs, 5 x 6° fixed, the two 108-minute ones share the other 309.
    for (const i of [3, 5]) assert.ok(Math.abs(seven[i].span - 154.5) < 0.5, `stop ${i}: ${seven[i].span}`);
    assert.ok(Math.abs(seven.reduce((n, s) => n + s.span, 0) + 7 * 3 - 360) < 1);
    // The same totals with the gaps in between: each arc starts where the last one's gap ends.
    for (let i = 1; i < seven.length; i++) assert.ok(Math.abs(seven[i].a0 - (seven[i - 1].a0 + seven[i - 1].span + 3)) < 0.5, `gap before stop ${i}`);
    // Six stations, the task at the fourth: the four reached and the two ahead still make 360.
    const six = ringOf(routeSvg(entry, NOW, 41)).stops;
    assert.ok(Math.abs(six.reduce((n, s) => n + s.span, 0) + 6 * 3 - 360) < 1);
});

test('route G: a task that has run no minutes still draws its reached stations equal, the inner ring a full dim circle, and the ahead ones a fixed 8%', async () => {
    const { routeSvg } = await load('pane-svg');
    const { DIM } = await load('pane-bar');
    const idle = Object.assign({}, entry, { clock: {}, waited: {}, moves: [] });
    const source = routeSvg(idle, NOW, 41);
    const { stops, work, wait, said } = ringOf(source);
    assert.equal(stops.length, 6);
    // 342° of arcs: 8% of it, 27.4°, to each of the two ahead and the rest, 71.8°, to each of the four reached.
    for (const s of stops.slice(0, 4)) assert.ok(Math.abs(s.span - 71.8) < 0.5, String(s.span));
    for (const s of stops.slice(4)) assert.ok(Math.abs(s.span - 27.4) < 0.5, String(s.span));
    assert.ok(source.includes(`<circle cx="32" cy="32" r="19" fill="none" stroke="${DIM}" stroke-width="3"/>`), 'no full dim circle');
    assert.ok(!source.includes('class="work"') && !source.includes('class="wait"'));
    assert.deepEqual([work, wait, said.work, said.wait], [0, 0, 0, 0]);
});

test('tabAt in one row of zh: the pills are 32px tall from y 8, so rows 0 and 1 hit and row 2 is past the pill, and a pill\'s first and last cell are its own', async () => {
    const { tabsSvg, tabAt } = await load('pane-svg');
    const { rows, hits } = tabsSvg('overview', 41, 'zh');
    assert.equal(rows, 3);
    for (const p of hits) assert.deepEqual([p.y, p.h], [8, 32]);
    hits.forEach((p, i) => {
        const first = Math.ceil((p.x - 4) / 8);
        const last = Math.floor((p.x + p.w - 4 - 0.01) / 8);
        for (const x of [first, last]) {
            assert.equal(tabAt(x, 0, 41, 'zh'), i, `tab ${i} at cell ${x}, row 0`);
            assert.equal(tabAt(x, 1, 41, 'zh'), i, `tab ${i} at cell ${x}, row 1`);
            assert.equal(tabAt(x, 2, 41, 'zh'), null, `tab ${i} at cell ${x}, row 2`);
        }
        // One cell either side of the pill is the gap or the edge: no tab.
        assert.notEqual(tabAt(first - 1, 0, 41, 'zh'), i);
        assert.notEqual(tabAt(last + 1, 0, 41, 'zh'), i);
    });
});

test('the clash is a stack: each shared file on its own row, then a row a session holding it, with its stage colour and age', async () => {
    const { clashSvg } = await load('pane-svg');
    const { RAMP } = await load('pane-band');
    const source = clashSvg(entry, others, NOW, 41);
    assert.deepEqual(words(source), ['⚑', 'hooks/pane.ts', 'band 倒數改秒數', 'build · 12m', '⚑', 'hooks/pane-status.ts', 'band 倒數改秒數', 'build · 12m', 'TODO 歸檔', 'verify · 3m']);
    // pane.ts is held by one neighbour, pane-status.ts by both: one stem a file, one branch a hold.
    assert.equal((source.match(/<path d="M 14 [\d.]+ H 22"/g) || []).length, 3);
    assert.ok(source.includes(`r="3.5" fill="${RAMP.build}"`) && source.includes(`r="3.5" fill="${RAMP.verify}"`));
    assert.equal(clashSvg(entry, [], NOW, 41), '');
});

// A plan of `total` tasks, the first `done` complete, the numbers in `user` the user's.
const planOf = (total, done, user = []) => ({
    name: 'demo',
    done: Array.from({ length: done }, (_, i) => i + 1),
    tasks: Array.from({ length: total }, (_, i) => ({ n: i + 1, name: 'task ' + (i + 1), user: user.includes(i + 1) })),
});

test('the band\'s route starts 12px past its head', async () => {
    const { bandRow1Svg } = await load('pane-svg');
    const source = bandRow1Svg(bandInput({ tasks: null }));
    const cx = Number(source.match(/<circle cx="([\d.]+)" cy="11"/)[1]);
    assert.equal(cx, 10 + 'FANKEEL BUILD'.length * 12 * 0.6 + 12);
});

// hooks/pane.ts on a fake engine: the parts of tests/pane.test.js fake() the two drawings read, and `resolve` hands
// out Svg on the desktop alone, as the engine's Elements table does.
globalThis.h = (tag, props, ...children) => ({ tag, props: props || {}, children: children.flat() });
const SID = 'abcdef12-0000-4000-8000-000000000001';
const ROOT = 'F:/proj';
const PLAN = 'docs/plans/2026-10-14-demo.md';
const LEDGER = ROOT + '/.fankeel/build/2026-10-14-demo/progress.md';
const planText = ['# Demo', '', ...Array.from({ length: 9 }, (_, i) => ['## Task ' + (i + 1) + ': task ' + (i + 1), '', '**Dispatch:** ' + (i === 5 ? 'user — look.' : 'implementer, sonnet — code.'), '']).flat(), '## Coverage', ''].join('\n');
function engine({ profile = null, tokens = 400000, bare = false, svgThrows = false, client = false } = {}) {
    const logs = [];
    const T = Date.now();
    const mine = Object.assign({}, entry, {
        clock: { survey: [T - 118 * M, T - 107 * M], design: [T - 106 * M, T - 69 * M], plan: [T - 68 * M, T - 48 * M], build: [T - 47 * M, null] },
        moves: [['survey', T - 118 * M], ['design', T - 106 * M], ['plan', T - 68 * M], ['build', T - 47 * M]],
        inflight: { stage: 'build', at: T - 12 * M },
        started: '2026-10-10T20:33:51.000Z', claims: ['hooks/pane.ts', PLAN],
    });
    const store = {
        [ROOT + '/.fankeel/sessions/' + SID + '.json']: JSON.stringify(mine),
        [ROOT + '/.fankeel/sessions/' + others[0].id + '.json']: JSON.stringify(Object.assign({}, others[0].entry, { updated: new Date(T - 12 * M).toISOString() })),
        [ROOT + '/' + PLAN]: planText,
        [LEDGER]: '# fankeel build ledger — plan: ' + PLAN + '\n' + [1, 2, 3, 4].map((n) => 'Task ' + n + ': complete — task ' + n).join('\n') + '\n',
    };
    if (bare) delete store[ROOT + '/.fankeel/sessions/' + others[0].id + '.json'];
    if (profile) store[ROOT + '/.fankeel/profile.json'] = JSON.stringify(profile);
    const ticks = [];
    const stat = (p) => ({ kind: 'file', size: String(store[p]).length, mtimeMs: 1, isLink: false });
    const $ = {
        plugin: { root: 'F:/plugin', name: 'fankeel' },
        session: {
            id: async () => SID,
            root: async () => ROOT,
            usage: async () => ({ startedAt: 0, context: bare ? null : { tokens, window: 1000000, percent: 40 }, rateLimits: bare ? [] : limits }),
            surfaces: async () => ['desktop'],
            surface: async () => 'desktop',
        },
        env: { get: async () => undefined },
        fs: {
            exists: async (p) => Object.keys(store).some((k) => k === p || k.startsWith(p + '/')),
            read: async (p) => store[p],
            stat: async (p) => {
                if (!(p in store)) throw new Error('ENOENT ' + p);
                return stat(p);
            },
            list: async (dir) => Object.keys(store).filter((p) => p.startsWith(dir + '/') && !p.slice(dir.length + 1).includes('/'))
                .map((p) => Object.assign({ name: p.slice(dir.length + 1) }, stat(p))),
        },
        clock: { now: async () => T, every: (ms, fn) => { ticks.push(fn); return { cancel() {} }; } },
        command: { register: async () => ({}) },
        ui: {
            open: async () => ({ isPlaced: true }),
            close: async () => {},
            panes: async () => [],
            invalidate: () => {},
            log: (text, opts) => { logs.push([text, opts]); },
            resolve: (e) => (e.surface === 'desktop' ? { Box: 'Box', Text: 'Text', Button: 'Button', get Svg() { if (svgThrows) throw new Error('no Svg'); return 'Svg'; }, ...(client ? { Client: 'Client' } : {}) } : { Box: 'Box', Text: 'Text', Button: 'Button' }),
        },
    };
    return { $, ticks, store, logs };
}
async function drawn(over) {
    const { register } = await load('pane');
    const hooks = {};
    register((event, a, b) => { hooks[event === 'ui.render' && a && a.component === 'AbovePrompt' ? 'band' : event] = typeof a === 'function' ? a : b; });
    const { $, ticks, store, logs } = engine(over);
    await hooks['session.start']($, {}, async () => ({}));
    await ticks[0]();
    const band = (surface) => hooks.band($, { surface, props: { bodyColumns: 80 } }, async () => 'passed');
    const pane = (surface) => hooks['ui.render']($, { surface, props: { bodyColumns: 41, scroll: { offset: 0, bodyRows: 60 } } });
    return { band, pane, store, logs, tick: ticks[0], hooks, $ };
}
const kids = (tree) => tree.children.filter((c) => c && c.tag);
const textOf = (node) => (node.tag === 'Text' ? String(node.children.join('')) : node.tag === 'Button' ? String(node.props.label) : (node.children || []).filter((c) => c && c.tag).map(textOf).join(''));
// A drawing without its onPress handlers: each render makes new ones, so two renders compare by what they draw.
const bare = (tree) => JSON.parse(JSON.stringify(tree));
// The terminal's rows, without the cell each one opens with.
const plain = (tree) => kids(tree).map(textOf).map((t) => t.slice(1));

test('on Claude Desktop the band is two Svg rows, each alt the row the terminal draws, with the same numbers', async () => {
    const { band } = await drawn();
    const desk = await band('desktop');
    const term = await band('terminal');
    assert.deepEqual(kids(desk).map((n) => n.tag), ['Svg', 'Svg']);
    assert.deepEqual(kids(desk).map((n) => n.props.alt), plain(term));
    for (const n of kids(desk)) assert.ok(n.props.source.startsWith('<svg ') && n.props.source.length <= 131072);
    // Nothing on the band is animated, so neither row is drawn interactive.
    assert.deepEqual(kids(desk).map((n) => n.props.isInteractive), [undefined, undefined]);
    assert.match(plain(term)[0], /tasks 4\/9/);
    assert.ok(words(kids(desk)[0].props.source).includes('4/9'));
    assert.match(plain(term)[1], /400k\/1M/);
    assert.ok(words(kids(desk)[1].props.source).includes('400k'));
});

test('on Claude Desktop the Pane draws the route and the clash as Svg, and the tasks and the rest as the terminal does; no context block, at the threshold or past it', async () => {
    const { pane } = await drawn();
    const desk = await pane('desktop');
    const term = await pane('terminal');
    const svgs = kids(desk).filter((n) => n.tag === 'Svg');
    assert.equal(svgs.length, 2);
    for (const n of svgs) assert.ok(n.props.source.startsWith('<svg ') && n.props.source.length <= 131072);
    assert.deepEqual(svgs.map((n) => n.props.isInteractive === true), [false, false]);
    const rows = plain(term);
    const block = (from, to) => rows.slice(rows.findIndex((t) => t.startsWith(from)), to === undefined ? undefined : rows.findIndex((t) => t.startsWith(to)) - 1).join('\n');
    assert.equal(svgs[0].props.alt, 'survey › design › plan › build › verify\nland');
    assert.equal(svgs[1].props.alt, block('⚑ 撞檔', '▾ 計畫步驟 '));
    assert.ok(rows.includes('▾ 計畫步驟 4/9'));
    assert.ok(!rows.some((t) => t.startsWith('context')));
    assert.ok(!svgs.some((n) => n.props.alt.startsWith('context')));
    const hot = await drawn({ tokens: 463000 });
    assert.ok(!plain(await hot.pane('terminal')).some((t) => t.startsWith('context')));
    assert.equal(kids(await hot.pane('desktop')).filter((n) => n.tag === 'Svg').length, 2);
    const words2 = kids(desk).filter((n) => n.tag !== 'Svg').map(textOf);
    assert.ok(words2.includes(' Pane 視覺化改版'));
    assert.ok(words2.some((t) => t.startsWith(' 下一步： task 5')));
    assert.ok(words2.includes('▌筆記'));
    assert.ok(words2.some((t) => t.startsWith('▌abcdef12 · /fankeel-panel')));
    // The tasks are the terminal's own rows on the desktop too: a row a task.
    assert.ok(words2.includes(' ◉ 5 task 5 · 出去 12 分'), words2.join('\n'));
    assert.ok(words2.includes(' ○ 7 task 7 · sonnet'), words2.join('\n'));
});

test('every surface but the desktop draws the text exactly, and asks the engine for no Svg', async () => {
    const { band, pane } = await drawn();
    for (const surface of ['terminal', 'vscode', 'mobile']) {
        assert.deepEqual(await band(surface), await band(undefined), surface);
        assert.deepEqual(bare(await pane(surface)), bare(await pane(undefined)), surface);
    }
    const tags = (node) => [node.tag, ...(node.children || []).filter((c) => c && c.tag).flatMap(tags)];
    assert.ok(!tags(await pane('terminal')).includes('Svg'));
});

test('a gate waiting on Claude Desktop draws its ring from the pending file\'s at to its until', async () => {
    const { band, store, tick } = await drawn();
    const T = Date.now();
    store[ROOT + '/.fankeel/build/task-20261010T203351/build-pending.json'] = JSON.stringify({ questions: [{ question: 'Go on?', options: [{ label: 'Yes' }] }], at: T - 30000, until: T + 30000 });
    await tick();
    const row = kids(await band('desktop'))[0];
    assert.ok(words(row.props.source).includes('gate 在等'));
    // Half of the 60 seconds left, give or take the second the test took: about half a circle of 40.8.
    const share = Number(/stroke-dasharray="([\d.]+) 40\.8"/.exec(row.props.source)[1]) / 40.8;
    assert.ok(share > 0.45 && share <= 0.53, String(share));
    assert.match(row.props.alt, /gate 在等/);
});

test('sixty tasks and a long clash stay far under the engine\'s 131072 characters', async () => {
    const { clashSvg, SVG_MAX } = await load('pane-svg');
    const many = Array.from({ length: 20 }, (_, i) => ({ id: 'n' + i, entry: { task: 'y'.repeat(200), stage: 'build', claims: entry.claims } }));
    const { bandRow1Svg, bandRow2Svg, routeSvg } = await load('pane-svg');
    const long = Object.assign({}, entry, { task: 'z'.repeat(300), next: 'w'.repeat(300) });
    const heavy = bandInput({ entry: long, others: many, gateAt: NOW - 18000, gateUntil: NOW + 42000, tasks: { done: 37, total: 60 }, cols: 200 });
    const stages = Array.from({ length: 40 }, (_, i) => 's' + 'x'.repeat(30) + i);
    const longRoute = Object.assign({}, entry, { route: stages, stage: stages[30], clock: Object.fromEntries(stages.slice(0, 31).map((s, i) => [s, [NOW - (40 - i) * M, i === 30 ? null : NOW - (39 - i) * M]])), waited: Object.fromEntries(stages.map((s) => [s, 9 * M])) });
    for (const source of [clashSvg(entry, many, NOW, 41), bandRow1Svg(heavy), bandRow2Svg(heavy), routeSvg(longRoute, NOW, 200)]) {
        assert.ok(source.length > 0 && source.length < SVG_MAX / 4, String(source.length));
    }
    assert.equal(SVG_MAX, 131072);
});

test('the band\'s rail is the clash colour only while a file is shared', async () => {
    const { bandRow1Svg, bandRow2Svg } = await load('pane-svg');
    const { CLASH } = await load('pane-band');
    const rail = (source) => /<rect x="0" y="2" width="3" height="18" fill="(#[0-9a-f]{6})"\/>/.exec(source)[1];
    const apart = [{ id: 'd1', entry: { task: 'elsewhere', stage: 'build', active: true, claims: ['docs/x.md'], updated: new Date(NOW).toISOString() } }];
    for (const draw of [bandRow1Svg, bandRow2Svg]) {
        assert.equal(rail(draw(bandInput())), CLASH);
        assert.notEqual(rail(draw(bandInput({ others: apart }))), CLASH);
        assert.notEqual(rail(draw(bandInput({ others: [] }))), CLASH);
    }
});

test('the band\'s window and compact.at-off wording are the rows bandRows produces', async () => {
    const { bandRow2Svg } = await load('pane-svg');
    const { bandRows } = await load('pane-band');
    for (const ctx of [{ tokens: 212000, at: 450000, window: 1000000 }, { tokens: 212000, at: Infinity, window: 1000000 }, { tokens: 212000, at: Infinity }, { tokens: 212000, at: 450000 }]) {
        const input = bandInput({ context: ctx, limits: [], others: [] });
        const said = bandRows(input)[1].map((s) => s.text.trim()).filter(Boolean);
        const drawn = words(bandRow2Svg(input));
        assert.ok(drawn.length >= 2, JSON.stringify(ctx));
        for (const w of drawn) assert.ok(said.includes(w), `${w} not in ${JSON.stringify(said)} for ${JSON.stringify(ctx)}`);
        assert.equal(drawn.filter((w) => w[0] === '/').length, said.filter((w) => w[0] === '/').length);
    }
});

test('a band with one row on Claude Desktop is one Svg', async () => {
    const { band } = await drawn({ bare: true });
    const term = await band('terminal');
    assert.equal(kids(term).length, 1);
    assert.deepEqual(kids(await band('desktop')).map((n) => n.tag), ['Svg']);
});

test('a band drawing that throws on Claude Desktop falls back to the terminal rows, and logs once to debug', async () => {
    const { band, logs } = await drawn({ svgThrows: true });
    assert.deepEqual(await band('desktop'), await band('terminal'));
    assert.deepEqual(await band('desktop'), await band('terminal'));
    const said = logs.filter(([t]) => /band Svg not drawn/.test(t));
    assert.equal(said.length, 1);
    assert.equal(said[0][1].to, 'debug');
});

test('a Pane drawing that throws on Claude Desktop falls back to the terminal rows, and logs once to debug', async () => {
    const { pane, logs } = await drawn({ svgThrows: true });
    assert.deepEqual(bare(await pane('desktop')), bare(await pane('terminal')));
    assert.deepEqual(bare(await pane('desktop')), bare(await pane('terminal')));
    const said = logs.filter(([t]) => /Pane Svg not drawn/.test(t));
    assert.equal(said.length, 1);
    assert.equal(said[0][1].to, 'debug');
});

test('the band and the Pane drawings both throwing log once each, not again every render', async () => {
    const { band, pane, logs } = await drawn({ svgThrows: true });
    for (let i = 0; i < 3; i++) { await band('desktop'); await pane('desktop'); }
    assert.equal(logs.filter(([t]) => /band Svg not drawn/.test(t)).length, 1);
    assert.equal(logs.filter(([t]) => /Pane Svg not drawn/.test(t)).length, 1);
});

test('paneParts keeps a block as rows when its drawing is empty', async () => {
    const { paneParts } = await load('pane-svg');
    const seg = (text) => ({ text });
    const clashRows = [{ block: 'clash', segs: [seg('▌'), seg('⚑ hooks/pane.ts')] }];
    const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
    // No other session holds a file: clashSvg draws nothing, so the rows stay.
    assert.deepEqual(paneParts(base, clashRows), [{ rows: clashRows }]);
});

test('paneParts keeps a block as rows when its drawing is over SVG_MAX', async () => {
    const { paneParts } = await load('pane-svg');
    const clashRows = [{ block: 'clash', segs: [{ text: '▌' }, { text: '⚑ hooks/pane.ts' }] }];
    const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
    // 2000 shared files draw far past 131072 characters.
    const files = Array.from({ length: 2000 }, (_, i) => 'f/' + i + '.ts');
    const big = Object.assign({}, entry, { claims: files });
    const input = Object.assign({}, base, { entry: big, others: [{ id: 'o', entry: { task: 'o', stage: 'build', claims: files } }] });
    assert.deepEqual(paneParts(input, clashRows), [{ rows: clashRows }]);
});

test('paneParts draws nothing as Svg when there is no task', async () => {
    const { paneParts } = await load('pane-svg');
    const rows = [
        { block: 'task', segs: [{ text: '▌' }, { text: 'x' }] },
        { block: 'notes', segs: [] },
        { block: 'notes', segs: [{ text: '▌' }, { text: 'notes' }] },
    ];
    const parts = paneParts({ id: 'x', entry: null, others: [], plan: null, cols: 41, room: 60, now: NOW }, rows);
    assert.deepEqual(parts, [{ rows }]);
});

test('paneParts leaves the tasks block as rows when statusRows cut it to its title', async () => {
    const { paneParts } = await load('pane-svg');
    const rows = [{ block: 'tasks', segs: [{ text: '▌' }, { text: 'tasks' }, { text: ' 4 of 9' }] }];
    const parts = paneParts({ id: 'x', entry, others: [], plan: planOf(9, 4), cols: 41, room: 60, now: NOW }, rows);
    assert.deepEqual(parts, [{ rows }]);
});

test('paneParts: a task titled like a station keeps its title row as Text and the route rows become the Svg', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const named = Object.assign({}, entry, { task: 'build' });
    const input = { id: 'x', entry: named, others: [], plan: null, cols: 41, room: 60, now: NOW };
    const rows = statusRows(input);
    const parts = paneParts(input, rows);
    const svgs = parts.filter((p) => 'source' in p);
    assert.equal(svgs.length, 1);
    assert.ok(parts.some((p) => 'rows' in p && p.rows.some((r) => r.segs.some((s) => s.text === 'build'))));
    assert.equal(svgs[0].alt, 'survey › design › plan › build › verify\nland');
});

test('paneParts passes input.lang to the route graph: en draws no Chinese, zh and unset do', async () => {
    const { paneParts } = await load('pane-svg');
    const CJK = /[㐀-鿿]/;
    const rows = [
        { block: 'task', segs: [] },
        { block: 'task', segs: [{ text: '▌' }, { text: 'build the thing' }] },
        { block: 'task', segs: [{ text: '▌' }, { text: 'survey' }, { text: ' › ' }, { text: 'design' }] },
        { block: 'task', segs: [{ text: '▌' }, { text: 'plan' }, { text: ' › ' }, { text: 'build' }] },
    ];
    const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
    const svgOf = (extra) => paneParts(Object.assign({}, base, extra), rows).find((p) => 'source' in p).source;
    assert.doesNotMatch(svgOf({ lang: 'en' }), CJK);
    assert.match(svgOf({ lang: 'zh' }), CJK);
    assert.match(svgOf({}), CJK);
});

test('paneParts draws the route ring when the main row closes the task block, and keeps the main row as rows under it', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const main = { model: 'opus 5.5', effort: 'medium', spend: { peak: 78000, usd: 0.5, written: 1000 } };
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, main };
    const rows = statusRows(input);
    // hooks/pane-status.ts puts the main row last in the task block, under the route rows.
    const task = rows.filter((r) => r.block === 'task' && r.segs.length);
    assert.match(task[task.length - 1].segs.map((s) => s.text).join(''), /主對話 · opus 5\.5/);
    for (const client of [false, true]) {
        const parts = paneParts(input, rows, { client });
        const at = parts.findIndex((p) => 'source' in p && p.alt.startsWith('survey'));
        assert.ok(at >= 0, `client ${client}: no route ring`);
        assert.equal(parts[at].alt, 'survey › design › plan › build › verify\nland');
        // The ring keeps its still scan line for reduced motion.
        assert.match(parts[at].source, /<g class="ro-still" display="none">/);
        const next = parts[at + 1];
        assert.ok(next && 'rows' in next, `client ${client}: nothing under the ring`);
        assert.match(next.rows[0].segs.map((s) => s.text).join(''), /主對話 · opus 5\.5/);
    }
});

test('paneParts with route rows and no route head draws the last run of them as the ring, and keeps the rows before and after as rows', async () => {
    const { paneParts } = await load('pane-svg');
    const blank = { block: 'task', segs: [] };
    const title = { block: 'task', segs: [{ text: '▌' }, { text: 'build the thing' }] };
    const later = { block: 'task', segs: [{ text: '▌' }, { text: 'next: run the tests' }] };
    const rows = [
        blank, title,
        { block: 'task', segs: [{ text: '▌' }, { text: 'survey' }, { text: ' › ' }, { text: 'design' }] },
        { block: 'task', segs: [{ text: '▌' }, { text: 'plan' }, { text: ' › ' }, { text: 'build' }] },
        later,
    ];
    const parts = paneParts({ id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW }, rows);
    assert.equal(parts.length, 3);
    assert.deepEqual(parts[0], { rows: [blank, title] });
    assert.equal(parts[1].alt, 'survey › design\nplan › build');
    assert.match(parts[1].source, /<g class="ro-still" display="none">/);
    assert.deepEqual(parts[2], { rows: [later] });
});

test('paneParts on a folded route draws no ring, only its head, and keeps the main row under it as rows', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const main = { model: 'opus 5.5', effort: 'medium', spend: { peak: 78000, usd: 0.5, written: 1000 } };
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, main, folded: { route: true } };
    const rows = statusRows(input);
    for (const client of [false, true]) {
        const parts = paneParts(input, rows, { client });
        assert.ok(!parts.some((p) => 'source' in p && /ro-still/.test(p.source)), `client ${client}: a folded route drew its ring`);
        const kept = parts.filter((p) => 'rows' in p).flatMap((p) => p.rows).map((r) => r.segs.map((seg) => seg.text).join(''));
        const head = client ? parts.findIndex((p) => p.id === 'fold-route') : -1;
        if (client) assert.ok(head >= 0 && 'source' in parts[head], 'client true: no route head Svg');
        else assert.ok(kept.some((t) => t.includes('▸') && t.includes('4/6 build')), 'client false: no folded route head row');
        assert.ok(kept.some((t) => /主對話 · opus 5\.5/.test(t)), `client ${client}: the main row is gone`);
        assert.ok(!kept.some((t) => t.includes('survey')), `client ${client}: a route row was drawn`);
    }
});

test('the band Svg ctx follows the TokenBar tier of the window', async () => {
    const { bandRow2Svg } = await load('pane-svg');
    const row = (ctx) => bandRow2Svg(bandInput({ context: ctx, limits: [], others: [] }));
    // 50% of a 200k window is yellow; 22% of the 450k threshold would be green.
    assert.ok(row({ tokens: 100000, at: 450000, window: 200000 }).includes('#ffff00'));
    const purple = row({ tokens: 170000, at: 450000, window: 200000 });
    assert.deepEqual(words(purple), ['ctx', '170k', '/200k', '⚠']);
    assert.ok(purple.includes('#ff00ff'));
    assert.deepEqual(words(row({ tokens: 900000, at: 950000, window: 1000000 })), ['ctx', '900k', '/1M', '💀']);
    // Same tokens, no window: the threshold decides.
    assert.deepEqual(words(row({ tokens: 372000, at: 450000 })), ['ctx', '372k', '/450k', '⚠']);
});

test('Remote Control connected draws 遠端 ✓ at the end of the first row, the ✓ green', async () => {
    const { bandRow1Svg } = await load('pane-svg');
    const on = bandRow1Svg(bandInput({ remote: true }));
    assert.deepEqual(words(on).slice(-2), ['遠端', '✓']);
    assert.match(on, /<text [^>]*fill="#87af5f"[^>]*>✓[<][/]text>/);
    assert.deepEqual(words(bandRow1Svg(bandInput({ remote: true, gateUntil: NOW + 42000, cols: 100 }))).slice(-2), ['遠端', '✓']);
});

test('Remote Control not connected, or not said, draws 遠端 ✗ in the grey text colour, never green or red', async () => {
    const { bandRow1Svg } = await load('pane-svg');
    for (const over of [{ remote: false }, {}]) {
        const off = bandRow1Svg(bandInput(over));
        assert.deepEqual(words(off).slice(-2), ['遠端', '✗']);
        assert.match(off, /<text [^>]*fill="#8a8a8a"[^>]*>✗[<][/]text>/);
        assert.ok(!off.includes('>✓<'));
    }
    assert.deepEqual(words(bandRow1Svg(bandInput({ gateUntil: NOW + 42000, cols: 100 }))).slice(-2), ['遠端', '✗']);
});

test('nothing the band draws is animated, the route\'s one motion is its scan line, and the route is never drawn interactive', async () => {
    const mod = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    assert.equal(mod.breathing, undefined);
    assert.ok(!/<animate|fk-br|fk-pulse|class="[^"]*live/.test(mod.bandRow1Svg(bandInput())));
    assert.equal((mod.routeSvg(entry, NOW, 41).match(/<animate/g) || []).length, 1);
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
    const route = mod.paneParts(input, statusRows(input)).find((p) => 'source' in p && p.alt.startsWith('survey'));
    assert.ok(route && !route.isInteractive);
});

test('paneParts keeps the tasks block as rows, its head Button and a row a task, and draws no Svg for it', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = { id: 'x', entry, others: [], plan: planOf(4, 2), cols: 41, room: 60, now: NOW };
    const parts = paneParts(input, statusRows(input));
    assert.deepEqual(parts.filter((p) => 'source' in p).map((p) => p.alt.split('\n')[0]), ['survey › design › plan › build › verify']);
    const kept = parts.filter((p) => 'rows' in p).flatMap((p) => p.rows).filter((r) => r.block === 'tasks' && r.segs.length);
    assert.equal(kept.length, 5);
    assert.equal(kept[0].segs[1].press, 'fold');
    assert.equal((await load('pane-svg')).tasksSvg, undefined);
});

// Row one's right edge: each <text>'s x plus its width by the em rule of hooks/pane-svg.ts px().
const WIDE_PX = /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦⚑]/;
const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');
const rightEdge = (source) => Math.max(...[...source.matchAll(/<text x="([\d.]+)"[^>]*>([^<]*)<\/text>/g)]
    .map((m) => Number(m[1]) + [...unesc(m[2])].reduce((n, ch) => n + (WIDE_PX.test(ch) ? 12 : 7.2), 0)));
const widthOf = (source) => Number(/^<svg [^>]*width="([\d.]+)"/.exec(source)[1]);

test('a waiting gate keeps row one inside its width, giving up 遠端 first and then the stage minutes', async () => {
    const { bandRow1Svg } = await load('pane-svg');
    const gated = (total) => bandRow1Svg(bandInput({ gateAt: NOW - 25000, gateUntil: NOW + 95000, tasks: { done: 4, total } }));
    for (const total of [9, 20]) {
        const source = gated(total);
        assert.ok(rightEdge(source) <= widthOf(source), total + ' tasks: ' + rightEdge(source) + ' > ' + widthOf(source));
        assert.ok(words(source).includes('gate 在等'), 'the badge never goes');
        assert.ok(!words(source).includes('遠端'), '遠端 goes first');
    }
    assert.ok(words(gated(9)).includes('本站') && words(gated(9)).includes('等你 4 分'), 'at nine tasks only 遠端 had to go');
    assert.ok(!words(gated(20)).includes('本站') && words(gated(20)).includes('等你 4 分'), 'at twenty the stage minutes go next');
    const calm = bandRow1Svg(bandInput());
    assert.ok(words(calm).includes('遠端'), 'with no gate nothing is given up at 80 columns');
    assert.ok(rightEdge(calm) <= widthOf(calm));
});

test('under ui.lang en the Desktop band and the route are English, inside their width; unset is Chinese', async () => {
    const { bandRow1Svg, routeSvg } = await load('pane-svg');
    const CJK = /[\u3400-\u9fff]/;
    const calm = bandRow1Svg(bandInput({ lang: 'en' }));
    for (const w of ['stage', 'min', 'on you', 'remote']) assert.ok(words(calm).includes(w), w);
    assert.doesNotMatch(words(calm).join(' '), CJK);
    const gated = bandRow1Svg(bandInput({ lang: 'en', gateAt: NOW - 18000, gateUntil: NOW + 42000 }));
    assert.ok(words(gated).includes('gate waiting') && words(gated).includes('42s'));
    assert.ok(words(gated).includes('on you 4 min'));
    assert.ok(rightEdge(gated) <= widthOf(gated), String(rightEdge(gated)));
    const en = routeSvg(entry, NOW, 41, 'en');
    assert.deepEqual(words(en), ['50%', '3/6 done · build in progress']);
    assert.match(en, />work 103 min<tspan fill="#d7af5f"> · gate wait 12 min \(10%\)<\/tspan>/);
    assert.doesNotMatch(en, CJK);
    assert.equal(routeSvg(entry, NOW, 41, 'zh'), routeSvg(entry, NOW, 41));
    assert.equal(bandRow1Svg(bandInput({ lang: 'zh' })), bandRow1Svg(bandInput()));
});

test('the band\'s head draws the loaded version after the badge, v? when it could not be read', async () => {
    const { bandRow1Svg } = await load('pane-svg');
    assert.ok(words(bandRow1Svg(bandInput({ version: '9.9.9' }))).includes('v9.9.9'));
    assert.ok(words(bandRow1Svg(bandInput({ version: null }))).includes('v?'));
});

const tabBar = (tree) => kids(tree)[0];
// A press at the centre of a target, in the cells hooks/pane-tabs.ts posts.
const centre = (t) => ({ x: Math.floor((t.x + t.w / 2) / 8), y: Math.floor((t.y + t.h / 2) / 16) });
const press = (hooks, $, id, at) => hooks['ui.message']($, { data: Object.assign({ id }, at) }, async () => 'next');
const flatten = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(flatten)];
// Each Client hit layer of a drawing, with the Box it sits in and the Svg it lies over.
const layers = (tree) => flatten(tree).filter((n) => n.tag === 'Box' && n.children[1] && n.children[1].children && n.children[1].children[0] && n.children[1].children[0].tag === 'Client')
    .map((box) => {
        const c = box.children[1].children[0];
        // The Client's own size beside the props its module is handed.
        return { box, svg: box.children[0], client: { props: Object.assign({}, c.props, c.props.props) } };
    });

test('a press on the tab bar switches the Desktop Pane tab: Notes lists the notes, the overview carries the count cards', async () => {
    const { pane, hooks, $ } = await drawn({ client: true });
    const { tabsSvg } = await load('pane-svg');
    const texts = async () => (await pane('desktop')).children.filter((c) => c.tag === 'Box').map(textOf);
    const before = await pane('desktop');
    assert.equal(tabBar(before).props.height, 3);
    assert.equal(tabBar(before).children[0].tag, 'Svg');
    assert.equal(tabBar(before).children[1].props.position, 'absolute');
    assert.equal(tabBar(before).children[1].children[0].tag, 'Client');
    assert.ok(!(await texts()).some((r) => r.includes('終端維持文字')));
    assert.ok(layers(before).some((l) => l.client.props.id === 'cards' && l.svg.props.alt.includes('筆記 1')));
    assert.equal(await press(hooks, $, 'tabs', centre(tabsSvg('overview', 41).hits[4])), 'next');
    const after = await pane('desktop');
    assert.ok(tabBar(after).children[0].props.alt.includes('▸筆記'));
    assert.ok((await texts()).some((r) => r.includes('終端維持文字')));
    assert.ok(!layers(after).some((l) => l.client.props.id === 'cards'));
});

test('every Client hit layer lies over its Svg row for row, and a press at each target does what the target draws', async () => {
    const { pane, hooks, $ } = await drawn({ client: true });
    const tree = await pane('desktop');
    const found = layers(tree);
    assert.deepEqual(found.map((l) => l.client.props.id), ['tabs', 'fold-task', 'fold-route', 'fold-tasks', 'cards', 'foot']);
    for (const { box, svg, client } of found) {
        const [, w, h] = /^<svg [^>]*width="([\d.]+)" height="([\d.]+)"/.exec(svg.props.source).map(Number);
        // The Svg is as many 16px rows tall as the Box and its Client, and the Pane's 41 cells wide.
        assert.equal(h, box.props.height * 16, client.props.id);
        assert.deepEqual([client.props.rows, client.props.height, client.props.columns, client.props.width], [box.props.height, box.props.height, 41, 41], client.props.id);
        assert.equal(w, 41 * 8);
        for (const t of client.props.targets) assert.ok(t.x >= 0 && t.y >= 0 && t.x + t.w <= 41 && t.y + t.h <= box.props.height, `${client.props.id}: ${JSON.stringify(t)}`);
    }
    // The task head folds the task block to itself; the overview's notes card opens the notes tab.
    const head = found.find((l) => l.client.props.id === 'fold-task').client.props.targets[0];
    await press(hooks, $, 'fold-task', centre(head));
    assert.ok(!flatten(await pane('desktop')).some((n) => n.tag === 'Text' && String(n.children.join('')).includes('Pane 視覺化改版')));
    await press(hooks, $, 'fold-task', centre(head));
    assert.ok(flatten(await pane('desktop')).some((n) => n.tag === 'Text' && String(n.children.join('')).includes('Pane 視覺化改版')));
    const cards = found.find((l) => l.client.props.id === 'cards').client.props.targets;
    await press(hooks, $, 'cards', centre(cards.find((t) => t.name.startsWith('筆記'))));
    assert.ok(tabBar(await pane('desktop')).children[0].props.alt.includes('▸筆記'));
});

test('a ui.message that is not a numeric {x, y} reaches next and changes no tab', async () => {
    const { pane, hooks, $ } = await drawn({ client: true });
    await pane('desktop');
    const seen = [];
    for (const data of [null, 'hi', { x: '28', y: 1 }, { other: 1 }, { x: 28 }]) {
        seen.push(await hooks['ui.message']($, { data }, async () => 'next'));
    }
    assert.deepEqual(seen, ['next', 'next', 'next', 'next', 'next']);
    assert.ok(tabBar(await pane('desktop')).children[0].props.alt.startsWith('▸總覽'));
});

test('the terminal draws no tab bar and no Client, and Desktop without a Client draws none either', async () => {
    const { pane } = await drawn({ client: true });
    const flat = (n) => [n, ...(n.children || []).filter((c) => c && c.tag).flatMap(flat)];
    assert.ok(!flat(await pane('terminal')).some((n) => n.tag === 'Client' || (n.props && n.props.height === 3)));
    const plain = await drawn();
    assert.ok(!flat(await plain.pane('desktop')).some((n) => n.tag === 'Client'));
    assert.ok(plain.logs.some(([t]) => /no Client/.test(t)));
});

test('tabsSvg: the active pill is an outline with an underline and lit bold words, never filled; the five others a LINE outline; six labels in each language, under SVG_MAX', async () => {
    const { tabsSvg, SVG_MAX } = await load('pane-svg');
    const { WHERE } = await load('pane-band');
    const zh = tabsSvg('agents', 41);
    assert.equal(zh.rows, 3);
    assert.ok(!/#d97757|#3a3a3a/.test(zh.source));
    // Open station is the Pane's one solid button: no pill is filled, and no border is the 2.2:1 DIM.
    assert.equal(zh.source.split(`rx="3" fill="${WHERE}"/>`).length - 1, 0);
    assert.ok(!zh.source.includes('stroke="#585858"'));
    assert.equal(zh.source.split('fill-opacity="0" stroke="#7a7a7a" stroke-width="1"/>').length - 1, 5);
    assert.equal(zh.source.split(`fill-opacity="0.12" stroke="${WHERE}" stroke-width="1.5"/>`).length - 1, 1);
    assert.equal(zh.source.split(`height="2" rx="1" fill="${WHERE}"/>`).length - 1, 1);
    assert.ok(zh.source.includes('fill="#e4e4e4" font-weight="700">代理<'));
    assert.ok(zh.source.length < SVG_MAX);
    assert.ok(zh.source.includes('height="48"'));
    for (const word of ['總覽', '代理', '任務', '離開', '筆記', 'TODO']) assert.ok(zh.source.includes('>' + word + '<'), word);
    assert.match(zh.alt, /^總覽 \/ ▸代理 \/ 任務/);
    assert.ok(tabsSvg('overview', 41, 'en').source.includes('>Overview<'));
    const both = tabsSvg('agents', 41, 'both');
    assert.ok(both.source.includes('>代理(Agents)<'));
    assert.equal(both.rows, 5);
    assert.ok(both.source.includes('height="80"'));
});

test('tabsSvg draws the pill a mark names: under the pointer tinted 0.2 and 1px up, held down tinted 0.5 with a lit border and 1px down; another layer\'s mark, or none, changes nothing', async () => {
    const { tabsSvg } = await load('pane-svg');
    const plain = tabsSvg('agents', 41).source;
    const at = (hover, down) => tabsSvg('agents', 41, 'zh', { hover, down }).source;
    // Pill 0 (總覽) rests at x 3, y 8: its outline is drawn half a pixel in.
    assert.match(plain, /<rect x="3.5" y="8.5" [^>]*fill-opacity="0" stroke="#7a7a7a" stroke-width="1"\/>/);
    const hov = at({ id: 'tabs', at: 0 }, null);
    assert.match(hov, /<rect x="3.5" y="7.5" [^>]*fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1"\/>/);
    assert.ok(hov.includes('fill="#e4e4e4">總覽<'));
    assert.match(at({ id: 'tabs', at: 0 }, { id: 'tabs', at: 0 }), /<rect x="3.5" y="9.5" [^>]*fill-opacity="0.5" stroke="#e4e4e4" stroke-width="1"\/>/);
    assert.equal(at({ id: 'cards', at: 0 }, { id: 'foot', at: 0 }), plain);
    assert.equal(tabsSvg('agents', 41, undefined, undefined).source, plain);
    assert.deepEqual(tabsSvg('agents', 41, 'zh', { hover: { id: 'tabs', at: 2 }, down: null }).hits, tabsSvg('agents', 41).hits);
    // The selected pill under the pointer keeps its 1.5px border and its underline.
    const onHover = at({ id: 'tabs', at: 1 }, null);
    assert.match(onHover, /fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1.5"\/>/);
    assert.equal(onHover.split('height="2" rx="1" fill="#8a8a8a"/>').length - 1, 1);
});

test('a count card rests tinted with a LINE border, apart from the borderless spend cards; the mark lights it under the pointer and darkens it held down', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, tab: 'overview' };
    const cards = (mark) => paneParts(input, statusRows(input), { client: true, mark }).find((p) => p.id === 'cards');
    const rest = cards();
    assert.ok(rest, 'no cards');
    assert.match(rest.source, /rx="3" fill="#8a8a8a" fill-opacity="0.12" stroke="#7a7a7a" stroke-width="1"\/>/);
    const hov = cards({ hover: { id: 'cards', at: 0 }, down: null });
    assert.match(hov.source, /fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1"\/>/);
    assert.match(cards({ hover: null, down: { id: 'cards', at: 0 } }).source, /fill-opacity="0.5" stroke="#e4e4e4" stroke-width="1"\/>/);
    assert.deepEqual(hov.hits, rest.hits);
});

test('a fold head under the pointer is tinted across its row with lit words, held down darker with its chevron 1px lower; another head\'s mark changes nothing', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const input = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW };
    const route = (mark) => paneParts(input, statusRows(input), { client: true, mark }).find((p) => p.id === 'fold-route').source;
    const rest = route();
    assert.ok(!rest.includes('fill-opacity'));
    const hov = route({ hover: { id: 'fold-route', at: 0 }, down: null });
    assert.match(hov, /<rect x="0" y="2" width="328" height="28" rx="3" fill="#8a8a8a" fill-opacity="0.2"\/>/);
    assert.match(hov, /<polyline points="12,14 16,18 20,14" fill="none" stroke="#e4e4e4"/);
    const down = route({ hover: null, down: { id: 'fold-route', at: 0 } });
    assert.match(down, /fill-opacity="0.5"\/>/);
    assert.match(down, /<polyline points="12,15 16,19 20,15"/);
    assert.equal(route({ hover: { id: 'fold-task', at: 0 }, down: null }), rest);
});

test('the foot: Open station is the one solid fill, brighter under the pointer and darker held down; opening it reads 開啟中…, darker, no arrow, no hover; the language button is a LINE outline', async () => {
    const { paneParts } = await load('pane-svg');
    const { statusRows } = await load('pane-status');
    const base = { id: 'x', entry, others: [], plan: null, cols: 41, room: 60, now: NOW, station: 'http://127.0.0.1:28888/' };
    const foot = (over, mark) => {
        const input = Object.assign({}, base, over);
        return paneParts(input, statusRows(input), { client: true, mark }).find((p) => p.id === 'foot');
    };
    const rest = foot({});
    assert.match(rest.source, /<rect class="solid" x="8" y="2" [^>]*fill="#8a8a8a"\/>/);
    assert.match(rest.source, /fill-opacity="0" stroke="#7a7a7a" stroke-width="1"\/>/);
    assert.ok(!rest.source.includes('stroke="#585858"'));
    assert.ok(rest.source.includes('<path d="M7 7h10v10"/>'));
    assert.match(foot({}, { hover: { id: 'foot', at: 0 }, down: null }).source, /<rect class="solid" x="8" y="1" [^>]*fill="#a8a8a8"\/>/);
    assert.match(foot({}, { hover: null, down: { id: 'foot', at: 0 } }).source, /<rect class="solid" x="8" y="3" [^>]*fill="#767676"\/>/);
    const open = foot({ opening: true }, { hover: { id: 'foot', at: 0 }, down: null });
    assert.ok(words(open.source).includes('開啟中…'));
    assert.match(open.source, /<rect class="solid" x="8" y="2" [^>]*fill="#767676"\/>/);
    assert.ok(!open.source.includes('<path d="M7 7h10v10"/>'), 'the arrow stays while opening');
    assert.match(foot({}, { hover: { id: 'foot', at: 1 }, down: null }).source, /fill-opacity="0.2" stroke="#8a8a8a" stroke-width="1"\/>/);
});

// WCAG 2 relative luminance and contrast of two #rrggbb colours.
const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p);
    return (hi + 0.05) / (lo + 0.05);
};

test('borders are 3:1 and grey words 4.5:1 on the dark and the light Pane ground, the light ground through each Svg\'s own colour-scheme style', async () => {
    const { tabsSvg, routeSvg, bandRow1Svg, spendSvg } = await load('pane-svg');
    const DARK = '#1f1e1d';
    const LIGHT = '#faf9f5';
    for (const ground of [DARK, LIGHT]) assert.ok(contrast('#7a7a7a', ground) >= 3, 'LINE on ' + ground);
    assert.ok(contrast('#8a8a8a', DARK) >= 4.5);
    assert.ok(contrast('#616161', LIGHT) >= 4.5);
    assert.ok(contrast('#e4e4e4', DARK) >= 4.5 && contrast('#1f1e1d', LIGHT) >= 4.5);
    // Open station's black words on each of its three fills.
    for (const fill of ['#8a8a8a', '#a8a8a8', '#767676']) assert.ok(contrast('#000000', fill) >= 4.5, fill);
    const THEME = '@media (prefers-color-scheme: light) { [fill="#8a8a8a"]:not(.solid) { fill: #616161; }';
    for (const s of [tabsSvg('overview', 41).source, routeSvg(entry, NOW, 41), bandRow1Svg(bandInput())]) assert.ok(s.includes(THEME));
    // The empty ("No data") spend card: a LINE dashed border, and its #878787 words 4.63:1 on dark, 3.41:1 on light,
    // so the style darkens them to #616161 (5.88:1) there.
    const empty = spendSvg({ main: { usd: 0.5, share: 100, reports: 0 }, foreground: null, background: null, workflow: null, total: 0.5 }, 41).source;
    assert.match(empty, /fill="none" stroke="#7a7a7a" stroke-width="1" stroke-dasharray="3 3"\/>/);
    assert.ok(!empty.includes('#585858'), 'the empty card keeps a DIM border or icon');
    assert.match(empty, /fill="#878787" font-size="20" font-weight="700">/);
    assert.ok(contrast('#878787', DARK) >= 4.5);
    assert.ok(contrast('#878787', LIGHT) < 4.5);
    assert.ok(empty.includes('[fill="#878787"] { fill: #616161; }'));
});

test('the spend head adds up the cards as drawn: $0.50 and $0.33 head $0.83, not the unrounded total\'s $0.84', async () => {
    const { spendSvg } = await load('pane-svg');
    const cats = { main: { usd: 0.504, share: 60, reports: 0 }, foreground: null, background: { usd: 0.334, share: 40, reports: 0 }, workflow: null, total: 0.838 };
    const s = spendSvg(cats, 41);
    assert.ok(words(s.source).includes('$0.50') && words(s.source).includes('$0.33'));
    assert.equal(s.head, '已知 $0.83');
    assert.match(s.alt, /^花費 已知 \$0\.83：/);
});

test('the spend head adds up the dollars the cards print: $0.015 and $0.105 print $0.01 and $0.10 and head $0.11', async () => {
    const { spendSvg } = await load('pane-svg');
    const cats = { main: { usd: 0.015, share: 13, reports: 0 }, foreground: null, background: { usd: 0.105, share: 87, reports: 0 }, workflow: null, total: 0.12 };
    const s = spendSvg(cats, 41);
    assert.ok(words(s.source).includes('$0.01') && words(s.source).includes('$0.10'));
    assert.equal(s.head, '已知 $0.11');
});

test('in both languages the pills take two rows, and tabAt finds each tab across its own pill, not a sixth of the bar', async () => {
    const { tabsSvg, tabAt } = await load('pane-svg');
    const { TABS } = await load('pane-status');
    const { hits } = tabsSvg('overview', 41, 'both');
    // A pill is as wide as its words: no two rows share one width.
    assert.ok(new Set(hits.map((p) => Math.round(p.w))).size > 1);
    hits.forEach((p, i) => {
        // The first and last cells whose centre lies inside the pill, and one between.
        const first = Math.ceil((p.x - 4) / 8);
        const last = Math.floor((p.x + p.w - 4 - 0.01) / 8);
        const row = Math.floor((p.y + p.h / 2) / 16);
        for (const x of [first, Math.floor((first + last) / 2), last]) assert.equal(tabAt(x, row, 41, 'both'), i, `${TABS[i]} at cell ${x}, row ${row}`);
    });
    assert.ok(hits[3].y > hits[0].y && hits[3].x === hits[0].x);
    // Below the bar, no tab.
    assert.equal(tabAt(1, 100, 41, 'both'), null);
    // A sixth of 41 cells is 6.8: at cell 7 the first pill of both still holds.
    assert.equal(tabAt(7, Math.floor((hits[0].y + hits[0].h / 2) / 16), 41, 'both'), 0);
});

test('spendSvg: a null category is a 尚無資料 card and the head says what is known; a partial one draws its floor', async () => {
    const { spendSvg } = await load('pane-svg');
    const cats = { main: { usd: 1, share: 67, reports: 0 }, foreground: { usd: 0.5, share: 33, reports: 2, partial: true }, background: null, workflow: null, total: 1.5 };
    const s = spendSvg(cats, 41);
    assert.equal(words(s.source).filter((w) => w === '尚無資料').length, 2);
    assert.equal(s.head, '已知 $1.50');
    assert.ok(words(s.source).includes('$0.50') && words(s.source).includes('33%'));
    assert.doesNotMatch(s.source + s.alt, /NaN|null|undefined/);
    assert.match(spendSvg(cats, 41, 'both').source, />尚無資料\(No data\)</);
    assert.match(spendSvg(cats, 41, 'en').alt, /^Spend known \$1\.50：Main session 67% \$1\.00/);
});

test('spendSvg: a $0 total has no shares, and draws a dash for each, never null% or NaN', async () => {
    const { spendSvg } = await load('pane-svg');
    const zero = { usd: 0, share: null, reports: 0 };
    const s = spendSvg({ main: zero, foreground: zero, background: zero, workflow: zero, total: 0 }, 41);
    assert.doesNotMatch(s.source + s.alt, /NaN|null|undefined|Infinity/);
    assert.equal(words(s.source).filter((w) => w === '—').length, 4);
    assert.equal(s.head, '$0.00');
});
