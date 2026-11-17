import { fireEvent, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { Live } from './Live';
import type { LiveSession } from '@/lib/live';
import { act, waitFor } from '@testing-library/react';
import { postForm } from '@/lib/fetch';
vi.mock('@/lib/fetch', () => ({ postForm: vi.fn() }));
const post = vi.mocked(postForm);
// vitest blanks every .css import, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Live.css'), 'utf8');
const NOW = new Date(2026, 10, 17, 10, 0).getTime();
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'land'];
const S = (o: Partial<LiveSession>): LiveSession => ({
  id: 'aaaaaaaa-0001', root: 'F:/r', project: 'fankeel', task: '任務', state: 'live', stage: 'build', route: ROUTE,
  started: NOW - 90 * 60e3, updated: NOW - 5 * 60e3, usd: 1.5, agentUsd: 0.5, ...o,
});
const LOAD = { loading: false, hasData: true, error: null, readAt: NOW };
function draw(sessions: LiveSession[], extra: Record<string, unknown> = {}, load = LOAD) {
  const props = {
    data: { sessions, nonce: 'n1', ...extra }, load, now: NOW, route: { page: 'live' as const, parts: [], query: new URLSearchParams() },
    go: vi.fn(), reload: vi.fn(), openGate: vi.fn(),
  };
  return { ...render(<Live {...props} />), props };
}
const rows = (c: HTMLElement, block: string) => [...c.querySelectorAll(`[data-block="${block}"] tr.lv-row`)];
const block = (c: HTMLElement, b: string) => c.querySelector(`[data-block="${b}"]`) as HTMLElement;
describe('Live (F2)', () => {
  it('done when: every waiting and running row shows its stage and how long it has been', () => {
    const { container } = draw([S({ id: 'wwwwwwww-1', gateAt: NOW - 14 * 60e3 }), S({ id: 'rrrrrrrr-1' }), S({ id: 'rrrrrrrr-2', task: '第二' })]);
    for (const r of [...rows(container, 'live-wait'), ...rows(container, 'live-run')]) {
      expect(r.querySelector('[data-cell="stage"] [aria-current="step"]')?.textContent).toContain('build');
      expect(r.querySelector('[data-cell="since"]')?.textContent).toMatch(/\d+ (分|時)/);
    }
    expect(rows(container, 'live-run')).toHaveLength(2);
    expect(rows(container, 'live-wait')[0].querySelector('[data-cell="since"]')?.textContent).toContain('14 分');
    expect(container.querySelector('[data-block="live-wait"] [data-at="gate"]')).not.toBeNull();
  });
  it('the waiting row answers on the gate page, the first button solid; there is no 進行中｜全部 switch, only a link to every session', () => {
    const { container } = draw([S({ id: 'wwwwwwww-1', gateAt: NOW - 60e3 }), S({ id: 'wwwwwwww-2', task: 'b', gateAt: NOW - 120e3 })]);
    const open = container.querySelectorAll('[data-action="open-gate"]');
    expect(open[0].getAttribute('href')).toBe('#/s/wwwwwwww-2/gate');
    expect(open[0].className).toContain('bg-primary');
    expect(open[1].className).not.toContain('bg-primary');
    expect(container.querySelector('.subtabs')).toBeNull();
    const all = [...container.querySelectorAll('a')].find((a) => a.textContent?.startsWith('看全部'))!;
    expect(all.getAttribute('href')).toBe('#/sessions');
    expect(all.textContent).toContain('2 個 session');
  });
  it('subagents fold under their row, closed until opened', () => {
    const sub = { id: 'y', agentType: 'fankeel:fankeel-reviewer', description: '審 Task 2', model: 'sonnet', ranModel: null, effort: null, startedAt: NOW - 60e3 };
    const { container } = draw([S({ subagents: [sub] })]);
    const box = container.querySelector('[data-block="live-run"] details.lv-agents') as HTMLDetailsElement;
    expect(box.open).toBe(false);
    expect(box.querySelector('summary')?.textContent).toContain('subagent 1 個：fankeel-reviewer 1');
  });
  it('two unnamed rows fold into one, opened by its button', () => {
    const { container } = draw([S({ id: 'u1', task: null }), S({ id: 'u2', task: null })]);
    const btn = container.querySelector('.lv-fold-btn')!;
    expect(btn.textContent).toContain('2 個未命名');
    expect(container.querySelector('.lv-fold-rows')!.hasAttribute('hidden')).toBe(true);
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(container.querySelector('.lv-fold-rows')!.hasAttribute('hidden')).toBe(false);
  });
  it('with two accounts open the filter shows, and a pick keeps only that account', () => {
    const { container } = draw([S({ id: 'a1', task: 'A', accountId: 'aaaaaaaa-x' }), S({ id: 'b1', task: 'B', accountId: 'bbbbbbbb-y' })]);
    fireEvent.click(container.querySelector('[data-acct-pick="bbbbbbbb"]')!);
    expect(rows(container, 'live-run').map((r) => r.querySelector('.lv-task-t')?.textContent)).toEqual(['B']);
    expect(container.querySelector('[data-acct-pick="bbbbbbbb"]')!.getAttribute('aria-pressed')).toBe('true');
  });
  it('a wait mark jumps to the row it waits on without touching the hash', () => {
    const spy = vi.spyOn(Element.prototype, 'scrollIntoView');
    const { container } = draw([
      S({ id: 'aaaaaaaa-1', task: 'A', waitFor: { session: 'bbbbbbbb-1', task: 'B', why: '等 plan', since: NOW - 60e3 } }),
      S({ id: 'bbbbbbbb-1', task: 'B', waitedBy: 1 }),
    ]);
    fireEvent.click(container.querySelector('[data-action="jump-waited"]')!);
    expect(spy).toHaveBeenCalled();
    expect(document.activeElement?.textContent).toBe('B');
    expect(location.hash).toBe('');
  });
  it('before the first read the sections draw their loading state', () => {
    const { container } = draw([], {}, { loading: true, hasData: false, error: null, readAt: null as unknown as number });
    expect(container.querySelectorAll('[data-state="loading"]').length).toBeGreaterThanOrEqual(3);
  });
  // The mockup's state sheet (mockup-F2.html, "live-* · empty/loading/error") draws each of these.
  it('a first read that fails draws the error in wait, run and stop, with the reason and the next step', () => {
    const err = { why: '讀不到 station 資料', next: '重開 serve' };
    const { container } = draw([], {}, { loading: false, hasData: false, error: err, readAt: null as unknown as number } as never);
    for (const b of ['live-wait', 'live-run', 'live-stop']) {
      const e = block(container, b).querySelector('[data-state="error"][role="alert"]');
      expect(e?.textContent).toContain('讀不到 station 資料');
      expect(e?.textContent).toContain('重開 serve');
    }
    expect(container.querySelector('.lv-ok')).toBeNull();
  });
  it('before the first read the count badges and the head line draw skeletons, never 0, and 未登記 draws its loading too', () => {
    const { container } = draw([], {}, { loading: true, hasData: false, error: null, readAt: null as unknown as number });
    for (const b of ['live-wait', 'live-run', 'live-stop', 'live-unreg']) {
      const head = block(container, b).querySelector('.lv-sec-head')!;
      expect(head.querySelector('.lv-n')).toBeNull();
      expect(head.querySelector('[data-sk]')).not.toBeNull();
    }
    expect(block(container, 'live-unreg').querySelector('h2')?.textContent).toBe('未登記');
    expect(block(container, 'live-unreg').querySelector('[data-state="loading"][aria-busy="true"]')).not.toBeNull();
    const top = container.querySelector('.lv-top')!;
    for (const zero of ['0 個開著', '等你 0', '在跑 0', '可能停了 0', '看全部 0']) expect(top.textContent).not.toContain(zero);
    expect(top.querySelectorAll('[data-sk]').length).toBeGreaterThanOrEqual(5);
  });
  it('a first read that fails draws a dash in every count, and 未登記 draws its heading with the error', () => {
    const err = { why: '讀不到 station 資料', next: '重開 serve' };
    const { container } = draw([], {}, { loading: false, hasData: false, error: err, readAt: null as unknown as number } as never);
    for (const b of ['live-wait', 'live-run', 'live-stop', 'live-unreg']) {
      const head = block(container, b).querySelector('.lv-sec-head')!;
      expect(head.querySelector('.lv-n')).toBeNull();
      expect(head.querySelector('[aria-label="沒有資料"]')?.textContent).toBe('—');
    }
    expect(block(container, 'live-unreg').querySelector('h2')?.textContent).toBe('未登記');
    expect(block(container, 'live-unreg').querySelector('[data-state="error"][role="alert"]')?.textContent).toContain('讀不到 station 資料');
    expect(block(container, 'today-intercepts')).toBeNull();
    const top = container.querySelector('.lv-top')!;
    for (const zero of ['0 個開著', '等你 0', '在跑 0', '可能停了 0', '看全部 0']) expect(top.textContent).not.toContain(zero);
    expect(top.querySelectorAll('[aria-label="沒有資料"]').length).toBeGreaterThanOrEqual(5);
  });
  it('a pick that leaves wait empty while another account has a gate offers every account again', () => {
    const { container } = draw([S({ id: 'a1', task: 'A', accountId: 'aaaaaaaa-x', gateAt: NOW - 60e3 }), S({ id: 'b1', task: 'B', accountId: 'bbbbbbbb-y' })]);
    fireEvent.click(container.querySelector('[data-acct-pick="bbbbbbbb"]')!);
    const wait = block(container, 'live-wait');
    expect(wait.querySelector('.lv-ok')).toBeNull();
    expect(wait.textContent).toContain('其他帳號有 1 個');
    const back = wait.querySelector('.lv-textbtn')!;
    expect(back.textContent).toBe('看全部帳號');
    fireEvent.click(back);
    expect(rows(container, 'live-wait')).toHaveLength(1);
  });
  describe('a wait mark reaches a row that is not on screen', () => {
    const W = (session: string, task = 'B') => ({ waitFor: { session, task, why: '等 plan', since: NOW - 60e3 } });
    const focused = () => document.activeElement?.closest('tr')?.getAttribute('data-row');
    it('a row hidden by the account pick: the pick clears and the row gets focus', () => {
      const { container } = draw([
        S({ id: 'aaaaaaaa-1', task: 'A', accountId: 'aaaaaaaa-x', ...W('bbbbbbbb-1') }),
        S({ id: 'bbbbbbbb-1', task: 'B', accountId: 'bbbbbbbb-y', waitedBy: 1, updated: NOW - 9 * 60e3 }),
      ]);
      fireEvent.click(container.querySelector('[data-acct-pick="aaaaaaaa"]')!);
      fireEvent.click(container.querySelector('[data-action="jump-waited"]')!);
      expect(container.querySelector('[data-acct-pick=""]')!.getAttribute('aria-pressed')).toBe('true');
      expect(focused()).toBe('bbbbbbbb-1');
      expect(container.querySelector('[data-jump-said]')?.textContent).toContain('已切回全部帳號');
    });
    it('a row past page 1: the section turns to its page', () => {
      const many = Array.from({ length: 100 }, (_, i) => S({ id: `rrrrrrrr-${i}`, task: `t${i}`, updated: NOW - (i + 1) * 60e3 }));
      const { container } = draw([S({ id: 'aaaaaaaa-1', task: 'A', updated: NOW, ...W('zzzzzzzz-1') }), ...many,
        S({ id: 'zzzzzzzz-1', task: 'B', updated: NOW - 999 * 60e3 })]);
      fireEvent.click(container.querySelector('[data-action="jump-waited"]')!);
      expect(block(container, 'live-run').textContent).toContain('第 2 / 2 頁');
      expect(focused()).toBe('zzzzzzzz-1');
    });
    it('a row inside the closed unnamed fold: the fold opens', () => {
      const { container } = draw([S({ id: 'aaaaaaaa-1', task: 'A', ...W('uuuuuuuu-1', '') }), S({ id: 'uuuuuuuu-1', task: null }), S({ id: 'uuuuuuuu-2', task: null })]);
      fireEvent.click(container.querySelector('[data-action="jump-waited"]')!);
      expect(container.querySelector('.lv-fold-btn')!.getAttribute('aria-expanded')).toBe('true');
      expect(container.querySelector('.lv-fold-rows')!.hasAttribute('hidden')).toBe(false);
      expect(focused()).toBe('uuuuuuuu-1');
    });
    it('a session only in 未登記, hidden by the account pick: the pick clears and the row is scrolled to', () => {
      const { container } = draw([S({ id: 'aaaaaaaa-1', task: 'A', accountId: 'aaaaaaaa-x', ...W('cccccccc-1') })],
        { unregistered: [{ id: 'cccccccc-1', cwd: 'F:/x/proj', accountId: 'bbbbbbbb-y' }] });
      fireEvent.click(container.querySelector('[data-acct-pick="aaaaaaaa"]')!);
      expect(container.querySelector('#row-cccccccc-unreg')).toBeNull();
      const spy = vi.spyOn(Element.prototype, 'scrollIntoView');
      fireEvent.click(container.querySelector('[data-action="jump-waited"]')!);
      expect(container.querySelector('[data-acct-pick=""]')!.getAttribute('aria-pressed')).toBe('true');
      expect(spy.mock.contexts.some((el) => (el as Element).id === 'row-cccccccc-unreg')).toBe(true);
      spy.mockRestore();
    });
    it('a session that is only in 未登記, or gone, says so', () => {
      const { container } = draw([S({ id: 'aaaaaaaa-1', task: 'A', ...W('cccccccc-1') }), S({ id: 'aaaaaaaa-2', task: 'A2', ...W('dddddddd-1', 'D') })],
        { unregistered: [{ id: 'cccccccc-1', cwd: 'F:/x/proj' }] });
      const [toUnreg, toGone] = container.querySelectorAll('[data-action="jump-waited"]');
      const said = () => container.querySelector('[data-jump-said][role="status"]')?.textContent;
      fireEvent.click(toUnreg);
      expect(said()).toContain('未登記');
      fireEvent.click(toGone);
      expect(said()).toContain('「D」已不在進行中');
    });
  });
  it('empty sections: wait says no gate is waiting, run and stop keep their table with the mockup line, unregistered is not drawn', () => {
    const { container } = draw([]);
    expect(block(container, 'live-wait').querySelector('.lv-ok[role="status"]')?.textContent).toBe('沒有 gate 在等你');
    expect(block(container, 'live-wait').querySelector('.lv-n')?.textContent).toBe('0');
    expect(block(container, 'live-wait').querySelector('table')).toBeNull();
    expect(block(container, 'live-run').querySelector('table td')?.textContent).toBe('沒有 session 在跑。在任何專案打 /fankeel 開一個任務，3 秒內就會出現在這裡。');
    expect(block(container, 'live-stop').querySelector('table td')?.textContent).toBe('沒有看起來停了的 session。');
    expect(block(container, 'live-unreg')).toBeNull();
    expect(container.querySelector('.lv-top')?.textContent).toContain('0 個開著');
  });
  it('today\'s intercepts: zero says none today, a count is grouped, an unreadable log says so', () => {
    const at = (x: Record<string, unknown>) => block(draw([], { gates: x }).container, 'today-intercepts');
    expect(at({ todayIntercepts: 0 }).textContent).toBe('今日沒有攔截');
    const n = at({ todayIntercepts: 12345 });
    expect(n.getAttribute('data-state')).toBe('count');
    expect(n.textContent).toContain('12,345');
    const e = at({ interceptsError: 'EBUSY' });
    expect(e.getAttribute('data-state')).toBe('error');
    expect(e.getAttribute('role')).toBe('alert');
    expect(e.textContent).toContain('EBUSY');
    expect(at({}).getAttribute('data-state')).toBe('loading');
  });
  it('a stopped row is listed under 可能停了 with its stage, and a missing start or cost is a dash, never 0', () => {
    const { container } = draw([S({ id: 'ssssssss-1', state: 'stale', task: '停了', started: null, usd: undefined, agentUsd: undefined })]);
    const [r] = rows(container, 'live-stop');
    expect(r.querySelector('[data-cell="stage"] [aria-current="step"]')?.textContent).toContain('build');
    expect(r.querySelector('[data-cell="since"] [aria-label="沒有資料"]')).not.toBeNull();
    expect(r.textContent).not.toContain('$0');
  });
  it('a stage off the route reads 初始化中, and the unregistered table lists what fankeel does not track', () => {
    const { container } = draw([S({ stage: null })], { unregistered: [{ id: 'cccccccc-1', cwd: 'F:/x/proj', status: 'busy', entrypoint: 'cli', started: NOW - 30 * 60e3 }] });
    expect(rows(container, 'live-run')[0].querySelector('[data-cell="stage"]')?.textContent).toBe('初始化中，還沒有路線');
    const [u] = rows(container, 'live-unreg');
    expect(u.querySelector('.lv-task-t')?.textContent).toBe('proj');
    expect(u.textContent).toContain('忙碌');
    expect(u.textContent).toContain('CLI');
    expect(u.textContent).toContain('30 分');
  });
  it('past 100 rows a section pages, and the next page shows the rest', () => {
    const many = Array.from({ length: 101 }, (_, i) => S({ id: `rrrrrrrr-${i}`, task: `t${i}`, updated: NOW - i * 60e3 }));
    const { container } = draw(many);
    expect(rows(container, 'live-run')).toHaveLength(100);
    const next = [...block(container, 'live-run').querySelectorAll('[data-action="run-page"]')].find((b) => b.textContent === '下一頁')!;
    fireEvent.click(next);
    expect(rows(container, 'live-run')).toHaveLength(1);
    expect(block(container, 'live-run').textContent).toContain('第 2 / 2 頁');
    expect(container.querySelector('.lv-top')?.textContent).toContain('101 個開著');
  });
  it('a pick that leaves a section empty offers to show every account again', () => {
    const { container } = draw([S({ id: 'a1', task: 'A', accountId: 'aaaaaaaa-x' }), S({ id: 'b1', task: 'B', accountId: 'bbbbbbbb-y', state: 'stale' })]);
    fireEvent.click(container.querySelector('[data-acct-pick="bbbbbbbb"]')!);
    const back = block(container, 'live-run').querySelector('.lv-textbtn')!;
    expect(back.textContent).toBe('看全部帳號');
    fireEvent.click(back);
    expect(rows(container, 'live-run')).toHaveLength(1);
  });
  it('a long task name wraps instead of clipping', () => {
    expect(css).toMatch(/\.lv-task-t \{[^}]*overflow-wrap: anywhere/);
  });
  it('at 412px every table scrolls inside .sd-scroll, the head stacks and nothing is clipped', () => {
    const { container } = draw([S({ subagents: [{ id: 'y', agentType: 'a', description: 'd', model: null, ranModel: null, effort: null, startedAt: NOW }] })],
      { unregistered: [{ id: 'cccccccc-1', cwd: 'F:/x' }] });
    const tables = [...container.querySelectorAll('table')];
    expect(tables.length).toBe(4); // run, its agents, stop (empty), unregistered
    for (const t of tables) expect(t.parentElement?.classList.contains('sd-scroll')).toBe(true);
    const narrow = css.split('@media (max-width: 899px)')[1] ?? '';
    expect(narrow).toMatch(/\.lv-top \{[^}]*flex-direction: column/);
    expect(narrow).toMatch(/\.lv-table \{[^}]*min-inline-size: 48rem/);
    expect(css).toMatch(/\.lv-filter, \.lv-sec-head \{[^}]*flex-wrap: wrap/);
  });
  it('under 640px the wait rows are stacked cards: title keeps 12em, the numbers are labelled, headers align with their columns', () => {
    const narrow = css.split('@media (max-width: 639px)')[1] ?? '';
    expect(narrow).toMatch(/\.lv-table\.lv-stack \{[^}]*min-inline-size: 0/);
    expect(narrow).toMatch(/\.lv-stack > tbody > \.lv-row \{[^}]*display: grid/);
    expect(narrow).toMatch(/\.lv-stack \.lv-c-task \{[^}]*min-inline-size: 12em/);
    expect(narrow).toMatch(/\.lv-stack \.lv-c-task, [^{]*\.lv-c-act \{[^}]*grid-column: 1 \/ -1/);
    expect(narrow).toContain('content: attr(data-label)');
    expect(css).toMatch(/\.lv-table th\.text-end \{[^}]*text-align: end/);
    const { container } = draw([S({ id: 'wwwwwwww-1', gateAt: NOW - 60e3 })]);
    const tds = [...container.querySelectorAll('[data-block="live-wait"] tr.lv-row > td')].map((t) => t.getAttribute('data-label'));
    expect(tds).toEqual([null, null, '已等', '最後動靜', '花費', null]);
  });
  it('under a coarse pointer every page control is at least 44px', () => {
    const coarse = css.split('@media (pointer: coarse)')[1] ?? '';
    for (const sel of ['.lv-seg button', '.lv-fold-btn', '.lv-agents-sum', '.lv-textbtn', '.lv-task-t', '.lv-jump', '.lv-crumb', '.lv-all'])
      expect(coarse.slice(0, coarse.indexOf('}'))).toContain(sel);
    expect(coarse).toMatch(/\{[^}]*min-block-size: 44px/);
    const { container } = draw([S({ id: 'wwwwwwww-1', gateAt: NOW - 60e3 })]);
    expect(container.querySelector('[data-action="open-gate"]')?.className).toContain('pointer-coarse:h-11');
  });
});
describe('Live clear (F2)', () => {
  const STALE = S({ id: 'ssssssss-1', task: '舊任務', state: 'stale', root: 'F:/r' });
  beforeEach(() => post.mockReset());
  it('clear posts the row, then the row is gone, the status says so and the page reloads', async () => {
    post.mockResolvedValueOnce({ ok: true, data: '{"ok":true}' });
    const { container, props } = draw([STALE]);
    const said = () => container.querySelector('[data-clear-said]')!;
    expect(said().getAttribute('role')).toBe('status');
    expect(said().className).toBe('sr-only');
    const btn = container.querySelector('[data-action="clear"]')!;
    expect(btn.querySelector('svg')).not.toBeNull();
    expect(btn.textContent).toBe('清除「舊任務」');
    await act(async () => { fireEvent.click(btn); });
    expect(post).toHaveBeenCalledWith('/clear', { root: 'F:/r', id: 'ssssssss-1', nonce: 'n1' });
    await waitFor(() => expect(rows(container, 'live-stop')).toHaveLength(0));
    expect(said().textContent).toBe('已清除「舊任務」。它不會再出現在這裡，全部清單裡仍查得到。');
    expect(said().className).not.toContain('sr-only');
    expect(props.reload).toHaveBeenCalled();
  });
  it('while a clear is out the button says 清除中…, busy and disabled; a forced one says 強制清除中…', async () => {
    let done!: (v: Awaited<ReturnType<typeof postForm>>) => void;
    post.mockImplementationOnce(() => new Promise((r) => { done = r; }));
    const { container } = draw([STALE]);
    fireEvent.click(container.querySelector('[data-action="clear"]')!);
    const btn = container.querySelector('[data-action="clear"]') as HTMLButtonElement;
    expect(btn.textContent).toBe('清除中…「舊任務」');
    expect(btn.querySelector('svg')).toBeNull();
    expect(btn.disabled).toBe(true);
    expect(btn.getAttribute('aria-busy')).toBe('true');
    await act(async () => { done({ ok: false, status: 409, why: '{"ok":false,"why":"not cleared: recent"}' }); });
    expect(btn.disabled).toBe(false);
    expect(btn.textContent).toBe('清除「舊任務」');
    post.mockImplementationOnce(() => new Promise((r) => { done = r; }));
    fireEvent.click(container.querySelector('[data-action="clear-force"]')!);
    const force = container.querySelector('[data-action="clear-force"]') as HTMLButtonElement;
    expect(force.textContent).toBe('強制清除中…「舊任務」');
    expect(force.disabled).toBe(true);
    expect(force.getAttribute('aria-busy')).toBe('true');
    expect(btn.disabled).toBe(true);
    await act(async () => { done({ ok: true, data: '{"ok":true}' }); });
  });
  it('a refusal says why and offers 強制清除, which posts force=1', async () => {
    post.mockResolvedValueOnce({ ok: false, status: 409, why: '{"ok":false,"why":"not cleared: recent (last seen 3m ago; tick force)"}' });
    const { container, props } = draw([STALE]);
    await act(async () => { fireEvent.click(container.querySelector('[data-action="clear"]')!); });
    const alert = await waitFor(() => container.querySelector('[data-block="live-stop"] [role="alert"]')!);
    expect(alert.textContent).toContain('沒清掉「舊任務」：not cleared: recent');
    expect(alert.textContent).toContain('這只拿掉登記，不會關掉程序');
    expect(alert.closest('tr')?.className).toBe('lv-err-row');
    expect(rows(container, 'live-stop')).toHaveLength(1);
    expect(document.activeElement?.getAttribute('data-action')).toBe('clear-force');
    expect(props.reload).not.toHaveBeenCalled();
    post.mockResolvedValueOnce({ ok: true, data: '{"ok":true}' });
    await act(async () => { fireEvent.click(container.querySelector('[data-action="clear-force"]')!); });
    expect(post).toHaveBeenLastCalledWith('/clear', { root: 'F:/r', id: 'ssssssss-1', nonce: 'n1', force: '1' });
    await waitFor(() => expect(rows(container, 'live-stop')).toHaveLength(0));
    expect(container.querySelector('[data-block="live-stop"] [role="alert"]')).toBeNull();
  });
  // scripts/station.js /clear: 409 "that session is running" is refused before force is read, so force would re-refuse.
  it('a 409 for a running session says why, offers no force and reloads', async () => {
    post.mockResolvedValueOnce({ ok: false, status: 409, why: '{"ok":false,"why":"that session is running; nothing to clear"}' });
    const { container, props } = draw([STALE]);
    await act(async () => { fireEvent.click(container.querySelector('[data-action="clear"]')!); });
    const alert = await waitFor(() => container.querySelector('[data-block="live-stop"] [role="alert"]')!);
    expect(alert.textContent).toContain('that session is running');
    expect(container.querySelector('[data-action="clear-force"]')).toBeNull();
    expect(props.reload).toHaveBeenCalled();
  });
  it('a 404 (the session is already gone) reloads so the stale row leaves', async () => {
    post.mockResolvedValueOnce({ ok: false, status: 404, why: '{"ok":false,"why":"no such session on this page"}' });
    const { container, props } = draw([STALE]);
    await act(async () => { fireEvent.click(container.querySelector('[data-action="clear"]')!); });
    await waitFor(() => expect(props.reload).toHaveBeenCalled());
    expect(container.querySelector('[data-action="clear-force"]')).toBeNull();
  });
  it('a lost station says so and offers no force', async () => {
    post.mockResolvedValueOnce({ ok: false, status: 0, why: 'network' });
    const { container } = draw([STALE]);
    await act(async () => { fireEvent.click(container.querySelector('[data-action="clear"]')!); });
    const alert = await waitFor(() => container.querySelector('[data-block="live-stop"] [role="alert"]')!);
    expect(alert.textContent).toContain('連不上 station serve');
    expect(container.querySelector('[data-action="clear-force"]')).toBeNull();
    expect(rows(container, 'live-stop')).toHaveLength(1);
  });
});
