// covers: v3-home#quota
// covers: v3-home#spend-30d
// covers: v3-home#landed-today
// covers: v3-home#stopped
// station-ui/src/v3/home/Rail.test.tsx — 首頁右欄與欄位收法（spec §4；mockup.html?frame=home 的 home-rail）。
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { NowPayload } from '../types';
import { Cost, dotsOf, dur, endLabel, Name, tip, usd } from './bits';
import { chartTop, Landed, QuotaBars, quotaNotes, Spend30, SpendBox, Stopped, topModels } from './Rail';

const MIN = 60e3;
const at = (d: number, h: number, m = 0) => new Date(2026, 10, d, h, m).getTime();
const K = { input: 1, output: 2, cacheRead: 3, cacheWrite5m: 0, cacheWrite1h: 0.5 };
const day = (d: number, u: number) => ({ day: '2026-11-' + String(d).padStart(2, '0'), usd: u, kinds: K, models: { 'opus-5-5': u } });
const A = (o: Partial<NowPayload['quota'][number]> = {}): NowPayload['quota'][number] => ({
  key: 'k1', name: '帳號 1', w5: { pct: null, resetAt: null, lastReadAt: at(1, 9) }, w7: { pct: 9, resetAt: at(26, 12), runOutAt: null }, ...o });

describe('bits', () => {
  it('formats waits, money, stage dots and tooltips by the mockup rules', () => {
    expect([dur(23 * MIN), dur(533 * MIN), dur((9 * 24 + 1) * 60 * MIN)]).toEqual(['23 分', '8 時 53 分', '9 天 1 時']);
    expect([usd(0.004), usd(1650.78), usd(0)]).toEqual(['<$0.01', '$1,650.78', '$0.00']);
    expect(dotsOf(['survey', 'design', 'plan'], 'design')).toEqual(['done', 'now', 'todo']);
    expect(dotsOf(['survey', 'design'], 'ask')).toEqual(['todo', 'todo']);
    expect(tip('x'.repeat(9201))).toHaveLength(400 + '…（全文在關卡頁）'.length);
    expect([endLabel(at(27, 10, 43), at(27, 12)), endLabel(at(18, 13, 9), at(27, 12))]).toEqual(['10:43', '11/18 13:09']);
  });
  it('a nameless session says so, then its id and stage; ask says 只問答', () => {
    const f = { stuck: false, clash: false, gate: false, ask: false };
    const { container } = render(<><Name row={{ task: '', sid8: 'abcd1234', stage: 'build', flags: f }} /><Name row={{ task: '', sid8: 'ef012345', stage: null, flags: { ...f, ask: true } }} /></>);
    expect(container.textContent).toBe('沒有任務名 abcd1234 · build沒有任務名 ef012345 · 只問答（ask）');
  });
});

