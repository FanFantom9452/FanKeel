import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Projects, rowsOf } from './Projects';
import { hrefOf, parseRoute } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import { dayOf } from '@/lib/model.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// vitest blanks every .css import, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Projects.css'), 'utf8');

const NOW = new Date(2026, 10, 17, 1, 25).getTime();
const DAY = 864e5;
const FK = 'F:\\ymlab\\fankeel', TV = 'F:\\ymlab\\Trovara';
const day = (back: number) => dayOf(new Date(2026, 10, 17 - back, 12).getTime());
const DATA: StationData = {
  sessions: [
    { id: 'aaaa1111-0000', root: 'r', pkey: FK, task: 'TODO 全表盤點', state: 'live', stage: 'design', gateAt: NOW - 6e4, started: new Date(2026, 10, 16, 10).toISOString(), updated: NOW - 6e4,
      days: [{ day: day(0), usd: 4.21, who: 'main' }, { day: day(10), usd: 2, who: 'agent' }] },
    { id: 'bbbb2222-0000', root: 'r', pkey: FK, task: '上一件', state: 'down', stage: 'land', started: new Date(2026, 10, 13, 12).toISOString(), updated: new Date(2026, 10, 15, 12).getTime(),
      days: [{ day: day(2), usd: 1, who: 'main' }] },
    { id: 'cccc3333-0000', root: 'r', pkey: TV, task: 'Trovara 任務', state: 'down', stage: 'build', updated: NOW - 3 * DAY, days: [{ day: day(40), usd: 9, who: 'main' }] },
  ] as unknown as StationData['sessions'],
  projects: [{ root: 'r', todos: [
    { pkey: FK, mode: 'folder', folder: 'F:/ymlab/fankeel/docs/90-agent/todo', open: [
      { id: 'station-101', state: 'ready', title: 'station v2', stamp: '2026-11-16' },
      { id: 'test-19', state: 'blocked', title: '量整套', stamp: '2026-10-01', due: true, dueAt: new Date(2026, 10, 1).getTime() }] },
    { pkey: TV, mode: 'folder', folder: 'F:/ymlab/Trovara/docs/todo', open: [{ id: 'tv-1', state: 'watch', title: '看著' }] }] }],
};
const OK = { loading: false, hasData: true, error: null, readAt: NOW };
function draw(data: StationData | null = DATA, load: PageProps['load'] = OK) {
  const props: PageProps = { data, load, now: NOW, route: parseRoute('#/projects'), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return render(<Projects {...props} />);
}
const rowEl = (c: HTMLElement, pkey: string) => [...c.querySelectorAll('tr[data-pkey]')].find((tr) => tr.getAttribute('data-pkey') === pkey)!;

describe('Projects', () => {
  it('rowsOf is one row a project: cost in the period, landings, the gate, TODO counts and the oldest Blocked', () => {
    const fk = rowsOf(DATA, 30, NOW).find((r) => r.pkey === FK)!;
    expect([fk.name, fk.usd, fk.main, fk.agent, fk.landed, fk.cpl, fk.dtl]).toEqual(['fankeel', 7.21, 5.21, 2, 1, 7.21, 2]);
    expect([fk.gate?.id, fk.run?.id, fk.attention, fk.todo, fk.overdue, fk.blockedOldest]).toEqual(['aaaa1111-0000', 'aaaa1111-0000', true, 2, 1, 47]);
    const tv = rowsOf(DATA, 30, NOW).find((r) => r.pkey === TV)!;
    expect([tv.usd, tv.todo, tv.attention, tv.cpl]).toEqual([0, 1, false, null]);
    expect(rowsOf(DATA, 90, NOW).find((r) => r.pkey === TV)!.usd).toBe(9);
    expect(rowsOf(DATA, 7, NOW).find((r) => r.pkey === FK)!.usd).toBe(5.21);
  });
  it('rows needing attention come first, the others after, and the total is the sum of the rows', () => {
    const { container } = draw();
    const groups = [...container.querySelectorAll('tbody')].map((b) => [b.querySelector('.pj-grp-t')?.textContent, [...b.querySelectorAll('tr[data-pkey]')].map((t) => t.getAttribute('data-pkey'))]);
    expect(groups).toEqual([['需要注意 1', [FK]], ['其他 1', [TV]]]);
    expect(container.querySelector('tfoot')?.textContent).toContain('$7.21');
    expect(container.querySelector('[data-total-landed]')?.textContent).toBe('1');
  });
  it('every TODO count opens that project\'s TODO list, and a gate links to its session', () => {
    const { container } = draw();
    const links = [...container.querySelectorAll('[data-action="open-todo"]')];
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['2', hrefOf('project', FK, 'todo')], ['1', hrefOf('project', TV, 'todo')]]);
    expect(parseRoute(links[0].getAttribute('href')!)).toMatchObject({ page: 'project', parts: [FK, 'todo'] });
    const gate = rowEl(container, FK).querySelector('a[href="' + hrefOf('session', 'aaaa1111-0000') + '"]');
    expect(gate?.textContent).toContain('等你回答');
  });
  it('the period buttons recompute every row and say the cost is kept about 30 days', () => {
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-pj-p="7"]')!);
    expect(container.querySelector('[data-pj-p="7"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(rowEl(container, FK).querySelector('.pj-usd')?.textContent).toContain('$5.21');
    expect(container.querySelector('[data-note90]')).toBeNull();
    fireEvent.click(container.querySelector('[data-pj-p="90"]')!);
    expect(rowEl(container, TV).querySelector('.pj-usd')?.textContent).toContain('$9.00');
    expect(container.querySelector('[data-note90]')).not.toBeNull();
  });
  it('a project with no gate and no run but an overdue TODO links its Blocked count to the TODO list', () => {
    const PK = 'F:\\ymlab\\due';
    const { container } = draw({ sessions: [], projects: [{ root: 'r', todos: [{ pkey: PK, mode: 'folder', folder: null,
      open: [{ id: 'd-1', state: 'blocked', title: '到期了', due: true, dueAt: NOW - DAY }] }] }] });
    const a = rowEl(container, PK).querySelector('.pj-due');
    expect([a?.textContent, a?.getAttribute('href')]).toEqual(['1 條 Blocked 到期', hrefOf('project', PK, 'todo')]);
  });
  it('rows in one group are ordered by cost, the higher first', () => {
    const A = 'F:\\ymlab\\cheap', B = 'F:\\ymlab\\dear';
    const run = (id: string, pkey: string, usd: number) => ({ id, root: 'r', pkey, state: 'down', stage: 'build', updated: NOW - 3 * DAY, days: [{ day: day(1), usd, who: 'main' }] });
    const { container } = draw({ sessions: [run('a', A, 1), run('b', B, 5)] as unknown as StationData['sessions'] });
    expect([...container.querySelectorAll('tbody tr[data-pkey]')].map((t) => t.getAttribute('data-pkey'))).toEqual([B, A]);
  });
  it('a failed first read draws the error state', () => {
    const { container } = draw(null, { loading: false, hasData: false, error: { why: '連不上 station serve', next: '確認它還在跑' }, readAt: null });
    const err = container.querySelector('[data-block="projects-table"] [data-state="error"]');
    expect(err?.textContent).toContain('連不上 station serve');
  });
  it('under a coarse pointer every page control is at least 44px', () => {
    const coarse = css.split('@media (pointer: coarse)')[1] ?? '';
    const rule = coarse.slice(0, coarse.indexOf('}'));
    for (const sel of ['.pj-seg button', '.pj-name', '.pj-l2', '.pj-todo-link', '.pp-tab', '.pp-link', 'a.pp-todo']) expect(rule).toContain(sel);
    expect(coarse).toMatch(/\{[^}]*min-block-size: 44px; align-items: center;/);
  });
  it('every value cell carries its column name so the narrow card can label it', () => {
    const { container } = draw();
    const cells = [...container.querySelectorAll('tbody tr[data-pkey]')[0].querySelectorAll('td')];
    expect(cells.map((c) => c.getAttribute('data-label'))).toEqual(['花費', '落地', '每筆落地', '落地天數', '最久 Blocked', '到期', '開著的 TODO', '最後動靜']);
  });
  it('below 520px the table stacks into cards that show every value, and the segment buttons are 44px', () => {
    const narrow = css.split('@media (max-width: 520px)')[1] ?? '';
    expect(narrow).toMatch(/\.pj-table td::before \{[^}]*content: attr\(data-label\)/);
    expect(narrow).toMatch(/\.pj-table tr, [^{]*\{ display: block; \}/);
    expect(css).toMatch(/\.pj-seg button \{ min-block-size: 44px;/);
  });
  it('no project, and no data yet, draw the empty and the loading state', () => {
    const empty = draw({ sessions: [] }).container;
    expect(empty.querySelector('[data-block="projects-table"] [data-state="empty"]')).not.toBeNull();
    const loading = draw(null, { loading: true, hasData: false, error: null, readAt: null }).container;
    expect(loading.querySelector('[data-block="projects-table"] [data-state="loading"]')).not.toBeNull();
  });
});
