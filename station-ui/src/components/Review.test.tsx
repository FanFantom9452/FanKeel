// station-ui/src/components/Review.test.tsx — 回顧頁（spec §5）：共用期間／版本段、總覽的指標與重點、子分頁掛載。
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReviewData, ReviewTask } from '@/lib/review';
import type { PageProps } from '@/lib/route';

vi.mock('@/components/Explore', () => ({ Explore: (p: { range: { from: number; versions?: string[] } }) => <div data-testid="explore">{p.range.from + '|' + (p.range.versions ?? []).join('..')}</div> }));
vi.mock('@/components/Spend', () => ({ SpendTab: (p: { page?: PageProps }) => <div data-testid="spend">{p.page?.now ? 'page' : ''}</div> }));
vi.mock('@/components/Weekly', () => ({ useWeekly: (u: string | null) => ({ until: u }), WeeklyPane: (p: { w: { until: string | null } }) => <div data-testid="weekly">{String(p.w.until)}</div> }));
vi.mock('@/components/Docs', () => ({ Docs: (p: PageProps) => <div data-testid="docs">{p.route.query.get('health')}</div> }));

import { Review, bandOf, cmpVer, landed, rangeOf, aggOf, stat, METRICS, insights, reviewHref, daysOf, byType } from './Review';

const css = readFileSync(resolve(__dirname, 'Review.css'), 'utf8');
const NOW = new Date(2026, 10, 19, 12).getTime();
const DAY = 864e5;
const T = (k: number, usd: number, version: string, extra: Partial<ReviewTask> = {}): ReviewTask => ({
  task: '任務' + k, project: 'fankeel', tier: null, route: ['build'], version, started: NOW - k * DAY - 36e5, ended: NOW - k * DAY, landed: true,
  usd, priced: true, ms: 36e5 * (k + 1), gateWaitMs: 6e5, backs: k % 3 === 0 ? 1 : 0, sessions: ['s' + k],
  stages: [{ stage: 'build', ms: 36e5, usd, mainUsd: usd / 2, agentUsd: usd / 2, types: { implementer: usd / 2 } }], ...extra,
});
const DATA: ReviewData = { at: NOW,
  tasks: [T(1, 10, '0.246.0'), T(2, 20, '0.241.0'), T(3, 30, '0.235.0'), T(4, 40, '0.231.0'), T(40, 99, '0.200.0'), { ...T(5, 5, '0.246.0'), ended: null }, T(6, 0, '0.246.0', { priced: false })],
  versions: [{ version: '0.231.0', date: NOW - 10 * DAY }, { version: '0.241.0', date: NOW - 3 * DAY }, { version: '0.246.0', date: NOW - 1.5 * DAY }],
  metrics: [], missing: ['verify 失敗'],
};
const route = (tab: string, q = '') => ({ page: 'review', tab, query: new URLSearchParams(q) }) as unknown as PageProps['route'];
const props = (tab: string, q = ''): PageProps => ({ data: { sessions: [], nonce: 'n1' }, load: {} as PageProps['load'], now: NOW, route: route(tab, q), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() });
const stub = (body: () => Response) => { const f = vi.fn(async () => body()); vi.stubGlobal('fetch', f); return f; };
const ok = (j: unknown) => ({ ok: true, status: 200, text: async () => JSON.stringify(j) }) as unknown as Response;

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
// jsdom lays nothing out: give the sub-tab row its box and its last tab's end, in content coordinates, at a scroll offset.
const tabs = (nav: HTMLElement, scrollWidth: number, clientWidth: number, end: number, scrollLeft: number) => {
  Object.defineProperties(nav, { scrollWidth: { configurable: true, value: scrollWidth }, clientWidth: { configurable: true, value: clientWidth }, clientLeft: { configurable: true, value: 0 }, scrollLeft: { configurable: true, value: scrollLeft } });
  const rect = (left: number, right: number) => () => ({ left, right, x: left, y: 0, top: 0, bottom: 44, width: right - left, height: 44, toJSON() {} }) as DOMRect;
  nav.getBoundingClientRect = rect(0, clientWidth);
  (nav.lastElementChild as HTMLElement).getBoundingClientRect = rect(end - scrollLeft - 80, end - scrollLeft);
};
// jsdom has no ResizeObserver: a stub whose callbacks the test fires.
const installRO = () => {
  const cbs: (() => void)[] = [];
  vi.stubGlobal('ResizeObserver', class { constructor(cb: () => void) { cbs.push(cb); } observe() {} disconnect() {} });
  return () => { for (const cb of cbs) cb(); };
};

