// station-ui/src/v3/pm/shell.test.tsx — PM 外框（design §3 R11、R17、R18）：左側 tab、頂列、#/gate 與舊任務頁、沒做好的 tab、花費留在外框、讀不到。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import { V3App } from '../main';
import { clearPages, registerPage } from '../pages';
import { rowOf, serve } from './fixtures';

beforeEach(() => { resetApi(); clearPages(); });
afterEach(() => { vi.unstubAllGlobals(); location.hash = ''; });

describe('PmShell', () => {
  const page = { rows: [rowOf('T1'), rowOf('T2', { state: 'running', stage: 'build' })], next: 'c2' };
  const probe = () => registerPage('pm-tasks', ({ id }) => <p>任務表 {id ?? '沒選'}</p>);

  it('draws the top bar and the left tabs with 任務 selected, counts from the tasks page', async () => {
    serve(() => page);
    probe();
    location.hash = '#/';
    render(<V3App />);
    expect(document.querySelector('[data-block="shell-top"] input[type="search"]')).not.toBeNull();
    expect(document.querySelector('[data-block="shell-nav"] [data-action="pm-tasks"]')?.getAttribute('aria-current')).toBe('page');
    expect(screen.getByText('任務表 沒選')).toBeTruthy();
    await waitFor(() => expect(document.querySelector('[data-count="waiting"]')?.textContent).toBe('1+'));
    const labels = [...document.querySelectorAll('.pm-nav > .pm-nav-tab, .pm-end > .pm-nav-tab')].map((a) => a.textContent);
    expect(labels).toEqual(['專案', '任務2+', '需求', 'Commit', '證據', '花費', '設定', '側欄']);
  });

  it('before the first tasks read the pill claims no count and is busy, then the pill and 任務 agree', async () => {
    let answer: (r: Response) => void = () => {};
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((r) => { answer = r; })));
    probe();
    location.hash = '#/pm/tasks';
    render(<V3App />);
    const pill = document.querySelector('[data-action="pm-waiting"]') as HTMLElement;
    expect(pill.getAttribute('aria-busy')).toBe('true');
    expect(pill.querySelector('[data-count="waiting"]')).toBeNull();
    expect(pill.textContent).not.toMatch(/\d/);
    answer(new Response(JSON.stringify(page)));
    await waitFor(() => expect(document.querySelector('[data-count="waiting"]')?.textContent).toBe('1+'));
    expect(pill.hasAttribute('aria-busy')).toBe(false);
    expect(document.querySelector('[data-count="tasks"]')?.textContent).toBe('2+');
  });

  it('under 640px the search box takes the short placeholder, wider the full one', () => {
    const real = window.matchMedia;
    const narrow = (on: boolean) => ((query: string) => ({ matches: on && query === '(max-width: 640px)', media: query, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    try {
      serve(() => page);
      location.hash = '#/pm/tasks';
      window.matchMedia = narrow(true);
      const { unmount } = render(<V3App />);
      expect((document.querySelector('#pm-q') as HTMLInputElement).placeholder).toBe('搜尋或貼上任務編號');
      unmount();
      window.matchMedia = narrow(false);
      render(<V3App />);
      expect((document.querySelector('#pm-q') as HTMLInputElement).placeholder).toBe('搜尋任務、需求、commit、證據，或貼上任務編號');
    } finally { window.matchMedia = real; }
  });

  it('opens #/gate/<id> on that task, and #/task/<id>?tab= on the old task page', () => {
    serve(() => page);
    probe();
    registerPage('task', () => <p>舊任務頁</p>);
    location.hash = '#/gate/s-T1';
    const { unmount } = render(<V3App />);
    expect(screen.getByText('任務表 s-T1')).toBeTruthy();
    unmount();
    location.hash = '#/task/s-T1?tab=files';
    render(<V3App />);
    expect(screen.getByText('舊任務頁')).toBeTruthy();
    expect(document.querySelector('[data-block="shell-nav"]')).toBeNull();
  });

  it('a tab nobody registered says so inside the shell', () => {
    serve(() => page);
    location.hash = '#/pm/reqs';
    render(<V3App />);
    expect(screen.getByText('「需求」還沒做好。')).toBeTruthy();
    expect(document.querySelector('[data-action="pm-reqs"]')?.getAttribute('aria-current')).toBe('page');
  });

  it('/ focuses the search box; typing replaces ?q= in one history entry and keeps the open task', async () => {
    serve(() => page);
    registerPage('pm-tasks', ({ id, query }) => <p>任務表 {id} {query.get('q')}</p>);
    location.hash = '#/pm/tasks/s-T1';
    render(<V3App />);
    const box = document.querySelector('#pm-q') as HTMLInputElement;
    fireEvent.keyDown(window, { key: '/' });
    expect(document.activeElement).toBe(box);
    const depth = history.length;
    fireEvent.change(box, { target: { value: '推' } });
    fireEvent.change(box, { target: { value: '推播' } });
    expect(location.hash).toBe('#/pm/tasks/s-T1?q=%E6%8E%A8%E6%92%AD');
    expect(history.length).toBe(depth);
    await waitFor(() => expect(screen.getByText('任務表 s-T1 推播')).toBeTruthy());
  });

  it('更多 is current while a tab it holds is open, and closes when a route is chosen', async () => {
    serve(() => ({ rows: [rowOf('T1')], next: null }));
    location.hash = '#/pm/commits';
    render(<V3App />);
    const more = document.querySelector('.pm-nav-more') as HTMLDetailsElement;
    expect(more.querySelector('summary')?.getAttribute('aria-current')).toBe('page');
    await waitFor(() => expect(document.querySelector('[data-count="waiting"]')?.textContent).toBe('1'));
    more.open = true;
    location.hash = '#/pm/reqs';
    await waitFor(() => expect(more.open).toBe(false));
    expect(more.querySelector('summary')?.hasAttribute('aria-current')).toBe(false);
  });

  it('更多 closes when a link in it is chosen, even the tab already open', () => {
    serve(() => page);
    location.hash = '#/pm/commits';
    render(<V3App />);
    const more = document.querySelector('.pm-nav-more') as HTMLDetailsElement;
    more.open = true;
    fireEvent.click(more.querySelector('.pm-menu [data-action="pm-commits"]') as Element);
    expect(location.hash).toBe('#/pm/commits');
    expect(more.open).toBe(false);
  });

  it('the pending note is pinned to the top only inside the PM shell, the old shell keeps its full-width box', () => {
    serve(() => page);
    location.hash = '#/pm/reqs';
    const { unmount } = render(<V3App />);
    expect(document.querySelector('[data-block="page-pending"]')?.classList.contains('self-start')).toBe(true);
    unmount();
    location.hash = '#/list';
    render(<V3App />);
    expect(document.querySelector('[data-block="page-pending"]')?.classList.contains('self-start')).toBe(false);
  });

  it('shell.css uses no class the F tabs use for their own section and 再載 button (pm-tab, pm-more)', () => {
    const css = readFileSync(resolve(__dirname, 'shell.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css.match(/\.pm-(tab|more)(?![\w-])/g)).toBeNull();
  });

  it('the fold button keeps one name and says its state in aria-expanded', () => {
    serve(() => page);
    location.hash = '#/pm/tasks';
    render(<V3App />);
    const fold = screen.getByRole('button', { name: '側欄' });
    expect(fold.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(fold);
    expect(screen.getByRole('button', { name: '側欄' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('the folded icon-only rule applies only where the fold button shows (wider than 640)', () => {
    const style = document.createElement('style');
    style.textContent = readFileSync(resolve(__dirname, 'shell.css'), 'utf8');
    document.head.append(style);
    const rules = [...(style.sheet as CSSStyleSheet).cssRules];
    style.remove();
    const folded = (r: CSSRule) => r instanceof CSSStyleRule && r.selectorText.includes('[data-folded]');
    expect(rules.filter(folded)).toEqual([]);
    const wide = rules.filter((r): r is CSSMediaRule => r instanceof CSSMediaRule && r.media.mediaText.includes('min-width: 641px'));
    expect(wide.flatMap((m) => [...m.cssRules]).some((r) => folded(r) && (r as CSSStyleRule).selectorText.includes('.pm-nav-tab > :not(svg)'))).toBe(true);
  });

  it('under 640px the 任務 count sits on the tab as a badge, not below its label', () => {
    const style = document.createElement('style');
    style.textContent = readFileSync(resolve(__dirname, 'shell.css'), 'utf8');
    document.head.append(style);
    const rules = [...(style.sheet as CSSStyleSheet).cssRules];
    style.remove();
    const narrow = rules.filter((r): r is CSSMediaRule => r instanceof CSSMediaRule && r.media.mediaText.includes('max-width: 640px'));
    const badge = narrow.flatMap((m) => [...m.cssRules]).find((r) => r instanceof CSSStyleRule && r.selectorText.includes('.pm-nav-tab em')) as CSSStyleRule | undefined;
    expect(badge?.style.position).toBe('absolute');
  });

  it('under 640px the left tabs become a bottom tab bar: nav after main, tabs in a row, a top border', () => {
    const style = document.createElement('style');
    style.textContent = readFileSync(resolve(__dirname, 'shell.css'), 'utf8');
    document.head.append(style);
    const rules = [...(style.sheet as CSSStyleSheet).cssRules];
    style.remove();
    const narrow = rules.filter((r): r is CSSMediaRule => r instanceof CSSMediaRule && r.media.mediaText.includes('max-width: 640px')).flatMap((m) => [...m.cssRules]);
    const rule = (sel: string) => narrow.find((r): r is CSSStyleRule => r instanceof CSSStyleRule && r.selectorText === sel)?.style;
    expect(rule('.pm-body')?.flexDirection).toBe('column-reverse');
    expect(rule('.pm-nav')?.flexDirection).toBe('row');
    expect(rule('.pm-nav')?.borderTop).toBe('1px solid var(--border)');
    expect(rule('.pm-nav')?.getPropertyValue('border-inline-end')).toBe('0px');
  });

  it('an open 更多 closes on Escape and on a press outside it, not on a press inside', () => {
    serve(() => page);
    location.hash = '#/pm/tasks';
    render(<V3App />);
    const more = document.querySelector('.pm-nav-more') as HTMLDetailsElement;
    more.open = true;
    fireEvent.pointerDown(more.querySelector('.pm-menu') as Element);
    expect(more.open).toBe(true);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(more.open).toBe(false);
    more.open = true;
    fireEvent.pointerDown(document.querySelector('[data-block="screen"]') as Element);
    expect(more.open).toBe(false);
  });

  it('a failed tasks read lights 連線中斷', async () => {
    serve(() => new Response(JSON.stringify({ error: 'builder threw' }), { status: 500 }));
    probe();
    location.hash = '#/pm/tasks';
    render(<V3App />);
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('連線中斷'));
    expect(screen.getByRole('alert').textContent).toContain('builder threw');
  });
  it('#/review/spend draws the 花費 tab inside the shell with its query', () => {
    serve(() => page);
    registerPage('pm-spend', ({ query }) => <p>花費 {query.get('days')}</p>);
    location.hash = '#/review/spend?days=30';
    render(<V3App />);
    expect(screen.getByText('花費 30')).toBeTruthy();
    expect(document.querySelector('[data-action="pm-spend"]')?.getAttribute('aria-current')).toBe('page');
  });
});
