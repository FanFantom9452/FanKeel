import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hrefOf, parseRoute } from '@/lib/route';
import type { PageKey } from '@/lib/route';
import { PAGES } from '@/lib/model.js';
import { describe, expect, it, vi } from 'vitest';
import { Shell } from './Shell';

const OK = { loading: false, hasData: true, error: null, readAt: new Date(2026, 10, 12, 9, 5, 7).getTime() };
const WAIT = [
  { id: 'aaaaaaaa-1', root: 'r', project: 'fankeel', task: '等最久', route: null, question: 'q？', answerable: true, waitedMs: 1, waited: '等了 14 分', stage: null, step: null, steps: null, questions: [], stages: [], cur: -1, cost: null, account: null },
  { id: 'bbbbbbbb-2', root: 'r', project: null, task: null, route: null, question: null, answerable: false, waitedMs: 0, waited: '等了不到 1 分', stage: null, step: null, steps: null, questions: [], stages: [], cur: -1, cost: null, account: null },
];
function draw(over: Partial<Parameters<typeof Shell>[0]> = {}) {
  const props = { waiting: WAIT, load: OK, theme: 'dark' as const, host: '127.0.0.1:28888', onTheme: vi.fn(), onPalette: vi.fn(), ...over };
  render(<Shell {...props}><h1>現在</h1></Shell>);
  return props;
}

describe('Shell', () => {
  it('draws the header and the side nav blocks under the ready marker', () => {
    const { container } = render(<Shell waiting={WAIT} load={OK} theme="dark" host="h" onTheme={() => {}} onPalette={() => {}}>x</Shell>);
    const root = container.querySelector('[data-v2-ready="1"]');
    expect(root?.querySelector('[data-block="shell-header"]')).not.toBeNull();
    expect(root?.querySelector('[data-block="side-nav"]')).not.toBeNull();
    expect(screen.getByRole('navigation', { name: '分頁' })).toBeTruthy();
  });
  it('the search button opens the palette, and the theme button says in words what it switches to', () => {
    const p = draw();
    fireEvent.click(document.querySelector('[data-action="open-palette"]') as HTMLElement);
    expect(p.onPalette).toHaveBeenCalled();
    const theme = screen.getByRole('button', { name: '外觀：切到淺色' });
    expect(theme.textContent).toContain('淺色');
    fireEvent.click(theme);
    expect(p.onTheme).toHaveBeenCalled();
  });
  it('the bell names how many gates wait and goes to 現在', () => {
    draw();
    const bell = screen.getByRole('link', { name: '等你：2 個關卡' });
    expect(bell.getAttribute('href')).toBe('#/');
  });
  it('the brand is the six-segment hexagon ring and Fankeel, not the lucide hexagon', () => {
    draw();
    const brand = document.querySelector('[data-block="shell-brand"]') as HTMLElement;
    expect(brand.getAttribute('href')).toBe('#/');
    expect(brand.getAttribute('title')).toBe('Fankeel：回到「現在」');
    expect(brand.querySelectorAll('svg[data-glyph="hex6"] path[data-seg]')).toHaveLength(6);
    expect(brand.querySelectorAll('svg[data-glyph="hex6"] path')).toHaveLength(8);
    expect(brand.textContent).toContain('Fankeel');
    expect(brand.textContent).toContain('Fankeel 首頁');
    expect(brand.textContent).not.toContain('測站');
    expect(document.querySelector('.lucide-hexagon')).toBeNull();
  });
  it('the language switch is not hidden at any width', () => {
    draw();
    const lang = document.querySelector('[data-block="language"]') as HTMLElement;
    expect(lang.textContent).toBe('繁中');
    expect(lang.className.split(/\s+/)).not.toContain('hidden');
  });
  it('a lost station says why, what to do, and when it last read', () => {
    draw({ load: { ...OK, error: { why: '連不上 station serve', next: '確認 station serve 還在跑' } } });
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('連不上 station serve');
    expect(alert.textContent).toContain('確認 station serve 還在跑');
    expect(alert.textContent).toContain('最後讀到 09:05:07');
  });
  it('a first read that fails says nothing about when it last read', () => {
    draw({ load: { loading: false, hasData: false, readAt: null, error: { why: '連不上 station serve', next: '確認 station serve 還在跑' } } });
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('確認 station serve 還在跑');
    expect(alert.textContent).not.toContain('最後讀到');
  });
  it('the alert strip sits in the sticky header, and the side nav follows the header in flow rather than at a fixed offset', () => {
    draw({ load: { ...OK, error: { why: '連不上 station serve', next: '確認 station serve 還在跑' } } });
    const header = document.querySelector('[data-block="shell-header"]') as HTMLElement;
    expect(header.className).toMatch(/(^|\s)sticky(\s|$)/);
    expect(header.contains(screen.getByRole('alert'))).toBe(true);
    const nav = document.querySelector('[data-block="side-nav"]') as HTMLElement;
    expect(nav.className).not.toMatch(/(^|\s)(md:)?(sticky|top-\S+)(\s|$)/);
  });
});