describe('篩選與指標', () => {
  it('the lazy entry hangs Review on window.__fkLazy', async () => {
    await import('../lazy/review');
    expect((window as unknown as { __fkLazy: { review: { Review: unknown } } }).__fkLazy.review.Review).toBe(Review);
  });
  it('keeps unpriced tasks and missing gate waits out of the medians', () => {
    const ts = [T(1, 10, '0.24'), T(2, 30, '0.24'), T(3, 0, '0.24', { priced: false, gateWaitMs: null })];
    expect(stat(METRICS[0], ts, 'median')).toEqual({ v: 20, n: 2 });
    expect(stat(METRICS[2], ts, 'median').n).toBe(2);
  });
  it('bands ten minors into one line and compares versions numerically', () => {
    expect(bandOf('0.246.0')).toBe('0.24x');
    expect(bandOf('0.30.1')).toBe('0.3x');
    expect(cmpVer('0.24', '0.3')).toBeGreaterThan(0);
  });
  it('turns p, from/to and v into one range', () => {
    const r7 = rangeOf(new URLSearchParams('p=7d'), DATA.versions, NOW);
    expect(r7.to - r7.from + 1).toBe(7 * DAY);
    const c = rangeOf(new URLSearchParams('p=custom&from=2026-11-01&to=2026-11-02'), DATA.versions, NOW);
    expect(c.from).toBe(new Date(2026, 10, 1).getTime());
    expect(rangeOf(new URLSearchParams('v=0.24x,0.23x'), DATA.versions, NOW).versions).toEqual(['0.231.0', '0.246.0']);
  });
  it('keeps landed tasks inside the window and the version span', () => {
    const r = rangeOf(new URLSearchParams('v=0.24x'), DATA.versions, NOW);
    expect(landed(DATA.tasks, r).map((t) => t.task)).toEqual(['任務1', '任務2', '任務6']);
  });
  it('uses the metric list\'s algorithm, median when it is not listed', () => {
    const ts = DATA.tasks.slice(0, 3);
    expect(stat(METRICS[0], ts, aggOf(DATA, 'usd')).v).toBe(20);
    const mean = { ...DATA, metrics: [{ key: 'usd', label: '$/任務', agg: 'mean' as const, unit: 'usd' as const }] };
    expect(stat(METRICS[0], [T(1, 10, '0.24'), T(2, 20, '0.24'), T(3, 60, '0.24')], aggOf(mean, 'usd')).v).toBe(30);
  });
  it('every insight carries a count and an evidence link that keeps the period', () => {
    const r = rangeOf(new URLSearchParams('p=30d'), DATA.versions, NOW);
    const xs = insights(METRICS[0], DATA, r);
    expect(xs.length).toBeGreaterThan(2);
    for (const x of xs) { expect(x.n).toMatch(/^n=\d/); expect(x.to).toBeTruthy(); }
    expect(reviewHref('dashboard', new URLSearchParams('p=7d&junk=1'), { focus: 'pn-cost-task' })).toMatch(/p=7d&focus=pn-cost-task$/);
  });
});

