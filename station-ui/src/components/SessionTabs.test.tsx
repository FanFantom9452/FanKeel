// station-ui/src/components/SessionTabs.test.tsx — session 詳情的分頁內容。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SessionCost, SessionTimeline } from './SessionTabs';
import { blankDetail } from '@/lib/detail';
import type { DayRow, Detail, DetailEvent } from '@/lib/detail';

const T0 = new Date(2026, 10, 17, 0, 12).getTime();
const MIN = 60e3;
const stageEv = (i: number): DetailEvent => ({ t: T0 + i * MIN, kind: 'stage', turn: i, verb: 'stage', stage: i % 2 ? 'design' : 'survey', text: '' });
const withEvents = (events: DetailEvent[]): Detail => ({ ...blankDetail('s1'), events });
const Z = { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
const day = (stage: string, who: DayRow['who'], usd: number | null): DayRow => ({ day: '2026-11-17', stage, model: 'claude-opus-5-5', who, type: null, tokens: Z, cost: null, usd, estimated: false });

describe('SessionTimeline', () => {
  it('300 events draw 100 rows a page, and the page buttons walk through them', () => {
    const { container } = render(<SessionTimeline detail={withEvents(Array.from({ length: 300 }, (_, i) => stageEv(i)))} now={T0} />);
    const rows = () => container.querySelectorAll('[data-block="session-timeline"] tbody tr');
    expect(rows()).toHaveLength(100);
    expect(screen.getByText('第 1–100 列，共 300 列')).toBeTruthy();
    expect((container.querySelector('[data-action="page-prev"]') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(container.querySelector('[data-action="page-next"]')!);
    expect(screen.getByText('第 101–200 列，共 300 列')).toBeTruthy();
    expect(rows()).toHaveLength(100);
  });
  it('the last page holds the rest and stops the next button', () => {
    const { container } = render(<SessionTimeline detail={withEvents(Array.from({ length: 250 }, (_, i) => stageEv(i)))} now={T0} />);
    const next = container.querySelector('[data-action="page-next"]') as HTMLButtonElement;
    fireEvent.click(next);
    fireEvent.click(next);
    expect(screen.getByText('第 201–250 列，共 250 列')).toBeTruthy();
    expect(container.querySelectorAll('tbody tr')).toHaveLength(50);
    expect(next.disabled).toBe(true);
    expect((container.querySelector('[data-action="page-prev"]') as HTMLButtonElement).disabled).toBe(false);
  });
  it('one event is one row with no pager; none keeps the five headings and says what will appear', () => {
    const one = render(<SessionTimeline detail={withEvents([stageEv(0)])} now={T0} />);
    expect(one.container.querySelectorAll('tbody tr[data-kind="start"]')).toHaveLength(1);
    expect(one.container.querySelector('[data-action="page-next"]')).toBeNull();
    one.unmount();
    const { container } = render(<SessionTimeline detail={withEvents([])} now={T0} />);
    expect(container.querySelectorAll('thead th')).toHaveLength(5);
    expect(container.querySelector('tbody tr[data-state="empty"]')?.textContent).toContain('還沒有事件');
  });
  it('a long event is cut in the middle, its last ten characters always shown and the whole text in the title', () => {
    const text = 'verify reviewer — 對照 design.md 逐條檢查 session 詳情與舊頁並存期間的連結';
    const { container } = render(<SessionTimeline detail={withEvents([{ t: T0, kind: 'test', text }])} now={T0} />);
    const mid = container.querySelector('.st-mid')!;
    expect(mid.getAttribute('title')).toBe(text);
    expect(mid.querySelector('.st-mid-t')?.textContent).toBe(text.slice(-10));
  });
  it('a missing time and duration are a dash, not blank or zero', () => {
    const { container } = render(<SessionTimeline detail={withEvents([{ t: null, kind: 'test', text: 'x' }])} now={T0} />);
    const cells = container.querySelectorAll('tbody tr td');
    expect(cells[0].querySelector('[aria-label="沒有資料"]')).not.toBeNull();
    expect(cells[1].querySelector('[aria-label="沒有資料"]')).not.toBeNull();
    expect(cells[3].querySelector('[aria-label="沒有資料"]')).not.toBeNull();
  });
  it('dropped events are said, not hidden', () => {
    const { container } = render(<SessionTimeline detail={{ ...withEvents([stageEv(0)]), dropped: 12 }} now={T0} />);
    expect(container.textContent).toContain('丟掉了 12 列');
  });
  it('at 412px nothing clips: the table scrolls in .sd-scroll and the page buttons grow to 44px on touch', () => {
    const { container } = render(<SessionTimeline detail={withEvents(Array.from({ length: 101 }, (_, i) => stageEv(i)))} now={T0} />);
    expect(container.querySelector('[data-block="session-timeline"] .sd-scroll > table')).not.toBeNull();
    for (const a of ['page-prev', 'page-next']) {
      const cls = container.querySelector(`[data-action="${a}"]`)!.className;
      expect(cls).toContain('pointer-coarse:h-11');
      expect(cls).toMatch(/active:/);
    }
  });
});

describe('SessionCost', () => {
  const priced = (): Detail => ({ ...blankDetail('s1'), route: ['survey', 'design'], compacts: [], days: [day('design', 'main', 0.894), day('survey', 'main', 1.104), day('survey', 'agent', 1.836), day('design', 'workflow', 0.376)] });
  it('the figure, the split and the table footer are one sum of the rows', () => {
    const { container } = render(<SessionCost detail={priced()} />);
    expect(container.querySelector('[data-total]')?.textContent).toBe('$4.21');
    const body = [...container.querySelectorAll('tbody tr')].map((r) => [...r.children].map((c) => c.textContent));
    expect(body).toEqual([['survey', '$1.10', '$1.84', '$2.94'], ['design', '$0.89', '$0.38', '$1.27']]);
    expect([...container.querySelectorAll('tfoot td')].map((c) => c.textContent)).toEqual(['$1.99', '$2.22', '$4.21']);
    expect(container.textContent).toContain('0 次');
  });
  it('with nothing priced the table keeps its headings, the figure is a dash and the unknown models are named', () => {
    const { container } = render(<SessionCost detail={{ ...blankDetail('s1'), days: [day('plan', 'main', null)], unpriced: ['claude-new-9'] }} />);
    expect(container.querySelectorAll('thead th')).toHaveLength(4);
    expect(container.querySelector('[data-total] [aria-label="沒有資料"]')).not.toBeNull();
    expect(container.querySelector('tbody tr[data-state="empty"]')).not.toBeNull();
    expect(container.querySelector('tfoot')).toBeNull();
    expect(container.textContent).toContain('價目表不認得：claude-new-9');
  });
  it('an estimated figure says so, and usage before the first stage is named and sorted first', () => {
    const d: Detail = { ...priced(), days: [day('survey', 'main', 1), { ...day('x', 'main', 0.5), stage: null, estimated: true }] };
    const { container } = render(<SessionCost detail={d} />);
    expect(container.querySelector('[data-total]')?.textContent).toBe('$1.50 估');
    expect(container.querySelector('tbody tr td')?.textContent).toBe('第一步之前');
    expect(container.querySelector('[data-block="session-cost"] .sd-scroll > table')).not.toBeNull();
  });
});

describe('SessionTabs.css', () => {
  const here = import.meta.url;
  const CSS = readFileSync(fileURLToPath(new URL('./SessionTabs.css', here)), 'utf8');
  it('the middle cut shrinks the head and never the last ten characters', () => {
    expect(CSS).toMatch(/\.st-mid\s*\{[^}]*display:\s*flex[^}]*min-inline-size:\s*0[^}]*white-space:\s*nowrap/);
    expect(CSS).toMatch(/\.st-mid-h\s*\{[^}]*overflow:\s*hidden[^}]*text-overflow:\s*ellipsis/);
    expect(CSS).toMatch(/\.st-mid-t\s*\{[^}]*flex-shrink:\s*0/);
  });
});