describe('Rail', () => {
  it('quota: no 5h reading names the last one; a 7d run-out date turns the bar gold', () => {
    expect(quotaNotes(A())).toEqual({ n5: '沒有讀數 · 最後讀數 11/1', n7: '週四 12:00 重設', warn7: false });
    const { container } = render(<QuotaBars quota={[A({ w7: { pct: 9, resetAt: null, runOutAt: at(29, 7, 24) } })]} />);
    const warn = container.querySelector('[data-warn]')!;
    expect(warn.getAttribute('aria-label')).toBe('帳號 1 · 7d 已用 9%（剩 91%），約 週日 07:24 用完');
    render(<QuotaBars quota={[]} />);
    expect(screen.getByText(/讀不到額度/)).toBeTruthy();
  });
  it('chart: top four models plus 其他, the axis rounds up to $200 steps', () => {
    expect(topModels({ a: 5, b: 4, c: 3, d: 2, e: 1, f: 1 })).toEqual([['a', 5], ['b', 4], ['c', 3], ['d', 2], ['其他', 2]]);
    expect([chartTop([day(26, 439.22)]), chartTop([day(26, 0)])]).toEqual([600, 200]);
  });
  it('chart: End shows today split by kind and model, ArrowLeft the day before; 30 zero days are the empty state', () => {
    render(<Spend30 days={[day(26, 439.22), day(27, 237.72)]} total={676.94} />);
    const plot = screen.getByRole('group');
    fireEvent.keyDown(plot, { key: 'End' });
    const tipBox = screen.getByRole('status');
    expect(tipBox.textContent).toContain('11/27');
    expect(tipBox.textContent).toContain('今天，還沒過完');
    expect(tipBox.textContent).toContain('cache read$3.00');
    expect(tipBox.textContent).not.toContain('cache write 5m');
    fireEvent.keyDown(plot, { key: 'ArrowLeft' });
    expect(screen.getByRole('status').textContent).toContain('$439.22');
    render(<Spend30 days={[day(27, 0)]} total={0} />);
    expect(screen.getByText(/近 30 天沒有花費/)).toBeTruthy();
  });
  it('landed and stopped: counts, the oldest, and 清掉 says what the clear action answered', async () => {
    render(<Landed n={5} usdPer={47.77} />);
    expect(screen.getByText('$47.77 / 件')).toBeTruthy();
    render(<Landed n={0} usdPer={null} />);
    expect(screen.getByText(/今天還沒有落地/)).toBeTruthy();
    const { rerender } = render(<Stopped stopped={{ n: 27, oldestId: '13655c3e-aaaa', oldestMs: (9 * 24 + 1) * 60 * MIN }} />);
    expect(screen.getByText('13655c3e')).toBeTruthy();
    expect(screen.getByText('到任務頁清掉 27 個').getAttribute('href')).toBe('#/list?state=stale');
    const clear = vi.fn(async () => '清掉了 1 個專案裡停了沒收的 session');
    rerender(<Stopped stopped={{ n: 27, oldestId: null, oldestMs: null }} onClear={clear} />);
    fireEvent.click(screen.getByText('清掉 27 個 session'));
    expect(await screen.findByText('清掉了 1 個專案裡停了沒收的 session')).toBeTruthy();
    expect(clear).toHaveBeenCalledOnce();
    rerender(<Stopped stopped={{ n: 0, oldestId: null, oldestMs: null }} />);
    expect(screen.getByText(/沒有停了沒收的 session/)).toBeTruthy();
  });
  it('stopped: while clearing the button says 清除中… and is disabled; a failure is said, not swallowed', async () => {
    let fail!: (e: unknown) => void;
    const clear = vi.fn(() => new Promise<string>((_, rej) => { fail = rej; }));
    render(<Stopped stopped={{ n: 3, oldestId: null, oldestMs: null }} onClear={clear} />);
    fireEvent.click(screen.getByText('清掉 3 個 session'));
    const busy = (await screen.findByText('清除中…')).closest('button')!;
    expect(busy.disabled).toBe(true);
    expect(busy.getAttribute('aria-busy')).toBe('true');
    fail(new Error('伺服器沒回應'));
    expect(await screen.findByText('沒有清掉：伺服器沒回應')).toBeTruthy();
    expect(screen.getByText('清掉 3 個 session').closest('button')!.disabled).toBe(false);
  });
  it('stopped: a non-Error rejection is still said', async () => {
    render(<Stopped stopped={{ n: 3, oldestId: null, oldestMs: null }} onClear={() => Promise.reject('斷線')} />);
    fireEvent.click(screen.getByText('清掉 3 個 session'));
    expect(await screen.findByText('沒有清掉：斷線')).toBeTruthy();
  });
  it('stopped: once the poll says 0 the clear result line stays beside the empty text', async () => {
    const { rerender } = render(<Stopped stopped={{ n: 2, oldestId: null, oldestMs: null }} onClear={async () => '清掉了 1 個專案裡停了沒收的 session'} />);
    fireEvent.click(screen.getByText('清掉 2 個 session'));
    await screen.findByText('清掉了 1 個專案裡停了沒收的 session');
    rerender(<Stopped stopped={{ n: 0, oldestId: null, oldestMs: null }} onClear={async () => ''} />);
    expect(screen.getByText(/沒有停了沒收的 session/)).toBeTruthy();
    expect(screen.getByText('清掉了 1 個專案裡停了沒收的 session').getAttribute('role')).toBe('status');
  });
  it('a missing amount is a dash with its own label, never $0', () => {
    const { container } = render(<><Cost v={null} /><Landed n={2} usdPer={null} /></>);
    const dashes = container.querySelectorAll('.dash');
    expect(dashes).toHaveLength(2);
    for (const d of dashes) { expect(d.textContent).toBe('—'); expect(d.getAttribute('aria-label')).toBe('沒有花費紀錄'); }
    expect(container.textContent).not.toContain('$');
    expect(render(<Cost v={0} />).container.textContent).toBe('$0.00');
  });
  it('spend box: 今天 and 本週 each show their own amount and link to 回顧・花費', () => {
    const { container } = render(<SpendBox spend={{ today: 12.34, week: 56.78, total30: 676.94, days: [day(26, 439.22), day(27, 237.72)] }} />);
    const links = container.querySelectorAll<HTMLAnchorElement>('[data-block="spend-today"] a');
    expect([...links].map((a) => a.textContent)).toEqual(['今天$12.34', '本週$56.78']);
    for (const a of links) expect(a.getAttribute('href')).toBe('#/review/spend');
    expect(screen.getByText('$676.94')).toBeTruthy();
  });
  it('chart: every key and pointer path moves or closes the tooltip', () => {
    const { container } = render(<Spend30 days={[day(25, 100), day(26, 200), day(27, 300)]} total={600} />);
    const plot = screen.getByRole('group');
    const tipEl = container.querySelector<HTMLElement>('#sc-tip')!;
    const head = () => (tipEl.hidden ? '' : tipEl.querySelector('h3')!.textContent);
    const cols = container.querySelectorAll('.sc-col');
    expect(head()).toBe('');
    fireEvent.focus(plot);
    expect(head()).toContain('11/27');
    fireEvent.blur(plot);
    expect(head()).toBe('');
    fireEvent.keyDown(plot, { key: 'Home' });
    expect(head()).toContain('11/25');
    fireEvent.keyDown(plot, { key: 'ArrowRight' });
    expect(head()).toContain('11/26');
    fireEvent.keyDown(plot, { key: 'ArrowRight' });
    fireEvent.keyDown(plot, { key: 'ArrowRight' });
    expect(head()).toContain('11/27');
    fireEvent.keyDown(plot, { key: 'Escape' });
    expect(head()).toBe('');
    fireEvent.pointerMove(cols[1]);
    expect(head()).toContain('11/26');
    fireEvent.pointerLeave(plot);
    expect(head()).toBe('');
  });
  it('every truncated quota text carries its own title', () => {
    const { container } = render(<QuotaBars quota={[A()]} />);
    for (const el of container.querySelectorAll('.qb-name, .qb-r')) expect(el.getAttribute('title') || '').toBe(el.textContent);
  });
});
