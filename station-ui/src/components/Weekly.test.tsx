// station-ui/src/components/Weekly.test.tsx — F8 週報頁：清單、iframe、複製指令、題目與回覆（mockup-F8.html）。
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useLayoutEffect, useRef } from 'react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseRoute } from '@/lib/route';
import { WeeklyCopy, WeeklyPane, WeeklyQuestions, dayAfter, parseQuestions, rangeText, spanDays, stamp, useWeekly, weeklyHref, weeklyUntil } from './Weekly';

// vitest blanks every .css import, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Weekly.css'), 'utf8');

const REPORTS = [
  { until: '2026-10-30', since: '2026-10-24', done: 13, ongoing: 0, projects: ['Trovara', 'ils-bench', 'SBIR文書'], html: true },
  { until: '2026-10-27', since: '2026-10-17', done: 15, ongoing: 2, projects: ['fankeel'], html: true },
  { until: '2026-10-20', since: '2026-10-14', done: 1, ongoing: 0, projects: [], html: false },
];
// 題目標記照 lib/weekly-render.js:442 抄。
const Q = (id: string, repo: string, text: string, reply: string) =>
  `<div class="q" role="listitem" data-q="${id}"><span class="q-who"><span class="proj-chip"><b>${repo}</b></span></span><div class="q-body"><p class="q-text">${text}</p>
<div class="q-reply"><span class="k">回覆</span>${reply ? `<p class="ans">${reply}</p><p class="ans-meta">已存 <span class="mono">10/31 09:12</span></p>` : '<p class="ans none">尚未回覆</p>'}</div></div></div>`;
const QHTML = `<html><body><section class="qs" data-block="questions" aria-labelledby="h-questions">
<div class="panel q-list" role="list">
${Q('q1', 'Trovara', '先補哪一環？', '先做維修卡')}
${Q('q2', 'ils-bench', '規則要停掉嗎？', '')}
</div>
</section></body></html>`;

const res = (status: number, text: string) =>
  ({ ok: status >= 200 && status < 300, status, text: async () => text, json: async () => JSON.parse(text) }) as unknown as Response;
type Call = { url: string; init?: RequestInit };
function stubFetch(over: Record<string, () => Response> = {}) {
  const calls: Call[] = [];
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (over[url]) return over[url]();
    if (url === '/station/weekly') return res(200, JSON.stringify({ reports: REPORTS }));
    if (url === '/station/weekly/2026-10-30.html') return res(200, QHTML);
    if (url === '/station/weekly/2026-10-27.html') return res(200, '<html><body><p>這份沒有題目</p></body></html>');
    if (url.endsWith('/reply')) {
      const body = new URLSearchParams(String(init?.body));
      return res(200, JSON.stringify({ ok: true, id: body.get('id'), repliedAt: body.get('reply') ? '2026-11-17T01:02:00.000Z' : null }));
    }
    return res(404, 'not found');
  }));
  return calls;
}
// Docs.tsx:194 的接法：路由 → weeklyUntil → useWeekly → WeeklyPane。
function Page({ hash }: { hash: string }) {
  const w = useWeekly(weeklyUntil(parseRoute(hash)));
  return <WeeklyPane w={w} nonce="n0nce" />;
}
function draw(hash = '#/docs?tab=weekly') {
  return render(<Page hash={hash} />);
}
// 每次 commit 後、effect 之前記下整頁文字：act 會一併跑完 effect，只看最後的 DOM 看不到中間那一次 render。
function drawSeen(hash: string) {
  const seen: string[] = [];
  function Probe({ h }: { h: string }) {
    const box = useRef<HTMLDivElement>(null);
    useLayoutEffect(() => { seen.push(box.current!.textContent ?? ''); });
    return <div ref={box}><Page hash={h} /></div>;
  }
  const r = render(<Probe h={hash} />);
  return { ...r, seen, go: (h: string) => r.rerender(<Probe h={h} />) };
}
const rows = (c: HTMLElement) => [...c.querySelectorAll('[data-block="weekly-list"] .sd-wk-row')];
const frame = (c: HTMLElement) => c.querySelector('iframe[data-wk-frame]') as HTMLIFrameElement | null;

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, 'clipboard');
});

