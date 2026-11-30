// station-ui/src/components/Work.test.tsx — 工作頁：左欄、任務卡、抽屜、diff 分頁、面板移動、Gate 分頁收起抽屜、純函式。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FileDiff } from 'lucide-react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { registerPage } from '@/lib/pages';
import { fetchDiff, fetchTree } from '@/lib/files';
import { blankDetail } from '@/lib/detail';
import { resetLayoutForTest } from '@/lib/layout';
import { registerWorkTab } from '@/lib/worktabs';
import type { PageProps } from '@/lib/route';
import { Work, historyOf, lastDays, oweTarget, shareOf, staleByRoot } from './Work';
import { postForm } from '@/lib/fetch';
import { HOLD_MS } from '@/lib/answer.js';
import { hrefOf, parseRoute } from '@/lib/route';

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

// vitest blanks every .css import, so the stylesheet is read from disk; one @media block's rules, looked up by selector.
const css = readFileSync(resolve(__dirname, 'Work.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
function mediaOf(head: string): string {
  const at = css.indexOf(head + ' {');
  expect(at, head).toBeGreaterThan(-1);
  let i = css.indexOf('{', at) + 1, depth = 1;
  const from = i;
  for (; depth; i++) depth += css[i] === '{' ? 1 : css[i] === '}' ? -1 : 0;
  return css.slice(from, i - 1);
}
function ruleOf(block: string) {
  const rules = [...block.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].split(/,(?![^()[\]]*[)\]])/).map((x) => x.trim()), body: m[2] }));
  return (sel: string) => rules.filter((r) => r.sel.includes(sel)).map((r) => r.body).join(';');
}
// `block-size` must not match inside `min-block-size`, nor `44px` inside `144px`.
const has = (prop: string, v: string) => new RegExp(`(?<![-\\w])${prop}:\\s*${v}(?![\\w%])`);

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

  it('keeps each session row one link, title over tone, and scrolls the selected row into view only while the list scrolls itself', () => {
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const tall = vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(0);
    try {
      // Stacked below 900px the list does not scroll on its own: scrolling it into view would drag the whole page to the bottom.
      const first = render(<Work {...props({ id: 'bbbb2222' })} />);
      expect(scroll).not.toHaveBeenCalled();
      first.unmount();
      tall.mockReturnValue(900);
      const { container } = render(<Work {...props({ id: 'bbbb2222' })} />);
      const row = container.querySelector('[data-block="work-list"] [data-row="bbbb2222"]')!;
      expect(row.querySelectorAll('a')).toHaveLength(1);
      expect([...row.querySelector('a')!.children].map((c) => c.textContent)).toEqual(['週報頁加匯出 PDF', 'build · 已結束，沒走完']);
      expect(scroll).toHaveBeenCalledWith({ block: 'nearest' });
      expect(scroll.mock.contexts[0]).toBe(row);
    } finally {
      tall.mockRestore();
      delete (Element.prototype as Partial<Element>).scrollIntoView;
    }
  });

  it('makes 回答 and 展開 shared Buttons with the 44px hit area', () => {
    const p = props({ id: 'aaaa1111' });
    render(<Work {...p} />);
    const answer = screen.getByRole('button', { name: '回答' });
    const expand = screen.getByRole('link', { name: '展開' });
    for (const el of [answer, expand]) {
      expect(el.getAttribute('data-slot')).toBe('button');
      expect(el.className).toContain('before:min-h-11');
    }
    expect(expand.getAttribute('href')).toBe('#/work/aaaa1111/gate');
    fireEvent.click(answer);
    expect(p.openGate).toHaveBeenCalledWith('aaaa1111');
  });

  it('below 900px stacks the centre, then 改的檔, then Sessions, wherever the panels sit, and lets no dragged size through', () => {
    const { container } = render(<Work {...props({ id: 'aaaa1111' })} />);
    const sep = container.querySelector('[data-panel="changes"] [role="separator"]')!;
    fireEvent.keyDown(sep, { key: 'ArrowLeft' });
    expect((container.querySelector('[data-panel="changes"]') as HTMLElement).style.width).not.toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Sessions 面板選單' }));
    act(() => { fireEvent.click(screen.getByRole('menuitemradio', { name: '隱藏' })); });
    expect(container.querySelector('.wk-handle')).toBeTruthy();
    const rule = ruleOf(mediaOf('@media (max-width: 899px)'));
    expect(rule('.wk')).toMatch(/flex-direction:\s*column/);
    expect(rule('.wk')).toMatch(has('gap', '8px'));
    for (const sel of ['.wk-mid', '.wk-slot']) expect(rule(sel), sel).toMatch(/display:\s*contents/);
    expect(rule('.wk-dock[data-panel="changes"]')).toMatch(/order:\s*1/);
    for (const sel of ['.wk-dock[data-panel="sessions"]', '.wk-handle']) expect(rule(sel), sel).toMatch(/order:\s*2/);
    expect(rule('.wk-dock')).toMatch(/(?<![-\w])width:\s*auto !important/);
    expect(rule('.wk-dock')).toMatch(/(?<![-\w])height:\s*auto !important/);
    expect(rule('.wk-dock')).toMatch(/flex-direction:\s*column/);
    expect(rule('.wk-split')).toMatch(/display:\s*none/);
    expect(rule('.wk-handle')).toMatch(/flex:\s*0 0 44px/);
    expect(rule('.wk-handle::after')).toMatch(/content:\s*'叫回 Sessions 面板'/);
  });

  it('at every width gives every control on the page 44x44 and 8px apart, the first row 8px below the top bar', async () => {
    registerWorkTab({ key: 'gate', icon: FileDiff, label: 'Gate', render: () => null });
    // The diff tab, the Gate tab (drawer tucked, so its open button shows) and the card between them hold every control.
    render(<Work {...props({ id: 'aaaa1111', tab: 'diff', q: 'path=hooks%2Fpane.ts' })} />);
    await screen.findByText('1 / 2');
    fireEvent.click(screen.getByRole('button', { name: '改的檔 面板選單' }));
    render(<Work {...props({ id: 'aaaa1111', tab: 'gate' })} />);
    render(<Work {...props({ id: 'aaaa1111' })} />);
    // render's a11y probe measures at 1280 too, so these rules sit outside any @media.
    const rule = ruleOf(css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, ''));
    const targets = ['.wk-seg a', '.wk-tabs a', '.wk-link', '.wk-ib', '.wk-desk', '.wk-dnav button', '.pm-btn', '.pm-item', '.wk-files a', '.wk-list a', '.wk [data-slot="button"]'];
    for (const sel of targets) {
      expect(document.querySelector(sel), sel).not.toBeNull();
      expect(rule(sel), sel).toMatch(has('min-block-size', '44px'));
      expect(rule(sel), sel).toMatch(has('min-inline-size', '44px'));
    }
    for (const sel of ['.wk-seg', '.wk-tabs', '.wk-tab-file', '.wk-dnav', '.wk-wait']) expect(rule(sel), sel).toMatch(has('gap', '8px'));
    for (const sel of ['.wk-list li + li', '.wk-files li + li', '.pm-item + .pm-item']) expect(rule(sel), sel).toMatch(has('margin-block-start', '8px'));
    expect(rule('.wk-wait')).toMatch(/display:\s*flex/);
    expect(rule('.wk')).toMatch(has('padding-block-start', '8px'));
    expect(rule('.wk-ph')).toMatch(/flex-wrap:\s*wrap/);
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

  it('says why the changed files could not be read, in the drawer and on the card', async () => {
    vi.mocked(fetchTree).mockResolvedValue({ ok: false, status: 0, why: 'network' });
    const { container } = render(<Work {...props({ id: 'aaaa1111' })} />);
    await waitFor(() => expect(container.querySelector('[data-block="d-changes"]')?.textContent).toContain('讀不到改的檔：連不上 station serve'));
    expect(container.querySelector('[data-fact="files"] button')?.textContent).toBe('—');
  });

  it('says why the history could not be read instead of loading forever', async () => {
    const { container } = render(<Work {...props({ id: 'aaaa1111' })} />);
    await waitFor(() => expect(container.querySelector('[data-block="card-history"]')?.textContent).toContain('讀不到關卡紀錄：station 回了 404：x'));
  });

  it('copies the resume command, and shows it to copy by hand when there is no clipboard', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    render(<Work {...props({ id: 'aaaa1111' })} />);
    fireEvent.click(screen.getByRole('button', { name: '複製接續指令' }));
    expect(screen.getByRole('status').textContent).toBe('這個網址不能用剪貼簿，請手動複製：claude --resume aaaa1111');
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    fireEvent.click(screen.getByRole('button', { name: '複製接續指令' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('已複製：claude --resume aaaa1111'));
    expect(writeText).toHaveBeenCalledWith('claude --resume aaaa1111');
  });

  it('says there is nothing to show when the diff has no hunks', async () => {
    vi.mocked(fetchDiff).mockResolvedValue({ ok: true, data: { path: 'hooks/pane.ts', hunks: [] } });
    render(<Work {...props({ id: 'aaaa1111', tab: 'diff', q: 'path=hooks%2Fpane.ts' })} />);
    expect(await screen.findByText('沒有可顯示的差異（二進位檔或已經一樣）')).toBeTruthy();
  });

  it('puts a failed diff read in words, not the raw reason', async () => {
    vi.mocked(fetchDiff).mockResolvedValue({ ok: false, status: 404, why: 'HTTP 404' });
    const { unmount } = render(<Work {...props({ id: 'aaaa1111', tab: 'diff', q: 'path=hooks%2Fpane.ts' })} />);
    expect(await screen.findByText('讀不到 diff：station 回了 404')).toBeTruthy();
    unmount();
    vi.mocked(fetchDiff).mockResolvedValue({ ok: false, status: 200, why: 'not json' });
    render(<Work {...props({ id: 'aaaa1111', tab: 'diff', q: 'path=hooks%2Fpane.ts' })} />);
    expect(await screen.findByText('讀不到 diff：station 回的不是 JSON')).toBeTruthy();
  });

  it('says a stale session link is not found while the list still shows the others', () => {
    const { container } = render(<Work {...props({ id: 'gone0000' })} />);
    expect(container.querySelector('.wk-pane')?.textContent).toBe('找不到這個 session（連結可能過期了）。從左邊的 Sessions 列表挑一個。');
    expect(container.querySelectorAll('[data-block="work-list"] [data-row]')).toHaveLength(2);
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

// 工作頁的兩顆清掉鈕（todo station-ui-20）與舊網址的分頁（todo station-ui-18）。
// handoff-sweep R15：任務卡照 records/task-20261129T142248/mockup.html 方向 A，資料是 session 列的 taskRecord.card（lib/gatepage.js parseCardMd）。
describe('Work task card from card.md', () => {
  const DIR = 'docs/90-agent/records/task-20261119T123800';
  const CARD = {
    title: 'Pane 遠端 chip 被拒時顯示原因', ask: 'Pane 遠端 chip 被拒時顯示原因', decide: '', split: null, intercepts: null, stops: [], files: ['hooks/pane.ts'],
    commits: [{ sha: '733c1999fabc', subject: 'fix: chip reason' }],
    status: { kind: 'stopped' as const, stage: 'verify', why: '使用者暫停，等 Pane 實機驗收', last: { head: 'Verify→Land', picked: '暫停' } },
    promises: [
      { r: 'R1', state: 'run' as const, text: '被拒時顯示原因', evidence: 'verify.md' },
      { r: 'R2', state: 'commit' as const, text: '原因附連結', evidence: '733c1999f' },
      { r: 'R3', state: 'none' as const, text: '手機也看得到', evidence: '沒有 commit' },
      { r: 'R4', state: 'cut' as const, text: '英文表頭', evidence: '縮寫要另外教' }],
    owed: [{ who: 'agent' as const, text: '補 R2 驗收', link: 'inject-12' }, { who: 'you' as const, text: '到 verify 關卡決定 R3', link: 'gate' }, { who: 'agent' as const, text: '寫 audit 報告', link: null }],
    redo: { n: 2, by: 'stays' as const },
  };
  function withCard(card: object | null, extra: object = {}): PageProps {
    const p = props({ id: 'aaaa1111' });
    const d = p.data as unknown as { sessions: { id: string }[] };
    const rec = { dir: DIR, files: ['card.md', 'verify.md'], error: null, answers: {}, card };
    p.data = { ...d, sessions: d.sessions.map((s) => (s.id === 'aaaa1111' ? { ...s, gateAt: null, state: 'down', taskRecord: rec, ...extra } : s)) } as unknown as PageProps['data'];
    return p;
  }

  it('status answers first: where it stopped, why, what is owed, and the way back to the gate', () => {
    const { container } = render(<Work {...withCard(CARD)} />);
    const st = container.querySelector('[data-block="card-status"]')!;
    expect(st.querySelector('h3')!.textContent).toBe('停在 verify');
    expect(st.textContent).toContain('使用者暫停，等 Pane 實機驗收');
    expect(st.querySelector('.ca-tally')!.textContent).toBe('還欠 3 件，1 件等你；4 項承諾裡 2 項還沒做到。');
    expect(st.textContent).toContain('最後一題：Verify→Land → 暫停');
    expect(st.querySelector('a[data-action="open-gate"]')!.getAttribute('href')).toBe('#/work/aaaa1111/gate');
    expect(container.querySelector('[data-block="card-ask"]')!.textContent).toContain('同上方標題');
    expect(container.querySelector('[data-block="mock-bar"]')).toBeNull();
    expect(container.querySelector('.ca-sample')).toBeNull();
  });

  it('one row per promise, its state word first, folded until opened, evidence linked', () => {
    const { container } = render(<Work {...withCard(CARD)} />);
    const box = container.querySelector('[data-block="card-promises"]')!;
    expect(box.querySelector('.ca-sum')!.textContent).toBe('1 有實跑1 只有 commit1 沒做1 劃掉共 4 項承諾');
    const rows = [...box.querySelectorAll('.ca-rows > li')];
    expect(rows.map((r) => r.querySelector('.ca-st')!.textContent)).toEqual(['有實跑', '只有 commit', '沒做', '劃掉']);
    expect(rows.every((r) => (r.querySelector('details') as HTMLDetailsElement).open === false)).toBe(true);
    expect(rows[0].querySelector('summary')!.getAttribute('data-action')).toBe('open-evidence');
    expect(rows[0].querySelector('.ca-more a')!.getAttribute('href')).toBe(hrefOf('files') + '?project=fankeel&path=' + encodeURIComponent(DIR + '/verify.md'));
    expect(rows[1].querySelector('.ca-ev code')!.textContent).toBe('733c1999f');
    expect(rows[1].querySelector('.ca-more')!.textContent).toContain('補 R2 驗收');
    expect(rows[3].className).toBe('ca-cut');
    expect(rows[3].querySelector('dt')!.textContent).toBe('原因');
  });

  it('還欠 lists who acts, you first, and opens the gate or the TODO it names', () => {
    const { container } = render(<Work {...withCard(CARD, { gateAt: NOW - 6e5, state: 'up' })} />);
    const owed = container.querySelector('[data-block="card-owed"]')!;
    expect(owed.querySelector('h3')!.textContent).toBe('還欠 3 件：1 件等你，2 件 agent 補');
    const items = [...owed.querySelectorAll('li')];
    expect(items.map((li) => li.querySelector('.ca-who')!.textContent)).toEqual(['你', 'agent', 'agent']);
    expect(items[0].querySelector('a')!.getAttribute('href')).toBe('#/work/aaaa1111/gate');
    expect(items[0].querySelector('a')!.getAttribute('data-action')).toBe('open-owed');
    expect(items[1].querySelector('a')!.getAttribute('href')).toBe('#/work/aaaa1111?todo=inject-12');
    expect(items[2].querySelector('a')).toBeNull();
    const s = { id: 'aaaa1111', pkey: 'fankeel', stage: 'verify', gateAt: NOW - 6e5, state: 'up' } as unknown as Parameters<typeof oweTarget>[1];
    expect(oweTarget('[看報告](#/files?path=a.md)', s)).toEqual({ href: '#/files?path=a.md', to: '看報告', title: '#/files?path=a.md' });
    expect(oweTarget('docs/90-agent/records/task-1/verify.md', s)!.href).toBe(hrefOf('files') + '?project=fankeel&path=' + encodeURIComponent('docs/90-agent/records/task-1/verify.md'));
    expect(oweTarget('verify 關卡', s)!.href).toBe('#/work/aaaa1111/gate');
    expect(oweTarget('[外面](https://x.test)', s)).toBeNull();
    expect(oweTarget('隨便 寫的', s)).toBeNull();
    expect(oweTarget('無', s)).toBeNull();
  });

  it('還欠 gate link is plain text when the session has no open gate', () => {
    const idle = { id: 'aaaa1111', pkey: 'fankeel', stage: 'verify', gateAt: null, state: 'down' } as unknown as Parameters<typeof oweTarget>[1];
    expect(oweTarget('gate', idle)).toBeNull();
    expect(oweTarget('verify 關卡', idle)).toBeNull();
    const { container } = render(<Work {...withCard(CARD)} />);
    expect(container.querySelector('[data-block="card-owed"] li')!.querySelector('a')).toBeNull();
  });

  it('left list title equals the shown text, falling back to the id head for an empty or absent task', () => {
    const p = props();
    const d = p.data as unknown as { sessions: object[] };
    p.data = { ...d, sessions: [{ ...B, id: 'cccc3333dddd', task: '' }, { ...A, id: 'eeee5555ffff', task: undefined }] } as unknown as PageProps['data'];
    const { container } = render(<Work {...p} />);
    for (const [id, head] of [['cccc3333dddd', 'cccc3333'], ['eeee5555ffff', 'eeee5555']]) {
      const span = container.querySelector(`[data-row="${id}"] a > span`)!;
      expect(span.textContent).toBe(head);
      expect(span.getAttribute('title')).toBe(head);
    }
  });

  it('laps and spend are folded, with their numbers on the fold and the old blocks inside', () => {
    const { container } = render(<Work {...withCard(CARD, { backtracks: 1 })} />);
    const laps = container.querySelector('details[data-block="card-laps"]') as HTMLDetailsElement;
    expect(laps.open).toBe(false);
    expect(laps.querySelector('summary')!.textContent).toBe('中間繞了幾圈退回 1 次 · 設計重來 2 次（停留） · 關卡回答 0 次');
    expect(laps.querySelector('[data-block="card-history"]')).not.toBeNull();
    const spend = container.querySelector('details[data-block="card-spend"]') as HTMLDetailsElement;
    expect(spend.open).toBe(false);
    expect(spend.querySelector('[data-fact="usd"]')).not.toBeNull();
    expect(spend.querySelector('.ca-commits')!.textContent).toBe('733c1999f fix: chip reason');
  });

  it('an old card, a card with no promises, and no card all draw without the new sections breaking', () => {
    const old = { ...CARD, status: undefined, promises: undefined, owed: undefined, redo: undefined };
    const a = render(<Work {...withCard(old)} />);
    expect(a.container.querySelector('[data-block="card-status"]')!.textContent).toContain('這張卡是舊格式，沒有狀態行。');
    expect(a.container.querySelector('[data-block="card-promises"]')!.textContent).toContain('沒有「做到了沒」一節');
    expect(a.container.querySelector('[data-block="card-owed"]')).toBeNull();
    a.unmount();
    const none = render(<Work {...withCard({ ...CARD, promises: [], owed: [] })} />);
    expect(none.container.querySelector('[data-block="card-promises"]')!.textContent).toContain('這個任務沒有列出承諾');
    expect(none.container.querySelector('[data-block="card-owed"] h3')!.textContent).toBe('沒有還欠');
    expect(none.container.querySelector('.ca-tally')!.textContent).toBe('沒有還欠；這個任務沒有列出承諾。');
    none.unmount();
    const bare = render(<Work {...withCard(null)} />);
    expect(bare.container.querySelector('[data-block="card-status"]')!.textContent).toContain('這個任務還沒有寫卡');
    expect(bare.container.querySelector('[data-block="card-promises"]')).toBeNull();
  });

  it('owed links and promise rows keep the 44px hit area, and focus is ringed in the primary colour', () => {
    const r = ruleOf(css);
    expect(r('.ca-owe-a')).toMatch(has('min-block-size', '44px'));
    expect(r('.ca-rows summary')).toMatch(has('min-block-size', '44px'));
    expect(r('.ca summary:focus-visible')).toMatch(/outline:\s*2px solid var\(--primary\)/);
    expect(r('.ca-who[data-who="you"]')).toMatch(/var\(--primary\)/);
  });
});

describe('Work clear controls and old tabs', () => {
  const STALE = { id: 'cccc3333', root: 'F:/ws', pkey: 'fankeel', task: '舊任務', stage: 'build', route: A.route, updated: NOW - 30 * 3600e3, state: 'stale' };
  const FRESH = { ...STALE, id: 'dddd4444', task: '剛停的', updated: NOW - 3600e3 };
  function withStale(extra: object[], hash: { id?: string; tab?: string } = {}): PageProps {
    const p = props(hash);
    const d = p.data as unknown as { sessions: object[] };
    p.data = { ...d, serve: true, sessions: [...d.sessions, ...extra] } as unknown as PageProps['data'];
    return p;
  }
  const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  beforeEach(() => {
    vi.mocked(postForm).mockClear();
    vi.mocked(postForm).mockResolvedValue({ ok: true, data: '{"cleared":1,"refused":[]}' } as never);
  });

  it('staleByRoot keeps only sessions stale for 12 hours or more, grouped by registry', () => {
    const other = { ...STALE, id: 'eeee5555', root: 'G:/ws' };
    const got = staleByRoot([A, B, STALE, FRESH, other] as never, NOW);
    expect([...got].map(([root, l]) => [root, l.map((s) => s.id)])).toEqual([['F:/ws', ['cccc3333']], ['G:/ws', ['eeee5555']]]);
  });

  it('清掉 N 個 holds five seconds, then posts /clear-stale once per registry with the nonce', async () => {
    vi.useFakeTimers();
    try {
      const p = withStale([STALE, FRESH]);
      const { container } = render(<Work {...p} />);
      const btn = container.querySelector('[data-action="clear-stale"]') as HTMLButtonElement;
      expect(btn.textContent).toContain('清掉 1 個');
      fireEvent.click(btn);
      await pass(HOLD_MS - 1);
      expect(postForm).not.toHaveBeenCalled();
      await pass(1);
      await pass(0);
      expect(vi.mocked(postForm).mock.calls).toEqual([['/clear-stale', { root: 'F:/ws', nonce: 'n' }]]);
      expect(p.reload).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it('仍然清掉 on a stopped session\'s task card posts /clear with force after the hold', async () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<Work {...withStale([FRESH], { id: 'dddd4444' })} />);
      fireEvent.click(container.querySelector('[data-block="task-card"] [data-action="clear-row"]')!);
      await pass(HOLD_MS);
      await pass(0);
      expect(vi.mocked(postForm).mock.calls).toEqual([['/clear', { root: 'F:/ws', id: 'dddd4444', nonce: 'n', force: '1' }]]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('draws neither clear control when nothing has stopped, and disables them off a station', () => {
    const { container, unmount } = render(<Work {...withStale([], { id: 'aaaa1111' })} />);
    expect(container.querySelector('[data-action="clear-stale"]')).toBeNull();
    expect(container.querySelector('[data-action="clear-row"]')).toBeNull();
    expect(container.querySelector('[data-block="card-wait"] [data-action="answer"]')).not.toBeNull();
    unmount();
    const off = withStale([STALE], { id: 'cccc3333' });
    (off.data as unknown as { serve: boolean }).serve = false;
    const again = render(<Work {...off} />);
    expect((again.container.querySelector('[data-action="clear-stale"]') as HTMLButtonElement).disabled).toBe(true);
    expect((again.container.querySelector('[data-action="clear-row"]') as HTMLButtonElement).disabled).toBe(true);
  });

  it.each(['#/s/aaaa1111/cost', '#/s/aaaa1111/plan', '#/work/aaaa1111/nope'])('%s opens the task card, never the placeholder', (hash) => {
    const r = parseRoute(hash);
    const { container } = render(<Work {...props({ id: r.id, tab: r.tab })} />);
    expect(container.textContent).not.toContain('這個分頁還沒有做好。');
    expect(container.querySelector('[data-block="task-card"]')).not.toBeNull();
  });

  it('the split handle is ringed on keyboard focus like the card controls', () => {
    expect(ruleOf(css)('.wk-split:focus-visible')).toMatch(/outline:\s*2px solid var\(--primary\)/);
  });

  it('the stage and need span beside each left row carries its full text as a title', () => {
    for (const q of ['', 'left=todo&todo=station-9']) {
      const { container, unmount } = render(<Work {...props({ id: 'aaaa1111', q })} />);
      const tones = [...container.querySelectorAll('.wk-list a > .wk-tone')];
      expect(tones.length).toBeGreaterThan(0);
      for (const t of tones) expect(t.getAttribute('title'), t.textContent ?? '').toBe(t.textContent);
      unmount();
    }
  });

  it('opening another tab scrolls the pane back to the top', () => {
    const scrollTo = vi.fn();
    const proto = HTMLElement.prototype as unknown as { scrollTo?: unknown };
    const had = proto.scrollTo;
    proto.scrollTo = scrollTo;
    try {
      const { rerender } = render(<Work {...props({ id: 'aaaa1111' })} />);
      scrollTo.mockClear();
      rerender(<Work {...props({ id: 'aaaa1111', tab: 'gate' })} />);
      expect(scrollTo).toHaveBeenCalledWith(0, 0);
    } finally {
      if (had === undefined) delete proto.scrollTo;
      else proto.scrollTo = had;
    }
  });

  it('every ellipsised span in the left column carries its full text as a title', () => {
    for (const q of ['', 'left=todo&todo=station-9']) {
      const { container, unmount } = render(<Work {...props({ id: 'aaaa1111', q })} />);
      const spans = [...container.querySelectorAll('.wk-list a > span:not(.wk-tone)')];
      expect(spans.length).toBeGreaterThan(0);
      for (const sp of spans) expect(sp.getAttribute('title'), sp.textContent ?? '').toBe(sp.textContent);
      unmount();
    }
  });
});
