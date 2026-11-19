import { act, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Projects, byNeed, gatesOf, kpisOf, mid, rowsOf } from './Projects';
import { hrefOf, parseRoute } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import { dayOf } from '@/lib/model.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// vitest blanks every .css import, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Projects.css'), 'utf8');
const src = readFileSync(resolve(__dirname, 'Projects.tsx'), 'utf8');

const NOW = new Date(2026, 10, 17, 1, 25).getTime();
const DAY = 864e5;
const FK = 'F:\\ymlab\\fankeel', TV = 'F:\\ymlab\\Trovara', DUE = 'F:\\ymlab\\due';
const day = (back: number) => dayOf(new Date(2026, 10, 17 - back, 12).getTime());
const DATA: StationData = {
  sessions: [
    { id: 'aaaa1111-0000', root: 'r', pkey: FK, task: 'TODO 全表盤點', state: 'live', stage: 'design', started: new Date(2026, 10, 16, 10).toISOString(), updated: NOW - 6e4,
      days: [{ day: day(0), usd: 4.21, who: 'main' }, { day: day(10), usd: 2, who: 'agent' }], stages: [{ stage: 'design', from: 0, to: 6e5, waited: 3e5 }] },
    { id: 'bbbb2222-0000', root: 'r', pkey: FK, task: '上一件', state: 'down', stage: 'land', started: new Date(2026, 10, 13, 12).toISOString(), updated: new Date(2026, 10, 15, 12).getTime(),
      days: [{ day: day(2), usd: 1, who: 'main' }] },
    { id: 'dddd4444-0000', root: 'r', pkey: FK, task: '第二個關卡', state: 'live', stage: 'plan', updated: NOW - 6e4, days: [] },
    { id: 'cccc3333-0000', root: 'r', pkey: TV, task: 'Trovara 任務', state: 'down', stage: 'build', updated: NOW - 3 * DAY, days: [{ day: day(40), usd: 9, who: 'main' }] },
  ] as unknown as StationData['sessions'],
  projects: [{ root: 'r',
    gates: [{ session: 'dddd4444-0000', stage: 'plan', waitMs: 9 * 6e4 }, { session: 'aaaa1111-0000', stage: 'design', waitMs: 72 * 6e4 }, { session: 'gone', stage: 'build', waitMs: 1 }],
    todos: [
      { pkey: FK, mode: 'folder', folder: 'F:/ymlab/fankeel/docs/90-agent/todo', open: [
        { id: 'station-101', state: 'ready', title: 'station v2', stamp: '2026-11-16' },
        { id: 'test-19', state: 'blocked', title: '量整套', stamp: '2026-10-01', due: true, dueAt: new Date(2026, 10, 1).getTime() }] },
      { pkey: TV, mode: 'folder', folder: 'F:/ymlab/Trovara/docs/todo', open: [{ id: 'tv-1', state: 'watch', title: '看著' }] },
      { pkey: DUE, mode: 'folder', folder: null, open: [{ id: 'd-1', state: 'blocked', title: '到期了', stamp: '2026-11-10', due: true, dueAt: NOW - DAY }] }] }],
  series: { days: [day(2), day(1), day(0)], landed: [1, 0, 2], usd: [4, 1, 3], sessions: [3, 2, 4] },
};
const OK = { loading: false, hasData: true, error: null, readAt: NOW };
function draw(hash = '#/projects', data: StationData | null = DATA, load: PageProps['load'] = OK) {
  const props: PageProps = { data, load, now: NOW, route: parseRoute(hash), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return { ...render(<Projects {...props} />), props };
}
const block = (c: HTMLElement, b: string) => c.querySelector('[data-block="' + b + '"]');
const trs = (c: HTMLElement) => [...c.querySelectorAll('tbody tr[data-pkey]')];

describe('Projects', () => {
  it('a project, its TODO list and one entry round-trip through the route', () => {
    for (const parts of [[FK], [FK, 'todo'], [FK, 'todo', 'test-19']]) expect(parseRoute(hrefOf('projects', ...parts))).toMatchObject({ page: 'work', legacy: 'projects', parts });
  });
  it('rowsOf counts cost in the period, landings, every gate, TODO and the oldest Blocked', () => {
    const fk = rowsOf(DATA, 30, NOW).find((r) => r.pkey === FK)!;
    expect([fk.name, fk.usd, fk.landed, fk.cpl, fk.dtl, fk.runs]).toEqual(['fankeel', 7.21, 1, 7.21, 2, 2]);
    expect([fk.gates.map((g) => g.session), fk.todo, fk.overdue, fk.blockedOldest]).toEqual([['aaaa1111-0000', 'dddd4444-0000'], 2, 1, 47]);
    expect(rowsOf(DATA, 90, NOW).find((r) => r.pkey === TV)!.usd).toBe(9);
    expect(rowsOf(DATA, 7, NOW).find((r) => r.pkey === FK)!.usd).toBe(5.21);
  });
  it('gatesOf keeps the gates whose session it knows, the longest wait first', () => {
    expect(gatesOf(DATA).map((g) => [g.session, g.pkey, g.task])).toEqual([['aaaa1111-0000', FK, 'TODO 全表盤點'], ['dddd4444-0000', FK, '第二個關卡']]);
  });
  it('the most urgent project is on top: gates, then due TODO, then the oldest Blocked, then cost', () => {
    expect(rowsOf(DATA, 30, NOW).sort(byNeed).map((r) => r.pkey)).toEqual([FK, DUE, TV]);
    expect(trs(draw().container).map((t) => t.getAttribute('data-pkey'))).toEqual([FK, DUE, TV]);
  });
  it('the stuck chip and every other line on the page are Chinese: 卡住 N 天, 今天起卡住, never Blocked', () => {
    const c = draw().container;
    const need = (pkey: string) => trs(c).find((t) => t.getAttribute('data-pkey') === pkey)!.querySelector('td[data-label="要你處理"]')!.textContent;
    expect(need(FK)).toContain('卡住 47 天');
    expect(need(DUE)).toContain('卡住 7 天');
    expect(block(c, 'proj-kpi')?.textContent).toContain('卡住最久 47 天');
    expect(c.querySelector('caption')?.textContent).toContain('（關卡、到期、卡住）');
    expect(c.textContent).not.toContain('Blocked');
    const today: StationData = { sessions: [], projects: [{ root: 'r', todos: [{ pkey: FK, mode: 'folder', folder: null, open: [{ id: 'b-0', state: 'blocked', title: '今天卡的', stamp: dayOf(NOW) }] }] }] };
    const row = trs(draw('#/projects', today).container)[0];
    expect(row.querySelector('td[data-label="要你處理"]')?.textContent).toBe('今天起卡住');
    expect(row.querySelector('.sr-only')?.textContent).toBe('有卡住的 TODO：');
    expect(src).not.toContain('Blocked');
  });
  it('the ask banner names each project with a gate or a due TODO, and says so when there is none', () => {
    const ask = block(draw().container, 'proj-ask')!;
    expect(ask.textContent).toContain('fankeel：2 個關卡 · 1 條到期');
    expect(ask.textContent).toContain('due：1 條到期');
    expect(ask.textContent).not.toContain('Trovara');
    expect(block(draw('#/projects', { sessions: [] }).container, 'proj-ask')?.textContent).toContain('沒有要你處理的');
  });
  it('kpisOf sums gates and due TODO over projects, and draws landings and cost per landing from series', () => {
    const k = kpisOf(rowsOf(DATA, 30, NOW), DATA);
    expect([k.gates, k.gateOldest, k.gateProj, k.overdue, k.dueProj, k.landed, k.cpl]).toEqual([2, 72 * 6e4, 1, 2, 2, 1, 7.21]);
    expect([k.sparkLand, k.sparkCpl]).toEqual([[1, 0, 2], [4, 0, 1.5]]);
    expect(block(draw().container, 'proj-kpi')?.textContent).toContain('最久 1 時 12 分');
  });
  it('with no project in the route the top row is open: its gates longest first, each with an answer button', () => {
    const { container, props } = draw();
    expect(block(container, 'proj-detail')?.getAttribute('aria-label')).toBe('fankeel 的關卡與 TODO');
    expect(trs(container)[0].getAttribute('aria-current')).toBe('true');
    const rows = [...container.querySelectorAll('[data-block="proj-gates"] li')];
    expect(rows.map((li) => li.querySelector('.pj-t')?.textContent)).toEqual(['TODO 全表盤點', '第二個關卡']);
    expect([rows[0].textContent?.includes('這站中位等 5 分'), rows[1].textContent?.includes('這站還沒有中位')]).toEqual([true, true]);
    fireEvent.click(rows[0].querySelector('[data-action="answer"]')!);
    expect(props.openGate).toHaveBeenCalledWith('aaaa1111-0000');
  });
  it('a gate row says how long it waited in the station-wide duration words', () => {
    const waits = [...draw().container.querySelectorAll('[data-block="proj-gates"] li .pj-v')].map((v) => v.textContent);
    expect(waits).toEqual(['等了 1 時 12 分', '等了 9 分']);
    const one = (waitMs: number): StationData => ({
      sessions: [{ id: 'eeee5555-0000', root: 'r', pkey: FK, task: '剛開的關卡', state: 'live', stage: 'plan', updated: NOW, days: [] }] as unknown as StationData['sessions'],
      projects: [{ root: 'r', gates: [{ session: 'eeee5555-0000', stage: 'plan', waitMs }] }],
    });
    expect(draw('#/projects', one(3e4)).container.querySelector('[data-block="proj-gates"] li .pj-v')?.textContent).toBe('等了 不到 1 分');
    expect(draw('#/projects', one(26 * 36e5)).container.querySelector('[data-block="proj-gates"] li .pj-v')?.textContent).toBe('等了 1 天 2 時');
  });
  it('the TODO card lists due entries first, each a link to its entry, and 看全部 opens the whole list', () => {
    const { container } = draw();
    const links = [...container.querySelectorAll('[data-block="proj-todos"] [data-action="open-todo"]')];
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['量整套', hrefOf('projects', FK, 'todo', 'test-19')], ['station v2', hrefOf('projects', FK, 'todo', 'station-101')]]);
    expect(block(container, 'proj-todos')?.textContent).toContain('11-01 到期');
    expect(container.querySelector('[data-block="proj-todos"] a[href="' + hrefOf('projects', FK, 'todo') + '"]')).not.toBeNull();
  });
  it('every project name links to its own detail, and a picked project with no gate says whether anything runs', () => {
    const { container } = draw(hrefOf('projects', TV));
    const tv = trs(container).find((t) => t.getAttribute('data-pkey') === TV)!;
    expect([tv.getAttribute('aria-current'), tv.querySelector('[data-action="open-project"]')?.getAttribute('href')]).toEqual(['true', hrefOf('projects', TV)]);
    expect(block(container, 'proj-gates')?.textContent).toContain('沒有在等你的關卡。現在沒有 session 在跑。');
    expect(block(container, 'proj-todos')?.querySelector('[data-action="open-todo"]')?.getAttribute('href')).toBe(hrefOf('projects', TV, 'todo', 'tv-1'));
  });
  it('#/projects/<pkey>/todo puts the whole TODO list in the right column, and an unknown project says so', () => {
    const { container } = draw(hrefOf('projects', FK, 'todo'));
    expect([block(container, 'proj-todos-all') !== null, block(container, 'proj-gates')]).toEqual([true, null]);
    const gone = block(draw(hrefOf('projects', 'F:\\nope')).container, 'proj-detail');
    expect([gone?.getAttribute('data-state'), gone?.textContent?.includes('找不到這個專案')]).toEqual(['empty', true]);
  });
  it('the period buttons recompute the rows and say the cost is kept about 30 days', () => {
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-pj-p="7"]')!);
    expect(container.querySelector('[data-pj-p="7"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('.pj-dh')?.textContent).toContain('$5.21');
    expect(container.querySelector('[data-note90]')).toBeNull();
    fireEvent.click(container.querySelector('[data-pj-p="90"]')!);
    expect(container.querySelector('[data-note90]')).not.toBeNull();
  });
  it('a long path is cut in the middle and keeps its tail', () => {
    expect(mid('D:/ymlab/research/v2/ymlab-research-notes-2026-autumn-semester-archive')).toBe('D:/ymlab/res…-semester-archive');
    expect(mid(FK)).toBe(FK);
  });
  it('a failed first read, no data yet and no project draw the error, loading and empty states', () => {
    const err = draw('#/projects', null, { loading: false, hasData: false, error: { why: '連不上 station serve', next: '確認它還在跑' }, readAt: null }).container;
    expect(err.querySelector('[data-block="proj-list"] [data-state="error"]')?.textContent).toContain('連不上 station serve');
    const loading = draw('#/projects', null, { loading: true, hasData: false, error: null, readAt: null }).container;
    expect(loading.querySelector('[data-block="proj-list"] [data-state="loading"]')).not.toBeNull();
    expect(draw('#/projects', { sessions: [] }).container.querySelector('[data-block="proj-list"] [data-state="empty"]')).not.toBeNull();
  });
  it('every value cell carries its column name, and below 520px the table stacks into labelled cards', () => {
    expect([...trs(draw().container)[0].querySelectorAll('td')].map((c) => c.getAttribute('data-label'))).toEqual(['要你處理', '落地', '落地天數', '每件']);
    const narrow = css.split('@media (max-width: 520px)')[1] ?? '';
    expect(narrow).toMatch(/\.pj-table td::before \{[^}]*content: attr\(data-label\)/);
  });
  it('the icon grid-area applies only inside .pj-open, so a gate row keeps its four columns', () => {
    const bare = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/(?:^|\})\s*\.pj-ic\s*\{[^}]*\}/)?.[0] ?? '';
    expect(bare).toContain('inline-size: 16px');
    expect(bare).not.toContain('grid-area');
    expect(css).toMatch(/\.pj-open \.pj-ic \{[^}]*grid-area: i/);
  });
  it('the ask-bar links break a long project name anywhere instead of widening the page', () => {
    expect(css).toMatch(/\[data-block="proj-ask"\] \.sd-ask-t a \{[^}]*overflow-wrap: anywhere/);
  });
  it('under a coarse pointer every page control is at least 44px', () => {
    const coarse = css.split('@media (pointer: coarse)')[1] ?? '';
    const rule = coarse.slice(0, coarse.indexOf('}'));
    for (const sel of ['.pj-period button', '.pj-open', 'a.pj-t', '.pp-tab', '.pp-link', 'a.pp-todo']) expect(rule).toContain(sel);
    expect(rule).toContain('min-block-size: 44px');
  });
  it('on a wide screen every card is drawn and none carries hidden', () => {
    const { container } = draw(hrefOf('projects', FK));
    expect(block(container, 'proj-tabs')).not.toBeNull();
    expect(container.querySelector('[data-pane][hidden], [data-block="proj-detail"][hidden]')).toBeNull();
  });
});