describe('Review', () => {
  it('shows the metric row with the median and the not-collected tile', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('overview')} />);
    expect((await screen.findByRole('button', { name: /\$\/任務/ })).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: /\$\/任務/ }).textContent).toContain('$25.00');
    expect(screen.getByText('未收集')).toBeTruthy();
    expect(document.querySelectorAll('[data-block="rv-chart"] circle.rv-dot').length).toBe(4);
  });
  it('sub-tab links carry the shared period and versions, and Explore gets the same range', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('overview', 'p=7d&v=0.24x')} />);
    const link = await screen.findByRole('link', { name: '探索' });
    expect(link.getAttribute('href')).toContain('p=7d&v=0.24x');
    cleanup();
    render(<Review {...props('explore', 'v=0.24x')} />);
    expect((await screen.findByTestId('explore')).textContent).toMatch(/\|0\.241\.0\.\.0\.246\.0$/);
  });
  it('marks every sub-tab ready under the review root and hands SpendTab the page', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('spend')} />);
    expect((await screen.findByTestId('spend')).textContent).toBe('page');
    expect(document.querySelector('[data-block="review"] [data-block="rv-spend"]')).toBeTruthy();
    // 就緒 block 逐個寫全名：拼字串的 rv- 前綴會讓 css-dead 把所有 rv-* class 當成有人用。
    for (const [tab, block] of [['overview', 'rv-overview'], ['explore', 'rv-explore'], ['weekly', 'rv-weekly'], ['health', 'rv-health']]) {
      cleanup();
      render(<Review {...props(tab)} />);
      await waitFor(() => expect(document.querySelector('[data-block="review"] [data-block="' + block + '"]')).toBeTruthy());
    }
  });
  it('mounts weekly and docs health without the shared filter', () => {
    stub(() => ok(DATA));
    render(<Review {...props('weekly', 'until=2026-10-30')} />);
    expect(screen.getByTestId('weekly').textContent).toBe('2026-10-30');
    expect(screen.queryByRole('group', { name: /期間/ })).toBeNull();
    cleanup();
    render(<Review {...props('health')} />);
    expect(screen.getByTestId('docs').textContent).toBe('1');
  });
  it('says why when review.json fails, and reads again', async () => {
    const f = stub(() => ({ ok: false, status: 500, text: async () => 'boom' }) as unknown as Response);
    render(<Review {...props('overview')} />);
    fireEvent.click(await screen.findByRole('button', { name: /重新讀取紀錄/ }));
    await waitFor(() => expect(f).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('alert').textContent).toContain('500');
  });
  it('first use points to the work page', async () => {
    stub(() => ok({ ...DATA, tasks: [] }));
    render(<Review {...props('overview')} />);
    expect((await screen.findByRole('link', { name: /去工作頁/ })).getAttribute('href')).toBeTruthy();
  });
  it('an insight link keeps a custom period and marks its origin with ins', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('overview', 'p=custom&from=2026-11-01&to=2026-11-19')} />);
    const a = (await screen.findAllByRole('link', { name: /^看依據/ }))[0];
    const q = new URLSearchParams(a.getAttribute('href')!.split('?')[1]);
    expect([q.get('p'), q.get('from'), q.get('to'), q.get('ins')]).toEqual(['custom', '2026-11-01', '2026-11-19', a.closest('li')!.getAttribute('data-ins')]);
    cleanup();
    render(<Review {...props('overview', 'ins=ms-0')} />);
    expect((await screen.findByRole('button', { name: /時長/ })).getAttribute('aria-pressed')).toBe('true');
    expect([...document.querySelectorAll('[data-hot]')].map((e) => e.getAttribute('data-ins'))).toEqual(['ms-0']);
  });
  it('Review.css has no class nothing names', () => {
    const { scan } = createRequire(import.meta.url)('../../../scripts/css-dead.js') as { scan: (d: string[]) => { dead: Array<{ file: string; name: string }> } };
    expect(css.length).toBeGreaterThan(0);
    expect(scan([resolve(__dirname, '..')]).dead.filter((d) => d.file.replace(/\\/g, '/').endsWith('/Review.css')).map((d) => d.name)).toEqual([]);
  });
});

describe('SubNav', () => {
  const lastQ = (p: PageProps) => new URLSearchParams(String((p.go as ReturnType<typeof vi.fn>).mock.calls.at(-1)?.[0]).split('?')[1]);
  it('marks only the active sub-tab with aria-current', () => {
    stub(() => ok(DATA));
    render(<Review {...props('spend')} />);
    expect(screen.getAllByRole('link').filter((l) => l.getAttribute('aria-current') === 'page').map((l) => l.textContent)).toEqual(['花費']);
  });
  it('a preset period drops a custom from and to, and keeps v', () => {
    stub(() => ok(DATA));
    const p = props('explore', 'p=custom&from=2026-11-01&to=2026-11-02&v=0.24x');
    render(<Review {...p} />);
    expect(screen.getByRole('button', { name: '自訂期間' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: '7d' }));
    expect(lastQ(p).toString()).toBe('p=7d&v=0.24x');
  });
  it('the version list joins picked lines with a comma and clears back to all', async () => {
    stub(() => ok(DATA));
    const p = props('overview', 'v=0.24x');
    render(<Review {...p} />);
    await screen.findByText(/明細涵蓋/);
    fireEvent.click(document.getElementById('rv-ver-btn')!);
    fireEvent.click(screen.getByRole('option', { name: '0.23x' }));
    expect(lastQ(p).get('v')).toBe('0.24x,0.23x');
    fireEvent.click(screen.getByRole('option', { name: '0.24x' }));
    expect(lastQ(p).has('v')).toBe(false);
  });
  it('the custom form writes p=custom with its dates and closes', () => {
    stub(() => ok(DATA));
    const p = props('overview');
    render(<Review {...p} />);
    fireEvent.click(screen.getByRole('button', { name: '自訂期間' }));
    fireEvent.change(screen.getByLabelText('從'), { target: { value: '2026-11-03' } });
    fireEvent.change(screen.getByLabelText('到'), { target: { value: '2026-11-09' } });
    fireEvent.click(screen.getByRole('button', { name: '套用' }));
    expect(lastQ(p).toString()).toBe('p=custom&from=2026-11-03&to=2026-11-09');
    expect(document.querySelector('form.rv-cal')).toBeNull();
  });
  it('Escape closes a popup and puts focus back on its button', () => {
    stub(() => ok(DATA));
    render(<Review {...props('overview')} />);
    for (const id of ['rv-ver-btn', 'rv-cal-btn']) {
      fireEvent.click(document.getElementById(id)!);
      expect(document.getElementById(id)!.getAttribute('aria-expanded')).toBe('true');
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(document.getElementById(id)!.getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement?.id).toBe(id);
    }
  });
  it('tap targets are 44px at every width, 8px apart, and the bar pins only on wide screens', () => {
    // render 審查在 412 與 1280 都量且 mobile:false（lib/probes/a11y.js），pointer: coarse 從不中。
    const flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const top = flat.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '');
    const body = (sel: string) => [...top.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1].split(',').map((x) => x.trim()).includes(sel)).map((m) => m[2]).join(';');
    for (const sel of ['.rv-tab', '.rv-chip', '.rv-seg button', '.rv-opt']) expect(body(sel), sel).toMatch(/min-block-size:\s*44px/);
    expect(body('.rv-seg button')).toMatch(/min-inline-size:\s*44px/);
    expect(body('.rv-ev')).toMatch(/inline-size:\s*44px;\s*block-size:\s*44px/);
    for (const sel of ['.rv-tabs', '.rv-seg', '.rv-pop']) expect(body(sel), sel).toMatch(/(^|;)\s*gap:\s*8px/);
    expect(body('.rv-cal input')).toMatch(/min-block-size:\s*44px/);
    expect(body('.rv-tabs')).toMatch(/overflow-x:\s*auto/);
    expect(body('.rv-tabs')).toMatch(/min-inline-size:\s*0/);
    expect(body('.rv-tabs')).toMatch(/max-inline-size:\s*100%/);
    // 分頁和容器一樣高、又是捲動容器：沒有這圈 padding，焦點框（offset 2px）會被裁掉。
    expect(body('.rv-tabs')).toMatch(/(^|;)\s*padding:\s*4px/);
    expect(body('.rv-tab')).toMatch(/flex:\s*none/);
    expect(body('.rv-sub')).not.toMatch(/sticky/);
    expect(flat).toMatch(/@media \(min-width: 640px\) \{\s*\.rv-sub \{[^}]*position: sticky/);
    expect(flat).not.toMatch(/pointer:\s*coarse/);
  });
});

