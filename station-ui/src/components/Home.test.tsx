import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Home } from './Home';
import { BlockState } from './BlockState';

const OK = { loading: false, hasData: true, error: null, readAt: new Date(2026, 10, 12, 9, 5, 7).getTime() };
const Q = (q: string) => ({ header: 'Survey→Design', question: q, options: [
  { label: 'Go to Design', recommended: true }, { label: 'Stay in Survey', recommended: false }, { label: '收工', recommended: false }] });
const card = (i: number, answerable = true) => ({
  id: 'aaaaaaa' + i + '-0000', root: 'r', project: 'fankeel', task: '任務 ' + i, route: 'Survey → Design',
  question: answerable ? '問題 ' + i + '？' : null, recommended: answerable ? 'Go to Design' : null, answerable, waitedMs: 10 - i, waited: '等了 14 分',
  stage: 'build' as string | null, step: 3 as number | null, steps: 5 as number | null, optionCount: answerable ? 3 : 0,
  questions: answerable ? [Q('問題 ' + i + '？')] : [], stages: ['survey', 'design', 'build', 'verify', 'land'], cur: 2,
  cost: 4.21 as number | null, account: null as string | null,
});
const RUN = [{ id: 'dddddddd-4', project: 'fankeel', task: '在跑', stage: 'build', step: 4, steps: 7, agents: null, last: '2 分前', at: 1 }];
const SPEND = { total: 0.42, main: 0.31, agents: 0.11, top: [{ id: 'dddddddd-4', task: '在跑', usd: 0.42 }] };

function draw(over: Partial<Parameters<typeof Home>[0]> = {}) {
  const props = { waiting: [card(0), card(1)], running: RUN, stopped: { count: 2, last: '4 天前' }, spend: SPEND, load: OK, onOpen: vi.fn(), ...over };
  const out = render(<Home {...props} />);
  return { ...out, props };
}

