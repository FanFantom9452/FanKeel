// covers: v3-task#card-trail
// covers: v3-task#card-files
// covers: v3-task#card-diff
// covers: v3-task#card-chat
// covers: v3-task#card-dispatch
// covers: v3-task#card-spend
// station-ui/src/v3/task/Tabs.test.tsx — G 組 Task 2：六個分頁；usePoll 換成依路徑回固定 TabPayload 的假的。
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Kind, SpendPayload, TabPayload } from '../types';
const tabs = vi.hoisted(() => new Map<string, unknown>());
const stale = vi.hoisted(() => new Set<string>());
vi.mock('../api', () => ({ usePoll: (p: string | null) => ({ data: (p && tabs.get(p)) ?? null, error: p && (!tabs.has(p) ? 'HTTP 500' : stale.has(p) ? 'HTTP 503' : null), loading: false }), postAnswer: vi.fn() }));
import { TabPanel, tabBadge, midCut, splitDiff, tabKeyOf } from './Tabs';
import { CARD_FX, LONG_FX, atFx } from './fixtures';
const ID = '20e8a5f8-8952-46ed-9fc3-d05ac8782b31';
const T = (tab: string) => '/station/v3/s/' + ID + '/tab/' + tab;
const DIFF = 'diff --git a/.fankeel/build/task-20261127T011637/design.md b/.fankeel/build/task-20261127T011637/design.md\nnew file mode 100644\n@@ -0,0 +1,2 @@\n+# Design\n+line\ndiff --git a/lib/a.js b/lib/a.js\n@@ -1,2 +1,2 @@\n ctx\n-old\n+new';
tabs.set(T('files'), { tab: 'files', items: [{ path: '.fankeel/build/2026-11-27-station-redesign/sketch-A.html', adds: 195, dels: 0 }] } satisfies TabPayload);
tabs.set(T('diff'), { tab: 'diff', text: DIFF, truncated: true } satisfies TabPayload);
tabs.set(T('chat'), { tab: 'chat', items: [{ who: 'user', at: atFx(10, 50), text: LONG_FX }, { who: 'assistant', at: atFx(10, 51), text: '我在找你說的「上個版本」。' }], truncated: true } satisfies TabPayload);
tabs.set(T('dispatch'), { tab: 'dispatch', items: [{ agent: 'fankeel-mockup', model: 'opus', at: atFx(10, 57), usd: 12.53, desc: 'redraw mockup first piece' }] } satisfies TabPayload);
const KINDS: Record<Kind, number> = { input: 1, output: 20, cacheRead: 10, cacheWrite5m: 5, cacheWrite1h: 0 };
const spendOf = (models: Record<string, number>, kinds: Record<Kind, number>) => ({ tab: 'spend', spend: { detail: { models, kinds } } as unknown as SpendPayload }) satisfies TabPayload;
tabs.set(T('spend'), spendOf({ opus: 30, sonnet: 8.4, haiku: 0.02 }, KINDS));
// 一張花費全是 0、檔案／diff／對話／派工全空的卡，id 不同所以走另一組假資料。
const ZERO = { ...CARD_FX, row: { ...CARD_FX.row, id: 'zero' }, stages: CARD_FX.stages.map((s) => ({ ...s, usd: null })) };
tabs.set('/station/v3/s/zero/tab/spend', spendOf({ opus: 0 }, { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 }));
tabs.set('/station/v3/s/zero/tab/files', { tab: 'files', items: [] } satisfies TabPayload);
tabs.set('/station/v3/s/zero/tab/diff', { tab: 'diff', text: '', truncated: false } satisfies TabPayload);
tabs.set('/station/v3/s/zero/tab/chat', { tab: 'chat', items: [], truncated: false } satisfies TabPayload);
tabs.set('/station/v3/s/zero/tab/dispatch', { tab: 'dispatch', items: [] } satisfies TabPayload);
describe('pure helpers', () => {
  it('tabKeyOf falls back to 經過, tabBadge uses the card counts', () => {
    expect(['chat', 'nope', null].map(tabKeyOf)).toEqual(['chat', 'trail', 'trail']);
    expect(tabBadge(CARD_FX, 'diff')).toBe('2,552 行');
    expect(tabBadge(CARD_FX, 'spend')).toBe('$38.72');
    expect(tabBadge(CARD_FX, 'trail')).toBeNull();
  });
  it('splitDiff cuts per file and tags lines; midCut keeps head and tail', () => {
    const f = splitDiff(DIFF);
    expect(f.map((x) => x.path)).toEqual(['.fankeel/build/task-20261127T011637/design.md', 'lib/a.js']);
    expect(f[1].lines.map((l) => l.k)).toEqual(['h', 'c', 'd', 'a']);
    expect(splitDiff('plain text')[0].path).toBe('');
    const p = '.fankeel/build/task-20261127T011637/scratch/mk2/build-mockup-2.js';
    expect(midCut(p).length).toBe(52);
    expect(midCut(p).startsWith('.fankeel/build/task-2026')).toBe(true);
    expect(midCut(p).endsWith('build-mockup-2.js')).toBe(true);
    expect(midCut('lib/a.js')).toBe('lib/a.js');
  });
});
describe('TabPanel', () => {
  const show = (tab: Parameters<typeof TabPanel>[0]['tab'], onPick = vi.fn()) => render(<TabPanel card={CARD_FX} tab={tab} pick={null} onPick={onPick} />);
  it('經過 lists every stage with output, decision, time and cost, no fetch', () => {
    show('trail');
    const rows = document.querySelectorAll('[data-block="card-trail"] tbody tr');
    expect([...rows].map((r) => r.getAttribute('data-at'))).toEqual(['done', 'now', 'todo']);
    expect(rows[0].textContent).toContain('survey-2.md');
    expect(rows[0].textContent).toContain('12 分');
    expect(rows[1].textContent).toContain('1 時 44 分');
    expect(rows[1].querySelector('.clamp2')!.getAttribute('title')).toBe(LONG_FX);
  });
  it('經過 has the mockup columns, each stage its files count and its spend', () => {
    show('trail');
    const head = [...document.querySelectorAll('[data-block="card-trail"] thead th')].map((t) => t.textContent);
    expect(head).toEqual(['站', '產出', '決定', '改的檔', '用時', '花費']);
    const cells = [...document.querySelectorAll('[data-block="card-trail"] tbody tr')].map((r) => [...r.querySelectorAll('td.num')].map((c) => c.textContent));
    expect(cells).toEqual([['2', '12 分', '$3.32'], ['11', '1 時 44 分', '$35.08'], ['—', '—', '—']]);
  });
  it('改的檔 cuts long paths and opens the diff', () => {
    const onPick = vi.fn();
    show('files', onPick);
    const path = '.fankeel/build/2026-11-27-station-redesign/sketch-A.html';
    const b = screen.getByTitle(path);
    expect(path.length).toBeGreaterThan(52);
    expect(b.textContent).toBe(midCut(path));
    expect(b.textContent).not.toBe(path);
    fireEvent.click(b);
    expect(onPick).toHaveBeenCalledWith(path);
  });
  it('diff shows the file list, the lines and the cap note', () => {
    show('diff');
    expect(document.querySelectorAll('[data-block="card-diff"] [data-file]').length).toBe(2);
    expect(document.querySelectorAll('.ln[data-k="a"]').length).toBe(3);
    expect(screen.getByText(/超過 200 KB/)).toBeTruthy();
  });
  it('diff list picks a file, marks it current and scrolls its section into view', () => {
    const onPick = vi.fn();
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => {});
    const { rerender } = render(<TabPanel card={CARD_FX} tab="diff" pick={null} onPick={onPick} />);
    const current = () => [...document.querySelectorAll('[data-action="pick-file"]')].map((b) => b.getAttribute('aria-current'));
    expect(current()).toEqual([null, null]);
    expect(scroll).not.toHaveBeenCalled();
    fireEvent.click(document.querySelectorAll('[data-action="pick-file"]')[1]);
    expect(onPick).toHaveBeenCalledWith('lib/a.js');
    rerender(<TabPanel card={CARD_FX} tab="diff" pick="lib/a.js" onPick={onPick} />);
    expect(current()).toEqual([null, 'true']);
    expect(scroll).toHaveBeenCalledTimes(1);
    expect((scroll.mock.contexts[0] as HTMLElement).dataset.file).toBe('lib/a.js');
    expect(screen.queryByRole('status')).toBeNull();
    scroll.mockRestore();
  });
  it('diff says so when the picked file was cut out of the loaded text', () => {
    const scroll = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => {});
    render(<TabPanel card={CARD_FX} tab="diff" pick="lib/cut-off.js" onPick={vi.fn()} />);
    expect(screen.getByRole('status').textContent).toBe('這個檔不在載入的 diff 裡');
    expect(scroll).not.toHaveBeenCalled();
    scroll.mockRestore();
  });
  it('對話 shows full messages and the 300 cap', () => {
    show('chat');
    expect(screen.getByText(LONG_FX)).toBeTruthy();
    expect(screen.getByText(/只載最後 300 則/)).toBeTruthy();
  });
  it('對話 scrolls its panel to the newest message', () => {
    const h = vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(900);
    show('chat');
    expect((document.querySelector('.tp-panel') as HTMLElement).scrollTop).toBe(900);
    h.mockRestore();
  });
  it('派工 lists the agent, model and cost', () => {
    show('dispatch');
    expect(screen.getByText('redraw mockup first piece')).toBeTruthy();
    expect(screen.getByText('$12.53')).toBeTruthy();
  });
  it('花費 shares by stage, model and kind with the 30-day link', () => {
    show('spend');
    const row = (name: string, label: string) => within(screen.getByRole('table', { name })).getByText(label).closest('tr')!.textContent!;
    expect(row('依 stage', 'survey')).toContain('9%');
    expect(row('依 stage', 'design')).toContain('91%');
    expect(row('依 stage', 'plan')).toContain('還沒到');
    expect(row('依模型', 'opus')).toContain('78%');
    expect(row('依模型', 'haiku')).toContain('<1%');
    expect(row('依種類', '輸入')).toContain('3%');
    expect(row('依種類', '輸出')).toContain('56%');
    expect(row('依種類', '快取讀')).toContain('28%');
    expect(row('依種類', '快取寫 5 分')).toContain('14%');
    expect(row('依種類', '快取寫 1 時')).toContain('<1%');
    expect(document.querySelector('[data-action="open-spend"]')!.getAttribute('href')).toBe('#/review/spend');
  });
  it('花費 with a zero total never shows a percent; 還沒到 only where the stage has not run', () => {
    render(<TabPanel card={ZERO} tab="spend" pick={null} onPick={vi.fn()} />);
    expect(screen.getAllByText('還沒到').length).toBe(1 + 1 + 5);
    const stage = (label: string) => within(screen.getByRole('table', { name: '依 stage' })).getByText(label).closest('tr')!.textContent!;
    expect(stage('survey')).not.toContain('還沒到');
    expect(stage('design')).not.toContain('還沒到');
    expect(stage('plan')).toContain('還沒到');
    expect(document.querySelector('.tp-pct')).toBeNull();
    expect(within(screen.getByRole('table', { name: '依模型' })).getByText('$0.00')).toBeTruthy();
  });
  it('a failed tab says why', () => {
    render(<TabPanel card={{ ...CARD_FX, row: { ...CARD_FX.row, id: 'gone' } }} tab="spend" pick={null} onPick={vi.fn()} />);
    expect(screen.getByText(/讀不到這個分頁：HTTP 500/)).toBeTruthy();
  });
  it('a later poll failure keeps the old content and shows a visible stale line', () => {
    stale.add(T('dispatch'));
    try {
      show('dispatch');
      expect(screen.getByText('redraw mockup first piece')).toBeTruthy();
      expect(screen.getByRole('status').textContent).toContain('HTTP 503');
    } finally { stale.delete(T('dispatch')); }
    cleanup();
    show('dispatch');
    expect(screen.queryByRole('status')).toBeNull();
  });
  it('empty tabs say so', () => {
    const z = (tab: Parameters<typeof TabPanel>[0]['tab']) => { cleanup(); render(<TabPanel card={ZERO} tab={tab} pick={null} onPick={vi.fn()} />); };
    z('files'); expect(screen.getByText('這個任務還沒有改到檔案。')).toBeTruthy();
    z('diff'); expect(screen.getByText('沒有可顯示的差異。')).toBeTruthy();
    z('chat'); expect(screen.getByText('這個 session 還沒有對話。')).toBeTruthy();
    z('dispatch'); expect(screen.getByText('這個任務沒有派過 agent。')).toBeTruthy();
  });
});
