import { fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { AskBanner, KpiTile, SegTabs, Sparkline, ToolCard } from './Dash';

describe('AskBanner', () => {
  it('with items it says 要你做的事 beside a warning icon and lists each item, a link where it has an href', () => {
    const { container } = render(<AskBanner items={[{ text: '2 個關卡等你', href: '#/', action: 'open-gates' }, { text: '4 個停了沒收' }]} />);
    const box = container.querySelector('[data-block="ask"]') as HTMLElement;
    expect(box.textContent).toContain('要你做的事');
    expect(box.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    const link = screen.getByRole('link', { name: '2 個關卡等你' });
    expect(link.getAttribute('href')).toBe('#/');
    expect(link.getAttribute('data-action')).toBe('open-gates');
    expect(box.textContent).toContain('4 個停了沒收');
    expect(box.hasAttribute('data-none')).toBe(false);
  });
  it('with no items it says 沒有要你處理的, or the page own words', () => {
    const { container, rerender } = render(<AskBanner items={[]} />);
    const box = () => container.querySelector('[data-block="ask"]') as HTMLElement;
    expect(box().textContent).toBe('沒有要你處理的');
    expect(box().getAttribute('data-none')).toBe('1');
    rerender(<AskBanner items={[]} empty="沒有在等你的" />);
    expect(box().textContent).toBe('沒有在等你的');
  });
});

describe('KpiTile', () => {
  it('a group named by its label: value, sub and a sparkline, tone and emphasis as data attributes', () => {
    const { container } = render(<KpiTile label="5h 額度" value="剩 62%" sub="約 17:40 用完" tone="warn" emphasis spark={[1, 3, 2]} />);
    const tile = screen.getByRole('group', { name: '5h 額度' });
    expect(tile).toBe(container.querySelector('.sd-kt'));
    expect(tile.querySelector('.sd-kt-n')!.textContent).toBe('剩 62%');
    expect(tile.querySelector('.sd-kt-m')!.textContent).toBe('約 17:40 用完');
    expect(tile.getAttribute('data-tone')).toBe('warn');
    expect(tile.getAttribute('data-emphasis')).toBe('1');
    expect(tile.querySelector('svg.sd-spark path')).not.toBeNull();
  });
  it('with no sub and no spark it draws neither', () => {
    const { container } = render(<KpiTile label="今日落地" value="3" />);
    expect(container.querySelector('.sd-kt-m')).toBeNull();
    expect(container.querySelector('.sd-spark')).toBeNull();
    expect(container.querySelector('.sd-kt')!.hasAttribute('data-tone')).toBe(false);
  });
});

describe('ToolCard', () => {
  it('one title row: title, count and 看全部 at the more href, named for a screen reader', () => {
    const { container } = render(<ToolCard title="卡在你身上" count={3} more="#/sessions" block="now-card-blocked"><p>row</p></ToolCard>);
    const card = container.querySelector('[data-block="now-card-blocked"]') as HTMLElement;
    expect(card.querySelector('h2')!.textContent).toBe('卡在你身上');
    expect(card.querySelector('.sd-card-n')!.textContent).toBe('3');
    const more = screen.getByRole('link', { name: '看全部：卡在你身上' });
    expect(more.getAttribute('href')).toBe('#/sessions');
    expect(card.querySelector('.sd-card-b')!.textContent).toBe('row');
    expect(card.querySelector('.sd-card-b')!.hasAttribute('data-scroll')).toBe(false);
  });
  it('scroll lets the body scroll inside the card; no count and no more draw nothing', () => {
    const { container } = render(<ToolCard title="任務進度" block="now-card-progress" scroll>x</ToolCard>);
    expect(container.querySelector('.sd-card-b')!.getAttribute('data-scroll')).toBe('1');
    expect(container.querySelector('.sd-card-n')).toBeNull();
    expect(container.querySelector('a')).toBeNull();
    expect(container.querySelector('.sd-card-f')).toBeNull();
  });
  it('a text count reads as given; foot sits after the scrolling body, outside it', () => {
    const { container } = render(<ToolCard title="專案設定建議" count="2 項，1 個專案" block="settings-suggest" scroll foot={<button type="button">全部套用</button>}>rows</ToolCard>);
    expect(container.querySelector('.sd-card-n')!.textContent).toBe('2 項，1 個專案');
    const foot = container.querySelector('[data-block="settings-suggest"] > .sd-card-f')!;
    expect(foot.textContent).toBe('全部套用');
    expect(foot.previousElementSibling!.className).toBe('sd-card-b');
    expect(container.querySelector('.sd-card-b')!.textContent).toBe('rows');
  });
});

describe('Sparkline', () => {
  const d = (points: number[]) => render(<Sparkline points={points} />).container.querySelector('path')?.getAttribute('d') ?? null;
  it('runs left to right over 100 units, the highest point at the top', () => {
    expect(d([0, 10])).toBe('M0.0 30.0L100.0 2.0');
  });
  it('a flat series is a flat line and one point draws no path', () => {
    expect(d([5, 5, 5])).toBe('M0.0 30.0L50.0 30.0L100.0 30.0');
    expect(d([5])).toBeNull();
  });
});

describe('SegTabs', () => {
  const TABS = [{ key: 'blocked', label: '卡在你身上', count: 3 }, { key: 'progress', label: '任務進度' }];
  it('a tab list under the block name: one tab per card, the active one selected, a count where it has one', () => {
    const { container } = render(<SegTabs tabs={TABS} active="progress" onPick={() => {}} block="now-tabs" />);
    const bar = container.querySelector('[data-block="now-tabs"]') as HTMLElement;
    expect(bar.getAttribute('role')).toBe('tablist');
    expect(bar.classList.contains('sd-seg')).toBe(true);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['卡在你身上3', '任務進度']);
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['false', 'true']);
    expect(tabs.map((t) => t.getAttribute('data-key'))).toEqual(['blocked', 'progress']);
  });
  it('picking a tab hands its key to onPick', () => {
    const onPick = vi.fn();
    render(<SegTabs tabs={TABS} active="progress" onPick={onPick} block="now-tabs" />);
    fireEvent.click(screen.getByRole('tab', { name: /卡在你身上/ }));
    expect(onPick).toHaveBeenCalledWith('blocked');
  });
});