describe('Home', () => {
  it('one card per waiting gate, with its question, the first answerable button solid and 44px high', () => {
    const { container, props } = draw();
    const open = container.querySelectorAll('[data-block="home-waiting"] [data-action="open-gate"]');
    expect(open).toHaveLength(2);
    expect(open[0].className).toContain('bg-primary');
    expect(open[1].className).not.toContain('bg-primary');
    for (const b of open) expect(b.classList.contains('min-h-11')).toBe(true);
    expect(screen.getByText('問題 0？')).toBeTruthy();
    fireEvent.click(open[1]);
    expect(props.onOpen).toHaveBeenCalledWith('aaaaaaa1-0000');
  });
  it('a one-question card lists its options numbered 1, 2, 3 with 建議 on the recommended one only', () => {
    const { container } = draw({ waiting: [card(0)] });
    const list = container.querySelector('[data-block="home-waiting"] ol[aria-label="3 個選項"]')!;
    const items = [...list.querySelectorAll('li')];
    expect(items.map((li) => li.querySelector('kbd')?.textContent)).toEqual(['1', '2', '3']);
    expect(items.map((li) => li.querySelector('[dir="auto"]')?.textContent)).toEqual(['Go to Design', 'Stay in Survey', '收工']);
    expect(items.map((li) => li.querySelector('[data-rec]')?.textContent ?? null)).toEqual(['建議', null, null]);
  });
  it('a card of several questions lists each with its option count and recommended option', () => {
    const two = { header: '導覽', question: '側欄怎麼分組？', options: [{ label: '兩組', recommended: true }, { label: '攤平', recommended: false }] };
    const { container } = draw({ waiting: [{ ...card(0), questions: [Q('問題 0？'), two] }] });
    const w = container.querySelector('[data-block="home-waiting"]')!;
    expect(w.textContent).toContain('2 個問題，每題選一個答案');
    const rows = [...w.querySelectorAll('ol[aria-label="2 個問題"] > li')];
    expect(rows.map((li) => li.textContent)).toEqual(['Survey→Design問題 0？3 個選項 · 建議 Go to Design', '導覽側欄怎麼分組？2 個選項 · 建議 兩組']);
  });
  it('the card foot draws the whole route, the stages walked, the current one and the gate after it', () => {
    const { container } = draw({ waiting: [card(0)] });
    const route = container.querySelector('[data-block="home-waiting"] ol[data-route]')!;
    expect(route.getAttribute('aria-label')).toBe('route：第 3 站 build，停在關卡，共 5 站');
    expect([...route.children].map((li) => li.getAttribute('data-at') + ':' + li.querySelector('[data-name]')?.textContent))
      .toEqual(['done:survey', 'done:design', 'cur:build', 'gate:關卡', 'todo:verify', 'todo:land']);
  });
  it('a stage off its route marks no station and no gate; no route at all says so in words', () => {
    const { container, unmount } = draw({ waiting: [{ ...card(0), cur: -1 }] });
    const route = container.querySelector('[data-block="home-waiting"] ol[data-route]')!;
    expect([...route.children].map((li) => li.getAttribute('data-at'))).toEqual(['todo', 'todo', 'todo', 'todo', 'todo']);
    unmount();
    const bare = draw({ waiting: [{ ...card(0), stages: [], cur: -1 }] }).container;
    expect(bare.querySelector('ol[data-route]')).toBeNull();
    expect(bare.querySelector('[data-block="home-waiting"]')!.textContent).toContain('還沒有路線');
  });
  it('the card says how long it waited and what the session cost, a dash for a cost not worked out', () => {
    const { container } = draw({ waiting: [card(0), { ...card(1), cost: null }] });
    const [a, b] = [...container.querySelectorAll('[data-block="home-waiting"] article')];
    expect(a.querySelector('[data-waited]')?.textContent).toBe('等了 14 分');
    expect(a.querySelector('[data-cost]')?.textContent).toBe('花了 $4.21');
    expect(b.querySelector('[data-cost]')?.textContent).toBe('花了 —');
    expect(b.querySelector('[data-cost] [aria-label="沒有資料"]')).not.toBeNull();
  });
  it('a lost station with data keeps the rows and says when they were read', () => {
    const { container } = draw({ load: { ...OK, error: { why: '連不上 station serve', next: '確認它還在跑' } } });
    expect(container.querySelector('[data-block="home-waiting"] [data-state="stale"]')?.textContent).toContain('最後讀到 09:05:07');
    expect(screen.getByText('問題 0？')).toBeTruthy();
  });
  it('home lists only 等你回答: no running or spend block and no running row, though the head counts them', () => {
    const { container } = draw();
    expect(container.querySelector('[data-block="home-waiting"]')).not.toBeNull();
    expect(container.querySelector('[data-block="home-running"]')).toBeNull();
    expect(container.querySelector('[data-block="home-spend"]')).toBeNull();
    expect(container.querySelector('[data-block="home-waiting"]')!.textContent).not.toContain('在跑');
    expect(container.textContent).not.toContain('今天花費');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('等你回答');
  });
  it('the solid button goes to the first card that can be answered, not merely the first card', () => {
    const { container } = draw({ waiting: [card(0, false), card(1), card(2)] });
    const open = container.querySelectorAll('[data-action="open-gate"]');
    expect(open).toHaveLength(2);
    expect(open[0].textContent).toBe('回答這個關卡');
    expect(open[0].className).toContain('bg-primary');
    expect(open[1].className).not.toContain('bg-primary');
  });
  it('a gate the station holds no question for says to answer in its terminal and links to the session', () => {
    const { container } = draw({ waiting: [card(0, false)] });
    expect(container.querySelector('[data-action="open-gate"]')).toBeNull();
    expect(screen.getByText(/到它的終端回答/)).toBeTruthy();
    expect(screen.getByRole('link', { name: '打開 session 看它停在哪' }).getAttribute('href')).toBe('#/s/aaaaaaa0-0000');
  });
  it('before the first read the block draws its loading state, and the count is a dash, not 0', () => {
    const { container } = draw({ waiting: [], load: { loading: true, hasData: false, error: null, readAt: null } });
    expect(container.querySelectorAll('[data-state="loading"]')).toHaveLength(1);
    const head = container.querySelector('#hw-h')!.parentElement!;
    expect(head.querySelector('[aria-label="沒有資料"]')).not.toBeNull();
    expect(head.textContent).not.toMatch(/\d/);
  });
  it('a lost station with no data says why and what to do', () => {
    const { container } = draw({ load: { loading: false, hasData: false, error: { why: '連不上 station serve', next: '確認它還在跑' }, readAt: null } });
    expect(container.querySelectorAll('[data-state="error"]')).toHaveLength(1);
    expect(container.textContent).toContain('確認它還在跑');
  });
  it('with nothing waiting it says where gates will appear', () => {
    const { container } = draw({ waiting: [] });
    expect(container.querySelector('[data-state="empty"]')?.textContent).toContain('session 停在 gate 時會排在這裡');
  });
  it('loading, error and empty share one height, so loading to error does not jump', () => {
    const LOADING = { loading: true, hasData: false, error: null, readAt: null };
    const ERROR = { loading: false, hasData: false, error: { why: 'x', next: 'y' }, readAt: null };
    for (const [rows, want] of [[1, 'min-h-20'], [2, 'min-h-42']] as const) {
      const heights = [LOADING, ERROR, OK].map((load) => {
        const { container, unmount } = render(<BlockState load={load} empty emptyText="空" rows={rows}>x</BlockState>);
        const el = container.firstElementChild!;
        const h = el.className.split(' ').filter((c) => c.startsWith('min-h-'));
        unmount();
        return el.getAttribute('data-state') + ':' + h.join(' ');
      });
      expect(heights).toEqual(['loading:' + want, 'error:' + want, 'empty:' + want]);
    }
  });
  it('the head counts what waits, runs and may have stopped, a dash for 未登記 it cannot count, and 0 as 0', () => {
    const { container, unmount } = draw();
    const head = container.querySelector('[data-block="home-head"]')!;
    expect(head.querySelector('p')!.textContent).toBe('2 個關卡等你·1 個在跑·2 個可能停了·— 個未登記');
    unmount();
    const none = draw({ running: [], stopped: { count: 0, last: null } }).container.querySelector('[data-block="home-head"] p')!;
    expect(none.textContent).toBe('2 個關卡等你·0 個在跑·0 個可能停了·— 個未登記');
  });
  it('with nothing waiting the head still counts, 0 等你 and the running ones, but lists no running row', () => {
    const { container } = draw({ waiting: [] });
    expect(container.querySelector('[data-block="home-head"] p')!.textContent).toBe('0 個關卡等你·1 個在跑·2 個可能停了·— 個未登記');
    expect(container.querySelector('[data-state="empty"]')).not.toBeNull();
    expect(container.querySelector('[data-block="home-running"]')).toBeNull();
    expect(container.querySelector('a[href="#/s/dddddddd-4"]')).toBeNull();
  });
  it('before the first read every count in the head is a dash, not 0', () => {
    const { container } = draw({ waiting: [], load: { loading: true, hasData: false, error: null, readAt: null } });
    const p = container.querySelector('[data-block="home-head"] p')!;
    expect(p.textContent).not.toMatch(/\d/);
    expect(p.querySelectorAll('[aria-label="沒有資料"]')).toHaveLength(4);
  });
  it('with cards on two accounts the head offers an account filter; picking one hides the other cards', () => {
    const waiting = [{ ...card(0), account: '1e4feb89' }, { ...card(1), account: 'unknown' }, { ...card(2), account: '1e4feb89' }];
    const { container } = draw({ waiting });
    const group = within(container.querySelector('[data-block="home-head"]') as HTMLElement).getByRole('group', { name: '帳號' });
    const buttons = within(group).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['全部 3', '1e4feb89 2', '帳號不明 1']);
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
    for (const b of buttons) expect(b.classList.contains('min-h-11')).toBe(true);
    fireEvent.click(buttons[2]);
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
    const tasks = () => [...container.querySelectorAll('[data-block="home-waiting"] article')].map((a) => a.getAttribute('aria-label'));
    expect(tasks()).toEqual(['任務 1']);
    fireEvent.click(buttons[0]);
    expect(tasks()).toEqual(['任務 0', '任務 1', '任務 2']);
  });
  it('one account still draws the filter, 全部 and that account, pressed on 全部; cards with none draw no filter', () => {
    const { container, unmount } = draw({ waiting: [{ ...card(0), account: '1e4feb89' }, { ...card(1), account: '1e4feb89' }] });
    const group = within(container.querySelector('[data-block="home-head"]') as HTMLElement).getByRole('group', { name: '帳號' });
    const buttons = within(group).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['全部 2', '1e4feb89 2']);
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    fireEvent.click(buttons[1]);
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    unmount();
    expect(draw().container.querySelector('[data-block="home-head"] [role="group"]')).toBeNull();
  });
  // render.js --stress: text at 60 characters must wrap inside the card, not run past it.
  it('no box in a card refuses to wrap, so long text cannot push past the card', () => {
    const two = { header: '導覽', question: '側欄怎麼分組？', options: [{ label: '兩組', recommended: true }] };
    const { container } = draw({ waiting: [card(0), { ...card(1), questions: [Q('問題 1？'), two] }, card(2, false)] });
    const w = container.querySelector('[data-block="home-waiting"]')!;
    const stiff = [...w.querySelectorAll('.whitespace-nowrap')].filter((e) => !e.classList.contains('truncate'));
    expect(stiff.map((e) => e.tagName + ':' + e.textContent)).toEqual([]);
    for (const b of w.querySelectorAll('article a, article button')) expect(b.classList.contains('shrink-0'), b.textContent ?? '').toBe(false);
    const cut = [...container.querySelectorAll('.truncate')].filter((e) => !e.closest('[title]'));
    expect(cut.map((e) => e.textContent)).toEqual([]);
  });
  it('below sm the counts take their own row with no dot separators, the account filter under them, close under the h1', () => {
    const { container } = draw({ waiting: [{ ...card(0), account: '1e4feb89' }] });
    const head = container.querySelector('[data-block="home-head"]')!;
    expect(head.classList.contains('-mt-7')).toBe(true);
    const p = head.querySelector('p')!;
    expect(['w-full', 'sm:w-auto', 'sm:flex-1'].every((c) => p.classList.contains(c))).toBe(true);
    const dots = [...p.children].filter((e) => e.textContent === '·');
    expect(dots).toHaveLength(3);
    for (const d of dots) expect(['hidden', 'sm:inline'].every((c) => d.classList.contains(c))).toBe(true);
    expect(head.querySelector('[role="group"]')).not.toBeNull();
  });
  it('a card names its account, 帳號不明 when it could not be read', () => {
    const { container } = draw({ waiting: [{ ...card(0), account: '1e4feb89' }, { ...card(1), account: 'unknown' }] });
    const [a, b] = [...container.querySelectorAll('[data-block="home-waiting"] article')];
    expect(a.querySelector('[data-acct]')?.textContent).toBe('1e4feb89');
    expect(b.querySelector('[data-acct]')?.textContent).toBe('帳號不明');
  });
});
