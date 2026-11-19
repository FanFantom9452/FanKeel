// station-ui/src/components/Work.test.tsx — 工作頁：左欄、任務卡、抽屜、diff 分頁、面板移動、Gate 分頁收起抽屜、純函式。
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FileDiff } from 'lucide-react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { registerPage } from '@/lib/pages';
import { fetchDiff, fetchTree } from '@/lib/files';
import { blankDetail } from '@/lib/detail';
import { resetLayoutForTest } from '@/lib/layout';
import { registerWorkTab } from '@/lib/worktabs';
import type { PageProps } from '@/lib/route';
import { Work, historyOf, lastDays, shareOf } from './Work';

vi.mock('@/lib/pages', () => ({ registerPage: vi.fn() }));
vi.mock('@/lib/files', () => ({ fetchTree: vi.fn(), fetchDiff: vi.fn() }));
vi.mock('@/lib/fetch', async (orig) => ({ ...(await orig<typeof import('@/lib/fetch')>()), getText: vi.fn(() => Promise.resolve({ ok: false, status: 404, why: 'x' })), postForm: vi.fn(() => Promise.resolve({ ok: true, data: '' })) }));

// Work.tsx registers at import, before any test, and the call log is cleared between tests: read it now.
const registered = vi.mocked(registerPage).mock.calls.map(([k, f]) => [k, typeof f]);
const NOW = new Date(2026, 10, 19, 14, 0).getTime();
const TODAY = '2026-11-19';
const A = { id: 'aaaa1111', pkey: 'fankeel', task: 'Pane 遠端 chip 被拒時顯示原因', stage: 'plan', route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], started: NOW - 82 * 6e4, updated: NOW - 6e4, gateAt: NOW - 6e5, state: 'up', usd: 3, agentUsd: 1.36, days: [{ day: TODAY, usd: 4.36 }] };
const B = { id: 'bbbb2222', pkey: 'fankeel', task: '週報頁加匯出 PDF', stage: 'build', route: A.route, started: NOW - 9e6, updated: NOW - 6e5, state: 'up', usd: 10, days: [{ day: TODAY, usd: 18.6 }] };
const TODO = { id: 'station-9', title: '**白板**縮放', state: 'ready', stamp: '2026-11-10', body: '要做：縮放' };
const ENTRIES = [{ path: 'hooks/pane.ts', kind: 'file', status: 'M', add: 61, del: 15, claimedBy: null }, { path: 'hooks/pane-chip.css', kind: 'file', status: 'A', add: 12, del: 0, claimedBy: null }, { path: 'hooks', kind: 'dir', status: null, add: null, del: null, claimedBy: null }];

function props(hash: { id?: string; tab?: string; q?: string } = {}): PageProps {
  const go = vi.fn();
  return {
    data: { sessions: [B, A], nonce: 'n', projects: [{ todos: [{ pkey: 'fankeel', mode: 'folder', folder: 'docs/todo', open: [TODO] }] }] } as unknown as PageProps['data'],
    load: { loading: false, hasData: true, error: null, readAt: NOW }, now: NOW, go, reload: vi.fn(), openGate: vi.fn(),
    route: { page: 'work', id: hash.id, tab: hash.tab, query: new URLSearchParams(hash.q ?? '') } as unknown as PageProps['route'],
  };
}

beforeEach(() => {
  localStorage.clear();
  resetLayoutForTest();
  vi.mocked(fetchTree).mockResolvedValue({ ok: true, data: { entries: ENTRIES } } as never);
  vi.mocked(fetchDiff).mockResolvedValue({ ok: true, data: { path: 'hooks/pane.ts', hunks: [{ oldStart: 782, newStart: 782, lines: [' ctx', '-old', '+new', '+two'] }] } } as never);
});