describe('Projects on a 412px phone', () => {
  const real = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = ((query: string) => ({
      matches: query === '(max-width: 640px)', media: query, onchange: null,
      addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = real;
  });
  const shown = (c: HTMLElement) => [...c.querySelectorAll('[data-pane]')].filter((p) => !p.closest('[hidden]')).map((p) => p.getAttribute('data-pane'));
  it('draws proj-tabs and only the project list; the gate and TODO cards carry hidden', () => {
    const { container } = draw();
    expect(block(container, 'proj-tabs')).not.toBeNull();
    expect(shown(container)).toEqual(['list']);
    expect(container.querySelector('[data-pane="gates"]')?.closest('[hidden]')).not.toBeNull();
    expect(container.querySelector('[data-pane="todos"]')?.closest('[hidden]')).not.toBeNull();
  });
  it('a picked project shows its gates, or its TODO when it has no gate, one card at a time', () => {
    expect(shown(draw(hrefOf('projects', FK)).container)).toEqual(['gates']);
    expect(shown(draw(hrefOf('projects', TV)).container)).toEqual(['todos']);
    expect(shown(draw(hrefOf('projects', FK, 'todo')).container)).toEqual(['todos']);
  });
});

describe('Projects when the window crosses 640px', () => {
  const real = window.matchMedia;
  afterEach(() => {
    window.matchMedia = real;
  });
  it('folds to one card when it narrows to a phone, and draws every card again when it widens', () => {
    const fs = new Set<() => void>();
    const q = { matches: false, addEventListener: (_: string, f: () => void) => fs.add(f), removeEventListener: (_: string, f: () => void) => fs.delete(f) };
    window.matchMedia = (() => q) as unknown as typeof window.matchMedia;
    const { container } = draw();
    const hidden = () => container.querySelectorAll('[data-pane][hidden]').length;
    expect(hidden()).toBe(0);
    q.matches = true;
    act(() => fs.forEach((f) => f()));
    expect(container.querySelector('[data-pane="list"]')?.hasAttribute('hidden')).toBe(false);
    expect(hidden()).toBeGreaterThan(0);
    q.matches = false;
    act(() => fs.forEach((f) => f()));
    expect(hidden()).toBe(0);
  });
});
