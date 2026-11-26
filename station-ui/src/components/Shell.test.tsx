import { fireEvent, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { PAGES } from '@/lib/model.js';
import { PAGE_KEYS, hrefOf, parseRoute } from '@/lib/route';
import { About, PrefsNav, Shell } from './Shell';

const OK = { loading: false, hasData: true, error: null, readAt: new Date(2026, 10, 12, 9, 5, 7).getTime() };
const WAIT = [
  { id: 'aaaaaaaa-1', root: 'r', project: 'fankeel', task: '等最久', route: null, question: 'q？', answerable: true, waitedMs: 1, waited: '等了 14 分', stage: null, step: null, steps: null, questions: [], stages: [], cur: -1, cost: null, account: null },
  { id: 'bbbbbbbb-2', root: 'r', project: null, task: null, route: null, question: null, answerable: false, waitedMs: 0, waited: '等了不到 1 分', stage: null, step: null, steps: null, questions: [], stages: [], cur: -1, cost: null, account: null },
];
const PROJ = [{ pkey: 'F:/ymlab/fankeel', label: 'fankeel' }, { pkey: 'F:/ymlab/trovara', label: 'trovara' }];
function draw(over: Partial<Parameters<typeof Shell>[0]> = {}) {
  const props = { waiting: WAIT, load: OK, projects: PROJ, project: null, onProject: vi.fn(), onWaiting: vi.fn(), onPalette: vi.fn(), ...over };
  render(<Shell {...props}><h1>現在</h1></Shell>);
  return props;
}
const header = () => document.querySelector('[data-block="shell-header"]') as HTMLElement;
const tabs = () => screen.getByRole('navigation', { name: '主導覽' });
const has = (el: Element | null, cls: string) => el !== null && el.classList.contains(cls);

describe('Shell V4 top bar', () => {
  it('is one full-width top bar: no side nav, no phone tab bar, no footer', () => {
    draw();
    expect(document.querySelector('[data-v2-ready="1"] [data-block="shell-header"]')).not.toBeNull();
    expect(document.querySelector('[data-block="side-nav"]')).toBeNull();
    expect(screen.queryByRole('navigation', { name: '分頁' })).toBeNull();
    expect(document.querySelector('[data-block="shell-footer"]')).toBeNull();
  });
  it('the four tabs are 現在, 工作, 檔案, 回顧, each a hash parseRoute reads back to its page', () => {
    draw({ waiting: [] });
    const a = [...tabs().querySelectorAll('a')];
    expect(a.map((x) => x.getAttribute('title'))).toEqual(['現在', '工作', '檔案', '回顧']);
    expect(a.map((x) => x.getAttribute('href'))).toEqual(['#/', '#/work', '#/files', '#/review']);
    expect(a.map((x) => parseRoute(x.getAttribute('href')!).page)).toEqual(['now', 'work', 'files', 'review']);
  });
  it('the current tab is marked and carries the 2px underline', () => {
    draw({ current: 'work' });
    const on = [...tabs().querySelectorAll('[aria-current="page"]')];
    expect(on.map((x) => x.getAttribute('title'))).toEqual(['工作']);
    expect(has(on[0], 'after:h-0.5')).toBe(true);
    expect(has(on[0], 'aria-[current=page]:after:opacity-100')).toBe(true);
  });
  it('the gear goes to 偏好 and is the one marked there', () => {
    draw({ current: 'prefs' });
    const gear = within(header()).getByRole('link', { name: '偏好' });
    expect(gear.getAttribute('href')).toBe('#/prefs');
    expect(gear.getAttribute('aria-current')).toBe('page');
    expect(tabs().querySelectorAll('[aria-current]')).toHaveLength(0);
  });
  it('a chosen project rides on every tab link, and the switch hands back the pkey, or null for all', () => {
    const p = draw({ project: 'F:/ymlab/fankeel' });
    expect(tabs().querySelector('a')!.getAttribute('href')).toBe('#/?project=F%3A%2Fymlab%2Ffankeel');
    const sel = header().querySelector('[data-action="switch-project"]') as HTMLSelectElement;
    expect([...sel.options].map((o) => o.textContent)).toEqual(['全部專案', 'fankeel', 'trovara']);
    fireEvent.change(sel, { target: { value: 'F:/ymlab/trovara' } });
    fireEvent.change(sel, { target: { value: '' } });
    expect(vi.mocked(p.onProject).mock.calls).toEqual([['F:/ymlab/trovara'], [null]]);
  });
  it('project names in the switch read in their own direction', () => {
    draw({ project: 'F:/ymlab/fankeel' });
    const sel = header().querySelector('[data-action="switch-project"]') as HTMLSelectElement;
    expect([sel, ...sel.options].map((o) => o.getAttribute('dir'))).toEqual(['auto', 'auto', 'auto', 'auto']);
  });
  it('a project the list does not have says so, and the switch keeps its pkey instead of claiming all projects', () => {
    draw({ project: 'F:/gone' });
    const sel = header().querySelector('[data-action="switch-project"]') as HTMLSelectElement;
    expect(sel.value).toBe('F:/gone');
    expect(sel.selectedOptions[0]?.textContent).toBe('找不到的專案');
    expect(header().querySelector('[data-block="project-switch"]')!.getAttribute('title')).toBe('切換專案：找不到的專案');
    expect(tabs().querySelector('a')!.getAttribute('href')).toBe('#/?project=F%3A%2Fgone');
  });
  it('the bell says N 個在等你 and hands its click to onWaiting; ⌘K opens the palette', () => {
    const p = draw();
    fireEvent.click(within(header()).getByRole('button', { name: '2 個在等你' }));
    expect(p.onWaiting).toHaveBeenCalled();
    fireEvent.click(header().querySelector('[data-action="open-palette"]')!);
    expect(p.onPalette).toHaveBeenCalled();
  });
  it('the project switch is a bordered chip as wide as its label, its chevron right beside the name', () => {
    draw({ project: 'F:/ymlab/fankeel' });
    const chip = header().querySelector('[data-block="project-switch"]');
    expect(has(chip, 'border') && has(chip, 'rounded-md') && has(chip, 'font-semibold')).toBe(true);
    const sel = chip!.querySelector('[data-action="switch-project"]');
    expect(has(sel, 'field-sizing-content') && has(sel, 'appearance-none')).toBe(true);
    const next = sel!.nextElementSibling;
    expect(next?.matches('svg.lucide-chevron-down[aria-hidden="true"]')).toBe(true);
  });
  it('the bell and ⌘K are bordered buttons like the gear, and the bell is warn-tinted only while someone waits', () => {
    draw();
    for (const sel of ['[data-action="open-gate"]', '[data-action="open-palette"]', '[data-action="nav-prefs"]']) expect(has(header().querySelector(sel), 'border'), sel).toBe(true);
    expect(has(header().querySelector('[data-action="open-gate"]'), 'border-sd-warn/50')).toBe(true);
    expect(has(header().querySelector('[data-action="open-gate"] svg'), 'text-sd-warn')).toBe(true);
  });
  it('with nobody waiting the bell keeps the plain border', () => {
    draw({ waiting: [] });
    const bell = header().querySelector('[data-action="open-gate"]');
    expect(has(bell, 'border') && !has(bell, 'border-sd-warn/50')).toBe(true);
  });
  it('under 640px only the four tabs and the gear stay, and 現在 carries the gate count', () => {
    draw();
    for (const sel of ['[data-block="project-switch"]', '[data-action="open-gate"]', '[data-action="open-palette"]']) {
      expect(has(header().querySelector(sel), 'hidden'), sel).toBe(true);
      expect(has(header().querySelector(sel), 'sm:inline-flex'), sel).toBe(true);
    }
    const chip = tabs().querySelector('[data-count="now-gates"]');
    expect(chip?.textContent).toBe('2');
    expect(has(chip, 'sm:hidden')).toBe(true);
  });
  it('a lost station says why, what to do and when it last read, inside the sticky header', () => {
    draw({ load: { ...OK, error: { why: '連不上 station serve', next: '確認 station serve 還在跑' } } });
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('連不上 station serve。確認 station serve 還在跑。最後讀到 09:05:07。');
    expect(has(header(), 'sticky')).toBe(true);
    expect(header().contains(alert)).toBe(true);
    expect(screen.getByRole('status').textContent).toBe('連線中斷');
  });
});

describe('Shell layout', () => {
  it('the bar is 56px, and every control in it is a 44px target with 8px between', () => {
    draw();
    const row = header().firstElementChild;
    expect(has(row, 'min-h-14') && has(row, 'gap-2') && has(tabs(), 'gap-2')).toBe(true);
    const all = [...tabs().querySelectorAll('a'), header().querySelector('[data-action="open-gate"]'), header().querySelector('[data-action="open-palette"]'), within(header()).getByRole('link', { name: '偏好' })];
    for (const t of all) expect(has(t, 'min-w-11') && (has(t, 'min-h-11') || has(t, 'self-stretch')), t!.outerHTML.slice(0, 80)).toBe(true);
  });
  it('from md up the page is one 100dvh frame and only the page column scrolls', () => {
    draw({ current: 'work' });
    const root = document.querySelector('[data-v2-ready="1"]');
    expect(has(root, 'md:h-dvh') && has(root, 'md:overflow-hidden')).toBe(true);
    const main = document.querySelector('main')!;
    expect(main.getAttribute('data-page')).toBe('work');
    expect(has(main.parentElement, 'md:overflow-y-auto') && has(main.parentElement, 'relative')).toBe(true);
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

describe('偏好 › 關於 holds the old footer facts', () => {
  const facts = () => [...document.querySelectorAll('[data-block="about-facts"] > *')].map((c) => c.textContent);
  const F = { version: '0.234.0', scanned: '2026-11-17 01:22', prices: '2026-11-04', registries: 32, sessions: 900, configDir: '.claude' };
  it('says each fact it is handed, the last read, the host and the language', () => {
    render(<About load={OK} host="127.0.0.1:28888" footer={F} />);
    expect(facts()).toEqual(['fankeel 0.234.0', '掃描於 2026-11-17 01:22', '價目表 2026-11-04', '每 3 秒重讀一次，最後一次 09:05:07', '32 個 registry', '900 sessions', 'config dir .claude', '主機 127.0.0.1:28888', '介面語言 繁中']);
    expect(document.querySelectorAll('[data-block="about"] svg[data-glyph="hex6"] path[data-seg]')).toHaveLength(6);
  });
  it('with no facts and no window.STATION each one is a dash rather than a made-up figure', () => {
    render(<About load={{ loading: true, hasData: false, error: null, readAt: null }} host="h" />);
    expect(facts().slice(0, 4)).toEqual(['fankeel —', '掃描於 —', '價目表 —', '每 3 秒重讀一次，最後一次 還沒讀到過']);
    expect(document.querySelectorAll('[data-block="about-facts"] [aria-label="沒有資料"]')).toHaveLength(6);
  });
  it('with no footer handed in it reads the facts off window.STATION', () => {
    const w = window as unknown as { STATION?: unknown };
    w.STATION = { fankeel: '0.235.0', generatedAt: new Date(2026, 10, 17, 1, 22).getTime(), pricesVerified: '2026-11-04', projects: [{}], sessions: [{}, {}], configDir: 'C:/Users/u/.claude' };
    try {
      render(<About load={OK} host="h" />);
      expect(facts().slice(0, 3)).toEqual(['fankeel 0.235.0', '掃描於 2026-11-17 01:22', '價目表 2026-11-04']);
      expect(facts()[6]).toBe('config dir .claude');
    } finally {
      delete w.STATION;
    }
  });
  it('the current prefs item is set apart on screen like the current tab, not only by aria-current', () => {
    render(<PrefsNav tab="about" theme="dark" onTheme={vi.fn()} />);
    const nav = screen.getByRole('navigation', { name: '偏好' });
    const [set, about] = [...nav.querySelectorAll('a')];
    expect(about.getAttribute('aria-current')).toBe('page');
    for (const c of ['text-muted-foreground', 'aria-[current=page]:text-foreground', 'after:h-0.5', 'aria-[current=page]:after:opacity-100']) expect([has(set, c), has(about, c)]).toEqual([true, true]);
  });
  it('the prefs strip switches 設定 and 關於 and says in words what the theme button switches to', () => {
    const onTheme = vi.fn();
    render(<PrefsNav tab="about" theme="dark" onTheme={onTheme} />);
    const nav = screen.getByRole('navigation', { name: '偏好' });
    expect([...nav.querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href'), a.getAttribute('aria-current')])).toEqual([['設定', '#/prefs', null], ['關於', '#/prefs/about', 'page']]);
    fireEvent.click(screen.getByRole('button', { name: '外觀：切到淺色' }));
    expect(onTheme).toHaveBeenCalled();
  });
});

describe('PAGES', () => {
  it('every palette page is hrefOf its key, and parseRoute reads that hash back to the same page', () => {
    expect(PAGES.map((p) => p.key)).toEqual([...PAGE_KEYS]);
    for (const p of PAGES) {
      expect(p.href, p.key).toBe(hrefOf(p.key));
      expect(parseRoute(p.href).page, p.key).toBe(p.key);
    }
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