describe('儀表板', () => {
  it('buckets landed tasks by day', () => {
    const r = { from: NOW - 3 * DAY, to: NOW };
    const d = daysOf(DATA.tasks.filter((t) => t.ended != null && t.ended >= r.from), r);
    expect(d.length).toBe(4);
    expect(d.reduce((s, x) => s + x.ts.length, 0)).toBe(3);
  });
  it('splits spend into the main session and each agent type', () => {
    const rows = byType(DATA.tasks.slice(0, 2));
    expect(rows.map((r) => r.type).sort()).toEqual(['implementer', '主 session']);
    expect(rows.find((r) => r.type === 'implementer')!.tot).toBe(15);
  });
  it('draws the tiles, the panels and the not-collected gaps', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('dashboard')} />);
    await screen.findByRole('heading', { name: '每個落地任務的花費' });
    expect(document.querySelector('[data-block="review"] [data-block="rv-dashboard"]')).toBeTruthy();
    expect(document.querySelectorAll('[data-block="rv-stats"] a').length).toBe(6);
    for (const id of ['pn-cost-task', 'pn-duration', 'pn-agent-cost', 'pn-gate-wait', 'pn-back-rate', 'pn-landed', 'pn-dispatch', 'pn-model-cost']) expect(document.getElementById(id)).toBeTruthy();
    expect(screen.getAllByText('未收集').length).toBeGreaterThanOrEqual(2);
  });
  it('moves one crosshair across every panel with the arrow keys', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('dashboard', 'p=7d')} />);
    const svg = (await screen.findByRole('img', { name: /每天落地任務的花費/ }));
    const before = document.querySelector('#pn-duration .rv-tip')!.textContent;
    fireEvent.keyDown(svg, { key: 'ArrowLeft' });
    expect(document.querySelector('#pn-duration .rv-tip')!.textContent).not.toBe(before);
  });
  it('keeps the crosshair on a day that exists when the period gets shorter', async () => {
    stub(() => ok(DATA));
    const { rerender } = render(<Review {...props('dashboard', 'p=30d')} />);
    await screen.findByRole('heading', { name: '每個落地任務的花費' });
    rerender(<Review {...props('dashboard', 'p=7d')} />);
    expect(document.querySelector('#pn-duration .rv-tip')!.textContent).toMatch(/^11\/19 · /);
  });
  it('lands an insight on its panel with a way back to the sentence', async () => {
    stub(() => ok(DATA));
    // 總覽的證據連結用 ins 標出處（from 是自訂期間的鍵），回到總覽也帶 ins。
    render(<Review {...props('dashboard', 'p=30d&focus=pn-cost-task&ins=usd-1')} />);
    await screen.findByRole('heading', { name: '每個落地任務的花費' });
    expect(document.getElementById('pn-cost-task')!.hasAttribute('data-target')).toBe(true);
    expect(screen.getByRole('link', { name: /回到總覽/ }).getAttribute('href')).toMatch(/p=30d&ins=usd-1$/);
  });
  it('opens one panel full width, split by version line, newest line first', async () => {
    stub(() => ok({ ...DATA, tasks: [...DATA.tasks, T(8, 5, '', { version: null })] }));
    render(<Review {...props('dashboard', 'drill=usd')} />);
    const rows = await screen.findAllByRole('row');
    expect(rows.map((r) => r.querySelector('th')?.textContent)).toEqual(['版本線', '0.24x', '0.23x', '沒有版本']);
    expect(screen.getByRole('link', { name: '回到儀表板' })).toBeTruthy();
  });
  it('dashboard CSS: 44px targets, 12px tile gap, wrapping panel headers, scrolling tables, two tiles a row under 640px', () => {
    const flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const top = flat.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '');
    const body = (sel: string) => [...top.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1].split(',').map((x) => x.trim()).includes(sel)).map((m) => m[2]).join(';');
    for (const sel of ['.rv-st', '.rv-from']) expect(body(sel), sel).toMatch(/min-block-size:\s*44px/);
    expect(body('.rv-from')).not.toMatch(/position:\s*absolute/);
    expect(body('.rv-stats')).toMatch(/(^|;)\s*gap:\s*12px/);
    expect(body('.rv-pn-h')).toMatch(/flex-wrap:\s*wrap/);
    expect(body('.rv-dt-wrap')).toMatch(/overflow-x:\s*auto/);
    expect(flat).toMatch(/@media \(max-width: 639px\) \{\s*\.rv-stats \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  });
  const tip = (id: string) => document.querySelector('#' + id + ' .rv-tip')!.textContent;
  const rect = (width: number) => ({ left: 0, top: 0, x: 0, y: 0, width, height: 196, right: width, bottom: 196, toJSON() {} }) as DOMRect;
  it('the spend tile, the agent stack and the type table count only priced tasks, like the overview', async () => {
    const data = { ...DATA, tasks: [...DATA.tasks, T(0, 50, '0.246.0', { priced: false })] };
    stub(() => ok(data));
    render(<Review {...props('dashboard')} />);
    await screen.findByRole('heading', { name: '每個落地任務的花費' });
    const ov = insights(METRICS[0], data, rangeOf(new URLSearchParams(), data.versions, NOW));
    const main = ov.find((x) => x.text.startsWith('主 session'))!;
    const tile = [...document.querySelectorAll('[data-block="rv-stats"] a')].find((a) => a.textContent!.includes('總花費'))!;
    expect(tile.querySelector('.rv-m-v')!.textContent).toBe(/\$[\d,]+$/.exec(main.n)![0]);
    const tot = (type: string) => Number([...document.querySelectorAll('#pn-dispatch tbody tr')].find((tr) => tr.querySelector('th')!.textContent === type)!.querySelectorAll('td')[1].textContent!.slice(1));
    expect([tot('主 session'), tot('implementer')]).toEqual([50, 50]);
    expect(main.text).toBe('主 session 自己佔 ' + Math.round((100 * tot('主 session')) / (tot('主 session') + tot('implementer'))) + '%');
    // 準星預設在最後一天，那天只有沒量到花費的任務 0。
    expect(tip('pn-agent-cost')).toBe('11/19 · 主 session $0.00 · implementer $0.00 · 其他 $0.00');
  });
  it('the gate tile and the gate band leave out tasks with no gate wait', async () => {
    stub(() => ok({ ...DATA, tasks: [T(1, 10, '0.246.0'), T(0, 10, '0.246.0', { gateWaitMs: null }), T(2, 10, '0.241.0', { gateWaitMs: null })] }));
    render(<Review {...props('dashboard')} />);
    await screen.findByRole('heading', { name: '每個落地任務的花費' });
    const tile = [...document.querySelectorAll('[data-block="rv-stats"] a')].find((a) => a.textContent!.includes('gate 等你'))!;
    expect(tile.querySelector('.rv-m-v')!.textContent).toBe('10 分');
    expect(tip('pn-gate-wait')).toBe('11/19 · 1 個 · — · p90 —');
  });
  it('draws release marks on the day of the release', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('dashboard', 'p=7d')} />);
    const svg = await screen.findByRole('img', { name: /每天落地任務的花費/ });
    const w = Number(svg.getAttribute('viewBox')!.split(' ')[2]), x = (i: number) => (44 + (i + 0.5) * ((w - 54) / 7)).toFixed(1);
    // 0.241.0 在 11/16（第 3 天）開 0.24x 這條線；0.246.0 在 11/17 晚上（第 5 天）同一條線，只畫短刻度。
    const at = (sel: string) => [...svg.querySelectorAll(sel)].map((l) => Number(l.getAttribute('x1')).toFixed(1));
    expect(at('.rv-rel')).toEqual([x(3)]);
    expect(at('.rv-tick')).toEqual([x(5)]);
    expect([...svg.querySelectorAll('text')].some((t) => t.textContent === '0.24x' && Number(t.getAttribute('x')).toFixed(1) === x(3))).toBe(true);
  });
  it('a period longer than 120 days draws its last 120 days, says so, and keeps release marks inside the plot', async () => {
    const q = 'p=custom&from=2026-05-03&to=2026-11-19';
    const d = daysOf([T(150, 1, '0.2'), T(0, 1, '0.2')], rangeOf(new URLSearchParams(q), DATA.versions, NOW));
    expect(d.length).toBe(120);
    expect(d[119].t).toBe(new Date(2026, 10, 19).getTime());
    expect(d.flatMap((x) => x.ts.map((t) => t.task))).toEqual(['任務0']);
    stub(() => ok(DATA));
    render(<Review {...props('dashboard', q)} />);
    await screen.findByRole('heading', { name: '每個落地任務的花費' });
    expect(screen.getByText(/只畫最後 120 天/)).toBeTruthy();
    const marks = [...document.querySelectorAll('.rv-pgrid svg')].flatMap((s) => [...s.querySelectorAll('.rv-rel, .rv-tick')].map((l) => [Number(l.getAttribute('x1')), Number(s.getAttribute('viewBox')!.split(' ')[2])]));
    expect(marks.length).toBeGreaterThan(0);
    for (const [x, w] of marks) { expect(x).toBeGreaterThanOrEqual(44); expect(x).toBeLessThanOrEqual(w - 10); }
  });
  it('a drill with nothing to split says so instead of an empty chart and a header-only table', async () => {
    stub(() => ok({ ...DATA, tasks: DATA.tasks.map((t) => ({ ...t, gateWaitMs: null })) }));
    render(<Review {...props('dashboard', 'drill=gateWaitMs')} />);
    await screen.findByRole('link', { name: '回到儀表板' });
    expect(document.querySelector('[data-view="drill"] [data-state="empty"]')!.textContent).toContain('gate 等你');
    expect(document.querySelector('[data-view="drill"] svg.rv-svg')).toBeNull();
    expect(document.querySelector('[data-view="drill"] table')).toBeNull();
  });
  it('only the focused chart\'s readout is a live region', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('dashboard', 'p=7d')} />);
    const svg = await screen.findByRole('img', { name: /每天落地任務的時長/ });
    act(() => (svg as unknown as HTMLElement).focus());
    fireEvent.keyDown(svg, { key: 'ArrowLeft' });
    expect([...document.querySelectorAll('.rv-pgrid .rv-tip')].filter((p) => p.getAttribute('aria-live') !== 'off').map((p) => [p.closest('section')!.id, p.getAttribute('aria-live')])).toEqual([['pn-duration', 'polite']]);
    expect(document.querySelector('.rv-pgrid [role="status"]')).toBeNull();
  });
  it('a chart names its keys, and Home, End and Escape move the crosshair', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('dashboard', 'p=7d')} />);
    const svg = await screen.findByRole('img', { name: /每天落地任務的時長/ });
    expect(svg.getAttribute('aria-keyshortcuts')).toBe('ArrowLeft ArrowRight Home End Escape');
    expect(document.getElementById(svg.getAttribute('aria-describedby')!)!.textContent).toMatch(/Home.*End.*Esc/);
    fireEvent.keyDown(svg, { key: 'Home' });
    expect(tip('pn-duration')).toMatch(/^11\/13 · /);
    fireEvent.keyDown(svg, { key: 'End' });
    expect(tip('pn-duration')).toMatch(/^11\/19 · /);
    fireEvent.keyDown(svg, { key: 'Home' });
    fireEvent.keyDown(svg, { key: 'Escape' });
    expect(tip('pn-duration')).toMatch(/^11\/19 · /);
  });
  it('the pointer previews a day, leaving goes back to the pinned day, and a click or tap pins it', async () => {
    stub(() => ok(DATA));
    render(<Review {...props('dashboard', 'p=7d')} />);
    const svg = await screen.findByRole('img', { name: /每天落地任務的花費/ });
    const w = Number(svg.getAttribute('viewBox')!.split(' ')[2]), at = (i: number) => 44 + (i + 0.5) * ((w - 54) / 7);
    svg.getBoundingClientRect = () => rect(w);
    fireEvent.pointerMove(svg, { clientX: at(1) });
    expect(tip('pn-duration')).toMatch(/^11\/14 · /);
    fireEvent.pointerLeave(svg);
    expect(tip('pn-duration')).toMatch(/^11\/19 · /);
    fireEvent.click(svg, { clientX: at(2) });
    fireEvent.pointerLeave(svg);
    expect(tip('pn-duration')).toMatch(/^11\/15 · /);
    expect(css.replace(/\/\*[\s\S]*?\*\//g, '')).toMatch(/\.rv-dc \{[^}]*touch-action: pan-y/);
  });
  it('axis labels stay 10px or more on screen: .rv-ax is at least 10px and every chart draws at its own pixel width', async () => {
    const flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(Number(/\.rv-ax \{[^}]*font-size: (\d+)px/.exec(flat)![1])).toBeGreaterThanOrEqual(10);
    expect([...flat.matchAll(/@media[^{]*\{((?:[^{}]*\{[^}]*\})*)\s*\}/g)].some((m) => m[1].includes('.rv-ax'))).toBe(false);
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(rect(338));
    try {
      stub(() => ok(DATA));
      for (const [tab, q, sel] of [['dashboard', '', '.rv-pgrid svg.rv-svg'], ['dashboard', 'drill=usd', '[data-view="drill"] svg.rv-svg'], ['overview', '', '[data-block="rv-chart"] svg.rv-svg']]) {
        cleanup();
        render(<Review {...props(tab, q)} />);
        await waitFor(() => expect(document.querySelector(sel)).toBeTruthy());
        expect(new Set([...document.querySelectorAll(sel)].map((s) => s.getAttribute('viewBox')!.split(' ')[2])), tab + q).toEqual(new Set(['338']));
      }
    } finally { spy.mockRestore(); }
  });
});