describe('Weekly helpers', () => {
  it('ranges, day counts and the next start are calendar days', () => {
    expect(rangeText('2026-10-24', '2026-10-30')).toBe('2026-10-24 至 10-30');
    expect(rangeText('2025-12-29', '2026-01-02')).toBe('2025-12-29 至 2026-01-02');
    expect(spanDays('2026-10-24', '2026-10-30')).toBe(7);
    expect(dayAfter('2026-10-30')).toBe('2026-10-31');
  });
  it('reads the questions and their saved replies out of the report HTML', () => {
    expect(parseQuestions(QHTML)).toEqual([
      { id: 'q1', repo: 'Trovara', text: '先補哪一環？', reply: '先做維修卡', at: '10/31 09:12' },
      { id: 'q2', repo: 'ils-bench', text: '規則要停掉嗎？', reply: '', at: '' },
    ]);
    expect(parseQuestions('<p>沒有</p>')).toEqual([]);
  });
  it('weeklyHref is the docs page on its weekly tab; weeklyUntil reads ?until= first, then a date in the parts', () => {
    expect(weeklyHref()).toBe('#/docs?tab=weekly');
    expect(weeklyHref('2026-10-30')).toBe('#/docs?tab=weekly&until=2026-10-30');
    expect(weeklyUntil(parseRoute('#/docs?tab=weekly&until=2026-10-27'))).toBe('2026-10-27');
    expect(weeklyUntil({ page: 'review', tab: 'weekly', legacy: 'docs', parts: ['2026-10-20'], query: new URLSearchParams('tab=weekly') })).toBe('2026-10-20');
    expect(weeklyUntil(parseRoute('#/docs?tab=weekly&until=nope'))).toBeNull();
    expect(weeklyUntil(parseRoute('#/docs?tab=weekly'))).toBeNull();
  });
});

