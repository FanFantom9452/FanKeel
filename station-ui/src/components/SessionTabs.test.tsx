// station-ui/src/components/SessionTabs.test.tsx — session 詳情的分頁內容。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DispatchRows, SessionCost, SessionDispatch, SessionTalk, SessionTimeline, TalkRecent, TimelineRows, byCost } from './SessionTabs';
import { blankDetail } from '@/lib/detail';
import type { DayRow, Detail, DetailEvent, TalkTurn } from '@/lib/detail';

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
  it('a path is cut at its last slash, 14 characters or fewer stay whole, and a grapheme is never split', () => {
    const path = '寫 docs/90-agent/plans/2026-11-17-station-v2-plan.md';
    const emoji = 'a'.repeat(10) + '👍🏽' + 'b'.repeat(9);
    const { container } = render(<SessionTimeline detail={withEvents([path, 'npm test 跑完', emoji].map((text) => ({ t: T0, kind: 'test' as const, text })))} now={T0} />);
    const [p, short, e] = container.querySelectorAll('.st-mid');
    expect(p.querySelector('.st-mid-t')?.textContent).toBe('/2026-11-17-station-v2-plan.md');
    expect(short.querySelector('.st-mid-t')).toBeNull();
    expect(short.querySelector('.st-mid-h')?.textContent).toBe('npm test 跑完');
    expect(e.querySelector('.st-mid-t')?.textContent).toBe('👍🏽' + 'b'.repeat(9));
  });
  it('the stage is mono 12px with no chip, and a start or gate row is weight 500 where a prompt row is not', () => {
    const gate: DetailEvent = { t: T0 + MIN, kind: 'gate', turn: 1, askedAt: T0, qs: [{ q: 'Survey？', a: 'Go', own: false, labels: [] }] };
    const { container } = render(<SessionTimeline detail={withEvents([stageEv(0), gate, { t: T0 + 2 * MIN, kind: 'prompt', text: '繼續' }])} now={T0} />);
    const ev = (k: string) => container.querySelector(`tr[data-kind="${k}"]`)!.children[2].className;
    expect(ev('start')).toContain('font-medium');
    expect(ev('gate')).toContain('font-medium');
    expect(ev('prompt')).not.toContain('font-medium');
    const stage = container.querySelector('tr[data-kind="start"]')!.children[1].firstElementChild!;
    expect(stage.className).toContain('font-mono');
    expect(stage.className).toContain('text-xs');
    expect(stage.className).not.toContain('bg-muted');
  });
  it('the pager is a wrapping nav named 經過的分頁 with a button per page, the current one marked', () => {
    const { container } = render(<SessionTimeline detail={withEvents(Array.from({ length: 300 }, (_, i) => stageEv(i)))} now={T0} />);
    const nav = container.querySelector('nav[aria-label="經過的分頁"]')!;
    expect(nav.className).toContain('flex-wrap');
    const nums = nav.querySelectorAll('[data-action="page"]');
    expect([...nums].map((b) => b.getAttribute('aria-label'))).toEqual(['第 1 頁', '第 2 頁', '第 3 頁']);
    expect(nums[0].getAttribute('aria-current')).toBe('page');
    fireEvent.click(nums[2]);
    expect(screen.getByText('第 201–300 列，共 300 列')).toBeTruthy();
    expect(nav.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(nums[2].getAttribute('aria-current')).toBe('page');
  });
  it('the 花費 column keeps 16px off the right edge, header and cells', () => {
    const { container } = render(<SessionTimeline detail={withEvents([stageEv(0)])} now={T0} />);
    expect(container.querySelector('thead th:last-child')!.className.split(' ')).toContain('pe-4');
    expect(container.querySelector('tbody tr[data-kind] td:last-child')!.className.split(' ')).toContain('pe-4');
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
  it('with no usage at all the figure reads $0.00 as text, not a bare dash', () => {
    const { container } = render(<SessionCost detail={blankDetail('s1')} />);
    expect(container.querySelector('[data-total]')?.textContent).toBe('$0.00');
    expect(container.querySelector('[data-total] [aria-label="沒有資料"]')).toBeNull();
  });
  it('an estimated figure says so, and usage before the first stage is named and sorted first', () => {
    const d: Detail = { ...priced(), days: [day('survey', 'main', 1), { ...day('x', 'main', 0.5), stage: null, estimated: true }] };
    const { container } = render(<SessionCost detail={d} />);
    expect(container.querySelector('[data-total]')?.textContent).toBe('$1.50 估');
    const cells = [...container.querySelectorAll('tbody td:not(:first-child), tfoot td')];
    expect(cells).toHaveLength(9);
    for (const c of cells) expect(c.textContent).toMatch(/^\$\d+\.\d\d 估$/);
    expect(container.querySelector('tbody tr td')?.textContent).toBe('第一步之前');
    expect(container.querySelector('[data-block="session-cost"] .sd-scroll > table')).not.toBeNull();
  });
});

describe('SessionTabs.css', () => {
  const here = import.meta.url;
  const CSS = readFileSync(fileURLToPath(new URL('./SessionTabs.css', here)), 'utf8');
  it('the middle cut shrinks the head and never the tail, and both halves keep their spaces', () => {
    expect(CSS).toMatch(/\.st-mid\s*\{[^}]*display:\s*flex[^}]*min-inline-size:\s*0/);
    expect(CSS).not.toMatch(/nowrap/);
    expect(CSS).toMatch(/\.st-mid-h\s*\{[^}]*overflow:\s*hidden[^}]*text-overflow:\s*ellipsis[^}]*white-space:\s*pre[;\s]/);
    expect(CSS).toMatch(/\.st-mid-t\s*\{[^}]*flex-shrink:\s*0[^}]*white-space:\s*pre[;\s]/);
  });
  it('below 640px the timeline rows stack, the event on its own line', () => {
    expect(CSS).toMatch(/@media \(max-width: 640px\)[\s\S]*\.st-tl tbody tr:not\(\[data-state='empty'\]\)\s*\{[^}]*display:\s*grid/);
    expect(CSS).toMatch(/\.st-tl \.st-tl-text\s*\{[^}]*grid-column:\s*1 \/ -1/);
    const { container } = render(<SessionTimeline detail={blankDetail('s1')} now={0} />);
    expect(container.querySelector('table.st-tl')).not.toBeNull();
  });
  it('time, stage and event cells are separated: stage and event carry inline padding, stage a fixed width, stacked rows a 16px gap', () => {
    const { container } = render(<SessionTimeline detail={withEvents([stageEv(0)])} now={T0} />);
    expect(container.querySelector('td.st-tl-stage')!.className).toMatch(/\bps-4\b/);
    expect(container.querySelector('td.st-tl-stage')!.className).toMatch(/\bw-32\b/);
    expect(container.querySelector('td.st-tl-text')!.className).toMatch(/\bps-4\b/);
    const heads = [...container.querySelectorAll('thead th')];
    expect(heads[1].className).toMatch(/\bps-4\b/);
    expect(heads[2].className).toMatch(/\bps-4\b/);
    expect(CSS).toMatch(/grid-template-columns: auto auto 1fr auto; align-items: baseline; column-gap: 16px/);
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
    steps: { a5: { steps: [{ k: 'read', f: 'lib/detail.js' }, { k: 'edit', f: 'docs/plan.md', w: true }, { k: 'cmd', c: 'npm test', r: 'ℹ pass 12' }, { k: 'cmd', c: 'npm run check', p: true, r: 'half a line' }], prompt: '讀 lib/detail.js', droppedN: 3, dropped: { read: 2, cmd: 1 } } },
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
    const li = open.querySelectorAll('li');
    expect(li).toHaveLength(4);
    expect(li[1].firstElementChild?.textContent).toBe('寫');
    expect(li[2].textContent).toContain('ℹ pass 12');
    expect(li[3].textContent).not.toContain('half a line');
    expect(open.textContent).toContain('另有 3 步沒列出（讀 2、指令 1）');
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
  it('the state word is 12px in its color with a 6px dot: running green, lost red, done muted', () => {
    const d: Detail = { ...blankDetail('s1'), rows: [agent(0), agent(1), agent(2)], states: { a0: 'running', a1: 'lost' } };
    const { container } = render(<SessionDispatch detail={d} now={T0 + 9 * MIN} />);
    const word = (st: string) => container.querySelector(`tbody tr[data-state="${st}"]`)!.children[4].firstElementChild!;
    expect(word('running').className).toContain('text-[var(--sd-ok)]');
    expect(word('lost').className).toContain('text-destructive');
    expect(word('done').className).toContain('text-muted-foreground');
    for (const st of ['running', 'lost', 'done']) {
      expect(word(st).className).toContain('text-xs');
      expect(word(st).firstElementChild!.className).toMatch(/size-1\.5.*bg-current/);
    }
  });
  it('a missing model and an unpriced cost are dashes with the unknown model in the title; the name button is 44px high at every pointer', () => {
    const d: Detail = { ...blankDetail('s1'), rows: [{ ...agent(0), model: null, usd: 0, unpriced: ['claude-new-9'] }] };
    const { container } = render(<SessionDispatch detail={d} now={T0} />);
    const cells = container.querySelectorAll('tbody tr[data-state] td');
    expect(cells[2].querySelector('[aria-label="沒有資料"]')).not.toBeNull();
    expect(cells[6].querySelector('[aria-label="沒有資料"]')).not.toBeNull();
    expect(cells[6].getAttribute('title')).toContain('claude-new-9');
    const cls = container.querySelector('[data-action="agent-steps"]')!.className;
    // render's a11y probe runs with a fine pointer, so a pointer-coarse: height never reaches it.
    expect(cls.split(' ')).toContain('min-h-11');
    expect(cls).not.toMatch(/min-h-6|pointer-coarse:/);
    expect(cls).toMatch(/active:/);
    expect(container.querySelector('[data-block="session-dispatch"] .sd-scroll > table')).not.toBeNull();
  });
  it('at 412 the label column keeps 10rem and the table scrolls instead; the cost column keeps 16px off the right edge', () => {
    const { container } = render(<SessionDispatch detail={{ ...blankDetail('s1'), rows: [agent(0)] }} now={T0} />);
    const label = container.querySelector('tbody tr[data-state] td')!.className.split(' ');
    expect(label).toEqual(expect.arrayContaining(['w-full', 'max-w-0', 'min-w-40']));
    expect(container.querySelector('thead th:last-child')!.className.split(' ')).toContain('pe-4');
    expect(container.querySelector('tbody tr[data-state] td:last-child')!.className.split(' ')).toContain('pe-4');
  });
});