describe('Shell layout', () => {
  const has = (el: Element | null, cls: string) => el !== null && el.classList.contains(cls);
  it('the header row is 56px at every width, so every control in it can be a 44px target', () => {
    draw();
    const header = document.querySelector('[data-block="shell-header"]') as HTMLElement;
    const row = header.firstElementChild;
    expect(has(row, 'h-14')).toBe(true);
    expect(has(row, 'h-10')).toBe(false);
    expect(has(row, 'gap-2')).toBe(true);
    const brand = header.querySelector('a[href="#/"]');
    expect(has(brand, 'self-stretch')).toBe(true);
    expect(has(brand, 'min-w-11')).toBe(true);
    expect(has(header.querySelector('[data-action="open-palette"]'), 'h-11')).toBe(true);
    const tools = [header.querySelector('[data-action="theme"]'), within(header).getByRole('link', { name: '設定' }), within(header).getByRole('link', { name: /^等你/ })];
    for (const t of tools) {
      expect(has(t, 'min-h-11')).toBe(true);
      expect(has(t, 'min-w-11')).toBe(true);
    }
    expect(has(tools[0]!.parentElement, 'gap-2')).toBe(true);
    // Under 640px the bell gives way, so the row fits 320px: the phone 現在 tab carries the count.
    expect(has(tools[2], 'hidden')).toBe(true);
    expect(has(tools[2], 'sm:inline-flex')).toBe(true);
    expect(within(screen.getByRole('navigation', { name: '分頁' })).getByRole('link', { name: '現在：2 個關卡等你' })).toBeTruthy();
  });
  it('from md up the page is one 100dvh frame and only the main column scrolls, the footer at its end', () => {
    draw();
    const root = document.querySelector('[data-v2-ready="1"]');
    expect(has(root, 'md:h-dvh')).toBe(true);
    expect(has(root, 'md:overflow-hidden')).toBe(true);
    const col = document.querySelector('main')!.parentElement;
    expect(has(col, 'md:overflow-y-auto')).toBe(true);
    // Positioned, so an sr-only label inside it cannot stretch the document and add a second scrollbar.
    expect(has(col, 'relative')).toBe(true);
    expect(col!.lastElementChild!.getAttribute('data-block')).toBe('shell-footer');
  });
  it('the phone tab bar is sticky at the bottom, not fixed, so main needs no bottom padding to clear it', () => {
    draw();
    const tabs = screen.getByRole('navigation', { name: '分頁' });
    expect(has(tabs, 'sticky')).toBe(true);
    expect(has(tabs, 'bottom-0')).toBe(true);
    expect(has(tabs, 'fixed')).toBe(false);
    expect(document.querySelector('.pb-24')).toBeNull();
  });
  it('the phone tabs keep 8px between them and are 56px high', () => {
    draw();
    const tabs = screen.getByRole('navigation', { name: '分頁' });
    expect(has(tabs.querySelector('ul'), 'gap-2')).toBe(true);
    for (const t of tabs.querySelectorAll('a, button')) expect(has(t, 'min-h-14')).toBe(true);
  });
  it('every side nav row and open session is 44px with 8px between rows', () => {
    draw();
    const nav = document.querySelector('[data-block="side-nav"]') as HTMLElement;
    const rows = nav.querySelectorAll('a, button, summary');
    expect(rows.length).toBe(5);
    for (const r of rows) expect(has(r, 'min-h-11'), r.textContent ?? '').toBe(true);
    for (const ul of nav.querySelectorAll('ul')) expect(has(ul, 'gap-2'), ul.textContent ?? '').toBe(true);
  });
  it('the side nav scrolls inside itself, and the host row under it stays in view', () => {
    draw();
    const nav = document.querySelector('[data-block="side-nav"]') as HTMLElement;
    expect(has(nav, 'overflow-hidden')).toBe(true);
    const scroller = nav.querySelector('nav')!;
    expect(has(scroller, 'overflow-y-auto')).toBe(true);
    expect(has(scroller, 'min-h-0')).toBe(true);
    expect(has(scroller, 'flex-1')).toBe(true);
    const foot = nav.lastElementChild as HTMLElement;
    expect(foot.textContent).toBe('127.0.0.1:28888');
    expect(scroller.contains(foot)).toBe(false);
    expect(has(foot, 'shrink-0')).toBe(true);
  });
  // render.js --stress lengthens every text to 60 characters at a 20px root: the header row must give way, not spill.
  const ownText = (el: Element) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim() !== '');
  it('no box in the header row that holds text refuses to shrink', () => {
    draw();
    const row = document.querySelector('[data-block="shell-header"]')!.firstElementChild!;
    const stiff = [...row.querySelectorAll('*')].filter((e) => has(e, 'shrink-0') && e.textContent!.trim() !== '');
    expect(stiff.map((e) => e.tagName + ':' + e.textContent)).toEqual([]);
  });
  it('no text in the header row wraps onto a second line inside the 56px row', () => {
    draw();
    const row = document.querySelector('[data-block="shell-header"]')!.firstElementChild!;
    const loose = [...row.querySelectorAll('*')].filter((e) => ownText(e) && !e.closest('.sr-only') && !e.closest('.truncate, .whitespace-nowrap'));
    expect(loose.map((e) => e.tagName + ':' + e.textContent)).toEqual([]);
  });
  it('every text the shell cuts with an ellipsis sits under a title that reads it whole', () => {
    draw();
    const cut = [...document.querySelectorAll('[data-v2-ready] .truncate')].filter((e) => !e.closest('[title]'));
    expect(cut.map((e) => e.textContent)).toEqual([]);
  });
});