describe('Weekly page', () => {
  it('#/weekly opens the newest report in the iframe and marks it in the list', async () => {
    stubFetch();
    const { container } = draw();
    await waitFor(() => expect(frame(container)).not.toBeNull());
    expect(frame(container)!.getAttribute('src')).toBe('/station/weekly/2026-10-30.html');
    expect(frame(container)!.title).toBe('週報內容：2026-10-24 至 10-30');
    expect(rows(container)).toHaveLength(2);
    expect(rows(container)[0].getAttribute('aria-current')).toBe('page');
    expect(rows(container)[0].getAttribute('href')).toBe(weeklyHref('2026-10-30'));
    expect(rows(container)[0].textContent).toContain('最新');
    await waitFor(() => expect(rows(container)[0].textContent).toContain('1 題待回覆'));
    expect(container.querySelector('[data-block="weekly-list"]')!.textContent).toContain('共 2 份');
    expect(container.querySelector('#wk-range')!.textContent).toContain('預設區間從 2026-10-31 起（最新一份迄於 10-30）');
  });
  it('#/weekly/<until> opens that report, with 上一份 and 下一份 by end date', async () => {
    stubFetch();
    const { container } = draw('#/docs?tab=weekly&until=2026-10-27');
    await waitFor(() => expect(frame(container)).not.toBeNull());
    expect(frame(container)!.getAttribute('src')).toBe('/station/weekly/2026-10-27.html');
    expect(rows(container)[1].getAttribute('aria-current')).toBe('page');
    expect(rows(container)[0].getAttribute('aria-current')).toBeNull();
    const older = screen.getByRole('button', { name: '上一份' }) as HTMLButtonElement;
    expect(older.disabled).toBe(true);
    expect(older.title).toBe('這已是最早的一份');
    expect(screen.getByRole('link', { name: '下一份' }).getAttribute('href')).toBe(weeklyHref('2026-10-30'));
    expect(screen.getByRole('link', { name: '開新分頁' }).getAttribute('href')).toBe('/station/weekly/2026-10-27.html');
    expect(container.querySelector('[data-block="weekly-doc"]')!.textContent).toContain('完成 15');
  });
  it('#/weekly with an older report links 上一份 to it and disables 下一份', async () => {
    stubFetch();
    const { container } = draw();
    await waitFor(() => expect(frame(container)).not.toBeNull());
    expect(screen.getByRole('link', { name: '上一份' }).getAttribute('href')).toBe(weeklyHref('2026-10-27'));
    expect((screen.getByRole('button', { name: '下一份' }) as HTMLButtonElement).disabled).toBe(true);
  });
  it('a report whose questions are all answered says 問題已回覆; one with no questions says nothing', async () => {
    stubFetch({ '/station/weekly/2026-10-30.html': () => res(200, '<html><body><section data-block="questions">' + Q('q1', 'Trovara', '先補哪一環？', '先做維修卡') + '</section></body></html>') });
    const a = draw();
    await waitFor(() => expect(rows(a.container)[0].textContent).toContain('問題已回覆'));
    expect(rows(a.container)[0].textContent).not.toContain('待回覆');
    a.unmount();
    const b = draw('#/docs?tab=weekly&until=2026-10-27');
    await waitFor(() => expect(frame(b.container)).not.toBeNull());
    await act(async () => {});
    expect(b.container.querySelector('[data-block="weekly-list"]')!.textContent).not.toContain('問題已回覆');
  });
  it('moving to another report never shows the previous report’s open questions against it', async () => {
    stubFetch();
    const v = drawSeen('#/docs?tab=weekly&until=2026-10-30');
    await waitFor(() => expect(rows(v.container)[0].textContent).toContain('1 題待回覆'));
    const from = v.seen.length;
    act(() => v.go('#/docs?tab=weekly&until=2026-10-27'));
    await waitFor(() => expect(frame(v.container)!.getAttribute('src')).toBe('/station/weekly/2026-10-27.html'));
    await act(async () => {});
    expect(v.seen.slice(from).filter((t) => t.includes('待回覆'))).toEqual([]);
  });
  it('moving off a report that failed to load never flashes that failure on the next one', async () => {
    stubFetch({ '/station/weekly/2026-10-30.html': () => res(404, 'gone') });
    const v = drawSeen('#/docs?tab=weekly&until=2026-10-30');
    await waitFor(() => expect(v.container.querySelector('[data-block="weekly-doc"][data-state="error"]')).not.toBeNull());
    const from = v.seen.length;
    act(() => v.go('#/docs?tab=weekly&until=2026-10-27'));
    await waitFor(() => expect(frame(v.container)).not.toBeNull());
    expect(v.seen.slice(from).filter((t) => t.includes('讀不到'))).toEqual([]);
  });
  it('the copy note clears after 1.8 s', async () => {
    vi.useFakeTimers();
    try {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true });
      const { container } = render(<WeeklyCopy latest={null} read={false} />);
      const said = () => container.querySelector('.sd-wk-said')!.textContent;
      await act(async () => { fireEvent.click(container.querySelector('[data-action="copy-weekly"]')!); });
      expect(said()).toBe('已複製，貼到 session 執行');
      act(() => { vi.advanceTimersByTime(1799); });
      expect(said()).toBe('已複製，貼到 session 執行');
      act(() => { vi.advanceTimersByTime(1); });
      expect(said()).toBe('');
      expect(container.querySelector('[data-action="copy-weekly"]')!.textContent).toBe('複製指令');
    } finally {
      vi.useRealTimers();
    }
  });
  it('an empty archive says how to write the first report in the doc and the list', async () => {
    stubFetch({ '/station/weekly': () => res(200, JSON.stringify({ reports: [] })) });
    const { container } = draw();
    await waitFor(() => expect(container.querySelector('[data-block="weekly-doc"][data-state="empty"]')).not.toBeNull());
    expect(container.querySelector('[data-block="weekly-list"] [data-state="empty"]')!.textContent).toContain('還沒有週報');
    expect(container.querySelector('#wk-range')!.textContent).toContain('還沒有上一份，預設區間是上週五到今天。');
    expect(frame(container)).toBeNull();
  });
  it('an archive that cannot be read says so and reads it again on 重新讀取週報歸檔', async () => {
    let n = 0;
    const calls = stubFetch({ '/station/weekly': () => (++n === 1 ? res(500, 'boom') : res(200, JSON.stringify({ reports: REPORTS }))) });
    const { container } = draw();
    await waitFor(() => expect(container.querySelector('[data-block="weekly-list"] [data-state="error"]')).not.toBeNull());
    expect(container.querySelector('[data-block="weekly-list"]')!.textContent).toContain('讀不到週報歸檔');
    fireEvent.click(screen.getByRole('button', { name: '重新讀取週報歸檔' }));
    await waitFor(() => expect(rows(container)).toHaveLength(2));
    expect(calls.filter((c) => c.url === '/station/weekly')).toHaveLength(2);
  });
  it('a report the server does not have says which file is missing and offers to read again', async () => {
    const calls = stubFetch({ '/station/weekly/2026-10-30.html': () => res(404, 'no weekly report ends on 2026-10-30') });
    const { container } = draw('#/docs?tab=weekly&until=2026-10-30');
    await waitFor(() => expect(container.querySelector('[data-block="weekly-doc"][data-state="error"]')).not.toBeNull());
    const doc = container.querySelector('[data-block="weekly-doc"]')!;
    expect(doc.textContent).toContain('讀不到 2026-10-30 這份週報');
    expect(doc.textContent).toContain('2026-10-30.html（404）');
    fireEvent.click(screen.getByRole('button', { name: '重新讀取這份週報' }));
    await waitFor(() => expect(calls.filter((c) => c.url === '/station/weekly/2026-10-30.html')).toHaveLength(2));
  });
  it('複製指令 copies /fankeel-weekly, and selects it where there is no clipboard', async () => {
    stubFetch();
    const { container, unmount } = draw();
    fireEvent.click(container.querySelector('[data-action="copy-weekly"]')!);
    await waitFor(() => expect(container.querySelector('.sd-wk-said')!.textContent).toBe('已選取，按 Ctrl+C 複製'));
    expect(window.getSelection()!.toString()).toBe('/fankeel-weekly');
    unmount();
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const again = draw();
    fireEvent.click(again.container.querySelector('[data-action="copy-weekly"]')!);
    await waitFor(() => expect(again.container.querySelector('.sd-wk-said')!.textContent).toBe('已複製，貼到 session 執行'));
    expect(writeText).toHaveBeenCalledWith('/fankeel-weekly');
    expect(again.container.querySelector('[data-action="copy-weekly"]')!.textContent).toBe('已複製');
  });
});