describe('index.css dashboard classes', () => {
  // Vite rewrites a literal new URL('…', import.meta.url) into an http://localhost asset URL; through a variable it stays file:.
  const here = import.meta.url;
  const CSS = readFileSync(fileURLToPath(new URL('../index.css', here)), 'utf8');
  it('the ask banner has a border and every dashboard class is defined', () => {
    expect(CSS).toMatch(/\.sd-ask \{[^}]*border: 1px solid var\(--border\)/);
    for (const c of ['.sd-ask-s', '.sd-kpis', '.sd-cards', '.sd-kt', '.sd-kt-n', '.sd-card-h', '.sd-card-more', '.sd-card-b[data-scroll="1"]', '.sd-spark', '.sd-seg', '.sd-seg-t', '.sd-seg-n']) expect(CSS, c).toContain(c + ' {');
  });
  it('the segment tabs show only on a phone', () => {
    expect(CSS).toMatch(/\.sd-seg \{ display: none; \}/);
    expect(CSS).toMatch(/@media \(max-width: 640px\) \{ \.sd-seg \{ display: flex/);
  });
  it('cards stack at the same width the segment tabs appear', () => {
    // Diverging breakpoints left 641-767px with stacked cards and no tab switcher.
    const stack = CSS.match(/@media ([^{]+) \{ \.sd-cards \{ grid-template-columns: minmax\(0, 1fr\)/);
    const seg = CSS.match(/@media ([^{]+) \{ \.sd-seg \{ display: flex/);
    expect(stack?.[1]).toBe('(max-width: 640px)');
    expect(stack?.[1]).toBe(seg?.[1]);
  });
  it('wrapped ask links keep 8px between rows', () => {
    const gap = CSS.match(/\.sd-ask-t \{[^}]*gap: (\d+)(?:px)? \d+px/);
    expect(Number(gap?.[1])).toBeGreaterThanOrEqual(8);
  });
});
