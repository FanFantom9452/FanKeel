// covers: v3-task#card-trail
// covers: v3-task#card-files
// covers: v3-task#card-diff
// covers: v3-task#card-chat
// covers: v3-task#card-dispatch
// covers: v3-task#card-spend
// station-ui/src/v3/task/Tabs.test.tsx — G 組 Task 2：六個分頁；usePoll 換成依路徑回固定 TabPayload 的假的。
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { TabPayload } from '../types';
const tabs = vi.hoisted(() => new Map<string, unknown>());
vi.mock('../api', () => ({ usePoll: (p: string | null) => ({ data: (p && tabs.get(p)) ?? null, error: p && !tabs.has(p) ? 'HTTP 500' : null, loading: false }), postAnswer: vi.fn() }));
import { TabPanel, tabBadge, midCut, splitDiff, tabKeyOf } from './Tabs';
import { CARD_FX, LONG_FX, atFx } from './fixtures';
const ID = '20e8a5f8-8952-46ed-9fc3-d05ac8782b31';
const T = (tab: string) => '/station/v3/s/' + ID + '/tab/' + tab;
const DIFF = 'diff --git a/.fankeel/build/task-20261127T011637/design.md b/.fankeel/build/task-20261127T011637/design.md\nnew file mode 100644\n@@ -0,0 +1,2 @@\n+# Design\n+line\ndiff --git a/lib/a.js b/lib/a.js\n@@ -1,2 +1,2 @@\n ctx\n-old\n+new';
tabs.set(T('files'), { tab: 'files', items: [{ path: '.fankeel/build/2026-11-27-station-redesign/sketch-A.html', adds: 195, dels: 0 }] } satisfies TabPayload);
tabs.set(T('diff'), { tab: 'diff', text: DIFF, truncated: true } satisfies TabPayload);
tabs.set(T('chat'), { tab: 'chat', items: [{ who: 'user', at: atFx(10, 50), text: LONG_FX }, { who: 'assistant', at: atFx(10, 51), text: '我在找你說的「上個版本」。' }], truncated: true } satisfies TabPayload);
tabs.set(T('dispatch'), { tab: 'dispatch', items: [{ agent: 'fankeel-mockup', model: 'opus', at: atFx(10, 57), usd: 12.53, desc: 'redraw mockup first piece' }] } satisfies TabPayload);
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
  it('改的檔 cuts long paths and opens the diff', () => {
    const onPick = vi.fn();
    show('files', onPick);
    fireEvent.click(screen.getByTitle('.fankeel/build/2026-11-27-station-redesign/sketch-A.html'));
    expect(onPick).toHaveBeenCalledWith('.fankeel/build/2026-11-27-station-redesign/sketch-A.html');
  });
  it('diff shows the file list, the lines and the cap note', () => {
    show('diff');
    expect(document.querySelectorAll('[data-block="card-diff"] [data-file]').length).toBe(2);
    expect(document.querySelectorAll('.ln[data-k="a"]').length).toBe(3);
    expect(screen.getByText(/超過 200 KB/)).toBeTruthy();
  });
  it('對話 shows full messages and the 300 cap', () => {
    show('chat');
    expect(screen.getByText(LONG_FX)).toBeTruthy();
    expect(screen.getByText(/只載最後 300 則/)).toBeTruthy();
  });
  it('派工 and a failed tab', () => {
    show('dispatch');
    expect(screen.getByText('redraw mockup first piece')).toBeTruthy();
    expect(screen.getByText('$12.53')).toBeTruthy();
    show('spend');
    expect(screen.getByText(/讀不到這個分頁：HTTP 500/)).toBeTruthy();
  });
});
