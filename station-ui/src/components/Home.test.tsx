import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Home } from './Home';
import { BlockState } from './BlockState';

const OK = { loading: false, hasData: true, error: null, readAt: new Date(2026, 10, 12, 9, 5, 7).getTime() };
const card = (i: number, answerable = true) => ({
  id: 'aaaaaaa' + i + '-0000', root: 'r', project: 'fankeel', task: '任務 ' + i, route: 'Survey → Design',
  question: answerable ? '問題 ' + i + '？' : null, recommended: answerable ? 'Go to Design' : null, answerable, waitedMs: 10 - i, waited: '等了 14 分',
  stage: 'build' as string | null, step: 3 as number | null, steps: 5 as number | null, optionCount: answerable ? 3 : 0,
});
const RUN = [{ id: 'dddddddd-4', project: 'fankeel', task: '在跑', stage: 'build', step: 4, steps: 7, agents: null, last: '2 分前', at: 1 }];
const SPEND = { total: 0.42, main: 0.31, agents: 0.11, top: [{ id: 'dddddddd-4', task: '在跑', usd: 0.42 }] };

function draw(over: Partial<Parameters<typeof Home>[0]> = {}) {
  const props = { waiting: [card(0), card(1)], running: RUN, stopped: { count: 2, last: '4 天前' }, spend: SPEND, load: OK, onOpen: vi.fn(), ...over };
  const out = render(<Home {...props} />);
  return { ...out, props };
}

describe('Home', () => {
  it('one card per waiting gate, with its question and recommended option, the first button solid', () => {
    const { container, props } = draw();
    const open = container.querySelectorAll('[data-block="home-waiting"] [data-action="open-gate"]');
    expect(open).toHaveLength(2);
    expect(open[0].className).toContain('bg-primary');
    expect(open[1].className).not.toContain('bg-primary');
    expect(screen.getByText('問題 0？')).toBeTruthy();
    const recs = container.querySelectorAll('[data-block="home-waiting"] [data-rec]');
    expect([...recs].map((r) => r.textContent)).toEqual(['3 個選項 · 建議 Go to Design', '3 個選項 · 建議 Go to Design']);
    expect(recs[0].querySelector('b')?.textContent).toBe('Go to Design');
    fireEvent.click(open[1]);
    expect(props.onOpen).toHaveBeenCalledWith('aaaaaaa1-0000');
  });
  it('the option count stands alone with no recommended option, and nothing is said with no options', () => {
    const { container } = draw({ waiting: [{ ...card(0), recommended: null }, { ...card(1), recommended: null, optionCount: 0 }] });
    const recs = container.querySelectorAll('[data-block="home-waiting"] [data-rec]');
    expect([...recs].map((r) => r.textContent)).toEqual(['3 個選項']);
  });
  it('a card draws one dot per step, the earlier ones done and the current one marked, then the stage and step/steps', () => {
    const { container } = draw({ waiting: [card(0)] });
    const img = container.querySelector('[data-block="home-waiting"] [role="img"]')!;
    expect(img.getAttribute('aria-label')).toBe('第 3 站，共 5 站：build');
    expect([...img.children].map((d) => d.getAttribute('data-dot'))).toEqual(['done', 'done', 'cur', 'todo', 'todo']);
    expect(img.nextElementSibling?.textContent).toBe('build 3/5');
    expect(img.nextElementSibling?.querySelector('.tabular-nums')?.textContent).toBe('3/5');
  });
  it('a card with no stage or place on the route draws no progress at all', () => {
    for (const over of [{ stage: null }, { step: null }, { steps: null }, { step: 0, steps: 0 }]) {
      const { container, unmount } = draw({ waiting: [{ ...card(0), ...over }] });
      expect(container.querySelector('[data-block="home-waiting"] [role="img"]')).toBeNull();
      expect(container.querySelector('[data-block="home-waiting"]')!.textContent).not.toMatch(/\d\/\d/);
      unmount();
    }
  });
  it('a gate the station holds no question for draws no stage dots, even with a place on the route', () => {
    const { container } = draw({ waiting: [card(0, false)] });
    expect(container.querySelector('[data-block="home-waiting"] [role="img"]')).toBeNull();
    expect(container.querySelector('[data-block="home-waiting"]')!.textContent).not.toMatch(/\d\/\d/);
  });
  it('a lost station with data keeps the rows and says when they were read', () => {
    const { container } = draw({ load: { ...OK, error: { why: '連不上 station serve', next: '確認它還在跑' } } });
    expect(container.querySelector('[data-block="home-waiting"] [data-state="stale"]')?.textContent).toContain('最後讀到 09:05:07');
    expect(screen.getByText('問題 0？')).toBeTruthy();
  });
  it('home draws only 等你回答: no running list and no spend, even while App still hands them in', () => {
    const { container } = draw();
    expect(container.querySelector('[data-block="home-waiting"]')).not.toBeNull();
    expect(container.querySelector('[data-block="home-running"]')).toBeNull();
    expect(container.querySelector('[data-block="home-spend"]')).toBeNull();
    expect(container.textContent).not.toContain('在跑');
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
});
