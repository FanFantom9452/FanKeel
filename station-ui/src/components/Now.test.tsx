// station-ui/src/components/Now.test.tsx — 「現在」（spec §2；synthesis.html 的 now-*）：資料函式與畫面。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { HOLD_MS } from '@/lib/answer.js';
import { postForm } from '@/lib/fetch';
import { registerPage } from '@/lib/pages';
import { hrefOf, parseRoute } from '@/lib/route';
import Now, { clashesOf, dayOf, gatesOf, mid, pctLabel, quotaOf, ringsOf, runsOf, shareOf, staleOf, tallyOf } from './Now';
import type { NowSession } from './Now';
vi.mock('@/lib/fetch', () => ({ postForm: vi.fn() }));
vi.mock('@/lib/pages', () => ({ registerPage: vi.fn() }));
vi.mock('sonner', async (importOriginal) => {
  const real = await importOriginal<typeof import('sonner')>();
  return { ...real, toast: Object.assign(vi.fn(), { custom: vi.fn(), success: vi.fn(), error: vi.fn(), dismiss: vi.fn() }) };
});
const post = vi.mocked(postForm);
const T = vi.mocked(toast);
// Now.tsx registers at import, before any test, and the call log is cleared between tests: read it now.
const registered = vi.mocked(registerPage).mock.calls.map(([k]) => k);
const MIN = 60e3;
const NOW = new Date(2026, 10, 18, 14, 2).getTime();
const DAY = dayOf(NOW);
const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime();
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
const S = (o: Partial<NowSession>): NowSession => ({
  id: 'aaaaaaaa-0001', root: 'F:/r', project: 'fankeel', task: '任務', state: 'live', stage: 'build', route: ROUTE,
  started: NOW - 90 * MIN, updated: NOW - MIN, usd: 1.5, agentUsd: 0.5, ...o,
});
const ASK = (question: string, labels: string[], multiSelect = false) => ({ questions: [{ question, multiSelect, options: labels.map((label) => ({ label })) }] });
const QUOTA = { accounts: [
  { key: 'k1', windows: [{ end: at(18, 18), steps: [{ from: at(18, 13), to: at(18, 14), v: 20 }, { from: at(18, 14), to: NOW, v: 38 }] }],
    forecast: { pct: 65, resets: at(21, 9), out: at(19, 22) }, out5: at(18, 17, 40) },
  { key: 'k2', windows: [{ end: at(18, 18), steps: [{ from: at(18, 13), to: NOW, v: 8 }] }], forecast: { pct: 29, resets: at(21, 9), out: null }, out5: null },
] };
describe('Now — gate 卡', () => {
  it('gatesOf: longest wait first; one single-choice question goes straight from the card, anything else expands', () => {
    const ss = [
      S({ id: 'g1', task: '短', gateAt: NOW - 5 * MIN, pending: ASK('要不要進 build？', ['先改', '進 build (Recommended)']) }),
      S({ id: 'g2', task: '長', gateAt: NOW - 40 * MIN, pending: { questions: [...ASK('a', ['x']).questions, ...ASK('b', ['y']).questions] } }),
      S({ id: 'g3', task: '多選', gateAt: NOW - 20 * MIN, pending: ASK('哪些？', ['p', 'q'], true) }),
      S({ id: 'r1' }),
    ];
    const g = gatesOf(ss, NOW, new Set());
    expect(g.map((x) => [x.id, x.direct])).toEqual([['g2', false], ['g3', false], ['g1', true]]);
    expect(g[2].options.map((o) => [o.short, o.recommended])).toEqual([['進 build', true], ['先改', false]]);
    expect(g[2]).toMatchObject({ question: '要不要進 build？', waitedMs: 5 * MIN, key: 'g1@' + (NOW - 5 * MIN), stage: 'build' });
  });
  it('a gate the user just sent (held) leaves the list', () => {
    const ss = [S({ id: 'g1', gateAt: NOW - MIN, pending: ASK('q', ['a']) }), S({ id: 'g2', gateAt: NOW - 2 * MIN, pending: ASK('q', ['a']) })];
    expect(gatesOf(ss, NOW, new Set(['g2@' + (NOW - 2 * MIN)])).map((x) => x.id)).toEqual(['g1']);
  });
});
describe('Now — 撞檔與停了沒收', () => {
  it('clashesOf: a file two running sessions claim, each holder once', () => {
    const c = clashesOf([S({ id: 'c1', task: 'A', claims: ['lib/station.js', 'lib/station.js'] }), S({ id: 'c2', task: 'B', claims: ['lib/station.js', 'x.js'] }),
      S({ id: 's1', state: 'stale', claims: ['x.js'] })]);
    expect(c).toEqual([{ file: 'lib/station.js', holders: [{ id: 'c1', task: 'A' }, { id: 'c2', task: 'B' }] }]);
  });
  it('staleOf: every stopped session in one row, the longest idle named; a waiting one is not stopped', () => {
    const st = staleOf([S({ id: 's1', state: 'stale', task: '舊', updated: NOW - 180 * MIN, started: NOW - 200 * MIN }),
      S({ id: 's2', state: 'stale', task: '新', updated: NOW - 20 * MIN }), S({ id: 's3', state: 'stale', gateAt: NOW - MIN })], NOW)!;
    expect(st.list.map((s) => s.id)).toEqual(['s1', 's2']);
    expect(st).toMatchObject({ oldest: '舊', idleMs: 180 * MIN });
    expect(staleOf([S({})], NOW)).toBeNull();
  });
});
describe('Now — 在跑與今日花費占比', () => {
  const rows = runsOf([
    S({ id: 'r1', days: [{ day: DAY, usd: 2 }] }),
    S({ id: 'r2', days: [{ day: '2026-11-10', usd: 50 }, { day: DAY, usd: 7.5 }], claims: ['a.js', 'b.js', 'a.js'] }),
    S({ id: 'q1', updated: NOW - 30 * MIN, started: NOW - 40 * MIN }),
    S({ id: 'w1', gateAt: NOW - MIN }),
    S({ id: 'd1', state: 'down' }),
    S({ id: 'x1', state: 'stale', days: [{ day: DAY, usd: 3 }] }),
    S({ id: 'x2', state: 'stale', gateAt: NOW - 2 * MIN }),
  ], NOW);
  it("runsOf: waiting on you, then running, then quiet, each by today's spend; files are the distinct claims; down or stopped is out unless a gate waits", () => {
    expect(rows.map((r) => [r.s.id, r.need, r.today, r.files])).toEqual([['w1', 'gate', 0, 0], ['x2', 'gate', 0, 0], ['r2', 'run', 7.5, 2], ['r1', 'run', 2, 0], ['q1', 'quiet', 0, 0]]);
  });
  it("shareOf: only today's spenders, biggest first, each with its percent", () => {
    const { total, segs } = shareOf(rows);
    expect(total).toBe(9.5);
    expect(segs.map((g) => [g.id, pctLabel(g.pct)])).toEqual([['r2', '79%'], ['r1', '21%']]);
    expect([pctLabel(0.5), pctLabel(0.05)]).toEqual(['0.5%', '<0.1%']);
  });
});
describe('Now — 額度環與今日落地', () => {
  it('quotaOf: a closed 5h window is no reading; an unnamed account is 帳號 N', () => {
    const qs = quotaOf({ sessions: [], quota: { accounts: [{ key: 'old', windows: [{ end: NOW - MIN, steps: [{ from: 0, to: 1, v: 50 }] }] }, ...QUOTA.accounts] } }, NOW);
    expect(qs.map((q) => q.left5)).toEqual([null, 62, 92]);
    expect(qs.map((q) => q.name)).toEqual(['帳號 1', '帳號 2', '帳號 3']);
  });
  it('ringsOf: a ring takes colour only when it runs out before it resets, or is already out', () => {
    const qs = quotaOf({ sessions: [], quota: QUOTA, profiles: { machine: { values: { 'station.accounts': 'k1=主帳號' } } } }, NOW);
    expect(qs[0].name).toBe('主帳號');
    expect(qs.map((q) => ringsOf(q).map((r) => [r.win, r.left, r.warn]))).toEqual([[['5h', 62, true], ['7d', 35, true]], [['5h', 92, false], ['7d', 71, false]]]);
    expect(ringsOf({ ...qs[1], left5: 0 })[0].warn).toBe(true);
    expect(ringsOf({ ...qs[1], left5: null })[0]).toMatchObject({ left: null, warn: false });
  });
  it("tallyOf: today's landings, cost per landing, today's and this week's spend; no series is all null", () => {
    const series = { days: ['1', '2', '3', '4', '5', '6', '7', '8'], landed: [9, 0, 0, 0, 0, 0, 5, 3], usd: [100, 1, 1, 1, 1, 1, 40, 28.2], sessions: [1, 1, 1, 1, 1, 1, 1, 1] };
    expect(tallyOf(series)).toEqual({ landed: 3, per: 9.4, today: 28.2, week: 73.2 });
    expect(tallyOf({ ...series, landed: [0, 0, 0, 0, 0, 0, 0, 0] }).per).toBeNull();
    expect(tallyOf(null)).toEqual({ landed: null, per: null, today: null, week: null });
  });
  it('mid shortens a long path in the middle and leaves a short one alone', () => {
    expect([mid('abcdefghij', 6), mid('abc', 6)]).toEqual(['ab…hij', 'abc']);
  });
  // Pinned zones: under UTC the local day and the UTC day agree, so a toISOString day would pass unseen.
  it('dayOf is the local day (lib/detail.js:524): 00:30 and 23:30 local are the same day east and west of UTC', () => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    try {
      for (const tz of ['Asia/Taipei', 'America/Los_Angeles']) {
        vi.stubEnv('TZ', tz);
        expect([tz, dayOf(new Date(2026, 10, 18, 0, 30).getTime()), dayOf(new Date(2026, 10, 18, 23, 30).getTime())]).toEqual([tz, '2026-11-18', '2026-11-18']);
      }
    } finally {
      // Unsetting TZ alone left Node on the last pinned zone and the clock tests below read 01:40 for 17:40: restore the starting zone first.
      vi.stubEnv('TZ', zone);
      vi.unstubAllEnvs();
    }
  });
});
type L = { loading: boolean; hasData: boolean; error: null; readAt: number | null };
const LOAD: L = { loading: false, hasData: true, error: null, readAt: NOW };
function draw(sessions: NowSession[], extra: Record<string, unknown> = {}, load: L = LOAD) {
  const props = { data: { sessions, nonce: 'n1', ...extra }, load, now: NOW, route: parseRoute('#/'), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return { ...render(<Now {...props} />), props };
}
const block = (c: HTMLElement, b: string) => c.querySelector(`[data-block="${b}"]`) as HTMLElement;
const SERIES = { days: ['2026-11-17', '2026-11-18'], landed: [5, 3], usd: [40, 28.2], sessions: [9, 6] };
const fetchMock = vi.fn();
describe('Now — 畫面', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    post.mockReset();
    for (const f of [T, T.custom, T.success, T.error, T.dismiss]) f.mockReset();
    fetchMock.mockReset().mockResolvedValue({ status: 201, text: async () => '' });
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  it('registers itself as the now page', () => {
    expect(registered).toContain('now');
  });
  it('top to bottom: gates, clash, stopped, running, quota rings, landed today', () => {
    const { container } = draw([
      S({ id: 'g1', gateAt: NOW - MIN, pending: ASK('q', ['a']) }),
      S({ id: 'c1', claims: ['x.js'] }), S({ id: 'c2', claims: ['x.js'] }),
      S({ id: 's1', state: 'stale' }),
    ], { quota: QUOTA, series: SERIES });
    const want = ['now-gates', 'now-clash', 'now-stale', 'now-runs', 'now-quota', 'now-landed'];
    const order = [...container.querySelectorAll('[data-block]')].map((e) => e.getAttribute('data-block')!).filter((b) => want.includes(b));
    expect(order).toEqual(want);
  });
  it('a gate option goes straight from the card: held five seconds with 復原, then POST /answer', async () => {
    const { container } = draw([S({ id: 'gs1', task: '送出測試', gateAt: NOW - MIN, pending: ASK('要不要進 build？', ['先改', '進 build (Recommended)']) })]);
    const card = block(container, 'now-gates');
    const chips = card.querySelectorAll('input[data-action="pick"]');
    expect([...chips].map((c) => c.parentElement!.textContent)).toEqual(['進 build', '先改']);
    fireEvent.click(chips[1]);
    fireEvent.click(card.querySelector('[data-action="send"]')!);
    expect(T.custom).toHaveBeenCalledTimes(1);
    expect(block(container, 'now-gates')).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
    await vi.waitFor(() => expect(T.success).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('/answer');
    expect((opts.body as URLSearchParams).get('answers')).toBe(JSON.stringify({ '要不要進 build？': '先改' }));
    expect(T.success).toHaveBeenCalledWith('「先改」送到了', { description: '送出測試 會接著做' });
  });
  it('復原 on the held toast cancels the send and brings the card back', async () => {
    const { container } = draw([S({ id: 'gu1', gateAt: NOW - MIN, pending: ASK('q', ['a', 'b']) })]);
    fireEvent.click(block(container, 'now-gates').querySelector('[data-action="send"]')!);
    const toastEl = render(T.custom.mock.calls[0][0]('t1') as ReactElement);
    fireEvent.click(toastEl.container.querySelector('[data-action="undo"]')!);
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(block(container, 'now-gates')).not.toBeNull();
  });
  it('a gate with more than one question, or multi-select, only expands into 工作 › Gate', () => {
    const { container } = draw([S({ id: 'gm1', gateAt: NOW - MIN, pending: { questions: [...ASK('a', ['x']).questions, ...ASK('b', ['y']).questions] } })]);
    const card = block(container, 'now-gates');
    expect(card.querySelector('[data-action="send"]')).toBeNull();
    expect([...card.querySelectorAll('[data-action="expand-gate"]')].map((a) => a.getAttribute('href'))).toEqual([hrefOf('work', 'gm1', 'gate'), hrefOf('work', 'gm1', 'gate')]);
  });
  it('撞檔 names the file and its holders and links to the first holder in 工作', () => {
    const { container } = draw([S({ id: 'c1', task: 'A', claims: ['lib/station.js'] }), S({ id: 'c2', task: 'B', claims: ['lib/station.js'] })]);
    const row = block(container, 'now-clash').querySelector('li')!;
    expect(row.querySelector('code')!.getAttribute('title')).toBe('lib/station.js');
    expect(row.textContent).toContain('A、B');
    expect(row.querySelector('[data-action="open-clash"]')!.getAttribute('href')).toBe(hrefOf('work', 'c1'));
  });
  it('清掉 N 個 waits five seconds with 復原, then posts /clear for each and reloads', async () => {
    post.mockResolvedValue({ ok: true, data: '{"ok":true}' });
    const { container, props } = draw([S({ id: 's1', state: 'stale' }), S({ id: 's2', state: 'stale', root: 'F:/q' })]);
    const btn = block(container, 'now-stale').querySelector('[data-action="clear-stale"]')!;
    expect(btn.textContent).toBe('清掉 2 個');
    fireEvent.click(btn);
    expect(T).toHaveBeenCalledWith('要清掉 2 個停了的 session', expect.objectContaining({ duration: HOLD_MS, action: expect.objectContaining({ label: '復原' }) }));
    expect(post).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
    await vi.waitFor(() => expect(props.reload).toHaveBeenCalled());
    expect(post.mock.calls).toEqual([['/clear', { root: 'F:/r', id: 's1', nonce: 'n1' }], ['/clear', { root: 'F:/q', id: 's2', nonce: 'n1' }]]);
    expect(T.success).toHaveBeenCalledWith('清掉 2 個停了的 session', { description: '工作頁的 session 清單裡仍查得到。' });
    expect(props.reload).toHaveBeenCalled();
  });
  it('復原 on the clear toast sends nothing; a refused clear says why', async () => {
    const a = draw([S({ id: 's1', state: 'stale' })]);
    fireEvent.click(block(a.container, 'now-stale').querySelector('[data-action="clear-stale"]')!);
    act(() => { (T.mock.calls[0][1] as unknown as { action: { onClick(): void } }).action.onClick(); });
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
    expect(post).not.toHaveBeenCalled();
    a.unmount();
    // postForm sends Accept: application/json, so a 409 from scripts/station.js /clear is this JSON body.
    post.mockResolvedValueOnce({ ok: false, status: 409, why: '{"ok":false,"why":"not cleared: fresh (last seen 3m ago; tick force)"}' });
    const b = draw([S({ id: 's2', state: 'stale' })]);
    fireEvent.click(block(b.container, 'now-stale').querySelector('[data-action="clear-stale"]')!);
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
    await vi.waitFor(() => expect(T.error).toHaveBeenCalled());
    expect(T.error).toHaveBeenCalledWith('清掉 0 個，1 個沒清掉', { description: '沒清掉：它 12 小時內還有動作，station 不清。到工作頁的 session 清單確認那個 Claude Code 已經關了，再按「仍然清掉」。' });
  });
  it('a clear refused as running says so in Chinese, not the server JSON', async () => {
    post.mockResolvedValueOnce({ ok: false, status: 409, why: '{"ok":false,"why":"that session is running; nothing to clear"}' });
    const { container } = draw([S({ id: 's3', state: 'stale' })]);
    fireEvent.click(block(container, 'now-stale').querySelector('[data-action="clear-stale"]')!);
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
    await vi.waitFor(() => expect(T.error).toHaveBeenCalled());
    const why = (T.error.mock.calls[0][1] as { description: string }).description;
    expect(why).toMatch(/^沒清掉：它又在跑了/);
    expect(why).not.toMatch(/[{"]|running/);
  });
  it('leaving 現在 and coming back during the hold cannot start a second clear of the same sessions', async () => {
    post.mockResolvedValue({ ok: true, data: '{"ok":true}' });
    const ss = [S({ id: 'p1', state: 'stale' })];
    const a = draw(ss);
    fireEvent.click(block(a.container, 'now-stale').querySelector('[data-action="clear-stale"]')!);
    a.unmount();
    const b = draw(ss);
    const again = block(b.container, 'now-stale').querySelector<HTMLButtonElement>('[data-action="clear-stale"]')!;
    expect(again.disabled).toBe(true);
    fireEvent.click(again);
    await act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS * 2); });
    await vi.waitFor(() => expect(T.success).toHaveBeenCalled());
    expect(post).toHaveBeenCalledTimes(1);
    expect(T).toHaveBeenCalledTimes(1);
    b.unmount();
    const c = draw(ss);
    expect(block(c.container, 'now-stale').querySelector<HTMLButtonElement>('[data-action="clear-stale"]')!.disabled).toBe(false);
  });
  it("running rows: one per session, today's share bar, every number a link", () => {
    const { container } = draw([
      S({ id: 'r1', task: '甲', days: [{ day: DAY, usd: 2 }] }),
      S({ id: 'r2', task: '乙', days: [{ day: DAY, usd: 6 }], claims: ['a.js', 'b.js'] }),
    ]);
    const bar = block(container, 'now-spend');
    expect([...bar.querySelectorAll('[role="listitem"]')].map((s) => s.getAttribute('aria-label'))).toEqual(['乙：$6.00，75%', '甲：$2.00，25%']);
    expect(bar.querySelector('[data-action="open-spend"]:not([role])')!.textContent).toBe('$8.00');
    const rows = block(container, 'now-runs').querySelectorAll('li');
    expect(rows).toHaveLength(2);
    expect(rows[0].querySelector('[data-action="open-session"]')!.getAttribute('href')).toBe(hrefOf('work', 'r2'));
    expect(rows[0].querySelector('[data-action="open-files"]')!.getAttribute('href')).toBe(hrefOf('work', 'r2', 'diff'));
    expect(rows[0].querySelector('[data-action="open-spend"]')!.getAttribute('href')).toBe(hrefOf('review', undefined, 'spend'));
  });
  it('a stopped session sits only in 停了沒收: not a running row, not in the 在跑 count', () => {
    const { container } = draw([S({ id: 'r1' }), S({ id: 's1', state: 'stale' }), S({ id: 's2', state: 'stale' })]);
    expect(block(container, 'now-stale').querySelector('[data-action="list-stale"]')!.textContent).toBe('2 個停了沒收');
    expect([...block(container, 'now-runs').querySelectorAll('li')].map((li) => li.querySelector('[data-action="open-session"]')!.getAttribute('href'))).toEqual([hrefOf('work', 'r1')]);
    expect(container.querySelector('[data-action="list-sessions"]')!.textContent).toBe('1');
  });
  it('a ring that runs out before reset is coloured; clicking the 5h ring opens its projection line', () => {
    const { container } = draw([], { quota: QUOTA });
    const side = block(container, 'now-quota');
    const rings = side.querySelectorAll('[data-action="open-quota"]');
    expect([...rings].map((r) => r.hasAttribute('data-warn'))).toEqual([true, true, false, false]);
    fireEvent.click(rings[0]);
    const detail = block(container, 'now-quota-detail');
    expect(detail.querySelector('svg[role="img"]')!.getAttribute('aria-label')).toBe('帳號 1 這個 5 小時窗已用 38%，照最近 1 小時的速度約 17:40 用到 100%，18:00 重設');
    expect(detail.querySelector('[data-proj]')).not.toBeNull();
    fireEvent.click(rings[0]);
    expect(block(container, 'now-quota-detail')).toBeNull();
  });
  it("今日落地 shows today's count and cost each, and opens 回顧", () => {
    const landed = block(draw([], { series: SERIES }).container, 'now-landed');
    expect(landed.getAttribute('href')).toBe(hrefOf('review'));
    expect(landed.textContent).toMatch(/3\s*件.*\$9\.40 \/ 件/);
  });
  it('before the first read the counts are dashes, never 0', () => {
    const c = draw([], {}, { loading: true, hasData: false, error: null, readAt: null }).container;
    expect([...c.querySelectorAll('[data-count]')].map((e) => e.textContent)).toEqual(['—', '—']);
    expect(block(c, 'now-landed').textContent).toContain('—');
  });
});

// vitest blanks every .css import, so the stylesheet is read from disk; comments and @media blocks go, leaving the rules every width gets.
const nowCss = readFileSync(resolve(__dirname, 'Now.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
const nowRules = [...nowCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].split(/,(?![^()[\]]*[)\]])/).map((x) => x.trim()), body: m[2] }));
const nowRule = (sel: string) => nowRules.filter((r) => r.sel.includes(sel)).map((r) => r.body).join(';');
// `block-size` must not match inside `min-block-size`, nor `44px` inside `144px`.
const has = (prop: string, v: string) => new RegExp(`(?<![-\\w])${prop}:\\s*${v}(?![\\w%])`);
// render's a11y probe (lib/probes/a11y.js:11-12, TAP 44, GAP 8) measures at 1280 as well as 412, so the 44px boxes sit outside @media.
describe('Now.css — 44px targets 8px apart at every width', () => {
  it('every link and button on the page is a 44px box', () => {
    for (const sel of ['.now-count', '.now-cost', '.now-share-t', '.now-files', '.now-chip', '.now-spend-i', '.now-landed']) {
      expect(nowRule(sel), sel).toMatch(has('min-block-size', '44px'));
      expect(nowRule(sel), sel).toMatch(has('min-inline-size', '44px'));
    }
    for (const sel of ['.now-row-t', '.now-gate-t', '.now-send', '.now-also-b', '.now-also-m > a']) expect(nowRule(sel), sel).toMatch(has('min-block-size', '44px'));
    expect(nowRule('.now-ib')).toMatch(/inline-size:\s*44px;\s*block-size:\s*44px/);
    expect(nowRule('.now-seg')).toMatch(has('min-inline-size', '44px'));
    expect(nowRule('.now-seg')).toMatch(/(?<![-\w])block-size:\s*44px/);
  });
  it('stacked rows pad their 44px targets 4px each side of the 1px rule, and segments sit 8px apart', () => {
    for (const sel of ['.now-row', '.now-also-r']) expect(nowRule(sel), sel).toMatch(/(?<![-\w])padding:\s*4px 12px/);
    expect(nowRule('.now-share-bar')).toMatch(has('gap', '8px'));
  });
});