describe('Work', () => {
  it('registers itself as the work page', () => {
    expect(registered).toContainEqual(['work', 'function']);
  });

  it('lists sessions newest first and shows the selected task card', async () => {
    const { container } = render(<Work {...props({ id: 'aaaa1111' })} />);
    expect([...container.querySelectorAll('[data-block="work-list"] [data-row]')].map((r) => r.getAttribute('data-row'))).toEqual(['aaaa1111', 'bbbb2222']);
    const card = container.querySelector('[data-block="task-card"]')!;
    expect(card.querySelector('h2')?.textContent).toBe('Pane 遠端 chip 被拒時顯示原因');
    expect(card.querySelector('[aria-label="第 3 站，共 7 站：plan"]')).toBeTruthy();
    expect(card.querySelector('[data-block="card-wait"]')?.textContent).toContain('卡在 plan，等你回答');
    expect(card.querySelector('[data-fact="usd"]')?.textContent).toContain('$4.36');
    expect(card.querySelector('[data-fact="today"]')?.textContent).toContain('19%');
    await waitFor(() => expect(card.querySelector('[data-fact="files"]')?.textContent).toContain('2'));
    expect(fetchTree).toHaveBeenCalledWith({ project: 'fankeel', mode: 'changes', scope: 'session:aaaa1111' });
  });

  it('switches the left column to this project TODO and opens one in the centre', () => {
    const { container } = render(<Work {...props({ id: 'aaaa1111', q: 'left=todo&todo=station-9' })} />);
    expect(container.querySelector('[data-block="work-todo"]')?.textContent).toContain('白板縮放');
    expect(container.querySelector('[data-block="todo-panel"] h2')?.textContent).toBe('白板縮放');
  });

  it('lists the changed files in the drawer and opens a file as a diff tab', async () => {
    const p = props({ id: 'aaaa1111' });
    const { container } = render(<Work {...p} />);
    const link = await screen.findByRole('link', { name: /pane\.ts/ });
    expect(container.querySelectorAll('[data-block="d-changes"] li')).toHaveLength(2);
    expect(link.getAttribute('data-action')).toBe('open-diff');
    expect(link.getAttribute('href')).toBe('#/work/aaaa1111/diff?path=hooks%2Fpane.ts');
    expect(screen.getByRole('link', { name: /到檔案頁/ }).getAttribute('href')).toBe('#/files?project=fankeel&scope=session%3Aaaaa1111&mode=diff');
  });

  it('draws the diff with both line numbers and steps to the next file', async () => {
    const p = props({ id: 'aaaa1111', tab: 'diff', q: 'path=hooks%2Fpane.ts' });
    const { container } = render(<Work {...p} />);
    await waitFor(() => expect(container.querySelectorAll('[data-block="d-diff"] .wk-d-add')).toHaveLength(2));
    expect(container.querySelector('[data-block="d-diff"] .wk-d-del')?.textContent).toContain('old');
    await waitFor(() => expect(screen.getByText('1 / 2')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: '下一個檔' }));
    expect(p.go).toHaveBeenCalledWith('#/work/aaaa1111/diff?path=hooks%2Fpane-chip.css');
  });

  it('moves the drawer to the bottom from its panel menu', () => {
    const { container } = render(<Work {...props({ id: 'aaaa1111' })} />);
    fireEvent.click(screen.getByRole('button', { name: '改的檔 面板選單' }));
    act(() => { fireEvent.click(screen.getByRole('menuitemradio', { name: '移到下方' })); });
    expect(container.querySelector('[data-slot="bottom"] [data-panel="changes"]')).toBeTruthy();
  });

  it('tucks the drawer away on the Gate tab and renders the registered tab', () => {
    registerWorkTab({ key: 'gate', icon: FileDiff, label: 'Gate', render: (s) => <p>gate of {s.id}</p> });
    const { container } = render(<Work {...props({ id: 'aaaa1111', tab: 'gate' })} />);
    expect(screen.getByText('gate of aaaa1111')).toBeTruthy();
    expect(container.querySelector('[data-panel="changes"]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '打開改的檔面板' }));
    expect(container.querySelector('[data-panel="changes"]')).toBeTruthy();
  });
});

describe('pure parts', () => {
  it('shareOf divides this session by every session over the same days', () => {
    expect(shareOf([A, B] as never, A as never, lastDays(NOW, 1))).toBe(19);
    expect(shareOf([A] as never, A as never, new Set(['2020-01-01']))).toBeNull();
  });
  it('historyOf gives one row per step with its time, answer and cost', () => {
    const d = { ...blankDetail('a'), route: ['design', 'plan'], seq: [{ stage: 'design', at: NOW - 36e5, source: 'cmd' as const }, { stage: 'plan', at: NOW - 6e5, source: 'cmd' as const }],
      days: [{ day: TODAY, stage: 'design', model: null, who: 'main' as const, type: null, tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 }, cost: null, usd: 1.5, estimated: false }],
      events: [{ t: NOW - 7e5, kind: 'gate' as const, turn: 1, askedAt: null, qs: [{ q: '進 plan？', a: '進 Plan', own: false, labels: [] }] }] };
    expect(historyOf(d, NOW)).toEqual([{ stage: 'design', took: '50 分', answer: '進 Plan', usd: '$1.50' }, { stage: 'plan', took: '10 分', answer: null, usd: null }]);
  });
});