describe('Weekly controls', () => {
  it('every button and button-like link is 44px under a coarse pointer and rings on keyboard focus', async () => {
    stubFetch();
    const { container } = draw('#/docs?tab=weekly&until=2026-10-27');
    await waitFor(() => expect(frame(container)).not.toBeNull());
    const ctrls = [...container.querySelectorAll('[data-block="weekly-pane"] button, [data-block="weekly-doc"] a')];
    expect(ctrls.length).toBeGreaterThanOrEqual(4);
    for (const el of ctrls) {
      expect(el.className).toContain('pointer-coarse:h-11');
      expect(el.className).toContain('focus-visible:ring-[3px]');
    }
  });
  it('the hand-rolled list rows and the list scroller get a focus ring, and rows 44px under a coarse pointer', () => {
    expect(css).toMatch(/\.sd-wk-row:focus-visible[^{]*\{[^}]*outline: 2px solid var\(--ring\)/);
    expect(css).toMatch(/\.sd-wk-scroll:focus-visible[^{]*\{[^}]*outline: 2px solid var\(--ring\)/);
    const coarse = (css.split('@media (pointer: coarse)')[1] ?? '').split('\n')[0];
    expect(coarse).toMatch(/\.sd-wk-row \{[^}]*min-block-size: 44px/);
  });
});

describe('Weekly questions', () => {
  const area = (c: HTMLElement, id: string) => c.querySelector('#wk-' + id) as HTMLTextAreaElement;
  const st = (c: HTMLElement, id: string) => c.querySelector('#wk-' + id + '-st')!.textContent;
  const send = (c: HTMLElement) => c.querySelector('[data-block="weekly-questions"] [data-action="reply"]') as HTMLButtonElement;
  const posts = (calls: { url: string; init?: RequestInit }[]) =>
    calls.filter((c) => c.url === '/station/weekly/2026-10-30/reply').map((c) => Object.fromEntries(new URLSearchParams(String(c.init?.body))));
  async function ready(hash = '#/docs?tab=weekly') {
    const out = draw(hash);
    await waitFor(() => expect(out.container.querySelectorAll('[data-block="weekly-questions"] textarea')).toHaveLength(2));
    return out.container;
  }

  it('draws each question with its saved reply, the count and a disabled save', async () => {
    stubFetch();
    const c = await ready();
    expect(area(c, 'q1').value).toBe('先做維修卡');
    expect(area(c, 'q2').value).toBe('');
    expect(c.querySelector('[data-wk-qn]')!.textContent).toBe('2 題 · 1 已回覆');
    expect(st(c, 'q1')).toBe('已存 10/31 09:12');
    expect(st(c, 'q2')).toBe('尚未回覆');
    expect(send(c).disabled).toBe(true);
    expect(send(c).textContent).toBe('沒有要儲存的修改');
  });
  it('one 儲存 sends the changed reply with the nonce, says it saved and reloads the report', async () => {
    const calls = stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q2'), { target: { value: '  先停掉  ' } });
    expect(st(c, 'q2')).toBe('有未儲存的修改');
    expect(send(c).textContent).toBe('儲存 1 則回覆');
    const before = frame(c);
    fireEvent.click(send(c));
    await waitFor(() => expect(st(c, 'q2')).toMatch(/^已存 \d+\/\d+ \d\d:\d\d · 旁邊的週報已更新$/));
    const sent = calls.find((x) => x.url === '/station/weekly/2026-10-30/reply')!;
    expect(sent.init?.method).toBe('POST');
    expect(posts(calls)).toEqual([{ nonce: 'n0nce', id: 'q2', reply: '先停掉' }]);
    expect(area(c, 'q2').value).toBe('先停掉');
    expect(c.querySelector('[data-wk-qn]')!.textContent).toBe('2 題 · 2 已回覆');
    expect(send(c).textContent).toBe('沒有要儲存的修改');
    expect(frame(c)).not.toBe(before);
    expect(rows(c)[0].textContent).toContain('問題已回覆');
  });
  it('two changed replies go out under one button, in order', async () => {
    const calls = stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q1'), { target: { value: '改成先做構型識別' } });
    fireEvent.change(area(c, 'q2'), { target: { value: '先停掉' } });
    expect(send(c).textContent).toBe('儲存 2 則回覆');
    fireEvent.click(send(c));
    await waitFor(() => expect(send(c).textContent).toBe('沒有要儲存的修改'));
    expect(posts(calls).map((p) => p.id)).toEqual(['q1', 'q2']);
  });
  it('Ctrl+Enter in a reply saves like the button', async () => {
    const calls = stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q2'), { target: { value: '先停掉' } });
    fireEvent.keyDown(area(c, 'q2'), { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
  });
  it('a refused save says why, keeps the text and leaves the button on', async () => {
    stubFetch({ '/station/weekly/2026-10-30/reply': () => res(403, 'bad nonce\n') });
    const c = await ready();
    fireEvent.change(area(c, 'q2'), { target: { value: '先停掉' } });
    const before = frame(c);
    fireEvent.click(send(c));
    await waitFor(() => expect(st(c, 'q2')).toBe('沒存成：bad nonce。文字還留在框裡，再按一次儲存。'));
    expect(area(c, 'q2').value).toBe('先停掉');
    expect(send(c).disabled).toBe(false);
    expect(send(c).textContent).toBe('儲存 1 則回覆');
    expect(frame(c)).toBe(before);
  });
  it('a reply over 2,000 characters is marked and cannot be saved', async () => {
    stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q2'), { target: { value: '字'.repeat(2001) } });
    expect(area(c, 'q2').getAttribute('aria-invalid')).toBe('true');
    expect(c.querySelector('#wk-q2-st .sd-wk-count')!.textContent).toBe('2,001 / 2,000 字');
    expect(send(c).disabled).toBe(true);
    expect(send(c).textContent).toBe('回覆超過 2,000 字，刪短才能儲存');
  });
  it('exactly 2,000 characters saves; 2,001 does not', async () => {
    const calls = stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q2'), { target: { value: '字'.repeat(2001) } });
    expect(send(c).disabled).toBe(true);
    fireEvent.change(area(c, 'q2'), { target: { value: '字'.repeat(2000) } });
    expect(area(c, 'q2').getAttribute('aria-invalid')).toBe('false');
    expect(c.querySelector('#wk-q2-st .sd-wk-count')!.getAttribute('data-over')).toBe('false');
    expect(send(c).textContent).toBe('儲存 1 則回覆');
    fireEvent.click(send(c));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].reply).toBe('字'.repeat(2000));
  });
  it('2,000 characters plus a trailing newline is within the limit, as the server trims first', async () => {
    const calls = stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q2'), { target: { value: '字'.repeat(2000) + '\n' } });
    expect(area(c, 'q2').getAttribute('aria-invalid')).toBe('false');
    expect(c.querySelector('#wk-q2-st .sd-wk-count')!.textContent).toBe('2,000 / 2,000 字');
    expect(send(c).textContent).toBe('儲存 1 則回覆');
    fireEvent.click(send(c));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].reply).toBe('字'.repeat(2000));
  });
  it('Ctrl+Enter posts nothing while a reply is over the limit or nothing changed', async () => {
    const calls = stubFetch();
    const c = await ready();
    fireEvent.keyDown(area(c, 'q2'), { key: 'Enter', ctrlKey: true });
    fireEvent.change(area(c, 'q2'), { target: { value: '字'.repeat(2001) } });
    fireEvent.keyDown(area(c, 'q2'), { key: 'Enter', ctrlKey: true });
    await act(async () => {});
    expect(posts(calls)).toEqual([]);
  });
  it('a whitespace-only draft on an unanswered question is not a change', async () => {
    const calls = stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q2'), { target: { value: '  \n ' } });
    expect(st(c, 'q2')).toBe('尚未回覆');
    expect(send(c).disabled).toBe(true);
    expect(send(c).textContent).toBe('沒有要儲存的修改');
    fireEvent.keyDown(area(c, 'q2'), { key: 'Enter', ctrlKey: true });
    await act(async () => {});
    expect(posts(calls)).toEqual([]);
  });
  it('when one of two saves is refused, it keeps its text and error and only the other reaches onSaved', async () => {
    let n = 0;
    const calls = stubFetch({
      '/station/weekly/2026-10-30/reply': () => (++n === 1
        ? res(413, 'too long\n')
        : res(200, JSON.stringify({ ok: true, id: 'q2', repliedAt: '2026-11-17T01:02:00.000Z' }))),
    });
    const onSaved = vi.fn();
    const doc = { st: 'ok' as const, questions: parseQuestions(QHTML) };
    const { container: c } = render(<WeeklyQuestions until="2026-10-30" doc={doc} nonce="n0nce" onSaved={onSaved} />);
    fireEvent.change(area(c, 'q1'), { target: { value: '改成先做構型識別' } });
    fireEvent.change(area(c, 'q2'), { target: { value: '先停掉' } });
    fireEvent.click(send(c));
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(posts(calls).map((p) => p.id)).toEqual(['q1', 'q2']);
    expect(onSaved.mock.calls[0][0]).toEqual([
      { id: 'q1', repo: 'Trovara', text: '先補哪一環？', reply: '先做維修卡', at: '10/31 09:12' },
      { id: 'q2', repo: 'ils-bench', text: '規則要停掉嗎？', reply: '先停掉', at: stamp('2026-11-17T01:02:00.000Z') },
    ]);
    expect(area(c, 'q1').value).toBe('改成先做構型識別');
    expect(st(c, 'q1')).toBe('沒存成：too long。文字還留在框裡，再按一次儲存。');
  });
  it('emptying a saved reply clears it', async () => {
    const calls = stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q1'), { target: { value: '' } });
    fireEvent.click(send(c));
    await waitFor(() => expect(st(c, 'q1')).toBe('已清除回覆'));
    expect(posts(calls)).toEqual([{ nonce: 'n0nce', id: 'q1', reply: '' }]);
    expect(c.querySelector('[data-wk-qn]')!.textContent).toBe('2 題 · 0 已回覆');
  });
  it('a report with no questions says how to get some', async () => {
    stubFetch();
    const { container } = draw('#/docs?tab=weekly&until=2026-10-27');
    await waitFor(() => expect(container.querySelector('[data-block="weekly-questions"] [data-state="empty"]')).not.toBeNull());
    expect(container.querySelector('[data-wk-qn]')!.textContent).toBe('0 題');
    expect(container.querySelector('[data-block="weekly-questions"]')!.textContent).toContain('這份週報沒有想請教的問題');
  });
  it('a save that lands after moving to another report leaves that report alone', async () => {
    let land: (r: Response) => void = () => {};
    stubFetch({ '/station/weekly/2026-10-30/reply': () => new Promise<Response>((ok) => { land = ok; }) as unknown as Response });
    const v = drawSeen('#/docs?tab=weekly&until=2026-10-30');
    await waitFor(() => expect(v.container.querySelectorAll('[data-block="weekly-questions"] textarea')).toHaveLength(2));
    fireEvent.change(area(v.container, 'q2'), { target: { value: '先停掉' } });
    fireEvent.click(send(v.container));
    act(() => v.go('#/docs?tab=weekly&until=2026-10-27'));
    const empty = () => v.container.querySelector('[data-block="weekly-questions"] [data-state="empty"]');
    await waitFor(() => expect(empty()).not.toBeNull());
    await act(async () => { land(res(200, JSON.stringify({ ok: true, id: 'q2', repliedAt: '2026-11-17T01:02:00.000Z' }))); });
    await act(async () => {});
    expect(empty()).not.toBeNull();
    expect(v.container.querySelector('[data-block="weekly-questions"] textarea')).toBeNull();
    expect(frame(v.container)!.getAttribute('src')).toBe('/station/weekly/2026-10-27.html');
  });
  it('the save button and each reply box ring on keyboard focus and are 44px under a coarse pointer', async () => {
    stubFetch();
    const c = await ready();
    expect(send(c).className).toContain('pointer-coarse:h-11');
    expect(send(c).className).toContain('focus-visible:ring-[3px]');
    for (const t of c.querySelectorAll('[data-block="weekly-questions"] textarea')) expect(t.className).toContain('focus-visible:ring-[3px]');
    expect(css).toMatch(/\.sd-wk-area \{[^}]*min-block-size: 4\.5rem/);
  });

  it('the report title keeps a 16rem basis so the action group wraps below it at 412', () => {
    expect(css).toMatch(/\.sd-wk-doc-title \{[^}]*flex: 1 1 16rem/);
    expect(css).toMatch(/\.sd-wk-doc-bar \{[^}]*flex-wrap: wrap/);
  });
});

