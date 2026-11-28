// station-ui/src/v3/pm/Tasks.test.tsx — 任務 tab（design §3 R12）：篩選與排序、欄位、空與讀不到、點一列開詳情、載入更多、專案下拉。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { hrefPm } from '../route';
import { rowOf, serve, threadOf } from './fixtures';
import { pick, TasksTab } from './Tasks';

beforeEach(() => resetApi());
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

const ROWS = [
  rowOf('T1'),
  rowOf('T2', { title: '成員頁照片延遲載入', project: 'ymlab-site', state: 'running', stage: 'build', planDone: 2, planTotal: 6, gaps: 0, tokens: 6_238_000, sessions: ['s-T2a', 's-T2b'] }),
  rowOf('T3', { title: '部署腳本改用 rsync', project: 'lab-notes', state: 'stopped', stage: 'design', planDone: 0, planTotal: 0, gaps: 0, tokens: 0 }),
  rowOf('T4', { title: '首頁改成三欄', state: 'done', stage: 'land', gaps: 6 }),
];
const q = (s: string) => new URLSearchParams(s);
const stamps = (rows: { stamp: string }[]) => rows.map((r) => r.stamp);
const urls = (f: ReturnType<typeof serve>) => f.mock.calls.map((c) => String(c[0]));
const FAR = '20261101T080000';
const absentBlock = () => waitFor(() => {
  const e = document.querySelector('[data-block="detail-absent"]');
  expect(e).not.toBeNull();
  return e as HTMLElement;
});

describe('pick', () => {
  it('filters by segment, project, stage and text, and sorts', () => {
    expect(stamps(pick(ROWS, q('')))).toEqual(['T1', 'T2']);
    expect(stamps(pick(ROWS, q('seg=wait')))).toEqual(['T1']);
    expect(stamps(pick(ROWS, q('seg=stop')))).toEqual(['T3']);
    expect(stamps(pick(ROWS, q('seg=all&project=fankeel')))).toEqual(['T1', 'T4']);
    expect(stamps(pick(ROWS, q('seg=all&stage=build')))).toEqual(['T2']);
    expect(stamps(pick(ROWS, q('seg=all&q=s-t2b')))).toEqual(['T2']);
    expect(stamps(pick(ROWS, q('seg=all&sort=tokens')))).toEqual(['T2', 'T1', 'T4', 'T3']);
    expect(stamps(pick(ROWS, q('seg=all&sort=gaps')))).toEqual(['T4', 'T1', 'T2', 'T3']);
  });
});

