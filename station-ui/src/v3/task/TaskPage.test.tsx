// covers: v3-task#task-page
// covers: v3-task#card-head
// covers: v3-task#card-route
// covers: v3-task#task-gate
// covers: v3-task#card-tabs
// station-ui/src/v3/task/TaskPage.test.tsx — G 組 Task 3：任務頁的頁首、路線、關卡、分頁切換與兩頁註冊；api、route、pages 換成假的。
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Card } from '../types';
const api = vi.hoisted(() => ({ usePoll: vi.fn(), postAnswer: vi.fn() }));
vi.mock('../api', () => api);
const route = vi.hoisted(() => ({ goV3: vi.fn() }));
vi.mock('../route', () => route);
const pages = vi.hoisted(() => [] as string[]);
vi.mock('../pages', () => ({ registerPage: (p: string) => { pages.push(p); } }));
import './index';
import { TaskPage } from './TaskPage';
import { CARD_FX, GATE_FX } from './fixtures';
const WITH_GATE: Card = { ...CARD_FX, gate: GATE_FX };
beforeEach(() => { api.usePoll.mockReset(); route.goV3.mockReset(); });
const poll = (card: Card | null, error: string | null = null) => api.usePoll.mockImplementation((p: string | null) => ({ data: p && p.endsWith('/card') ? card : null, error, loading: false }));
describe('TaskPage', () => {
  it('registers the task page, fetches only the card, shows the long name clamped, the route strip and the inline gate', () => {
    expect(pages).toContain('task'); // #/gate/<id> 由 PM 外框接，舊關卡頁已刪（index.ts）
    poll(WITH_GATE);
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    expect(api.usePoll).toHaveBeenCalledWith('/station/v3/s/' + CARD_FX.row.id + '/card');
    expect(api.usePoll.mock.calls.every(([p]) => !String(p).includes('station-data.js'))).toBe(true);
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.className).toContain('clamp2');
    expect(h1.getAttribute('title')).toBe(CARD_FX.row.task);
    const strip = document.querySelectorAll('[data-block="card-route"] li');
    expect([...strip].map((li) => li.getAttribute('data-at'))).toEqual(['done', 'now', 'todo']);
    expect(strip[1].textContent).toContain('關卡 · 等你');
    expect(document.querySelector('[data-block="task-gate"] [data-block="gate-answer"]')!.hasAttribute('data-compact')).toBe(true);
    expect(screen.getByText('完整關卡頁 ›').getAttribute('href')).toBe('#/gate/' + CARD_FX.row.id);
  });
  it('a gate asked in the terminal only shows the terminal line, no form, and no 完整關卡頁 link unless it has a basis to read', () => {
    const bare = { ...GATE_FX, stage: 'ask', header: '', question: '', options: [], plain: null, lastAnswer: null, basis: [] };
    poll({ ...CARD_FX, gate: bare });
    const { unmount } = render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    const gate = document.querySelector('[data-block="task-gate"]')!;
    expect(gate.getAttribute('data-state')).toBe('terminal');
    expect(gate.textContent).toContain('到這個 session 的終端回答');
    expect(gate.querySelector('[data-block="gate-answer"]')).toBeNull();
    expect(screen.queryByText('完整關卡頁 ›')).toBeNull();
    unmount();
    poll({ ...CARD_FX, gate: { ...bare, basis: GATE_FX.basis } });
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    expect(screen.getByText('完整關卡頁 ›').getAttribute('href')).toBe('#/gate/' + CARD_FX.row.id);
  });
  it('every clamped line carries its own title', () => {
    poll(WITH_GATE);
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    const clamped = [...document.querySelectorAll('[class*="clamp"]')];
    expect(clamped.length).toBeGreaterThan(2);
    for (const el of clamped) expect(el.getAttribute('title')).toBeTruthy();
  });
  it('tab strip shows counts and switches through goV3; the query picks the panel', () => {
    poll(CARD_FX);
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams('tab=chat')} />);
    expect(document.querySelector('[data-block="task-gate"]')).toBeNull();
    expect(screen.getByRole('button', { name: /對話/ }).getAttribute('aria-current')).toBe('page');
    expect(document.querySelector('[data-block="card-chat"]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /改的檔 13/ }));
    expect(route.goV3.mock.calls[0].slice(0, 2)).toEqual(['task', CARD_FX.row.id]);
    expect(String(route.goV3.mock.calls[0][2])).toBe('tab=files');
  });
  it('tells a gone task (404) from a failed read', () => {
    poll(null, 'no such session');
    render(<TaskPage id="ffffffff" query={new URLSearchParams()} />);
    expect(document.querySelector('[data-block="task-page"]')!.getAttribute('data-state')).toBe('empty');
    expect(screen.getByText('找不到這個任務')).toBeTruthy();
  });
  it('says why when station is not reachable', () => {
    poll(null, 'network');
    render(<TaskPage id="ffffffff" query={new URLSearchParams()} />);
    expect(document.querySelector('[data-block="task-page"]')!.getAttribute('data-state')).toBe('error');
    expect(screen.getByRole('alert').textContent).toContain('network');
  });
  it('shows the loading skeleton while the first read is in flight', () => {
    api.usePoll.mockImplementation(() => ({ data: null, error: null, loading: true }));
    render(<TaskPage id="ffffffff" query={new URLSearchParams()} />);
    const page = document.querySelector('[data-block="task-page"]')!;
    expect(page.getAttribute('data-state')).toBe('loading');
    expect(page.getAttribute('aria-busy')).toBe('true');
  });
  it('an answered gate shows the receipt, never a live answer box', () => {
    poll({ ...CARD_FX, gate: { ...GATE_FX, lastAnswer: { text: '走 B 案', at: GATE_FX.askedAt + 1000 } } });
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    const gate = document.querySelector('[data-block="task-gate"]')!;
    expect(gate.getAttribute('data-state')).toBe('sent');
    expect(gate.textContent).toContain('走 B 案');
    expect(document.querySelector('[data-block="gate-answer"]')).toBeNull();
  });
  it('keeps the last card on a failed poll but says it may be stale', () => {
    poll(CARD_FX, 'network');
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    expect(screen.getByRole('status').textContent).toContain('network');
    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
  });
  it('a fresh card shows no stale line', () => {
    poll(CARD_FX);
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    expect(screen.queryByRole('status')).toBeNull();
  });
  it('a task with no name shows its session id and kind instead of an empty heading', () => {
    poll({ ...CARD_FX, row: { ...CARD_FX.row, task: '', sid8: 'abcd1234', flags: { ...CARD_FX.row.flags, ask: true } } });
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent).toContain('沒有任務名 abcd1234');
    expect(h1.textContent).toContain('只問答（ask）');
    expect(h1.getAttribute('title')).toBe('沒有任務名 abcd1234');
  });
  it('a card with no stages still gives the route one column', () => {
    poll({ ...CARD_FX, stages: [] });
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    expect((document.querySelector('[data-block="card-route"]') as HTMLElement).style.gridTemplateColumns).toBe('repeat(1, minmax(0px, 1fr))');
  });
  it('a card with blocks draws the change map above the tabs; one without draws none', () => {
    const withBlocks = { ...CARD_FX, blocks: [{ name: 'lib/', kind: '~' as const, files: ['lib/taskcard.js'], add: 3, del: 1, evidence: 'none' as const, why: 'fix: card' }] };
    poll(withBlocks);
    const { unmount } = render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    const map = document.querySelector('[data-block="change-map"]')!;
    expect(map).toBeTruthy();
    const detail = document.querySelector('[data-block="card-detail"]')!;
    expect(map.compareDocumentPosition(detail) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /lib\// }));
    expect(document.querySelector('[data-block="block-panel"]')!.textContent).toContain('fix: card');
    unmount();
    poll(CARD_FX);
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    expect(document.querySelector('[data-block="change-map"]')).toBeNull();
  });
  it('a stage that ran with no recorded spend says 未記, never $0', () => {
    poll({ ...CARD_FX, stages: [{ ...CARD_FX.stages[0], usd: null }, ...CARD_FX.stages.slice(1)] });
    render(<TaskPage id={CARD_FX.row.id} query={new URLSearchParams()} />);
    const first = document.querySelector('[data-block="card-route"] li')!;
    expect(first.querySelector('.tc-unk')!.textContent).toBe('未記');
  });
});