function Latest({ want }: { want: string | null }) {
  const w = useWeekly(want);
  return <output data-testid="latest">{JSON.stringify(w.latest)}</output>;
}

describe('Weekly pane', () => {
  it('Weekly.tsx no longer exports the unmounted Weekly page; Docs hosts WeeklyPane', async () => {
    const m = await import('./Weekly');
    expect('Weekly' in m).toBe(false);
    expect(typeof m.WeeklyPane).toBe('function');
  });
  it('useWeekly counts the newest report’s open questions even while an older one is shown', async () => {
    const calls = stubFetch();
    render(<Latest want="2026-10-27" />);
    await waitFor(() => expect(screen.getByTestId('latest').textContent).toBe(JSON.stringify({ until: '2026-10-30', open: 1, total: 2 })));
    expect(calls.filter((c) => c.url === '/station/weekly/2026-10-30.html')).toHaveLength(1);
  });
  it('on the newest report it reads that report once, not twice', async () => {
    const calls = stubFetch();
    render(<Latest want={null} />);
    await waitFor(() => expect(screen.getByTestId('latest').textContent).toBe(JSON.stringify({ until: '2026-10-30', open: 1, total: 2 })));
    expect(calls.filter((c) => c.url === '/station/weekly/2026-10-30.html')).toHaveLength(1);
  });
  it('the pane holds list, questions and report cells in that order, and the copy command sits under the list', async () => {
    stubFetch();
    const { container } = draw();
    await waitFor(() => expect(frame(container)).not.toBeNull());
    const pane = container.querySelector('[data-block="weekly-pane"]')!;
    expect([...pane.children].map((c) => c.getAttribute('data-sub-id'))).toEqual(['list', 'questions', 'report']);
    expect(pane.querySelector('[data-sub-id="list"] [data-block="weekly-list"] [data-action="copy-weekly"]')).not.toBeNull();
    expect(pane.querySelector('[data-sub-id="report"] [data-block="weekly-doc"]')).not.toBeNull();
  });
  it('three columns from 1024px; the report frame and the list scroller size to the viewport', () => {
    expect(css).toMatch(/@media \(min-width: 1024px\) \{ \.sd-wk-pane \{ grid-template-columns: minmax\(0, 17rem\) minmax\(0, 22rem\) minmax\(0, 1fr\);/);
    expect(css).toMatch(/\.sd-wk-frame \{[^}]*block-size: max\(20rem, calc\(100dvh - 30rem\)\)/);
    expect(css).not.toMatch(/\.sd-wk-rail|\.sd-wk-head/);
  });
});