describe('Shell nav', () => {
  const side = () => document.querySelector('[data-block="side-nav"]') as HTMLElement;
  const KEYS: PageKey[] = ['now', 'session', 'gate', 'sessions', 'projects', 'spend', 'docs', 'settings'];
  it('the side nav is five rows: 現在, Sessions, 專案, 花費, 文件 — 週報 lives in 文件, 設定 in the header', () => {
    draw({ waiting: [] });
    expect([...side().querySelectorAll('nav a')].map((a) => a.textContent)).toEqual(['現在', 'Sessions', '專案', '花費', '文件']);
    expect([...side().querySelectorAll('nav a')].map((a) => a.getAttribute('href'))).toEqual(['#/', '#/sessions', '#/projects', '#/spend', '#/docs']);
    expect(side().querySelector('details')).toBeNull();
  });
  it('the phone tab bar is the same five pages, 現在 carrying the gate count', () => {
    draw();
    const tabs = screen.getByRole('navigation', { name: '分頁' });
    expect([...tabs.querySelectorAll('a')].map((a) => a.textContent)).toEqual(['現在2', 'Sessions', '專案', '花費', '文件']);
    expect(tabs.querySelector('ul')!.classList.contains('grid-cols-5')).toBe(true);
  });
  it('the phone 現在 tab keeps its label and counts the gates in a wait chip after it', () => {
    draw();
    const now = within(screen.getByRole('navigation', { name: '分頁' })).getByRole('link', { name: '現在：2 個關卡等你' });
    expect(now.textContent).not.toContain('等你');
    const chip = now.querySelector('[data-count="now-gates"]');
    expect(chip?.textContent).toBe('2');
    expect(chip?.getAttribute('data-tone')).toBe('wait');
    expect(chip?.previousSibling?.textContent).toBe('現在');
    expect(chip?.classList.contains('bg-primary')).toBe(true);
    expect(chip?.classList.contains('tabular-nums')).toBe(true);
  });
  it('with no gate waiting the phone 現在 tab is plain 現在, no chip and no count label', () => {
    draw({ waiting: [] });
    const now = within(screen.getByRole('navigation', { name: '分頁' })).getByRole('link', { name: '現在' });
    expect(now.querySelector('[data-count]')).toBeNull();
    expect(now.hasAttribute('aria-label')).toBe(false);
  });
  it('every link in the shell is a #/ hash that parseRoute reads to one of the eight pages', () => {
    draw();
    const hrefs = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href') ?? '');
    expect(hrefs.length).toBeGreaterThan(8);
    for (const h of hrefs) {
      expect(h.startsWith('#/')).toBe(true);
      expect(KEYS).toContain(parseRoute(h).page);
    }
  });
  it('the 現在 row counts the waiting gates', () => {
    draw();
    expect(within(side()).getByRole('link', { name: /^現在/ }).textContent).toBe('現在2 等你');
  });
  it('current marks its own row in the side nav and in the tab bar', () => {
    draw({ current: 'projects' });
    expect([...side().querySelectorAll('[aria-current="page"]')].map((a) => a.textContent)).toEqual(['專案']);
    const tabs = screen.getByRole('navigation', { name: '分頁' });
    expect([...tabs.querySelectorAll('[aria-current="page"]')].map((a) => a.textContent)).toEqual(['專案']);
  });
  it('a session or gate page holds the Sessions section, marking no row', () => {
    for (const current of ['session', 'gate'] as const) {
      draw({ current });
      expect(within(side()).getByRole('link', { name: 'Sessions' }).getAttribute('data-in-section')).toBe('1');
      expect(side().querySelectorAll('[aria-current="page"]')).toHaveLength(0);
      cleanup();
    }
  });
  it('settings sits in the header and is marked when current', () => {
    draw({ current: 'settings' });
    const header = document.querySelector('[data-block="shell-header"]') as HTMLElement;
    expect(within(header).getByRole('link', { name: '設定' }).getAttribute('aria-current')).toBe('page');
  });
  it('with no current nothing is marked, and the theme button names its action in words', () => {
    draw();
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
    expect(screen.getByRole('button', { name: '外觀：切到淺色' }).textContent).toBe('切到淺色');
  });
});

