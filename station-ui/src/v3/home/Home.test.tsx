// covers: v3-home#screen-home
// covers: v3-home#list-waiting
// covers: v3-home#task-gate
// covers: v3-home#gate-basis
// covers: v3-home#list-running
// covers: v3-home#recent-ended
// covers: v3-home#stopped
// station-ui/src/v3/home/Home.test.tsx — v3 首頁（spec §4、mockup.html?frame=home）：輪詢只讀 now.json，等最久的攤開答，在跑只列在跑，放不下收成「再 N 個」，清掉每個 root 送一次。
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GateSummary, NowPayload, Row, SessionsPage } from '../types';
vi.mock('../api', () => ({ usePoll: vi.fn(), getJson: vi.fn(), postForm: vi.fn(), postAnswer: vi.fn() }));
const drawer = vi.hoisted(() => ({ open: vi.fn() }));
vi.mock('../Shell', () => ({ useGateDrawer: () => drawer }));
vi.mock('../task/GateAnswer', () => ({ GateAnswer: ({ gate, compact }: { gate: GateSummary; compact?: boolean }) => <div data-testid="answer" data-id={gate.id} data-compact={String(!!compact)} /> }));
import { getJson, postForm, usePoll } from '../api';
import Home, { clearStale } from './Home';

afterEach(() => { cleanup(); vi.clearAllMocks(); });
const MIN = 60e3;
const AT = new Date(2026, 10, 27, 11, 46).getTime();
const F = { stuck: false, clash: false, gate: false, ask: false };
const R = (o: Partial<Row>): Row => ({ id: 'r', sid8: 'r0000000', root: 'F:/r', project: 'fankeel', task: '任務', state: 'live', stage: 'build', route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
  usd: 1.5, waitedMs: null, endedAt: null, updatedAt: AT, flags: F, lastAnswer: null, ...o });
const G = (i: number): GateSummary => ({ id: 'g' + i, sid8: 'g' + i, root: 'F:/r', task: '四模型（Fable/Opus/Sonnet/Haiku）各畫一版全新 Station', stage: 'design', next: '收工', header: 'Design -> 收工',
  question: '四模型基準草圖，看完就收工？ ' + i, options: [{ label: 'Wrap up — 收工', description: '收工', recommended: true }], plain: { done: '畫了四張', result: '差在組織方式', decide: '收工或補畫', risk: '沒跑審查' },
  askedAt: AT - (533 + i) * MIN, basis: [], lastAnswer: null });
const N = (o: Partial<NowPayload> = {}): NowPayload => ({ at: AT, waiting: [G(0)], running: [R({ id: 'a' })], recent: [], counts: { all: 987, live: 1, stale: 27, down: 959 }, quota: [],
  spend: { today: 238.87, week: 1650.78, total30: 0, days: [] }, landedToday: { n: 0, usdPer: null }, stopped: { n: 0, oldestId: null, oldestMs: null }, ...o });
const poll = vi.mocked(usePoll);
const show = (now: NowPayload | null, error: string | null = null) => { poll.mockReturnValue({ data: now, error, loading: !now && !error }); return render(<Home />); };

