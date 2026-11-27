// station-ui/src/components/Explore.test.tsx — 回顧 › 探索（review-final.html f3）：指標×拆開看、未收集、前一期、抽屜與逐站並排、存成報表。
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Explore, STORE } from './Explore';
import type { ReviewData, ReviewStage, ReviewTask } from '@/lib/review';

const H = 36e5, DAY = 864e5, D0 = new Date(2026, 10, 1).getTime();
const st = (stage: string, usd: number, impl = 0): ReviewStage => ({ stage, ms: H, usd, mainUsd: usd - impl, agentUsd: impl, types: impl ? { implementer: impl } : {} });
const task = (name: string, version: string, usd: number, day: number): ReviewTask => ({ task: name, project: 'fankeel', tier: 'bounded', route: ['plan', 'build', 'land'], version,
  started: D0 + day * DAY, ended: D0 + day * DAY + H, landed: true, usd, priced: true, ms: 2 * H, gateWaitMs: H, backs: 0, sessions: ['s-' + name], stages: [st('plan', usd / 2), st('build', usd / 2, usd / 4)] });
const DATA: ReviewData = { at: 0,
  tasks: [task('甲', '0.245.0', 10, 1), task('乙', '0.245.0', 30, 2), task('丙', '0.246.0', 8, 3), task('戊', '0.245.0', 4, -5)],
  versions: [{ version: '0.245.0', date: D0 }, { version: '0.246.0', date: D0 + 3 * DAY }],
  metrics: [{ key: 'usd', label: '$/任務', agg: 'median', unit: 'usd' }, { key: 'gateWaitMs', label: 'gate 等待', agg: 'median', unit: 'ms' }],
  missing: ['改檔數'],
};
const RANGE = { from: D0, to: D0 + 30 * DAY };
const rows = (c: HTMLElement) => [...c.querySelectorAll('[data-block="q-table"] tbody tr')].map((tr) => [...tr.children].map((td) => td.textContent));
beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe('Explore', () => {
  it('opens on the first metric by version: one row per version, its median and n, newest first; 未收集 cannot be picked', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    expect(rows(container)).toEqual([['0.246.0', '$8.00', '1'], ['0.245.0', '$20.00', '2']]);
    // 不是控制項：停用的 button 收不到焦點，a11y 量焦點框時每一顆都算沒有。
    const off = container.querySelector('[title^="session 紀錄"]');
    expect(off?.textContent).toContain('改檔數');
    expect(off?.matches('button, input, select, a[href], [tabindex]')).toBe(false);
  });
  it('gate 等待 cannot be split by 站 or agent 類型', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    fireEvent.click(container.querySelector('[data-action="set-metric"][data-v="gateWaitMs"]')!);
    const chip = (v: string) => (container.querySelector(`[aria-label="拆開看"] [data-v="${v}"]`) as HTMLButtonElement).disabled;
    expect([chip('stage'), chip('type'), chip('tier')]).toEqual([true, true, false]);
    expect(rows(container)[0]).toEqual(['0.246.0', '1.0 時', '1']);
  });
  it('前一期 adds the range before as a column', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    fireEvent.click(container.querySelector('[aria-label="比較"] [data-v="prev"]')!);
    expect(rows(container)).toEqual([['0.246.0', '$8.00', '—', '1'], ['0.245.0', '$20.00', '$4.00', '2']]);
  });
  it('a bar opens the tasks behind it, dearest first; ticking two lays them side by side by stage', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    fireEvent.click(container.querySelector('rect[data-g="0.245.0"]')!);
    const drill = container.querySelector('[data-block="q-drill"]')!;
    expect([...drill.querySelectorAll('li a')].map((a) => a.textContent)).toEqual(['乙', '甲']);
    for (const box of drill.querySelectorAll('input[type="checkbox"]')) fireEvent.click(box);
    const cmp = container.querySelector('[data-block="q-compare"] tbody')!;
    expect([...cmp.querySelectorAll('th')].map((th) => th.textContent)).toEqual(['plan', 'build', '合計']);
  });
  it('存成報表 keeps the query in localStorage, and a preset switches the split', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    fireEvent.change(container.querySelector('#q-name')!, { target: { value: '我的' } });
    fireEvent.click(container.querySelector('[data-action="save-report"]')!);
    expect(JSON.parse(localStorage.getItem(STORE)!)[0]).toMatchObject({ name: '我的', metric: 'usd', split: 'version' });
    fireEvent.click(screen.getByRole('button', { name: '哪種 agent 最貴' }));
    expect(rows(container)).toEqual([['implementer', '$2.50', '3']]);
  });
  it('saving under a preset name leaves one button of that name, now and after a reload', () => {
    const { container, unmount } = render(<Explore data={DATA} range={RANGE} />);
    const named = (n: string) => [...container.querySelectorAll('[data-action="load-report"]')].filter((b) => b.textContent === n).length;
    fireEvent.change(container.querySelector('#q-name')!, { target: { value: '版本對花費' } });
    fireEvent.click(container.querySelector('[data-action="save-report"]')!);
    expect(named('版本對花費')).toBe(1);
    unmount();
    const again = render(<Explore data={DATA} range={RANGE} />);
    expect([...again.container.querySelectorAll('[data-action="load-report"]')].filter((b) => b.textContent === '版本對花費')).toHaveLength(1);
  });
  it('changing the split drops the ticked tasks, so 逐站並排 goes away', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    fireEvent.click(container.querySelector('rect[data-g="0.245.0"]')!);
    for (const box of container.querySelectorAll('[data-block="q-drill"] input[type="checkbox"]')) fireEvent.click(box);
    expect(container.querySelector('[data-block="q-compare"]')).not.toBeNull();
    fireEvent.click(container.querySelector('[aria-label="拆開看"] [data-v="tier"]')!);
    expect(container.querySelector('[data-block="q-compare"]')).toBeNull();
  });
  it('every control is 44px at every width and 8px from the next', () => {
    // render 審查在 412 和 1280 都以 mobile:false 量（lib/probes/a11y.js），pointer-coarse: 從不中。
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    fireEvent.click(container.querySelector('rect[data-g="0.245.0"]')!);
    fireEvent.click(container.querySelector('[data-block="q-drill"] input[type="checkbox"]')!);
    fireEvent.click(container.querySelectorAll('[data-block="q-drill"] input[type="checkbox"]')[1]);
    const cls = (sel: string) => (container.querySelector(sel)?.getAttribute('class') ?? '').split(/\s+/);
    const tall = ['[data-action="set-metric"]', '[aria-label="拆開看"] button', '[data-action="load-report"]', '[data-action="set-project"]', '#q-name', '[data-action="open-drill"]', '[data-block="q-drill"] li', '[data-block="q-drill"] li a', '[data-action="set-tier"]'];
    for (const sel of tall) expect(cls(sel), sel).toContain('min-h-11');
    expect(cls('[data-action="open-drill"]')).toContain('min-w-11');
    for (const sel of ['[data-action="save-report"]', '[data-action="compare-clear"]']) expect(cls(sel), sel).toContain('h-11');
    for (const sel of ['[data-action="set-chart"]', '[data-action="close-drill"]', '[data-block="q-drill"] label:has(input[type="checkbox"])']) expect(cls(sel), sel).toContain('size-11');
    // 相鄰的鈕至少隔 8px：分段、指標清單、報表列、抽屜的任務列。
    for (const sel of ['[aria-label="拆開看"]', '[aria-label="圖的種類"]', '[aria-label="存好的報表"]', '[data-block="q-builder"] section:first-child > div', '[data-block="q-drill"] ol']) expect(cls(sel), sel).toContain('gap-2');
    // shadcn 的 Button 自己帶 pointer-coarse:（ui/button.tsx），上面已用 h-11、size-11 蓋過；手寫的控制項不該再靠它。
    expect([...container.querySelectorAll('[class*="pointer-coarse:min-h-11"], [class*="pointer-coarse:size-11"]')].filter((e) => e.getAttribute('data-slot') !== 'button')).toEqual([]);
    expect(cls('rect[data-coarse-hit]')).toContain('pointer-coarse:inline');
    fireEvent.click(container.querySelector('[data-action="set-chart"][data-v="line"]')!);
    expect(container.querySelectorAll('circle[data-g]').length).toBe(container.querySelectorAll('rect[data-coarse-hit]').length);
    fireEvent.click(container.querySelector('[aria-label="比較"] [data-v="ab"]')!);
    for (const sel of ['[data-action="set-a"]', '[data-action="set-b"]']) expect(cls(sel), sel).toContain('min-h-11');
  });
  it('a one-character 拆開看 chip such as 站 is 44px wide too', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    for (const b of container.querySelectorAll('[aria-label="拆開看"] button')) expect(b.getAttribute('class')!.split(/\s+/), b.textContent!).toContain('min-w-11');
  });
  it('every option chip carries px-3 and text-[13px] as separate class tokens', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    for (const b of container.querySelectorAll('[aria-label="拆開看"] button, [aria-label="任務"] button, [aria-label="比較"] button, [data-action="set-metric"], [data-action="load-report"]')) for (const t of ['px-3', 'text-[13px]']) expect([...b.classList], b.textContent!).toContain(t);
  });
  it('a hundred versions on a 900px chart label the x axis 40px or more apart, the first and the last drawn', () => {
    const many: ReviewData = { ...DATA, tasks: Array.from({ length: 100 }, (_, i) => task('t' + i, '0.' + (100 + i) + '.0', 5 + i, 1 + (i % 20))) };
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, x: 0, y: 0, width: 900, height: 300, right: 900, bottom: 300, toJSON() {} } as DOMRect);
    try {
      const { container } = render(<Explore data={many} range={RANGE} />);
      const keys = rows(container).map((r) => r[0]);
      const svg = container.querySelector('[data-block="q-chart"] svg[role="group"]')!;
      const px = 900 / Number(svg.getAttribute('viewBox')!.split(' ')[2]);
      const labels = [...svg.querySelectorAll('text[y="224"]')];
      const xs = labels.map((t) => Number(t.getAttribute('x')) * px);
      expect(labels.length).toBeGreaterThan(1);
      expect(labels.length).toBeLessThan(keys.length);
      expect(labels[0].textContent).toBe(keys[0]);
      expect(labels.at(-1)!.textContent).toBe(keys.at(-1));
      expect(Math.min(...xs.slice(1).map((x, i) => x - xs[i]))).toBeGreaterThanOrEqual(40);
    } finally { spy.mockRestore(); }
  });
  it('a hundred versions at 1280: no x label runs past either edge of the plot, the last one ends at the right edge', () => {
    const many: ReviewData = { ...DATA, tasks: Array.from({ length: 100 }, (_, i) => task('t' + i, '0.' + (100 + i) + '.0', 5 + i, 1 + (i % 20))) };
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, x: 0, y: 0, width: 936, height: 300, right: 936, bottom: 300, toJSON() {} } as DOMRect);
    try {
      const { container } = render(<Explore data={many} range={RANGE} />);
      const svg = container.querySelector('[data-block="q-chart"] svg[role="group"]')!;
      const W = Number(svg.getAttribute('viewBox')!.split(' ')[2]);
      const labels = [...svg.querySelectorAll('text[y="224"]')];
      // 12px 字：ASCII 一字約 7 個 viewBox 單位，跟 Plot 估 wide 的算法一樣。
      const span = (t: Element) => { const x = Number(t.getAttribute('x')), w = t.textContent!.length * 7, a = t.getAttribute('text-anchor');
        return a === 'end' ? [x - w, x] : a === 'start' ? [x, x + w] : [x - w / 2, x + w / 2]; };
      for (const t of labels) { const [l, r] = span(t); expect(l, t.textContent!).toBeGreaterThanOrEqual(0); expect(r, t.textContent!).toBeLessThanOrEqual(W); }
      expect(labels.at(-1)!.getAttribute('text-anchor')).toBe('end');
    } finally { spy.mockRestore(); }
  });
  it('a long first category starts at the left edge instead of running off it', () => {
    const tiers: ReviewData = { ...DATA, tasks: Array.from({ length: 40 }, (_, i) => ({ ...task('t' + i, '0.245.0', 50 - i, 1), tier: i ? 'c' + i : 'architectural-cross-cutting-refactor' })) };
    const { container } = render(<Explore data={tiers} range={RANGE} />);
    fireEvent.click(container.querySelector('[aria-label="拆開看"] [data-v="tier"]')!);
    const first = container.querySelector('[data-block="q-chart"] svg[role="group"] text[y="224"]')!;
    expect(first.textContent).toBe('architectural-cross-cutting-refactor');
    expect([first.getAttribute('text-anchor'), first.getAttribute('x')]).toEqual(['start', '0']);
  });
  it('at 412 the open drawer cannot widen the chart: a long task name truncates instead of sizing the shared grid column', () => {
    // jsdom 不排版：338px 是 412 減掉兩邊 padding 的圖寬；量不到真的寬，就鎖住撐寬的原因——單欄 grid 的 auto 欄取每個子項的 min-content，
    // 抽屜裡 truncate（nowrap）的任務名 min-content 是整行字寬，子項沒有 min-w-0 時欄就被撐到 600px 以上，w-full 的圖跟著變寬。
    const long = { ...task('TODO 全表盤點 + station 版面重新設計（從手機 /m 開始）之後再補的一長串說明文字', '0.245.0', 9, 4), tier: 'architectural-cross-cutting-refactor' };
    const spy = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, x: 0, y: 0, width: 338, height: 300, right: 338, bottom: 300, toJSON() {} } as DOMRect);
    try {
      const { container } = render(<Explore data={{ ...DATA, tasks: [...DATA.tasks, long] }} range={RANGE} />);
      fireEvent.click(container.querySelector('[data-action="set-metric"][data-v="gateWaitMs"]')!);
      fireEvent.click(container.querySelector('[aria-label="拆開看"] [data-v="tier"]')!);
      fireEvent.click(container.querySelector('rect[data-g="architectural-cross-cutting-refactor"]')!);
      const svg = container.querySelector('[data-block="q-chart"] svg[role="group"]')!;
      expect(svg.getBoundingClientRect().width).toBeLessThanOrEqual(338);
      expect(svg.getAttribute('width')).toBeNull();
      const grid = container.querySelector('[data-block="q-chart"]')!.parentElement!;
      expect(grid.querySelector(':scope > [data-block="q-drill"]')).not.toBeNull();
      for (const c of grid.children) expect([...c.classList], c.getAttribute('data-block')!).toContain('min-w-0');
    } finally { spy.mockRestore(); }
  });
  it('the grey 前一期 bar lets a tap through to the hit area under it', () => {
    const { container } = render(<Explore data={DATA} range={RANGE} />);
    fireEvent.click(container.querySelector('[aria-label="比較"] [data-v="prev"]')!);
    const grey = container.querySelectorAll('rect:has(> title)');
    expect(grey.length).toBe(1);
    expect(grey[0].getAttribute('pointer-events')).toBe('none');
  });
});
