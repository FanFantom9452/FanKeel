// covers: v3-review#review-spend
// covers: v3-review#spend-controls
// covers: v3-review#spend-table
// covers: v3-review#spend-detail
// station-ui/src/v3/review/Spend.test.tsx — 回顧・花費：hash query 組成唯一一條 /station/v3/spend、表格加其他、model 的單價收一格、選中一列的細節、Esc 回到全部、兩頁登記。
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { getJson, usePoll } from '../api';
import { registerPage } from '../pages';
import { goV3 } from '../route';
import type { SpendPayload } from '../types';
import { LONG } from './fixtures';
import { levelOf, pairOf, pathOf, ReviewSpend, specOf, topOf } from './Spend';

vi.mock('../api', () => ({ usePoll: vi.fn(), getJson: vi.fn(() => Promise.resolve({ quota: [{ key: 'a2', name: '帳號 2' }] })) }));
vi.mock('../route', () => ({ goV3: vi.fn() }));
vi.mock('../pages', () => ({ registerPage: vi.fn() }));
const DAYS = Array.from({ length: 30 }, (_, i) => new Date(2026, 9, 29 + i, 12).toISOString().slice(0, 10));
const SID = '0f3c9a1e-2b4d-4c6e-8f00-123456789abc';
const row = (key: string, label: string, usd: number, prices: SpendPayload['rows'][number]['prices'] = null) => ({ key, label, usd, pct: usd / 9673.29, main: usd * 0.4, agent: usd * 0.6, spark: DAYS.map((_, i) => (i === 20 ? 400 : 50)), prices });
const P: SpendPayload = { days: 30, by: 'task', account: null, total: 9673.29, avgPerDay: 322.44, rows: [row('t1', 'TODO 全表盤點', 3323.45), row('t2', LONG, 458.43)], other: { n: 310, usd: 5891.41 }, selected: null,
  detail: { label: '全部', daily: DAYS.map((day) => ({ day, usd: 300 })), kinds: { cacheRead: 5000, cacheWrite1h: 2500, cacheWrite5m: 1200, output: 900, input: 73.29 }, models: { 'claude-opus-4-5': 9000, 'claude-haiku-4-5': 673.29 },
    agents: { '主 session': 4000, implementer: 3000, reviewer: 1500, Explore: 700, planner: 300, verifier: 173.29 }, heat: { stages: ['build', 'plan', 'design'], days: DAYS, cells: [DAYS.map((_, i) => (i === 3 ? 80 : 10)), DAYS.map(() => 2), DAYS.map(() => 0)] } } };
