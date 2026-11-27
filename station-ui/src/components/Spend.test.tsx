// station-ui/src/components/Spend.test.tsx — 花費頁（Flows F5，done when：圖與 KPI 合計一致）。
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SpendTab } from './Spend';
import { dayAt, when } from '@/lib/spend';
import { hrefOf } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import type { Range, ReviewData, ReviewTask } from '@/lib/review';

// vitest blanks every .css import, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Spend.css'), 'utf8');
const NOW = new Date(2026, 10, 17, 9).getTime();
const d = (k: number) => dayAt('2026-11-17', k);
const five = (cr: number, out: number) => ({ cacheRead: cr, cacheWrite1h: 0, cacheWrite5m: 0, output: out, input: 0 });
const row = (k: number, who: string, type: string | null, cost: ReturnType<typeof five>) => ({ day: d(k), stage: 'build', model: 'claude-opus-5-5', who, type, tokens: five(1e6, 1e4), cost, usd: null });
const DATA = {
  nonce: 'n1', pricesVerified: '2026-11-04', prices: { 'claude-opus-5-5': { input: 5, output: 25, cacheRead: 0.5, cacheWrite5m: 6.25, cacheWrite1h: 10 } },
  profiles: { machine: { values: { 'station.accounts': '4 12:00=實驗室' } } },
  quota: { accounts: [{ key: '4 12:00', wd: 4, hm: '12:00', uuids: ['1e4feb89aaaa'], forecast: { pct: 100, resets: NOW + 2 * 864e5, out: null }, windows: [], pp7: 112.4 },
    { key: '5 03:00', wd: 5, hm: '03:00', uuids: [], forecast: { pct: 40, resets: NOW + 3 * 864e5, out: null }, windows: [], pp7: null }] },
  sessions: [
    { id: 'aaaaaaaa-1', task: '甲任務', project: 'fankeel', account: '4 12:00', days: [row(0, 'main', null, five(1.25, 2.5)), row(-1, 'agent', 'planner', five(0.5, 0.75)), row(-60, 'main', null, five(3, 0))],
      spans: [{ day: d(0), stage: 'build', who: 'main', ms: 36e5 }] },
    { id: 'bbbbbbbb-2', task: '乙任務', project: 'ils', account: '5 03:00', days: [row(-3, 'main', null, five(0.333, 0.334)), row(-35, 'main', null, five(10, 0))] },
    { id: 'cccccccc-3', task: null, project: '', account: null, days: [{ day: d(-2), stage: null, model: 'x', who: 'main', type: null, tokens: null, cost: null, usd: 0.4 }] },
  ],
} as unknown as StationData;
const OK = { loading: false, hasData: true, error: null, readAt: NOW };
const reply = (url: string) => (url.startsWith('/station/spend') ? JSON.stringify({ usd: 9.5, sessions: 4 }) : 'ok');
// A url starting with `down` answers 503, so a test can fail one endpoint and keep the other.
let down = '';
const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => (down && url.startsWith(down) ? { ok: false, status: 503, text: async (): Promise<string> => 'down' }
  : { ok: true, status: 200, text: async (): Promise<string> => reply(url), json: async (): Promise<unknown> => JSON.parse(reply(url)) }));
beforeEach(() => { down = ''; fetchMock.mockClear(); vi.stubGlobal('fetch', fetchMock); });
afterEach(() => vi.unstubAllGlobals());
const local = (day: string) => new Date(day + 'T00:00:00').getTime();
const RANGE: Range = { from: local(d(-29)), to: NOW };
const rt = (task: string, usd: number, k: number): ReviewTask => ({ task, project: 'fankeel', tier: 'bounded', route: ['plan', 'build', 'land'], version: '0.246.0', started: local(d(k)) + 36e6, ended: local(d(k)) + 43e6, landed: true,
  usd, priced: true, ms: 72e5, gateWaitMs: null, backs: 0, sessions: ['s-' + task.slice(0, 1)],
  stages: [{ stage: 'build', ms: 36e5, usd: usd / 2, mainUsd: usd / 4, agentUsd: usd / 4, types: { implementer: usd / 4 } }, { stage: 'plan', ms: 36e5, usd: usd / 2, mainUsd: usd / 2, agentUsd: 0, types: {} }] });
