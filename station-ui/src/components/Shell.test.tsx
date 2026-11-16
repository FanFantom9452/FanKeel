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
  { id: 'aaaaaaaa-1', root: 'r', project: 'fankeel', task: '等最久', route: null, question: 'q？', recommended: null, answerable: true, waitedMs: 1, waited: '等了 14 分', optionCount: 0, stage: null, step: null, steps: null },
  { id: 'bbbbbbbb-2', root: 'r', project: null, task: null, route: null, question: null, recommended: null, answerable: false, waitedMs: 0, waited: '等了不到 1 分', optionCount: 0, stage: null, step: null, steps: null },
];
const RUN = [{ id: 'dddddddd-4', project: null, task: '在跑', stage: 'build', step: 4, steps: 7, agents: 3, last: '2 分前', at: 1 }];

function draw(over: Partial<Parameters<typeof Shell>[0]> = {}) {
  const props = { waiting: WAIT, running: RUN, load: OK, theme: 'dark' as const, host: '127.0.0.1:28888', onTheme: vi.fn(), onPalette: vi.fn(), onOpenGate: vi.fn(), ...over };
  render(<Shell {...props}><h1>現在</h1></Shell>);
  return props;
}

describe('Shell', () => {
  it('draws the header and the side nav blocks under the ready marker', () => {
    const { container } = render(<Shell waiting={WAIT} running={RUN} load={OK} theme="dark" host="h" onTheme={() => {}} onPalette={() => {}} onOpenGate={() => {}}>x</Shell>);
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
  it('the bell names how many gates wait, and the side nav opens a waiting gate by id', () => {
    const p = draw();
    expect(screen.getByRole('link', { name: '等你：2 個關卡' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /等最久/ }));
    expect(p.onOpenGate).toHaveBeenCalledWith('aaaaaaaa-1');
    expect(screen.getByRole('link', { name: /在跑/ }).getAttribute('href')).toBe('#/s/dddddddd-4');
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
  it('the header row is 40px and grows to 44px under a coarse pointer, and the brand link fits the row rather than forcing 44px', () => {
    draw();
    const header = document.querySelector('[data-block="shell-header"]') as HTMLElement;
    const row = header.firstElementChild;
    expect(has(row, 'h-10')).toBe(true);
    expect(has(row, 'pointer-coarse:min-h-11')).toBe(true);
    const brand = header.querySelector('a[href="#/"]');
    expect(has(brand, 'self-stretch')).toBe(true);
    expect(has(brand, 'pointer-coarse:min-h-11')).toBe(true);
    expect(has(brand, 'min-h-11')).toBe(false);
  });
  it('from md up the page is one 100dvh frame and only main scrolls', () => {
    draw();
    const root = document.querySelector('[data-v2-ready="1"]');
    expect(has(root, 'md:h-dvh')).toBe(true);
    expect(has(root, 'md:overflow-hidden')).toBe(true);
    expect(has(document.querySelector('main'), 'md:overflow-y-auto')).toBe(true);
  });
  it('the phone tab bar is sticky at the bottom, not fixed, so main needs no bottom padding to clear it', () => {
    draw();
    const tabs = screen.getByRole('navigation', { name: '分頁' });
    expect(has(tabs, 'sticky')).toBe(true);
    expect(has(tabs, 'bottom-0')).toBe(true);
    expect(has(tabs, 'fixed')).toBe(false);
    expect(document.querySelector('.pb-24')).toBeNull();
  });
});

describe('Shell nav', () => {
  const side = () => document.querySelector('[data-block="side-nav"]') as HTMLElement;
  it('the side nav follows mockup.html: 現在, Sessions with 進行中 最近 全部清單, 花費 with 近 30 天 依專案, 文件, 週報', () => {
    draw({ waiting: [] });
    const rows = [...side().querySelectorAll('nav a')].filter((a) => !a.closest('details')).map((a) => a.textContent);
    expect(rows).toEqual(['現在', 'Sessions', '進行中', '最近', '全部清單', '花費', '近 30 天', '依專案', '文件', '週報']);
  });
  it('every link in the shell is a #/ hash that parseRoute reads back, none to the old /#/ pages or /v2', () => {
    draw();
    const hrefs = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href') ?? '');
    expect(hrefs.length).toBeGreaterThan(10);
    for (const h of hrefs) {
      expect(h.startsWith('#/')).toBe(true);
      expect(h === '#/' || parseRoute(h).page !== 'home').toBe(true);
    }
  });
  it('the 現在 row counts the waiting gates', () => {
    draw();
    expect(within(side()).getByRole('link', { name: /^現在/ }).textContent).toBe('現在2 等你');
  });
  it('current marks its own row; a row with sub rows marks the sub row and holds the section', () => {
    draw({ current: 'live' });
    const marked = side().querySelectorAll('[aria-current="page"]');
    expect([...marked].map((a) => a.textContent)).toEqual(['進行中']);
    const sessions = within(side()).getByRole('link', { name: 'Sessions' });
    expect(sessions.getAttribute('data-in-section')).toBe('1');
    expect(sessions.hasAttribute('aria-current')).toBe(false);
  });
  it('a session page holds the Sessions section and a project page the 花費 section, marking no row', () => {
    draw({ current: 'session' });
    expect(within(side()).getByRole('link', { name: 'Sessions' }).getAttribute('data-in-section')).toBe('1');
    expect(side().querySelectorAll('[aria-current="page"]')).toHaveLength(0);
    cleanup();
    draw({ current: 'project' });
    expect(within(side()).getByRole('link', { name: '花費' }).getAttribute('data-in-section')).toBe('1');
  });
  it('settings sits in the header and is marked when current', () => {
    draw({ current: 'settings' });
    const header = document.querySelector('[data-block="shell-header"]') as HTMLElement;
    expect(within(header).getByRole('link', { name: '設定' }).getAttribute('aria-current')).toBe('page');
  });
  it('with no current nothing is marked', () => {
    draw();
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
  });
  it('open sessions sit under Sessions with a 等你 or 在跑 chip, and the theme button names its action in words', () => {
    draw();
    const open = side().querySelector('details') as HTMLElement;
    expect(open.closest('li')?.parentElement?.closest('li')?.querySelector('a')?.textContent).toBe('Sessions');
    expect(within(open).getByRole('button', { name: '等你等最久' })).toBeTruthy();
    expect(within(open).getByRole('link', { name: '在跑在跑' })).toBeTruthy();
    const theme = screen.getByRole('button', { name: '外觀：切到淺色' });
    expect(theme.textContent).toBe('切到淺色');
  });
});

describe('PAGES', () => {
  it('lists the pages the nav and the palette open, each href the hash hrefOf writes for its key', () => {
    expect(PAGES.map((p) => p.key)).toEqual(['home', 'live', 'sessions', 'list', 'spend', 'projects', 'docs', 'weekly', 'settings']);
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