describe('SessionDispatch by cost (synthesis.html session-dispatch)', () => {
  const priced = (): Detail => ({ ...blankDetail('s1'), rows: [{ ...agent(0), usd: 0.2 }, { ...agent(1), usd: 1.5 }, { ...agent(2), usd: 0.05 }], states: { a2: 'running' } });
  it('rows go by cost, most first, and only the most expensive is marked 花最多', () => {
    const { container } = render(<SessionDispatch detail={priced()} now={T0 + 9 * MIN} />);
    const rows = [...container.querySelectorAll('tbody tr[data-state]')];
    expect(rows.map((r) => r.querySelector('.st-mid')!.getAttribute('title'))).toEqual(['agent 1', 'agent 0', 'agent 2']);
    expect(rows.map((r) => r.hasAttribute('data-top'))).toEqual([true, false, false]);
    expect(rows[0].children[6].querySelector('.sr-only')!.textContent).toBe('花最多');
    expect(rows[1].children[6].querySelector('.sr-only')).toBeNull();
  });
  it('the summary leads with the total of every agent', () => {
    const { container } = render(<SessionDispatch detail={priced()} now={T0 + 9 * MIN} />);
    expect(container.querySelector('[data-block="session-dispatch"] [data-total]')!.textContent).toBe('$1.75');
    expect(container.textContent).toContain('3 個 agent');
  });
  it('one agent, or agents that cost nothing, mark no row', () => {
    const one = render(<SessionDispatch detail={{ ...blankDetail('s1'), rows: [{ ...agent(0), usd: 3 }] }} now={T0} />);
    expect(one.container.querySelector('[data-top]')).toBeNull();
    one.unmount();
    const { container } = render(<SessionDispatch detail={{ ...blankDetail('s1'), rows: [{ ...agent(0), usd: 0 }, { ...agent(1), usd: 0 }] }} now={T0} />);
    expect(container.querySelector('[data-top]')).toBeNull();
  });
  it('byCost keeps the agentViews order among equal costs, the running one first', () => {
    const { agents, top, total } = byCost({ ...blankDetail('s1'), rows: [agent(0), agent(1)], states: { a0: 'running' } }, T0);
    expect(agents.map((a) => a.id)).toEqual(['a0', 'a1']);
    expect(top).toBe('a0');
    expect(total).toBe(20);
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
    const { container, rerender } = render(<SessionTalk detail={blankDetail('s1')} now={T0} talk={twoTurns} onMore={onMore} />);
    expect(screen.getByText('已顯示 2 / 120 輪')).toBeTruthy();
    fireEvent.click(container.querySelector('[data-action="talk-more"]')!);
    expect(onMore).toHaveBeenCalledTimes(1);
    rerender(<SessionTalk detail={blankDetail('s1')} now={T0} talk={{ ...twoTurns, total: 2 }} onMore={onMore} />);
    expect(container.querySelector('[data-action="talk-more"]')).toBeNull();
  });
  it('with turns left but no onMore there is no 再載入 button', () => {
    const { container } = render(<SessionTalk detail={blankDetail('s1')} now={T0} talk={twoTurns} />);
    expect(screen.getByText('已顯示 2 / 120 輪')).toBeTruthy();
    expect(container.querySelector('[data-action="talk-more"]')).toBeNull();
    expect(container.textContent).not.toContain('再載入');
  });
  it('an act turn is a 工具 n 次 line listing its tools and agents, a compact turn says its context, and no turn is an empty box', () => {
    const turn = (t: object) => t as TalkTurn;
    const turns = [
      turn({ kind: 'act', at: '2026-11-17T00:13:00Z', tools: [{ name: 'Bash', brief: 'npm test' }, { name: 'Grep', brief: 'branch' }, { name: 'Bash', brief: 'git log' }], agents: [{ description: 'map reader', agentType: 'fankeel:fankeel-reader', model: null }] }),
      turn({ kind: 'compact', at: '2026-11-17T00:14:00Z', text: '', trigger: 'auto', preTokens: 154000 }),
      turn({ kind: 'act', at: null, tools: [], agents: [{ description: '', agentType: 'fankeel:fankeel-implementer', model: 'sonnet' }] }),
    ];
    const { container } = render(<SessionTalk detail={blankDetail('s1')} now={T0} talk={{ ...twoTurns, total: 3, turns }} />);
    const [act, compact, solo] = container.querySelectorAll('[data-block="session-talk"] li[data-kind]');
    expect(act.querySelector('summary')?.textContent).toBe('工具 3 次 · Bash、Grep · 派工 1 個');
    expect(act.textContent).toContain('npm test');
    expect(act.textContent).toContain('map reader');
    expect(compact.textContent).toContain('壓縮前 context 154k');
    expect(solo.querySelector('summary')?.textContent).toBe('派工 1 個');
    expect(solo.textContent).toContain('fankeel:fankeel-implementer');
    for (const li of [act, compact, solo]) {
      expect(li.className).not.toMatch(/\bborder\b|bg-muted/);
      expect(li.querySelector('p:empty')).toBeNull();
    }
  });
  it('only your turn is a box; every turn wraps a long token; turns sit 16px apart and a stage is a rule', () => {
    const long = 'x'.repeat(400);
    const { container } = render(<SessionTalk detail={blankDetail('s1')} now={T0} talk={{ ...twoTurns, total: 2, turns: [twoTurns.turns[0], { ...twoTurns.turns[1], text: long }] }} />);
    const ol = container.querySelector('[data-block="session-talk"] ol')!;
    expect(ol.className).toContain('gap-4');
    const [you, claude] = ol.querySelectorAll('li');
    expect(you.className).toMatch(/px-4/);
    expect(you.className).toMatch(/py-2/);
    expect(you.className).toContain('rounded-[10px]');
    expect(claude.className).not.toMatch(/\bborder\b|bg-muted|\bp-4\b/);
    for (const li of [you, claude]) for (const c of ['[overflow-wrap:anywhere]', 'min-w-0', 'max-w-full']) expect(li.className).toContain(c);
    const sep = render(<SessionTalk detail={withEvents([{ ...stageEv(0), t: null }])} now={T0} />).container.querySelector('li[data-kind="sep"]')!;
    expect(sep.className).toContain('border-t');
    expect(sep.className).toContain('pt-2');
    expect(sep.querySelector('[aria-label="沒有資料"]')).not.toBeNull();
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
    expect(container.textContent).not.toContain('使用者 1 輪');
  });
});

