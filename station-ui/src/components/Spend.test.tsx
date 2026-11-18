// station-ui/src/components/Spend.test.tsx — 花費頁（Flows F5，done when：圖與 KPI 合計一致）。
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Spend } from './Spend';
import { dayAt, when } from '@/lib/spend';
import type { PageProps, StationData } from '@/lib/route';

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
function draw(over: Partial<PageProps> = {}) {
  const props: PageProps = { data: DATA, load: OK, now: NOW, route: { page: 'spend', parts: [], query: new URLSearchParams('tab=detail') }, go: vi.fn(), reload: vi.fn(), openGate: vi.fn(), ...over };
  return { ...render(<Spend {...props} />), props };
}
const sums = (c: HTMLElement) => [...c.querySelectorAll('[data-sum]')].map((e) => e.getAttribute('data-sum'));

describe('Spend', () => {
  it('the KPI, the legend and the day table add up to one total', () => {
    const { container } = draw();
    expect(sums(container)).toEqual(['6.07', '6.07', '6.07', '6.07', '6.07', '6.07']);
    const parts = [...container.querySelectorAll('.sp-legend .sp-key-val')].map((e) => Number(e.textContent!.replace(/[$,]/g, '')));
    expect(parts.reduce((a, b) => a + b, 0)).toBeCloseTo(6.07, 2);
  });
  it('a fall against the range before is 少花 with its icon, and the machine-wide total is a note beside it', async () => {
    const { container } = draw();
    const delta = container.querySelector('.sp-delta')!;
    expect([delta.getAttribute('data-dir'), delta.textContent, Boolean(delta.querySelector('svg'))]).toEqual(['down', '少花 $3.93', true]);
    expect(await screen.findByText('$9.50')).toBeTruthy();
  });
  it('上週 with nothing spent draws the empty plot, and the range buttons carry set-range', () => {
    const { container } = draw();
    const btns = container.querySelectorAll('[data-action="set-range"]');
    expect(btns).toHaveLength(4);
    fireEvent.click(btns[1]);
    expect([btns[1].getAttribute('aria-pressed'), sums(container)[0]]).toEqual(['true', '0.00']);
    expect(container.querySelector('.sp-empty-plot')?.textContent).toContain('沒有花費');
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
    expect([sums(container).length, [...new Set(sums(container))]]).toEqual([6, ['6.07']]);
    expect(container.querySelector('[data-block="spend-kinds"] [data-kind="unsplit"]')?.textContent).toContain('$0.40');
  });
  it('the top list goes by task or by session, a session opening its conversation', () => {
    const { container } = draw();
    expect(container.querySelector('[data-action="open-task"]')?.getAttribute('href')).toBe('#/sessions?task=' + encodeURIComponent('甲任務'));
    fireEvent.click(container.querySelector('[data-topby="session"]')!);
    expect(container.querySelector('[data-action="open-talk"]')?.getAttribute('href')).toBe('#/s/aaaaaaaa-1/talk');
  });
  it('every top-list link carries a title naming the whole name and where it goes', () => {
    const { container } = draw();
    const titles = (action: string) => [...container.querySelectorAll(`[data-block="spend-top"] [data-action="${action}"]`)].map((a) => a.getAttribute('title') ?? '');
    const task = titles('open-task');
    expect(task.length).toBeGreaterThan(0);
    expect(task.every((t) => /^.+ — 開這個 task 的 session 列表$/.test(t))).toBe(true);
    expect(task[0]).toBe('甲任務 — 開這個 task 的 session 列表');
    fireEvent.click(container.querySelector('[data-topby="session"]')!);
    const talk = titles('open-talk');
    expect(talk.length).toBeGreaterThan(0);
    expect(talk.every((t) => /^.+ — 開 session [\w-]{1,8} 的對話$/.test(t))).toBe(true);
    expect(talk[0]).toBe('甲任務 — 開 session aaaaaaaa 的對話');
  });
  it('quota is a summary per account, a spent one flagged, linking the 7d and 5h routes', () => {
    const q = draw({ route: { page: 'spend', parts: ['quota7'], query: new URLSearchParams() } }).container.querySelector('[data-block="spend-quota"]')!;
    expect([q.getAttribute('data-focus'), q.querySelector('[data-q="out"] .sp-flag')?.textContent]).toEqual(['quota7', '已用完']);
    expect([...q.querySelectorAll('.sp-links a')].map((a) => a.getAttribute('href'))).toEqual(['#/spend/quota7', '#/spend/quota5h']);
  });
  // Seven tasks of seven agent types at x.111 each: the rounded parts fall a cent short, so the cent lands on 其餘.
  const many = { ...DATA, sessions: Array.from({ length: 7 }, (_, i) => ({ id: `m${i}`, task: `任務${i}`, project: 'p', account: '4 12:00', days: [row(0, 'agent', `t${i}`, five(7 - i + 0.111, 0))] })) } as unknown as StationData;
  const money = (c: HTMLElement, block: string) => {
    const t = c.querySelector(`[data-block="${block}"]`)!, amt = (r: Element) => r.querySelector('.sp-num')!.textContent!;
    const sum = [...t.querySelectorAll('tbody tr, .sp-rest')].reduce((n, r) => n + Number(amt(r).replace(/[$,]/g, '')), 0);
    return [t.querySelector('.sp-rest th')?.textContent, t.querySelector('.sp-rest') && amt(t.querySelector('.sp-rest')!), sum.toFixed(2), t.querySelector('[data-sum]')?.getAttribute('data-sum')];
  };
  it('past five tasks or six types the rest is one 其餘 row, and the amounts still add up to data-sum', () => {
    const { container } = draw({ data: many });
    expect(money(container, 'spend-top')).toEqual(['其餘 2 個 task', '$3.23', '28.78', '28.78']);
    expect(money(container, 'spend-types')).toEqual(['其餘 1 種：t6', '$1.12', '28.78', '28.78']);
    fireEvent.click(container.querySelector('[data-topby="session"]')!);
    expect(money(container, 'spend-top')).toEqual(['其餘 2 個 session', '$3.23', '28.78', '28.78']);
  });
  it('the top list toggle says which is on, and a session row says it opens the conversation', () => {
    const { container } = draw();
    const on = () => ['task', 'session'].map((k) => container.querySelector(`[data-topby="${k}"]`)!.getAttribute('aria-pressed'));
    const meta = () => container.querySelector('[data-block="spend-top"] tbody .sp-meta')?.textContent;
    expect([on(), meta()]).toEqual([['true', 'false'], 'fankeel · 1 個 session · 實驗室']);
    fireEvent.click(container.querySelector('[data-topby="session"]')!);
    expect([on(), meta()]).toEqual([['false', 'true'], 'aaaaaaaa · fankeel · 實驗室 · 打開看對話']);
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
    const { container } = draw();
    const shown = () => [...container.querySelectorAll('[data-block="spend-quota"] li')].map((li) => li.getAttribute('data-q') ?? li.textContent);
    const unknown = '這段期間 $0.40 花在沒記到帳號的 session，不在任何一個帳號的額度裡。';
    expect(shown()).toEqual(['out', 'ok', unknown]);
    fireEvent.click(container.querySelector('[data-action="set-account"][data-acc="4 12:00"]')!);
    expect(shown()).toEqual(['out']);
    fireEvent.click(container.querySelector('[data-action="set-account"][data-acc="unknown"]')!);
    expect(shown()).toEqual([unknown]);
  });
  it('a range with nothing spent says so in each table, every 合計 still there at $0.00', () => {
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-range="lastweek"]')!);
    const cell = (b: string) => container.querySelector(`[data-block="${b}"] tbody td`)?.textContent;
    expect([cell('spend-kinds'), cell('spend-top'), cell('spend-types')]).toEqual(['這段期間沒有用量，五種成分都是 0。換一段有 session 跑過的區間。',
      '這段期間沒有花到錢的 task。換一段區間，或把帳號切回「全部帳號」。', '這段期間主 session 與 agent 都沒有花費。']);
    expect(sums(container)).toEqual(Array(6).fill('0.00'));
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
    fireEvent.click(container.querySelector('[data-action="set-account"][data-acc="4 12:00"]')!);
    expect(sums(container)).toEqual(['5.00', '5.00', '5.00', '5.00', '5.00', '5.00']);
    expect(container.querySelector('[data-block="spend-kpi"] .sp-note')).toBeNull();
  });
  it('復原 after a rename writes the old name back and says so', async () => {
    const { container, props } = draw();
    rename(container, 'Enter');
    fireEvent.click(await screen.findByRole('button', { name: '復原' }));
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
  it('自訂 starts from the range on screen, and a 到 before 從 is an alert', () => {
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-range="custom"]')!);
    const from = container.querySelector('#sp-from') as HTMLInputElement, to = container.querySelector('#sp-to') as HTMLInputElement;
    expect([from.value, to.value, screen.queryByRole('alert')]).toEqual([d(-29), d(0), null]);
    fireEvent.change(to, { target: { value: d(-31) } });
    expect([screen.getByRole('alert').textContent, to.getAttribute('aria-invalid')]).toEqual([`「到」早於「從」：把「到」改成 ${d(-29).slice(5)} 或之後。`, 'true']);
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

describe('Spend — overview (F6: 頁頂 KPI 與額度表顯示)', () => {
  const H = 36e5;
  const home = { page: 'spend' as const, parts: [], query: new URLSearchParams() };
  const acc1 = { key: '4 12:00', wd: 4, hm: '12:00', uuids: [], pp7: null, forecast: { pct: 65, resets: NOW + 2 * 864e5, out: NOW + 864e5 }, steps7: [{ from: 0, to: 1, v: 50 }, { from: 1, to: 2, v: 65 }],
    windows: [{ start: NOW - 2 * H, end: NOW + 3 * H, steps: [{ from: NOW - 2 * H, to: NOW - H, v: 20 }, { from: NOW - H, to: NOW, v: 38 }] }], out5: NOW + 2 * H };
  const acc2 = { key: '5 03:00', wd: 5, hm: '03:00', uuids: [], pp7: null, forecast: { pct: 40, resets: NOW + 3 * 864e5, out: null }, windows: [] };
  const sessions = (DATA.sessions as unknown as Record<string, unknown>[]).map((s, i) => ({ ...s, state: i === 0 ? 'live' : 'stale', updated: NOW - i * H }));
  const LIVE = { ...DATA, sessions, quota: { accounts: [acc1, acc2] } } as unknown as StationData;
  const block = (c: HTMLElement, b: string) => c.querySelector(`[data-block="${b}"]`)!;
  it('opens on 要你做的事, four KPI tiles that close on the range total, and the quota table', () => {
    const { container } = draw({ data: LIVE, route: home });
    expect(block(container, 'spend-head').textContent).toContain('實驗室 會在重設前用完：5h 約 11:00（估），7d 週三 09:00。可以換到「週五 03:00 重置的帳號」。');
    const kpi = block(container, 'spend-kpi');
    expect(kpi.getAttribute('data-sum')).toBe('6.07');
    for (const s of ['剩 62%', '約 11:00 用完（估） · 12:00 重設', '剩 35%', '週三 09:00 用完 · 週四 09:00 重設', '$6.07', '$3.75']) expect(kpi.textContent).toContain(s);
    const trs = [...block(container, 'spend-quota').querySelectorAll('tbody tr')];
    expect([trs.map((tr) => tr.getAttribute('data-tone')), trs[0].textContent?.includes('使用中'), trs[1].textContent?.includes('沒在用')]).toEqual([['low', 'ok'], true, true]);
    expect(block(container, 'spend-chart')).toBeNull();
  });
  it('a card shows four rows and folds the rest into one line, its amounts adding to the total', () => {
    const crowd = { ...LIVE, sessions: Array.from({ length: 7 }, (_, i) => ({ id: `m${i}`, task: `任務${i}`, project: 'p', account: '4 12:00', days: [row(0, 'agent', `t${i}`, five(7 - i + 0.111, 0))] })) } as unknown as StationData;
    const { container } = draw({ data: crowd, route: home });
    const card = (b: string) => [block(container, b).querySelectorAll('.sp-row').length, block(container, b).querySelector('.sp-rest-line')?.textContent, block(container, b).querySelector('[data-sum]')?.getAttribute('data-sum')];
    expect([card('spend-top'), card('spend-types'), card('spend-kinds')]).toEqual([[4, '其餘 3 個 · $6.34', '28.78'], [4, '其餘 3 種 · $6.34', '28.78'], [1, undefined, '28.78']]);
    expect(block(container, 'spend-top').querySelector('[data-action="open-task"]')?.getAttribute('href')).toBe('#/sessions?task=' + encodeURIComponent('任務0'));
  });
  it('a top-list task name too long for its row keeps the whole name in its title', () => {
    const { container } = draw({ route: home });
    const a = block(container, 'spend-top').querySelector('[data-action="open-task"]');
    expect([a?.textContent, a?.getAttribute('title')]).toEqual(['甲任務', '甲任務']);
  });
  it('with every account lasting to its reset the banner says nothing is waiting', () => {
    const calm = { ...LIVE, quota: { accounts: [acc2] } } as unknown as StationData;
    expect(block(draw({ data: calm, route: home }).container, 'spend-head').textContent).toContain('沒有要你處理的：每個帳號照現在的速度都撐得到重設。');
  });
  it('the account select narrows the tiles to that account', () => {
    const { container } = draw({ data: LIVE, route: home });
    fireEvent.change(container.querySelector('#sp-acc')!, { target: { value: '5 03:00' } });
    const kpi = block(container, 'spend-kpi');
    expect([kpi.getAttribute('data-sum'), kpi.textContent?.includes('剩 60%'), kpi.textContent?.includes('5h 額度 · 週五 03:00 重置的帳號')]).toEqual(['0.67', true, true]);
  });
  it('看全部 is the detail view: the chart and the tables, a way back, and the section it was opened at', () => {
    const { container } = draw({ data: LIVE, route: { page: 'spend', parts: [], query: new URLSearchParams('tab=detail&at=kinds') } });
    expect([Boolean(block(container, 'spend-chart')), Boolean(container.querySelector('#sp-kinds-h')), container.querySelector('.sp-back')?.getAttribute('href')]).toEqual([true, true, '#/spend']);
  });
  it('at 412px the cards are tabs (spend-tabs): only the picked card shows, the others carry hidden; wide, none is hidden', () => {
    const panes = (c: HTMLElement) => [...c.querySelectorAll('.sp-pane')].map((p) => [p.getAttribute('data-pane'), (p as HTMLElement).hidden]);
    expect(panes(draw({ data: LIVE, route: home }).container).every(([, h]) => h === false)).toBe(true);
    cleanup();
    const mm = vi.spyOn(window, 'matchMedia').mockImplementation((q: string) => ({ matches: /max-width: 640px/.test(q) ? 412 <= 640 : false, media: q, onchange: null,
      addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false }) as unknown as MediaQueryList);
    try {
      const { container } = draw({ data: LIVE, route: home });
      expect(block(container, 'spend-tabs')).not.toBeNull();
      expect(panes(container)).toEqual([['quota', false], ['top', true], ['types', true], ['kinds', true]]);
      const tab = [...block(container, 'spend-tabs').querySelectorAll<HTMLElement>('button, [role="tab"]')].find((b) => b.textContent?.startsWith('最貴的任務'))!;
      fireEvent.click(tab);
      expect(panes(container)).toEqual([['quota', true], ['top', false], ['types', true], ['kinds', true]]);
    } finally { mm.mockRestore(); }
  });
  it('the cards turn into tabs when the window narrows past 640px after the page is drawn', () => {
    let narrow = false, on: (() => void) | null = null;
    const mm = vi.spyOn(window, 'matchMedia').mockImplementation((q: string) => ({ get matches() { return narrow; }, media: q, onchange: null,
      addEventListener(_t: string, f: () => void) { on = f; }, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false }) as unknown as MediaQueryList);
    try {
      const { container } = draw({ data: LIVE, route: home });
      const hidden = () => [...container.querySelectorAll<HTMLElement>('.sp-pane')].map((p) => p.hidden);
      expect(hidden()).toEqual([false, false, false, false]);
      narrow = true;
      act(() => on?.());
      expect(hidden()).toEqual([false, true, true, true]);
    } finally { mm.mockRestore(); }
  });
  it('看全部 opened before the data arrives scrolls to its section once the data is in', () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
    try {
      const route = { page: 'spend' as const, parts: [], query: new URLSearchParams('tab=detail&at=kinds') };
      const { container, rerender, props } = draw({ data: null, load: { loading: true, hasData: false, error: null, readAt: null }, route });
      expect(container.querySelector('#sp-kinds-h')).toBeNull();
      rerender(<Spend {...props} data={LIVE} load={OK} />);
      expect(scroll.mock.contexts.map((e) => (e as Element).id)).toContain('sp-kinds-h');
    } finally { scroll.mockRestore(); }
  });
  it('a poll that swaps in new data while hasData stays true does not scroll to the section again', () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView');
    try {
      const route = { page: 'spend' as const, parts: [], query: new URLSearchParams('tab=detail&at=kinds') };
      const { rerender, props } = draw({ data: LIVE, route });
      const hits = () => scroll.mock.contexts.filter((e) => (e as Element).id === 'sp-kinds-h').length;
      expect(hits()).toBe(1);
      rerender(<Spend {...props} data={{ ...LIVE, nonce: 'n2' } as StationData} load={{ ...OK, readAt: NOW + 5000 }} />);
      expect(hits()).toBe(1);
    } finally { scroll.mockRestore(); }
  });
});

describe('Spend — styles', () => {
  const rule = (sel: string) => { const at = css.indexOf(sel + ' {'); return at < 0 ? '' : css.slice(at, css.indexOf('}', at)); };
  it('under a coarse pointer every hand-rolled control is at least 44px', () => {
    const coarse = (css.split('@media (pointer: coarse)')[1] ?? '').split('\n')[0];
    const tall = coarse.slice(0, coarse.indexOf('}'));
    for (const sel of ['.sp-seg button', '.sp-input', '.sp-more summary', '.sp-name a', '.sp-links a']) expect(tall).toContain(sel);
    expect(tall).toContain('min-block-size: 44px');
    expect(coarse).toMatch(/\.sp-icon-btn \{ inline-size: 44px; block-size: 44px; \}/);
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
  it('the overview is four tiles across and a two-by-two card grid, one column below 1100px', () => {
    expect(rule('.sp-kpis')).toMatch(/grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)/);
    expect(rule('.sp-cards')).toMatch(/grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
    expect(css).toMatch(/@media \(max-width: 1100px\) \{[^\n]*\.sp-cards \{ grid-template-columns: minmax\(0, 1fr\); \}/);
    expect(css).toMatch(/@media \(max-width: 640px\) \{[^\n]*\.sp-kpis \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/);
  });
  it('a card row and the back link are 44px under a coarse pointer too', () => {
    const coarse = (css.split('@media (pointer: coarse)')[1] ?? '').split('\n')[0];
    for (const sel of ['.sp-row-t a', '.sp-back']) expect(coarse.slice(0, coarse.indexOf('}'))).toContain(sel);
  });
  it('a card row link clips with an ellipsis, not a hard cut', () => {
    expect(css).toMatch(/\.sp-row-t a \{ display: block;[^}]*overflow: hidden; text-overflow: ellipsis; white-space: nowrap;/);
  });
});