const REVIEW: ReviewData = { at: NOW, tasks: [rt('甲任務', 10, -1), rt('乙任務', 30, -2)], versions: [], metrics: [], missing: [] };
function draw(over: { view?: string; data?: StationData | null; load?: PageProps['load']; range?: Range; review?: ReviewData } = {}) {
  const props: PageProps = { data: over.data === undefined ? DATA : over.data, load: over.load ?? OK, now: NOW, route: { page: 'review', tab: 'spend', query: new URLSearchParams('view=' + (over.view ?? 'day')), legacy: 'spend', parts: [] },
    go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return { ...render(<SpendTab data={over.review ?? REVIEW} range={over.range ?? RANGE} page={props} />), props };
}
const sums = (c: HTMLElement) => [...c.querySelectorAll('[data-sum]')].map((e) => e.getAttribute('data-sum'));

describe('Spend', () => {
  it('the KPI, the legend and the day table add up to one total', () => {
    const { container } = draw();
    expect(sums(container)).toEqual(['6.07', '6.07', '6.07', '6.07']);
    const parts = [...container.querySelectorAll('.sp-legend .sp-key-val')].map((e) => Number(e.textContent!.replace(/[$,]/g, '')));
    expect(parts.reduce((a, b) => a + b, 0)).toBeCloseTo(6.07, 2);
  });
  it('a fall against the range before is 少花 with its icon, and the machine-wide total is a note beside it', async () => {
    const { container } = draw();
    const delta = container.querySelector('.sp-delta')!;
    expect([delta.getAttribute('data-dir'), delta.textContent, Boolean(delta.querySelector('svg'))]).toEqual(['down', '少花 $3.93', true]);
    expect(await screen.findByText('$9.50')).toBeTruthy();
  });
  it('time as bar height disables the splits time has none of and retitles the chart', () => {
    const { container } = draw();
    fireEvent.click(screen.getByText('時間', { selector: 'button' }));
    const sel = container.querySelector('#sp-dim') as HTMLSelectElement;
    expect([...sel.options].filter((o) => o.disabled).map((o) => o.value)).toEqual(['model', 'kind', 'type']);
    expect(screen.getByRole('heading', { name: '每天跑多久' })).toBeTruthy();
  });
  it('thirty day columns, the last one in the tab order, each with a tooltip of its parts', () => {
    const { container } = draw();
    const hits = container.querySelectorAll('.sp-hit');
    expect([hits.length, hits[29].getAttribute('tabindex')]).toEqual([30, '0']);
    fireEvent.mouseEnter(hits[28]);
    expect(container.querySelector('.sp-tip')?.textContent).toMatch(/11-16.*實驗室\$1\.25.*合計\$1\.25/);
  });
  it('renaming an account posts the machine profile with both its keys and says what it remembered', async () => {
    const { container, props } = draw();
    fireEvent.click(container.querySelector('[data-action="rename"]')!);
    const input = container.querySelector('#sp-ren') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Lab' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(props.reload).toHaveBeenCalled());
    const body = new URLSearchParams(String(fetchMock.mock.calls.find(([u]) => u === '/profile')![1]!.body));
    expect([body.get('nonce'), body.get('scope'), body.get('key'), body.get('value')]).toEqual(['n1', 'machine', 'station.accounts', '4 12:00=Lab;1e4feb89=Lab']);
    expect(screen.getByRole('status').textContent).toContain('已記住：Lab');
    expect(container.querySelector('.sp-legend')?.textContent).toContain('Lab');
  });
});

describe('Spend — where the money went', () => {
  it('every table under the chart closes on the KPI total (圖與 KPI 合計一致)', () => {
    const { container } = draw();
    expect([sums(container).length, [...new Set(sums(container))]]).toEqual([4, ['6.07']]);
    expect(container.querySelector('[data-block="spend-kinds"] [data-kind="unsplit"]')?.textContent).toContain('$0.40');
  });
  it('用量與額度 sums up each account, a spent one flagged, with no links to the old quota pages', () => {
    const q = draw({ view: 'use' }).container.querySelector('[data-block="spend-quota"]')!;
    expect([q.querySelector('[data-q="out"] .sp-flag')?.textContent, q.querySelector('a')]).toEqual(['已用完', null]);
  });
  it('a range with nothing spent draws the empty plot, every 合計 at $0.00 and the kinds table says so', () => {
    const { container } = draw({ range: { from: local(d(-13)), to: local(d(-7)) } });
    expect(sums(container)).toEqual(Array(4).fill('0.00'));
    expect(container.querySelector('.sp-empty-plot')?.textContent).toContain('沒有花費');
    expect(container.querySelector('[data-block="spend-kinds"] tbody td')?.textContent).toBe('這段期間沒有用量，五種成分都是 0。換一段有 session 跑過的區間。');
  });
  const qa = (k: number, forecast: { pct: number; resets: number | null; out: number | null } | null) => ({ key: `${k} 09:00`, wd: k, hm: '09:00', uuids: [], forecast, windows: [], pp7: null });
  const lines = (data: StationData) => [...draw({ data }).container.querySelectorAll('[data-block="spend-quota"] li[data-q]')]
    .map((li) => [li.getAttribute('data-q'), li.querySelector('.sp-flag')?.textContent ?? null, li.querySelector('.sp-q-line')?.textContent]);
  const day = 864e5;
  it('each quota account says whether it runs out before its reset', () => {
    const data = { ...DATA, quota: { accounts: [qa(1, { pct: 70, resets: NOW + 3 * day, out: NOW + day }), qa(2, { pct: 20, resets: NOW + 2 * day, out: null }), qa(3, null)] } } as unknown as StationData;
    expect(lines(data)).toEqual([
      ['warn', '會在重置前用完', `照近 24 小時的速度，${when(NOW + day)} 用完，比${when(NOW + 3 * day)} 重置早。`],
      ['ok', null, `照近 24 小時的速度，${when(NOW + 2 * day)} 重置前用不完。`],
      ['none', null, '還沒有 7d 讀數：這個帳號的 session 跑起來，pane 才會寫。'],
    ]);
  });
  it('a quota with no known reset time says so in a sentence of its own', () => {
    const data = { ...DATA, quota: { accounts: [qa(1, { pct: 70, resets: null, out: NOW + day }), qa(2, { pct: 20, resets: null, out: null })] } } as unknown as StationData;
    expect(lines(data).map((x) => x[2])).toEqual([`照近 24 小時的速度，${when(NOW + day)} 用完。重置時間不明。`, '照近 24 小時的速度，用不完。重置時間不明。']);
  });
  it('the quota narrows to the picked account, the unaccounted spend shown only under 全部帳號 or 未知帳號', () => {
    const { container } = draw({ view: 'use' });
    const shown = () => [...container.querySelectorAll('[data-block="spend-quota"] li')].map((li) => li.getAttribute('data-q') ?? li.textContent);
    const unknown = '這段期間 $0.40 花在沒記到帳號的 session，不在任何一個帳號的額度裡。';
    expect(shown()).toEqual(['out', 'ok', unknown]);
    fireEvent.change(container.querySelector('#sp-acc')!, { target: { value: '4 12:00' } });
    expect(shown()).toEqual(['out']);
    fireEvent.change(container.querySelector('#sp-acc')!, { target: { value: 'unknown' } });
    expect(shown()).toEqual([unknown]);
  });
});

describe('Spend — controls', () => {
  const rename = (c: HTMLElement, key: string) => {
    fireEvent.click(c.querySelector('[data-action="rename"]')!);
    const input = c.querySelector('#sp-ren') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Lab' } });
    fireEvent.keyDown(input, { key });
  };
  const shownName = (c: HTMLElement) => c.querySelector('.sp-legend [data-key="4 12:00"] .sp-key-name')?.textContent;
  it('picking one account narrows every total to it and drops the machine-wide note', async () => {
    const { container } = draw();
    expect(await screen.findByText('$9.50')).toBeTruthy();
    fireEvent.change(container.querySelector('#sp-acc')!, { target: { value: '4 12:00' } });
    expect(sums(container)).toEqual(['5.00', '5.00', '5.00', '5.00']);
    expect(container.querySelector('[data-block="spend-kpi"] .sp-note')).toBeNull();
  });
  it('復原 after a rename writes the old name back and says so', async () => {
    const { container, props } = draw();
    rename(container, 'Enter');
    // 44px at every width, like the hand-rolled controls: the shadcn sm size is 32px unless the pointer is coarse.
    expect((await screen.findByRole('button', { name: '復原' })).className.split(' ')).toContain('h-11');
    fireEvent.click(screen.getByRole('button', { name: '復原' }));
    await waitFor(() => expect(props.reload).toHaveBeenCalledTimes(2));
    const last = fetchMock.mock.calls.filter(([u]) => u === '/profile').at(-1)!;
    expect(new URLSearchParams(String(last[1]!.body)).get('value')).toBe('4 12:00=實驗室;1e4feb89=實驗室');
    expect([screen.getByRole('status').textContent, container.querySelector('[data-action="rename-undo"]'), shownName(container)]).toEqual(['已改回 實驗室。', null, '實驗室']);
  });
  it('a rename the profile will not take puts the old name back and says it was not saved', async () => {
    down = '/profile';
    const { container, props } = draw();
    rename(container, 'Enter');
    expect(await screen.findByText('名稱沒有存成功，頁面仍是舊的名字。')).toBeTruthy();
    expect(shownName(container)).toBe('實驗室');
    expect(props.reload).not.toHaveBeenCalled();
  });
  it('Esc leaves the rename without posting anything', () => {
    const { container } = draw();
    rename(container, 'Escape');
    expect([container.querySelector('#sp-ren'), shownName(container)]).toEqual([null, '實驗室']);
    expect(fetchMock.mock.calls.some(([u]) => u === '/profile')).toBe(false);
  });
  it('the chart walks day by day on arrows, Home and End, and Esc puts the tooltip away', () => {
    const { container } = draw();
    const hits = [...container.querySelectorAll<SVGRectElement>('.sp-hit')];
    hits[29].focus();
    fireEvent.keyDown(hits[29], { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(hits[28]);
    fireEvent.keyDown(hits[28], { key: 'Home' });
    expect(document.activeElement).toBe(hits[0]);
    fireEvent.keyDown(hits[0], { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(hits[0]);
    fireEvent.keyDown(hits[0], { key: 'End' });
    fireEvent.keyDown(hits[29], { key: 'ArrowRight' });
    expect([document.activeElement === hits[29], Boolean(container.querySelector('.sp-tip'))]).toEqual([true, true]);
    fireEvent.keyDown(hits[29], { key: 'Escape' });
    expect(container.querySelector('.sp-tip')).toBeNull();
  });
  it('a machine-wide total serve will not give is said as 這次讀不到, the page total untouched', async () => {
    down = '/station/spend';
    const { container } = draw();
    expect(await screen.findByText('全機 transcript 另算（usage-compare 規則）：這次讀不到（serve 回了 503）。上面的合計不受影響。')).toBeTruthy();
    expect(sums(container)[0]).toBe('6.07');
  });
});

describe('Spend — styles', () => {
  const rule = (sel: string) => { const at = css.indexOf(sel + ' {'); return at < 0 ? '' : css.slice(at, css.indexOf('}', at)); };
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const top = flat.replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*\s*\}/g, '');
  const body = (sel: string, src = top) => [...src.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1].split(',').map((x) => x.trim()).includes(sel)).map((m) => m[2]).join(';');
  it('every hand-rolled control is 44px at every width and 8px from the next', () => {
    // render 審查在 412 和 1280 都以 mobile:false 量（lib/probes/a11y.js），pointer: coarse 從不中。
    for (const sel of ['.sp-seg button', '.sp-input', '.sp-more summary', '.sp-drow > *', '.sp-crumbs button', '.sp-qchip']) expect(body(sel), sel).toMatch(/min-block-size:\s*44px/);
    expect(body('.sp-icon-btn')).toMatch(/inline-size:\s*44px;\s*block-size:\s*44px/);
    for (const sel of ['.sp-seg', '.sp-drows', '.sp-crumbs']) expect(body(sel), sel).toMatch(/(^|;)\s*gap:\s*8px/);
    expect(flat).not.toMatch(/pointer:\s*coarse/);
  });
  it('under 640px a 組成 row puts its name on a line of its own and fits the 320px reflow check', () => {
    const narrow = /@media \(max-width: 639px\) \{((?:[^{}]*\{[^}]*\})*)\s*\}/.exec(flat)?.[1] ?? '';
    const row = body('.sp-drow > *', narrow);
    const cols = /grid-template-columns:\s*([^;]+)/.exec(row)?.[1] ?? '';
    const least = (t: string) => { const m = /^minmax\(([^,]+),/.exec(t); const v = m ? m[1] : t; return v.endsWith('rem') ? parseFloat(v) * 16 : parseFloat(v) || 0; };
    const tracks = cols.match(/minmax\([^)]*\)|\S+/g) ?? [];
    const gap = Number(/column-gap:\s*(\d+)px/.exec(row)?.[1] ?? 12);
    // a11y 在寬 320 量橫捲（捲軸佔 15px，剩 305）；回顧內文左右各 24px。
    expect(tracks.length).toBe(5);
    expect(tracks.reduce((s, t) => s + least(t), 0) + gap * (tracks.length - 1)).toBeLessThanOrEqual(305 - 48);
    expect(body('.sp-drow > * > :nth-child(2)', narrow)).toMatch(/grid-area:\s*1 \/ 2 \/ 2 \/ 5/);
    expect(body('.sp-drow > * > :nth-child(3)', narrow)).toMatch(/grid-area:\s*2 \/ 2/);
  });
  it('the empty chart and every overlay sit on logical insets only', () => {
    expect(rule('.sp-empty-plot')).toMatch(/inset-block: 0 40px; inset-inline: 56px 0/);
    expect(css).not.toMatch(/(^|[\s;{])(inset|top|left|right|bottom):/m);
  });
  it('the empty-chart message sits on an opaque plate so a gridline cannot strike through it', () => {
    expect(css).toMatch(/\.sp-empty-plot p \{[^}]*background: var\(--card, var\(--background\)\)/);
  });
  it('at 412px the chart scrolls inside .sd-scroll at a width its axis text can be read at', () => {
    const { container } = draw();
    expect(container.querySelector('.sp-plot')?.parentElement?.classList.contains('sd-scroll')).toBe(true);
    expect(rule('.sp-plot')).toMatch(/min-inline-size: 48rem/);
  });
});

describe('SpendTab — 組成、檢視與路線', () => {
  const names = (c: HTMLElement) => [...c.querySelectorAll('[data-block="drill-all"] .sp-drow-t')].map((e) => e.textContent);
  it('組成 opens on every task, dearest first; a task opens its stages in route order, a stage its agent types, and 全部 goes back', () => {
    const { container } = draw({ view: 'comp' });
    expect(names(container)).toEqual(['乙任務', '甲任務']);
    fireEvent.click(container.querySelector('[data-action="drill-task"]')!);
    expect(names(container)).toEqual(['plan', 'build']);
    fireEvent.click(container.querySelectorAll('[data-action="drill-stage"]')[1]);
    expect(names(container)).toEqual(['主 session', 'implementer']);
    expect(container.querySelector('[data-action="open-dispatch"]')?.getAttribute('href')).toBe(hrefOf('work', 's-乙', 'dispatch'));
    fireEvent.click(screen.getByRole('button', { name: '全部' }));
    expect(names(container)).toEqual(['乙任務', '甲任務']);
  });
  it('the flame marks the dearest stage, not the first in route order', () => {
    const t = rt('丙任務', 10, -1);
    t.stages = [{ ...t.stages[0], usd: 8, mainUsd: 4, agentUsd: 4 }, { ...t.stages[1], usd: 2, mainUsd: 2 }];
    const { container } = draw({ view: 'comp', review: { ...REVIEW, tasks: [t] } });
    fireEvent.click(container.querySelector('[data-action="drill-task"]')!);
    const hot = [...container.querySelectorAll('[data-block="drill-all"] .sp-drow')].filter((r) => r.querySelector('.sp-hot svg'));
    expect([names(container), hot.map((r) => r.querySelector('.sp-drow-t')?.textContent)]).toEqual([['plan', 'build'], ['build']]);
  });
  it('a range that drops the drilled task goes back to every task', () => {
    const { container, props, rerender } = draw({ view: 'comp' });
    fireEvent.click(container.querySelector('[data-action="drill-task"]')!);
    expect(names(container)).toEqual(['plan', 'build']);
    rerender(<SpendTab data={REVIEW} range={{ from: local(d(-1)), to: NOW }} page={props} />);
    expect(names(container)).toEqual(['甲任務']);
    expect(screen.queryByText('乙任務')).toBeNull();
    expect(screen.queryByRole('button', { name: '全部' })).toBeNull();
  });
  it('the session view links each row to its conversation in 工作', () => {
    const { container } = draw({ view: 'comp' });
    fireEvent.click(container.querySelector('[data-by="session"]')!);
    expect(container.querySelector('[data-block="drill-all"] [data-action="open-talk"]')?.getAttribute('href')).toBe(hrefOf('work', 'aaaaaaaa-1', 'chat'));
  });
  it('哪種做法比較貴 groups the landed tasks by route, the median per task', () => {
    const row = draw({ view: 'comp' }).container.querySelector('[data-block="spend-routes"] tbody tr')!;
    expect([...row.querySelectorAll('.sp-num')].map((e) => e.textContent)).toEqual(['$20.00', '2']);
  });
  it('the views switch panes, and the 7d chip opens 用量與額度', () => {
    const { container } = draw({ view: 'comp' });
    const shown = () => [...container.querySelectorAll<HTMLElement>('.sp-pane')].filter((p) => !p.hidden).map((p) => p.dataset.pane);
    expect(shown()).toEqual(['comp']);
    fireEvent.click(container.querySelector('[data-view="day"]')!);
    expect(shown()).toEqual(['day']);
    fireEvent.click(container.querySelector('[data-action="open-quota"]')!);
    expect(shown()).toEqual(['use']);
  });
});