describe('overview cards (mockup-session.html session-cards)', () => {
  const ev = (i: number, kind: 'test' | 'prompt') => ({ t: T0 + i * MIN, kind, text: 'e' + i } as DetailEvent);
  it('TimelineRows puts the newest event first and stops at max', () => {
    const { container } = render(<TimelineRows detail={withEvents(Array.from({ length: 40 }, (_, i) => ev(i, 'test')))} now={T0} />);
    const rows = container.querySelectorAll('li');
    expect(rows).toHaveLength(30);
    expect(rows[0].querySelector('.st-mid')!.getAttribute('title')).toBe('e39');
  });
  it('TimelineRows with no events says what will appear', () => {
    const { container } = render(<TimelineRows detail={withEvents([])} now={T0} />);
    expect(container.querySelector('[data-state="empty"]')!.textContent).toContain('還沒有動靜');
  });
  it('TalkRecent keeps the last eight outline items, newest at the bottom', () => {
    const { container } = render(<TalkRecent detail={withEvents(Array.from({ length: 10 }, (_, i) => ev(i, 'prompt')))} />);
    const items = container.querySelectorAll('li');
    expect(items).toHaveLength(8);
    expect(items[0].textContent).toContain('e2');
    expect(items[7].textContent).toContain('e9');
  });
  it('TalkRecent with no prompt or gate says so', () => {
    const { container } = render(<TalkRecent detail={withEvents([])} />);
    expect(container.querySelector('p[data-state="empty"]')!.textContent).toContain('還沒有提示或關卡');
  });
  it('DispatchRows lists five agents with the running one first', () => {
    const rows = Array.from({ length: 7 }, (_, i) => ({ id: 'a' + i, label: '審 task ' + i, agentType: 'fankeel-reviewer', from: T0 + i * MIN, durMs: 4 * MIN, usd: 0.01 }));
    const d = { ...blankDetail('s1'), rows, states: { a0: 'running' } } as unknown as Detail;
    const { container } = render(<DispatchRows detail={d} now={T0 + 10 * MIN} />);
    const li = container.querySelectorAll('li');
    expect(li).toHaveLength(5);
    expect(li[0].getAttribute('data-state')).toBe('running');
    expect(li[0].textContent).toContain('fankeel-reviewer');
  });
  it('DispatchRows with no agent says so', () => {
    const { container } = render(<DispatchRows detail={blankDetail('s1')} now={T0} />);
    expect(container.querySelector('[data-state="empty"]')!.textContent).toContain('還沒派出 agent');
  });
});