describe('TasksTab', () => {
  it('draws one row per task with its columns, and the segment counts', async () => {
    serve(() => ({ rows: ROWS, next: null }));
    render(<TasksTab id={null} query={q('seg=all')} />);
    await waitFor(() => expect(document.querySelectorAll('[data-block="task-table"] tbody tr')).toHaveLength(4));
    const [t1, , t3] = [...document.querySelectorAll('tbody tr')] as HTMLElement[];
    expect([...t1.children].map((c) => c.textContent)).toEqual(['等你批准', '手機推播失敗時重試三次再放棄', 'fankeel', 'verify', '6/6', '980K', '缺 1']);
    expect([...t3.children].slice(4).map((c) => c.textContent)).toEqual(['—', '0', '—']);
    expect([...document.querySelectorAll('[data-seg] em')].map((e) => e.textContent)).toEqual(['2', '1', '1', '4']);
    expect(t1.querySelector('[data-action="open-row"]')?.getAttribute('href')).toBe('#/pm/tasks/T1?seg=all');
  });

  // lib/station-v3-tasks.js taskRow 的 stage 是 str()：沒有站時是 ''，不是 null。
  it('a row with no stage shows — in its stage cell', async () => {
    serve(() => ({ rows: [rowOf('T5', { stage: '' })], next: null }));
    render(<TasksTab id={null} query={q('seg=all')} />);
    await waitFor(() => expect(document.querySelectorAll('[data-block="task-table"] tbody tr')).toHaveLength(1));
    expect(document.querySelector('tbody tr .pm-stage > span:last-child')?.textContent).toBe('—');
  });

  it('says 還沒有任務 with no rows, and 讀不到任務表 on a failed read', async () => {
    serve(() => ({ rows: [], next: null }));
    const { unmount } = render(<TasksTab id={null} query={q('')} />);
    await waitFor(() => expect(screen.getByText('還沒有任務')).toBeTruthy());
    unmount();
    resetApi();
    serve(() => new Response(JSON.stringify({ error: 'builder threw' }), { status: 500 }));
    render(<TasksTab id={null} query={q('')} />);
    await waitFor(() => expect(document.querySelector('[data-block="task-table"][data-state="error"]')?.textContent).toContain('builder threw'));
  });

  it('a filter that matches nothing says so', async () => {
    serve(() => ({ rows: ROWS, next: null }));
    render(<TasksTab id={null} query={q('seg=wait&project=lab-notes')} />);
    await waitFor(() => expect(screen.getByText('沒有符合篩選的任務')).toBeTruthy());
  });

  it('a row picked by one of its sessions opens the detail beside the table', async () => {
    const f = serve((url) => (url.includes('/thread') ? threadOf() : { rows: ROWS, next: null }));
    render(<TasksTab id="s-T2b" query={q('')} />);
    await waitFor(() => expect(document.querySelector('[data-block="detail"] h2')?.textContent).toBe('成員頁照片延遲載入'));
    expect(document.querySelector('[data-on] [data-action="open-row"]')?.getAttribute('aria-current')).toBe('true');
    await waitFor(() => expect(urls(f)).toContain('/station/v3/s/s-T2a/thread'));
  });

  it('Escape closes the open detail and puts focus back on its row', async () => {
    serve((url) => (url.includes('/thread') ? threadOf() : { rows: ROWS, next: null }));
    location.hash = hrefPm('tasks', 'T2');
    const { rerender } = render(<TasksTab id="T2" query={q('')} />);
    await waitFor(() => expect(document.querySelector('[data-block="detail"] h2')?.textContent).toBe('成員頁照片延遲載入'));
    expect(document.querySelector('.pm-tasks')?.hasAttribute('data-detail')).toBe(true);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(location.hash).toBe(hrefPm('tasks'));
    // The route drops the id on the hash change; focus waits for that, when the pane is shown again.
    rerender(<TasksTab id={null} query={q('')} />);
    expect(document.querySelector('[data-block="detail"]')).toBeNull();
    expect(document.querySelector('.pm-tasks')?.hasAttribute('data-detail')).toBe(false);
    expect(document.activeElement?.getAttribute('href')).toBe(hrefPm('tasks', 'T2', q('')));
  });

  it("Escape on a detail opened by a session id puts focus back on that task's row", async () => {
    serve((url) => (url.includes('/thread') ? threadOf() : { rows: ROWS, next: null }));
    location.hash = hrefPm('tasks', 's-T2b');
    const { rerender } = render(<TasksTab id="s-T2b" query={q('')} />);
    await waitFor(() => expect(document.querySelector('[data-block="detail"] h2')?.textContent).toBe('成員頁照片延遲載入'));
    fireEvent.keyDown(window, { key: 'Escape' });
    rerender(<TasksTab id={null} query={q('')} />);
    expect(document.activeElement?.getAttribute('href')).toBe(hrefPm('tasks', 'T2', q('')));
  });

  it('載入更多 asks for the next cursor and adds its rows', async () => {
    const f = serve((url) => (url.includes('cursor=c2') ? { rows: [rowOf('T9', { title: '第二頁的任務' })], next: null } : { rows: ROWS, next: 'c2' }));
    render(<TasksTab id={null} query={q('seg=all')} />);
    fireEvent.click(await screen.findByText('載入更多'));
    await waitFor(() => expect(screen.getByText('第二頁的任務')).toBeTruthy());
    expect(urls(f)).toContain('/station/v3/tasks?cursor=c2&limit=100');
    expect(screen.queryByText('載入更多')).toBeNull();
  });

  it('載入更多 pressed twice before the page comes back asks once', async () => {
    const f = serve((url) => (url.includes('cursor=c2') ? { rows: [rowOf('T9', { title: '第二頁的任務' })], next: null } : { rows: ROWS, next: 'c2' }));
    render(<TasksTab id={null} query={q('seg=all')} />);
    const b = await screen.findByText('載入更多');
    fireEvent.click(b);
    fireEvent.click(b);
    await waitFor(() => expect(screen.getByText('第二頁的任務')).toBeTruthy());
    expect(urls(f).filter((u) => u.includes('cursor=c2'))).toHaveLength(1);
    expect(screen.getAllByText('第二頁的任務')).toHaveLength(1);
  });

  it('opening another row after approving one gives it its own 去批准', async () => {
    serve((url) => (url === '/answer' ? new Response('ok') : url.includes('/thread') ? threadOf() : { rows: ROWS, next: null }));
    const { rerender } = render(<TasksTab id="T4" query={q('seg=all')} />);
    await screen.findByText('去批准');
    rerender(<TasksTab id="T1" query={q('seg=all')} />);
    await waitFor(() => expect(document.querySelector('[data-block="detail"] h2')?.textContent).toBe('手機推播失敗時重試三次再放棄'));
    fireEvent.click(await screen.findByText('去批准'));
    await waitFor(() => expect(screen.getByText('已送出「Go to Audit」')).toBeTruthy());
    rerender(<TasksTab id="T4" query={q('seg=all')} />);
    await waitFor(() => expect(document.querySelector('[data-block="detail"] h2')?.textContent).toBe('首頁改成三欄'));
    expect((screen.getByText('去批准') as HTMLButtonElement).disabled).toBe(false);
  });

  it('the project dropdown writes ?project= into the hash', async () => {
    serve(() => ({ rows: ROWS, next: null }));
    render(<TasksTab id={null} query={q('')} />);
    const sel = document.querySelector('[data-action="pm-project"]') as HTMLSelectElement;
    await waitFor(() => expect(sel.options.length).toBe(4));
    fireEvent.change(sel, { target: { value: 'ymlab-site' } });
    expect(location.hash).toBe('#/pm/tasks?project=ymlab-site');
  });

  it('載入更多 drops rows the first page already has', async () => {
    serve((url) => (url.includes('cursor=c2') ? { rows: [rowOf('T2'), rowOf('T9', { title: '第二頁的任務' })], next: null } : { rows: ROWS, next: 'c2' }));
    render(<TasksTab id={null} query={q('seg=all')} />);
    fireEvent.click(await screen.findByText('載入更多'));
    await waitFor(() => expect(screen.getByText('第二頁的任務')).toBeTruthy());
    expect(stamps([...document.querySelectorAll('tbody [data-action="open-row"]')].map((a) => ({ stamp: a.getAttribute('href')!.split('/')[3].split('?')[0] })))).toEqual(['T1', 'T2', 'T3', 'T4', 'T9']);
    expect(document.querySelector('[data-seg="all"] em')?.textContent).toBe('5');
  });

  it('a stamp past the loaded rows says so in the detail and its 載入更多 brings the row', async () => {
    const f = serve((url) => (url.includes('/thread') ? threadOf() : url.includes('cursor=c2') ? { rows: [rowOf(FAR, { title: '第二頁的任務' })], next: null } : { rows: ROWS, next: 'c2' }));
    render(<TasksTab id={FAR} query={q('seg=all')} />);
    const absent = await absentBlock();
    expect(absent.textContent).toContain('這個任務不在已載入的 4 列裡');
    expect(document.querySelector('[data-block="detail-thread"][data-state="loading"]')).toBeNull();
    fireEvent.click(absent.querySelector('[data-action="load-more"]') as HTMLButtonElement);
    await waitFor(() => expect(document.querySelector('[data-block="detail"] h2')?.textContent).toBe('第二頁的任務'));
    await waitFor(() => expect(urls(f)).toContain('/station/v3/s/s-' + FAR + '/thread'));
    expect(document.querySelector('[data-block="detail-absent"]')).toBeNull();
  });

  it('a failed 載入更多 from the detail says why inside the detail, which covers the table footer on a phone', async () => {
    serve((url) => (url.includes('cursor=c2') ? new Response(JSON.stringify({ error: 'page gone' }), { status: 500 }) : { rows: ROWS, next: 'c2' }));
    render(<TasksTab id={FAR} query={q('seg=all')} />);
    const absent = await absentBlock();
    fireEvent.click(absent.querySelector('[data-action="load-more"]') as HTMLButtonElement);
    await waitFor(() => expect(within(absent).getByRole('alert').textContent).toContain('沒載到下一頁'));
    expect(within(absent).getByRole('alert').textContent).toContain('page gone');
  });

  it('a stamp on no page at all says so with no 載入更多', async () => {
    serve(() => ({ rows: ROWS, next: null }));
    render(<TasksTab id={FAR} query={q('seg=all')} />);
    const absent = await absentBlock();
    expect(absent.textContent).toContain('任務表裡沒有這個任務');
    expect(absent.querySelector('button')).toBeNull();
  });
});