describe('v3 home', () => {
  it('polls now.json and nothing else; the page root is screen-home, with no shell of its own', () => {
    const { container } = show(N({ waiting: [G(0), G(1), G(2)] }));
    expect(new Set(poll.mock.calls.map((c) => c[0]))).toEqual(new Set(['/station/v3/now.json']));
    expect((container.firstElementChild as HTMLElement).dataset.block).toBe('screen-home');
  });
  it('the longest-waiting gate is open with its question, plain lines and a compact answer box', () => {
    show(N({ waiting: [G(0), G(1)] }));
    expect(document.getElementById('gq-home')!.textContent).toBe('四模型基準草圖，看完就收工？ 0');
    expect(screen.getByText('等了 8 時 53 分')).toBeTruthy();
    expect(screen.getByText('差在組織方式')).toBeTruthy();
    expect(screen.getByTestId('answer').dataset).toMatchObject({ id: 'g0', compact: 'true' });
    expect(screen.getByText('全文').closest('a')!.getAttribute('href')).toBe('#/gate/g0');
    expect(screen.getByText(/^四模型（Fable/, { selector: 'a.hm-gate-t' }).getAttribute('href')).toBe('#/task/g0');
  });
  it('a gate without plain lines shows its basis link instead', () => {
    show(N({ waiting: [{ ...G(0), plain: null, basis: [{ label: '設計報告', path: 'x.md' }] }] }));
    expect(screen.getByText('設計報告').getAttribute('href')).toBe('#/gate/g0');
  });
  it('past two more waiting rows the rest fold into 再 N 個, which opens the drawer', () => {
    show(N({ waiting: Array.from({ length: 30 }, (_, i) => G(i)) }));
    const wrows = screen.getAllByRole('list', { name: '其他在等你的關卡' })[0].querySelectorAll('a.hm-row');
    expect(wrows).toHaveLength(2);
    expect(wrows[0].getAttribute('href')).toBe('#/gate/g1');
    fireEvent.click(screen.getByText(/再 27 個在等/));
    expect(drawer.open).toHaveBeenCalledOnce();
  });
  it('在跑 lists running rows only, eight on screen, with the gate flag, id and dash cost', () => {
    const run = Array.from({ length: 12 }, (_, i) => R({ id: 'a' + i, sid8: 'a' + i, usd: i === 1 ? null : 2 }));
    run[0] = R({ id: 'w', sid8: 'w0000000', stage: 'design', flags: { ...F, gate: true }, waitedMs: 23 * MIN });
    show(N({ running: run }));
    const rows = screen.getByRole('list', { name: '在跑的 session' }).querySelectorAll('a.hm-row');
    expect(rows).toHaveLength(8);
    expect(rows[0].getAttribute('data-need')).toBe('gate');
    expect(rows[0].getAttribute('href')).toBe('#/task/w');
    expect(screen.getByText('12').getAttribute('href')).toBe('#/list?state=live');
    expect(rows[0].textContent).toContain('等你 23 分');
    expect(rows[0].textContent).toContain('w0000000');
    expect(rows[1].querySelector('[aria-label="沒有花費紀錄"]')).toBeTruthy();
    expect(screen.getByText('再 4 個在跑，在任務頁看全部 ›').getAttribute('href')).toBe('#/list?state=live');
  });
  it('最近結束 shows how each ended, its project and time; the foot links the list of all 987', () => {
    show(N({ recent: [R({ id: 'e1', state: 'down', stage: 'land', project: 'Trovara', endedAt: AT - 60 * MIN }), R({ id: 'e2', state: 'down', stage: 'build', task: '', sid8: '22b89883' })] }));
    const list = screen.getByRole('list', { name: '最近結束的 2 個任務' });
    expect(list.textContent).toContain('落地Trovara · 10:46 結束');
    expect(list.textContent).toContain('沒有任務名 22b89883 · build');
    expect(screen.getByText('已結束 959 個').closest('a')!.getAttribute('href')).toBe('#/list?state=down');
    expect(screen.getByText('在任務頁搜尋全部 987 個 ›').getAttribute('href')).toBe('#/list');
  });
  it('empty, loading and error states', () => {
    show(N({ waiting: [], running: [] }));
    expect(screen.getByText(/沒有人在等你/)).toBeTruthy();
    expect(screen.getByText(/沒有任務在跑/)).toBeTruthy();
    cleanup();
    show(null);
    expect(document.querySelector('[data-block="screen-home"][aria-busy="true"]')).toBeTruthy();
    expect(screen.getByText('讀取中…')).toBeTruthy();
    cleanup();
    show(null, 'now.json 回 502');
    expect(screen.getByRole('alert').textContent).toContain('now.json 回 502');
  });
  it('a failed poll over old data says the numbers are stale, with the reason and the time they are from', () => {
    show(N(), 'now.json 回 502');
    const a = screen.getByRole('alert');
    expect(a.textContent).toContain('now.json 回 502');
    expect(a.textContent).toContain('11:46');
    expect(a.textContent).toContain('舊的');
  });
  it('extreme lengths: a 120-char task name is titled in full, a 9,201-char answer is capped at 400, every clamped element has its own title', () => {
    const long = '長'.repeat(120);
    const g = { ...G(0), plain: { done: '字'.repeat(9201), result: 'r', decide: 'd', risk: 'k' } };
    show(N({ waiting: [g, G(1)], running: [R({ id: 'l', task: long })], recent: [R({ id: 'e', state: 'down', task: long, endedAt: AT })] }));
    expect(screen.getAllByTitle(long).length).toBeGreaterThan(1);
    const t = screen.getByText('字'.repeat(9201)).getAttribute('title')!;
    expect(t.length).toBeLessThan(430);
    expect(t.startsWith('字'.repeat(400))).toBe(true);
    const clipped = document.querySelectorAll('.clamp1, .clamp2, .clamp3, .hm-t small');
    expect(clipped.length).toBeGreaterThan(5);
    for (const el of clipped) expect(el.getAttribute('title')).toBeTruthy();
  });
  it('清掉 reads every stale page and posts /clear-stale once per root, through postForm only', async () => {
    const S = (id: string, root: string) => R({ id, root, state: 'stale' });
    const pg = (rows: Row[], next: string | null): SessionsPage => ({ rows, next, total: 3, counts: { all: 987, live: 1, stale: 3, down: 959 } });
    vi.mocked(getJson).mockResolvedValueOnce(pg([S('s1', 'F:/a'), S('s2', 'F:/b')], 'c2')).mockResolvedValueOnce(pg([S('s3', 'F:/a')], null));
    vi.mocked(postForm).mockResolvedValue({ ok: true, status: 200, text: '' });
    expect(await clearStale()).toBe('清掉了 2 個專案裡停了沒收的 session');
    expect(vi.mocked(getJson).mock.calls.map((c) => c[0])).toEqual(['/station/v3/sessions?limit=100&state=stale', '/station/v3/sessions?limit=100&state=stale&cursor=c2']);
    expect(vi.mocked(postForm).mock.calls).toEqual([['/clear-stale', { root: 'F:/a' }], ['/clear-stale', { root: 'F:/b' }]]);
    vi.mocked(getJson).mockResolvedValueOnce(pg([S('s1', 'F:/a')], null));
    vi.mocked(postForm).mockResolvedValueOnce({ ok: false, status: 409, text: 'cleared 0; refused 1\ns1: active' });
    expect(await clearStale()).toBe('沒有全部清掉：cleared 0; refused 1');
    show(N({ stopped: { n: 3, oldestId: null, oldestMs: null } }));
    expect(screen.getByText('清掉 3 個 session')).toBeTruthy();
  });
  it('pressing 清掉 runs clearStale and shows its sentence', async () => {
    vi.mocked(getJson).mockResolvedValue({ rows: [R({ root: 'F:/a', state: 'stale' })], next: null, total: 1, counts: { all: 1, live: 0, stale: 1, down: 0 } } satisfies SessionsPage);
    vi.mocked(postForm).mockResolvedValue({ ok: true, status: 200, text: '' });
    show(N({ stopped: { n: 1, oldestId: null, oldestMs: null } }));
    fireEvent.click(screen.getByText('清掉 1 個 session'));
    await waitFor(() => expect(screen.getByText('清掉了 1 個專案裡停了沒收的 session')).toBeTruthy());
    expect(postForm).toHaveBeenCalledWith('/clear-stale', { root: 'F:/a' });
  });
});
