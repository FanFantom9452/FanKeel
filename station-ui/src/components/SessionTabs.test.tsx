// station-ui/src/components/SessionTabs.test.tsx — session 詳情的分頁內容。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SessionCost, SessionDispatch, SessionTalk, SessionTimeline } from './SessionTabs';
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

const agent = (i: number): Detail['rows'][number] => ({
  id: 'a' + i, surface: 'agent', disp: null, turn: null, label: 'agent ' + i, agentType: 'fankeel:fankeel-reader', alias: null, phase: null,
  parent: null, requests: 1, model: 'claude-sonnet-5-5', tokens: 0, peak: 0, durMs: 60e3, from: T0 + i * MIN, to: null, usd: 0.1,
  unpriced: [], estimated: [], cost: null, c: 10, k: 0, s: 60,
});

describe('SessionDispatch', () => {
  const many = (): Detail => ({
    ...blankDetail('s1'), rows: Array.from({ length: 38 }, (_, i) => agent(i)), states: { a5: 'running' },
    steps: { a5: { steps: [{ k: 'read', f: 'lib/detail.js' }, { k: 'cmd', c: 'npm test', p: true }], prompt: '讀 lib/detail.js', droppedN: 3 } },
  });
  it('38 agents are 38 rows, the running one first and said in words', () => {
    const { container } = render(<SessionDispatch detail={many()} now={T0 + 9 * MIN} />);
    const rows = container.querySelectorAll('tbody tr[data-state]');
    expect(rows).toHaveLength(38);
    expect(rows[0].getAttribute('data-state')).toBe('running');
    expect(rows[0].textContent).toContain('在跑');
    expect(rows[0].textContent).toContain('sonnet 5.5');
    expect(container.textContent).toContain('1 個在跑');
  });
  it('a row opens to its prompt and steps and shuts again', () => {
    const { container } = render(<SessionDispatch detail={many()} now={T0 + 9 * MIN} />);
    const btn = container.querySelector('tbody tr[data-state="running"] [data-action="agent-steps"]')!;
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    const open = container.querySelector('tr[data-steps="a5"]')!;
    expect(open.textContent).toContain('讀 lib/detail.js');
    expect(open.querySelectorAll('li')).toHaveLength(2);
    expect(open.textContent).toContain('另有 3 步沒列出');
    fireEvent.click(btn);
    expect(container.querySelector('tr[data-steps]')).toBeNull();
  });
  it('none keeps the seven headings and says what will appear', () => {
    const { container } = render(<SessionDispatch detail={blankDetail('s1')} now={T0} />);
    expect(container.querySelectorAll('thead th')).toHaveLength(7);
    expect(container.querySelector('tbody tr[data-state="empty"]')?.textContent).toContain('還沒派出 agent');
  });
  it('done and lost agents say their state in words, and a long agent type is cut in the middle with the whole name in the title', () => {
    const role = 'fankeel:fankeel-verifier-with-a-very-long-agent-type-name';
    const d: Detail = { ...blankDetail('s1'), rows: [agent(0), { ...agent(1), agentType: role }], states: { a1: 'lost' } };
    const { container } = render(<SessionDispatch detail={d} now={T0 + 9 * MIN} />);
    expect(container.querySelector('tbody tr[data-state="done"]')?.textContent).toContain('完成');
    const lost = container.querySelector('tbody tr[data-state="lost"]')!;
    expect(lost.textContent).toContain('中斷');
    const cut = lost.querySelector('code .st-mid')!;
    expect(cut.getAttribute('title')).toBe(role);
    expect(cut.querySelector('.st-mid-t')?.textContent).toBe(role.slice(-10));
    expect(container.textContent).not.toContain('個在跑');
  });
  it('a missing model and an unpriced cost are dashes with the unknown model in the title; the name button grows to 44px on touch', () => {
    const d: Detail = { ...blankDetail('s1'), rows: [{ ...agent(0), model: null, usd: 0, unpriced: ['claude-new-9'] }] };
    const { container } = render(<SessionDispatch detail={d} now={T0} />);
    const cells = container.querySelectorAll('tbody tr[data-state] td');
    expect(cells[2].querySelector('[aria-label="沒有資料"]')).not.toBeNull();
    expect(cells[6].querySelector('[aria-label="沒有資料"]')).not.toBeNull();
    expect(cells[6].getAttribute('title')).toContain('claude-new-9');
    const cls = container.querySelector('[data-action="agent-steps"]')!.className;
    expect(cls).toContain('pointer-coarse:min-h-11');
    expect(cls).toMatch(/active:/);
    expect(container.querySelector('[data-block="session-dispatch"] .sd-scroll > table')).not.toBeNull();
  });
});

describe('SessionTalk', () => {
  const events: DetailEvent[] = [
    stageEv(0),
    { t: T0 + MIN, kind: 'prompt', text: 'TODO 全表盤點' },
    { t: T0 + 2 * MIN, kind: 'gate', turn: 2, askedAt: T0, qs: [{ q: 'Survey？', a: 'Go to Design', own: false, labels: [] }] },
  ];
  const twoTurns = { total: 120, from: 0, counts: { user: 1, claude: 1, compact: 0 }, skipped: {}, turns: [{ kind: 'user' as const, at: '2026-11-17T00:12:00Z', text: '開始' }, { kind: 'claude' as const, at: null, text: '好' }] };
  it('with no talk page it lists your prompts, the stages and the gates from the detail', () => {
    const { container } = render(<SessionTalk detail={withEvents(events)} now={T0} />);
    expect([...container.querySelectorAll('[data-block="session-talk"] li')].map((li) => li.getAttribute('data-kind'))).toEqual(['sep', 'you', 'gate']);
    expect(screen.getByText('TODO 全表盤點')).toBeTruthy();
  });
  it('none says so', () => {
    const { container } = render(<SessionTalk detail={blankDetail('s1')} now={T0} />);
    expect(container.querySelector('[data-state="empty"]')).not.toBeNull();
  });
  it('a talk page draws its turns and asks for more only while some are left', () => {
    const onMore = vi.fn();
    const talk = twoTurns;
    const { container, rerender } = render(<SessionTalk detail={blankDetail('s1')} now={T0} talk={talk} onMore={onMore} />);
    expect(screen.getByText('已顯示 2 / 120 輪')).toBeTruthy();
    fireEvent.click(container.querySelector('[data-action="talk-more"]')!);
    expect(onMore).toHaveBeenCalledTimes(1);
    rerender(<SessionTalk detail={blankDetail('s1')} now={T0} talk={{ ...talk, total: 2 }} onMore={onMore} />);
    expect(container.querySelector('[data-action="talk-more"]')).toBeNull();
  });
  it('your turn sits right with its time in the darker muted ink (a11y 4); a turn with no time is a dash', () => {
    const { container } = render(<SessionTalk detail={blankDetail('s1')} now={T0} talk={{ ...twoTurns, total: 2 }} />);
    const [you, claude] = container.querySelectorAll('[data-block="session-talk"] li');
    expect(you.className).toContain('self-end');
    const stamp = you.querySelector('span')!;
    expect(stamp.className).toContain('text-[var(--sd-muted-ink)]');
    expect(stamp.textContent).toMatch(/^\d\d:\d\d$/);
    expect(claude.className).not.toContain('self-end');
    expect(claude.querySelector('[aria-label="沒有資料"]')).not.toBeNull();
    expect(screen.getByText('使用者 1 輪 · Claude 1 輪 · compact 0 次')).toBeTruthy();
  });
});