describe('pm.css', () => {
  it('styles the task-table wrapper .pm-tw: bordered, rounded, its own horizontal scroll', () => {
    const css = readFileSync(resolve(__dirname, 'pm.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const rule = css.match(/\.pm-tw\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/border:\s*1px/);
    expect(rule).toMatch(/border-radius/);
    expect(rule).toMatch(/overflow(-x)?:\s*auto/);
    expect(rule).toMatch(/position:\s*relative/);
  });

  it('keeps the task table and the R matrix column headers on one line', () => {
    const css = readFileSync(resolve(__dirname, 'pm.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const nowrap = [...css.matchAll(/([^{}]+)\{([^}]*white-space:\s*nowrap[^}]*)\}/g)].map((m) => m[1]).join(',');
    expect(nowrap).toMatch(/\.pm-t thead th/);
    expect(nowrap).toMatch(/\.pm-mx thead th/);
  });

  it('hides the task pane behind the full-screen detail at 640 and below', () => {
    const css = readFileSync(resolve(__dirname, 'pm.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const narrow = css.slice(css.indexOf('@media (max-width: 640px)'));
    expect(narrow).toMatch(/\.pm-tasks\[data-detail\] \.pm-pane\s*\{[^}]*visibility:\s*hidden/);
  });

  // R17: at 305 wide the task table reads as cards and the detail covers the whole page.
  const narrowRule = (sel: string) => {
    const style = document.createElement('style');
    style.textContent = readFileSync(resolve(__dirname, 'pm.css'), 'utf8');
    document.head.append(style);
    const rules = [...(style.sheet as CSSStyleSheet).cssRules];
    style.remove();
    return rules.filter((r): r is CSSMediaRule => r instanceof CSSMediaRule && r.media.mediaText.includes('max-width: 640px'))
      .flatMap((m) => [...m.cssRules]).find((r): r is CSSStyleRule => r instanceof CSSStyleRule && r.selectorText === sel)?.style;
  };

  it('at 640 and below each task row is a wrapping flex card with no header row', () => {
    expect(narrowRule('.pm-t thead')?.display).toBe('none');
    expect(narrowRule('.pm-t tr')?.display).toBe('flex');
    expect(narrowRule('.pm-t tr')?.flexWrap).toBe('wrap');
    expect(narrowRule('.pm-t th[scope="row"]')?.flexBasis).toBe('100%');
  });

  it('at 640 and below the detail is fixed over the whole page', () => {
    const detail = narrowRule('.pm-detail');
    expect(detail?.position).toBe('fixed');
    expect(detail?.getPropertyValue('inset')).toBe('0px');
    expect(detail?.zIndex).toBe('40');
  });
});