const poll = (p: SpendPayload | null, error: string | null = null) => vi.mocked(usePoll).mockReturnValue({ data: p, error, loading: false });
const page = (q: string) => render(<ReviewSpend id={null} query={new URLSearchParams(q)} />);
const last = () => vi.mocked(goV3).mock.calls.at(-1)!;
const h3s = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
// Vite 把字面的 new URL('…', import.meta.url) 改寫成 http 資產網址；經過變數才保留 file:。
const here = import.meta.url;
const CSS = readFileSync(fileURLToPath(new URL('./spend.css', here)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
afterEach(() => vi.clearAllMocks());

describe('ReviewSpend', () => {
  it('builds one /station/v3/spend path from the hash query; pairs, top-N plus 其他, five heat levels', () => {
    expect(pathOf(specOf(new URLSearchParams('days=90&by=model&account=a2&row=m1')))).toBe('/station/v3/spend?days=90&by=model&account=a2&row=m1');
    expect(specOf(new URLSearchParams('days=5&by=x'))).toEqual({ days: 30, by: 'task', account: null, row: null });
    expect([pairOf('kind'), pairOf('model'), pairOf('stage')]).toEqual([['models', 'agents'], ['kinds', 'agents'], ['kinds', 'models']]);
    expect(topOf({ a: 5, b: 4, c: 3, d: 2, e: 1, f: 1 }, 4).map((x) => x.key)).toEqual(['a', 'b', 'c', 'd', '其他 2 個']);
    expect([0, 0.4, 1, 2, 5, 10].map((v) => levelOf(v, 10))).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it('lists the rows plus 其他, picks a row through the hash, and offers the accounts', async () => {
    poll(P);
    const { container } = page('by=task');
    expect(vi.mocked(usePoll).mock.calls[0][0]).toBe('/station/v3/spend?days=30&by=task');
    expect(screen.getByText('$9,673.29')).toBeTruthy();
    expect(container.querySelector('[data-block="review-spend"] [data-block="spend-table"] .f4-rest')?.textContent).toMatch(/^其他 310 個/);
    expect(screen.getByText('沒選任何一列，所以是全部')).toBeTruthy();
    expect(screen.getByText('主 session $4,000.00 · agent 與 workflow $5,673.29')).toBeTruthy();
    expect(screen.getByTitle(LONG).className).toBe('f4-name');
    fireEvent.click(screen.getByTitle('TODO 全表盤點').closest('button')!);
    expect(String(vi.mocked(goV3).mock.calls[0][2])).toBe('by=task&row=t1');
    expect(await screen.findByRole('option', { name: '帳號 2' })).toBeTruthy();
  });
  it('by model folds the five prices into one 單價 cell that opens in place', () => {
    poll({ ...P, by: 'model', rows: [row('claude-opus-4-5', 'claude-opus-4-5', 9000, { input: 5, output: 25, cacheRead: 0.5, cacheWrite5m: 6.25, cacheWrite1h: 10 }), row('kimi-k2', 'kimi-k2', 673.29)] });
    page('by=model');
    const b = screen.getByRole('button', { name: /^單價：input \$5\.00/ });
    expect(b.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(b);
    expect(document.getElementById('f4-p-claude-opus-4-5')?.textContent).toContain('cache write 1h$10.00');
    expect((screen.getByRole('button', { name: '不在價目表' }) as HTMLButtonElement).disabled).toBe(true);
  });
  it('a selected session outside the top 8 heads the detail from detail.label, links its task page, and Escape clears it', () => {
    poll({ ...P, by: 'session', selected: SID, detail: { ...P.detail, label: LONG + ' · 0f3c9a1e' } });
    page('by=session&row=' + SID);
    expect(screen.getByRole('heading', { name: LONG + ' · 0f3c9a1e' })).toBeTruthy();
    expect(document.querySelector('.f4-what')?.textContent).toBe('選中的 session');
    expect(document.body.textContent!.match(/0f3c9a1e/g)).toHaveLength(1);
    expect(screen.getByText('主 session $4,000.00 · agent 與 workflow $5,673.29')).toBeTruthy();
    expect(screen.getByRole('link', { name: /開這個任務的任務頁/ }).getAttribute('href')).toBe('#/task/' + SID);
    expect(screen.getByText(/哪天哪個 stage 花最多/)).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(String(last()[2])).toBe('by=session');
  });
  it('by session a row names itself once: the label from the endpoint already carries the id', () => {
    const lbl = 'TODO 全表盤點 · 0f3c9a1e';
    poll({ ...P, by: 'session', selected: SID, rows: [row(SID, lbl, 3323.45)], detail: { ...P.detail, label: lbl } });
    page('by=session&row=' + SID);
    expect(document.querySelector('.f4-name')?.textContent).toBe(lbl);
    expect(document.querySelector('.f4-what')?.textContent).toBe('選中的 session');
    expect(document.body.textContent!.match(/0f3c9a1e/g)).toHaveLength(2);
  });
  it('the period and 依什麼分 segments write the hash and drop the selected row', () => {
    poll({ ...P, selected: 't1' });
    page('days=90&account=a2&row=t1&by=task');
    fireEvent.click(within(screen.getByRole('group', { name: '期間' })).getByRole('button', { name: '7d' }));
    expect(last()[0]).toBe('spend');
    expect(String(last()[2])).toBe('days=7&account=a2&by=task');
    fireEvent.click(within(screen.getByRole('group', { name: '依什麼分' })).getByRole('button', { name: 'model' }));
    expect(String(last()[2])).toBe('days=90&account=a2&by=model');
  });
  it('the account select writes account and drops the row; 全部帳號 removes it', async () => {
    poll(P);
    const { unmount } = page('days=90&by=task&row=t1');
    await screen.findByRole('option', { name: '帳號 2' });
    fireEvent.change(screen.getByLabelText('帳號'), { target: { value: 'a2' } });
    expect(String(last()[2])).toBe('days=90&by=task&account=a2');
    unmount();
    page('days=90&account=a2');
    await screen.findByRole('option', { name: '帳號 2' });
    fireEvent.change(screen.getByLabelText('帳號'), { target: { value: 'all' } });
    expect(String(last()[2])).toBe('days=90');
  });
  it('clicking the selected row again, or 回到全部, takes the row out of the hash', () => {
    poll({ ...P, selected: 't1' });
    page('row=t1');
    const pick = screen.getByTitle('TODO 全表盤點').closest('button')!;
    expect(pick.getAttribute('aria-pressed')).toBe('true');
    expect(pick.closest('li')!.hasAttribute('data-on')).toBe(true);
    fireEvent.click(pick);
    expect(String(last()[2])).toBe('');
    vi.mocked(goV3).mockClear();
    fireEvent.click(screen.getByRole('button', { name: '回到全部' }));
    expect(vi.mocked(goV3).mock.calls).toHaveLength(1);
    expect(String(last()[2])).toBe('');
  });
  it('the 單價 cell closes on a second click, and changing 依什麼分 closes an open one', () => {
    poll({ ...P, by: 'model', rows: [row('claude-opus-4-5', 'claude-opus-4-5', 9000, { input: 5, output: 25, cacheRead: 0.5, cacheWrite5m: 6.25, cacheWrite1h: 10 })] });
    page('by=model');
    const b = screen.getByRole('button', { name: /^單價：/ });
    fireEvent.click(b);
    expect(b.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(b);
    expect(b.getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById('f4-p-claude-opus-4-5')).toBeNull();
    fireEvent.click(b);
    expect(document.getElementById('f4-p-claude-opus-4-5')).not.toBeNull();
    fireEvent.click(within(screen.getByRole('group', { name: '依什麼分' })).getByRole('button', { name: '任務' }));
    expect(document.getElementById('f4-p-claude-opus-4-5')).toBeNull();
  });
  it('by model, the footnote names the >100k rate only when haiku-5-5 is in the table', () => {
    poll({ ...P, by: 'model', rows: [row('claude-haiku-5-5', 'claude-haiku-5-5', 100, { input: 1, output: 5, cacheRead: 0.1, cacheWrite5m: 1.25, cacheWrite1h: 2 })] });
    const { unmount } = page('by=model');
    expect(document.querySelector('.f4-note')?.textContent).toContain('haiku-5-5 超過 100K token 的請求用 >100k 單價');
    unmount();
    poll({ ...P, by: 'model', rows: [row('kimi-k2', 'kimi-k2', 100)] });
    page('by=model');
    expect(document.querySelector('.f4-note')?.textContent).not.toContain('>100k');
  });
  it('Escape does nothing with no row in the hash, and other keys do nothing with one', () => {
    poll(P);
    const { unmount } = page('by=task');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(goV3).not.toHaveBeenCalled();
    unmount();
    page('by=task&row=t1');
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(goV3).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(String(last()[2])).toBe('by=task');
  });
  it('loading keeps both columns: a grey table and a grey detail, no alert', () => {
    poll(null);
    const { container } = page('');
    expect(container.querySelector('[data-block="spend-table"]')?.getAttribute('data-state')).toBe('loading');
    expect(container.querySelector('[data-block="spend-detail"]')?.getAttribute('data-state')).toBe('loading');
    expect(container.querySelectorAll('[aria-busy="true"]')).toHaveLength(2);
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('says why when the spend endpoint fails, and the detail column says it follows', () => {
    poll(null, 'no such session');
    const { container } = page('');
    expect(screen.getByRole('alert').textContent).toContain('no such session');
    expect(container.querySelector('[data-block="spend-detail"]')?.getAttribute('data-state')).toBe('error');
    expect(container.querySelector('[data-block="spend-detail"]')?.textContent).toContain('細節跟著花費一起讀');
  });
  it('an empty period says so in the table and the detail, with no box, chart or heat grid', () => {
    const zero = { cacheRead: 0, cacheWrite1h: 0, cacheWrite5m: 0, output: 0, input: 0 };
    poll({ ...P, days: 7, total: 0, avgPerDay: 0, rows: [], other: { n: 0, usd: 0 }, selected: null, detail: { label: '全部', daily: DAYS.slice(0, 7).map((day) => ({ day, usd: 0 })), kinds: zero, models: {}, agents: {}, heat: { stages: [], days: [], cells: [] } } });
    const { container } = page('days=7');
    const t = container.querySelector('[data-block="spend-table"]')!, d = container.querySelector('[data-block="spend-detail"]')!;
    expect(t.getAttribute('data-state')).toBe('empty');
    expect(t.textContent).toContain('這段期間沒有花費：沒有 session 在這幾天跑過');
    expect(t.querySelector('.f4-box')).toBeNull();
    expect(d.getAttribute('data-state')).toBe('empty');
    expect(d.textContent).toContain('近 7 天沒有花費，所以沒有每天的長條');
    expect(d.querySelector('.f4-days, .f4-heat, .f4-dfig')).toBeNull();
  });
  it('by 成分 the detail pairs model and agent, and a picked kind explains itself', () => {
    poll({ ...P, by: 'kind', selected: 'cacheRead', rows: [row('cacheRead', 'cache read', 5000)], detail: { ...P.detail, label: 'cache read' } });
    page('by=kind&row=cacheRead');
    expect(h3s()).toEqual(['cache read 是什麼', expect.stringContaining('每天花多少'), '依 model', '依 agent 類型', expect.stringContaining('哪天哪個 stage')]);
    expect(screen.getByText(/每回合從頭重讀到目前為止的整段對話/)).toBeTruthy();
    expect(document.querySelector('.f4-order')?.textContent).toMatch(/^依成分，/);
  });
  it('by 成分 with nothing picked has no 是什麼 note', () => {
    poll({ ...P, by: 'kind', rows: [row('cacheRead', 'cache read', 5000)] });
    page('by=kind');
    expect(h3s().some((t) => t!.includes('是什麼'))).toBe(false);
  });
  it('by stage the heat grid is rows of agent types, and the pair is 成分 and model', () => {
    poll({ ...P, by: 'stage', rows: [row('build', 'build', 5000)] });
    page('by=stage');
    expect(h3s()).toEqual([expect.stringContaining('每天花多少'), '依成分', '依 model', expect.stringContaining('哪天哪個 agent 類型 花最多（列是 agent 類型）')]);
    expect(document.querySelector('.f4-order')?.textContent).toMatch(/^依 stage，/);
  });
  it('by agent 類型 the heat grid keeps stage rows, and the table heads read 依 agent 類型', () => {
    poll({ ...P, by: 'agent', rows: [row('implementer', 'implementer', 3000)] });
    page('by=agent');
    expect(h3s()).toEqual([expect.stringContaining('每天花多少'), '依成分', '依 model', expect.stringContaining('哪天哪個 stage 花最多（列是 stage）')]);
    expect(document.querySelector('.f4-order')?.textContent).toMatch(/^依 agent 類型，/);
    expect(screen.getByRole('list', { name: '依 agent 類型，貴的在前' })).toBeTruthy();
  });
  it('keeps the account in the hash visible, and says so, when the account list cannot be read', async () => {
    poll(P);
    vi.mocked(getJson).mockRejectedValueOnce(new Error('503 serve down'));
    page('account=a9');
    expect((await screen.findByRole('status')).textContent).toContain('503 serve down');
    expect((screen.getByLabelText('帳號') as HTMLSelectElement).value).toBe('a9');
    expect(screen.getByRole('option', { name: 'a9' })).toBeTruthy();
  });
  it('a 200 now.json without quota shows the same 帳號清單讀不到 note', async () => {
    poll(P);
    vi.mocked(getJson).mockResolvedValueOnce({});
    page('account=a9');
    expect((await screen.findByRole('status')).textContent).toContain('帳號清單讀不到');
  });
  it('draws 花費 as the current sub-tab', () => {
    poll(P);
    page('');
    expect(screen.getByRole('link', { name: '花費' }).getAttribute('aria-current')).toBe('page');
    expect(screen.getByRole('link', { name: '總覽' }).getAttribute('aria-current')).toBeNull();
  });
  it('registers the overview as review and the spend page as spend', async () => {
    await import('./index');
    expect(vi.mocked(registerPage).mock.calls.map((c) => c[0])).toEqual(['review', 'spend']);
  });
  it('spend.css: the selected row is shaded, only its ::before is the 2px bar, and the bar and shading hold', () => {
    const rules = [...CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim().split(/\s*,\s*/), m[2]] as const);
    const on = rules.filter(([sel]) => sel.includes('.f4-row[data-on]'));
    expect(on.length).toBeGreaterThan(0);
    for (const [, body] of on) expect(body).not.toMatch(/position|inline-size|content/);
    expect(on.some(([, body]) => body.includes('background: var(--muted)'))).toBe(true);
    expect(rules.some(([sel, body]) => sel.includes('.f4-row[data-on]::before') && /inline-size: 2px/.test(body))).toBe(true);
  });
  it('spend.css narrow blocks: 1100 is one column and the page scrolls; 640 is two columns with the extras hidden; reduced motion kills transitions', () => {
    // 只讀 CSS 文字：真正 412 寬的渲染檢查在 group M，這裡不證明不溢出。
    const block = (q: string) => { const s = CSS.indexOf(q); expect(s).toBeGreaterThan(-1); let d = 0, i = CSS.indexOf('{', s); const o = i; for (; i < CSS.length; i++) { if (CSS[i] === '{') d++; else if (CSS[i] === '}' && --d === 0) break; } return CSS.slice(o + 1, i); };
    const decl = (css: string, sel: string) => { const m = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((r) => r[1].trim().split(/\s*,\s*/).includes(sel)); expect(m, sel).toBeTruthy(); return m![2]; };
    const w1100 = block('@media (max-width: 1100px)'), w640 = block('@media (max-width: 640px)');
    expect(decl(w1100, '.f4-page')).toMatch(/overflow-y: auto/);
    expect(decl(w1100, '.f4-body')).toMatch(/grid-template-columns: minmax\(0, 1fr\)/);
    expect(decl(w640, '.f4-cols')).toMatch(/display: none/);
    expect(decl(w640, '.f4-grid')).toMatch(/grid-template-columns: minmax\(0, 1fr\) auto/);
    expect(decl(w640, '.f4-two')).toMatch(/grid-template-columns: minmax\(0, 1fr\)/);
    for (const sel of ['.f4-pick > .sp-two', '.f4-pick > .f4-m', '.f4-row > .f4-spark', '.f4-pick > .f4-spark']) expect(decl(w640, sel), sel).toMatch(/display: none/);
    expect(decl(block('@media (prefers-reduced-motion: reduce)'), '*')).toMatch(/transition: none !important/);
  });
});