describe('render 審查 h-fix1：軸字、分頁列、總覽大圖', () => {
  const box = (width: number) => ({ left: 0, top: 0, x: 0, y: 0, width, height: 196, right: width, bottom: 196, toJSON() {} }) as DOMRect;
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const top = flat.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '');
  const body = (sel: string, src = top) => [...src.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1].split(',').map((x) => x.trim()).includes(sel)).map((m) => m[2]).join(';');
  const narrow = /@media \(max-width: 639px\) \{((?:[^{}]*\{[^}]*\})*)\s*\}/.exec(flat)?.[1] ?? '';
  const xs = (ts: Element[]) => ts.map((t) => Number(t.getAttribute('x')));
  const gaps = (v: number[]) => v.slice(1).map((x, i) => x - v[i]);
  async function at338(tab: string, q: string, sel: string) {
    stub(() => ok(DATA));
    render(<Review {...props(tab, q)} />);
    await waitFor(() => expect(document.querySelector(sel)).toBeTruthy());
    return document.querySelector(sel)!;
  }
  it('dashboard date labels on a 338px chart over 90 days sit 40px or more apart, the first day labelled', async () => {
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(box(338));
    try {
      const svg = await at338('dashboard', 'p=90d', '#pn-cost-task svg.rv-svg');
      const days = [...svg.querySelectorAll('text.rv-ax')].filter((t) => t.getAttribute('y') === '190');
      expect(days[0].textContent).toBe('8/22');
      expect(xs(days)[0]).toBeCloseTo(44 + 0.5 * (284 / 90), 5);
      expect(Math.min(...gaps(xs(days)))).toBeGreaterThanOrEqual(40);
    } finally { spy.mockRestore(); }
  });
  it('release labels that crowd keep the newest and drop any within 40px, the release lines stay', async () => {
    const versions = [...DATA.versions, { version: '0.251.0', date: NOW - 2 * DAY }, { version: '0.261.0', date: NOW - DAY }];
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(box(338));
    try {
      stub(() => ok({ ...DATA, versions }));
      render(<Review {...props('dashboard', 'p=30d')} />);
      const svg = await screen.findByRole('img', { name: /每天落地任務的花費/ });
      const labels = [...svg.querySelectorAll('text.rv-ax')].filter((t) => /x$/.test(t.textContent!));
      expect(labels.map((t) => t.textContent)).toEqual(['0.23x', '0.26x']);
      expect(Math.min(...gaps(xs(labels)))).toBeGreaterThanOrEqual(40);
      expect(svg.querySelectorAll('.rv-rel').length).toBe(4);
    } finally { spy.mockRestore(); }
  });
  it('a plot with nothing to show draws no y-axis labels, a plot with values keeps them', async () => {
    stub(() => ok({ ...DATA, tasks: DATA.tasks.map((t) => ({ ...t, gateWaitMs: null })) }));
    render(<Review {...props('dashboard')} />);
    await screen.findByRole('heading', { name: 'gate 等你' });
    const yAxis = (sel: string) => document.querySelectorAll(sel + ' text.rv-ax[text-anchor="end"]').length;
    expect(yAxis('#pn-gate-wait')).toBe(0);
    expect(yAxis('#pn-cost-task')).toBe(5);
    cleanup();
    render(<Review {...props('overview', 'ins=gateWaitMs-0')} />);
    await waitFor(() => expect(document.querySelector('[data-block="rv-chart"] svg')).toBeTruthy());
    expect(yAxis('[data-block="rv-chart"]')).toBe(0);
  });
  it('the overview chart labels its x axis with dates 40px or more apart, the first day first', async () => {
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(box(338));
    try {
      const svg = await at338('overview', 'p=30d', '[data-block="rv-chart"] svg.rv-svg');
      const days = [...svg.querySelectorAll('text.rv-ax')].filter((t) => /^\d+\/\d+$/.test(t.textContent!));
      expect(days.length).toBeGreaterThan(1);
      expect(days[0].textContent).toBe('10/21');
      expect(Math.min(...gaps(xs(days)))).toBeGreaterThanOrEqual(40);
      expect(body('.rv-hero')).toMatch(/align-items:\s*start/);
    } finally { spy.mockRestore(); }
  });
  it('the sub-tab row hides its scrollbar and scrolls the current tab into view', () => {
    expect(body('.rv-tabs')).toMatch(/scrollbar-width:\s*none/);
    // 412 寬的子分頁列收成三行：分頁一行、版本與期間一行、涵蓋一行小字。
    expect(body('.rv-sub .rv-sp', narrow)).toMatch(/display:\s*none/);
    expect(body('.rv-cov', narrow)).toMatch(/min-block-size:\s*0/);
    const seen: Element[] = [];
    const had = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element) { seen.push(this); };
    try {
      stub(() => ok(DATA));
      render(<Review {...props('health')} />);
      expect(seen.map((e) => e.textContent)).toContain('文件健康');
    } finally { Element.prototype.scrollIntoView = had; }
  });
  it('on a phone the panel headers keep their spacer: only the sub-tab row drops it', () => {
    expect(body('.rv-sp', narrow)).toBe('');
    expect(body('.rv-sub .rv-sp', narrow)).toMatch(/display:\s*none/);
  });
  it('on a phone the sub-tab row shows a chevron at its end while more tabs sit past the edge, and none at the end', () => {
    expect(body('.rv-tabs::after', narrow)).toMatch(/position:\s*sticky/);
    expect(body('.rv-tabs::after', narrow)).toMatch(/inset-inline-end:\s*0/);
    expect(body('.rv-tabs::after', narrow)).toMatch(/pointer-events:\s*none/);
    expect(body('.rv-tabs::after', narrow)).toMatch(/opacity:\s*0/);
    expect(body('.rv-tabs[data-more]::after', narrow)).toMatch(/opacity:\s*1/);
    stub(() => ok(DATA));
    render(<Review {...props('overview')} />);
    const nav = document.querySelector('.rv-tabs') as HTMLElement;
    expect(nav.getAttribute('data-more')).toBe(null);
    // 600px of content in a 380px row: the 32px chevron sits after the last tab, so the tabs end at 568.
    tabs(nav, 600, 380, 568, 0);
    fireEvent.scroll(nav);
    expect(nav.getAttribute('data-more')).toBe('');
    tabs(nav, 600, 380, 568, 220);
    fireEvent.scroll(nav);
    expect(nav.getAttribute('data-more')).toBe(null);
  });
  it('a sub-tab row whose tabs just fit shows no chevron, though the chevron itself makes it scroll', () => {
    const fire = installRO();
    stub(() => ok(DATA));
    render(<Review {...props('overview')} />);
    const nav = document.querySelector('.rv-tabs') as HTMLElement;
    tabs(nav, 412, 380, 380, 0);
    act(() => fire());
    expect(nav.getAttribute('data-more')).toBe(null);
  });
  it('the sub-tab row re-measures when it is resized, without a scroll', () => {
    const fire = installRO();
    stub(() => ok(DATA));
    render(<Review {...props('overview')} />);
    const nav = document.querySelector('.rv-tabs') as HTMLElement;
    expect(nav.getAttribute('data-more')).toBe(null);
    tabs(nav, 600, 380, 568, 0);
    act(() => fire());
    expect(nav.getAttribute('data-more')).toBe('');
    tabs(nav, 600, 700, 568, 0);
    act(() => fire());
    expect(nav.getAttribute('data-more')).toBe(null);
  });
});
