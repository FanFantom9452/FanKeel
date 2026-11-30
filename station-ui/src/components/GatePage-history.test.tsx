// station-ui/src/components/GatePage-history.test.tsx — R23 過去的關卡：三筆列三列、新的在上，代答標明，報告有連結；
// 經 GatePage 時資料從 /station/detail/<id>.js 的 history 來，沒有 history 就不畫。
import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '@/lib/model.js';
import { parseRoute } from '@/lib/route';
import { GateHistory, GatePage, historyOf, reportHref } from './GatePage';
import type { GateHistoryRow } from './GatePage';

vi.mock('sonner', () => ({ Toaster: () => null, toast: { custom: vi.fn(), success: vi.fn(), error: vi.fn(), info: vi.fn(), dismiss: vi.fn() } }));
vi.mock('@/lib/worktabs', () => ({ registerWorkTab: () => {} }));
vi.mock('@/components/Board', () => ({ Board: () => <div data-block="board-pane" /> }));

const ID = '1f5af144-0c0f-4025-9cec-3eaa2275ed4f';
const NOW = Date.parse('2026-11-29T05:00:00Z');
const ROWS: GateHistoryRow[] = [
  { at: '2026-11-29T01:00:00.000Z', stage: 'survey', header: 'Survey -> Design', question: '要接受這份盤點進 design 嗎？', picked: 'Go to Design (Recommended)', by: 'user', report: '.fankeel/build/task-20261129T142248/survey.md' },
  { at: '2026-11-29T03:00:00.000Z', stage: 'design', header: 'Design -> Plan', question: '照這份設計進 plan？', picked: 'Go to Plan (Recommended)', by: 'handover', report: '.fankeel/build/task-20261129T142248/design.md' },
  { at: '2026-11-29T02:00:00.000Z', stage: 'design', header: 'Design -> Plan', question: '照這份設計進 plan？', picked: 'Stay in Design', by: 'user', report: null },
];
const rows = () => Array.from(document.querySelectorAll('[data-row="gate-history"]')) as HTMLElement[];

describe('GateHistory', () => {
  it('lists three past gates as three rows, newest first', () => {
    render(<GateHistory rows={ROWS} />);
    expect(rows()).toHaveLength(3);
    expect(rows().map((r) => r.getAttribute('data-at'))).toEqual(['2026-11-29T03:00:00.000Z', '2026-11-29T02:00:00.000Z', '2026-11-29T01:00:00.000Z']);
    expect(rows()[0].textContent).toContain('design');
    expect(rows()[0].textContent).toContain('照這份設計進 plan？');
    expect(rows()[0].textContent).toContain('Go to Plan (Recommended)');
  });
  it('marks a handover or away answer 代答 and leaves the user\'s unmarked', () => {
    render(<GateHistory rows={ROWS} />);
    expect(rows()[0].querySelector('[data-by="handover"]')!.textContent).toBe('代答');
    expect(rows()[1].querySelector('[data-by]')).toBeNull();
  });
  it('links each row to its stage report, and says so when there is none', () => {
    render(<GateHistory rows={ROWS} />);
    const a = rows()[0].querySelector('a[data-action="history-report"]')!;
    expect(a.getAttribute('href')).toBe(reportHref('.fankeel/build/task-20261129T142248/design.md'));
    expect(a.getAttribute('href')).toBe('#/files?path=.fankeel%2Fbuild%2Ftask-20261129T142248%2Fdesign.md&mode=content');
    expect(rows()[1].querySelector('a')).toBeNull();
    expect(rows()[1].textContent).toContain('沒有報告檔');
  });
  it('shows an empty state with no rows', () => {
    render(<GateHistory rows={[]} />);
    expect(document.querySelector('[data-block="gate-history"]')!.getAttribute('data-state')).toBe('empty');
  });
  it('historyOf reads only an array, else null', () => {
    expect(historyOf({ history: ROWS })).toHaveLength(3);
    expect(historyOf({})).toBeNull();
    expect(historyOf(null)).toBeNull();
  });
});

describe('GatePage 過去的關卡', () => {
  const SESSION: Session = { id: ID, root: 'F:\\ymlab\\fankeel', project: 'fankeel', task: '盤點', state: 'live', stage: 'plan' };
  const detail = (d: unknown) => 'window.STATION_DETAIL = window.STATION_DETAIL || {};\nwindow.STATION_DETAIL[' + JSON.stringify(ID) + '] = ' + JSON.stringify(d) + ';\n';
  let body = '';
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ status: 200, ok: true, text: async () => body })));
  });
  afterEach(() => vi.unstubAllGlobals());
  const page = () => render(<GatePage data={{ sessions: [SESSION], nonce: 'n1' }} load={{ loading: false, hasData: true, error: null, readAt: NOW }} now={NOW}
    route={parseRoute('#/s/' + ID + '/gate')} go={() => {}} reload={() => {}} openGate={() => {}} />);

  it('draws the history the station detail carries, below the answer card', async () => {
    body = detail({ gate: null, shells: [], history: ROWS });
    page();
    await waitFor(() => expect(rows()).toHaveLength(3));
    const rail = document.querySelector('aside.gp-rail')!;
    const kids = Array.from(rail.children).map((c) => c.getAttribute('data-block'));
    expect(kids.indexOf('gate-history')).toBe(kids.indexOf('gate-card') + 1);
    expect(screen.getByRole('heading', { name: /過去的關卡/ })).toBeTruthy();
  });
  it('draws nothing when the station sends no history', async () => {
    body = detail({ gate: null, shells: [] });
    page();
    await waitFor(() => expect(document.querySelector('[data-block="gate-shells"]')).not.toBeNull());
    expect(document.querySelector('[data-block="gate-history"]')).toBeNull();
  });
});