describe('Shell footer', () => {
  const foot = () => document.querySelector('[data-block="shell-footer"]') as HTMLElement;
  const F = { version: '0.234.0', scanned: '2026-11-17 01:22', prices: '2026-11-04', registries: 32, sessions: 900, configDir: '.claude' };
  it('says the mockup.html footer line from the facts it is handed and the last read', () => {
    draw({ footer: F });
    expect([...foot().children].map((c) => c.textContent)).toEqual([
      'fankeel 0.234.0', '掃描於 2026-11-17 01:22', '價目表 2026-11-04', '每 3 秒重讀一次，最後一次 09:05:07', '32 個 registry', '900 sessions', 'config dir .claude']);
  });
  it('with no facts handed in, each one is a dash rather than a made-up figure', () => {
    draw();
    expect([...foot().children].map((c) => c.textContent)).toEqual([
      'fankeel —', '掃描於 —', '價目表 —', '每 3 秒重讀一次，最後一次 09:05:07', '— 個 registry', '— sessions', 'config dir —']);
    expect(foot().querySelectorAll('[aria-label="沒有資料"]')).toHaveLength(6);
  });
  it('with no footer prop it reads the facts off window.STATION, and a footer prop still wins', () => {
    const w = window as unknown as { STATION?: unknown };
    w.STATION = { fankeel: '0.235.0', generatedAt: new Date(2026, 10, 17, 1, 22).getTime(), pricesVerified: '2026-11-04', projects: [{}], sessions: [{}, {}], configDir: 'C:/Users/u/.claude' };
    try {
      draw();
      expect([...foot().children].map((c) => c.textContent)).toEqual([
        'fankeel 0.235.0', '掃描於 2026-11-17 01:22', '價目表 2026-11-04', '每 3 秒重讀一次，最後一次 09:05:07', '1 個 registry', '2 sessions', 'config dir .claude']);
      cleanup();
      draw({ footer: F });
      expect(foot().textContent).toContain('fankeel 0.234.0');
    } finally {
      delete w.STATION;
    }
  });
  it('before the first read the last read says so', () => {
    draw({ load: { loading: true, hasData: false, error: null, readAt: null } });
    expect(foot().textContent).toContain('最後一次 還沒讀到過');
  });
});

describe('PAGES', () => {
  it('the palette pages are the five nav pages and 設定, each href the hash hrefOf writes for its key', () => {
    expect(PAGES.map((p) => p.key)).toEqual(['now', 'sessions', 'projects', 'spend', 'docs', 'settings']);
    expect(PAGES.map((p) => p.label)).toEqual(['現在', 'Sessions', '專案', '花費', '文件', '設定']);
    for (const p of PAGES) expect(p.href).toBe(hrefOf(p.key as PageKey));
  });
});

describe('index.css', () => {
  // Vite rewrites a literal new URL('…', import.meta.url) into an http://localhost asset URL; through a variable it stays file:.
  const here = import.meta.url;
  const CSS = readFileSync(fileURLToPath(new URL('../index.css', here)), 'utf8');
  const block = (sel: string) => CSS.match(new RegExp('(?:^|\\n)' + sel.replace('.', '\\.') + '\\s*\\{([^}]*)\\}'))?.[1] ?? '';
  it('defines each mockup token once in light and once in dark', () => {
    for (const sel of [':root', '.dark']) {
      for (const t of ['--sd-ok', '--sd-warn', '--sd-muted-ink', '--m-warn']) {
        expect(block(sel).match(new RegExp('(^|[\\s;])' + t + ':', 'g')), sel + ' ' + t).toHaveLength(1);
      }
    }
  });
  it('the shared scroll box positions itself, so an sr-only label inside it cannot widen the page', () => {
    expect(CSS).toContain('.sd-scroll { position: relative; min-inline-size: 0; overflow-x: auto; }');
  });
});
