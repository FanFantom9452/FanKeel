// station-ui/src/v3/pm/Detail.test.tsx — 任務右側詳情（design §3 R13、§4 R22）：gate 區與去批准、各站報告全文、需求線矩陣與「缺」、程式做了什麼、各站花費對中位數、舊任務頁連結。
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from '../api';
import type { ThreadPayload } from './api';
import { Detail } from './Detail';
import { rowOf, serve, threadOf } from './fixtures';

beforeEach(() => resetApi());
afterEach(() => vi.unstubAllGlobals());

const Q = 'Verify -> Audit | fankeel : 帶著 R3 的缺口進 audit 嗎？';
const posted = (f: ReturnType<typeof serve>) =>
  f.mock.calls.filter((c) => String(c[0]) === '/answer').map((c) => Object.fromEntries(new URLSearchParams(String((c[1] as RequestInit).body))));
function open(thread: ThreadPayload | Response, post: () => Response = () => new Response('ok')) {
  const f = serve((url) => (url === '/answer' ? post() : thread));
  render(<Detail id="T1" row={rowOf('T1')} onClose={() => {}} />);
  return f;
}

describe('Detail', () => {
  it("reads the row's session thread and draws the gate, the matrix, the commits and the spend", async () => {
    const f = open(threadOf());
    await waitFor(() => expect(screen.getByText(Q)).toBeTruthy());
    expect(String(f.mock.calls[0][0])).toBe('/station/v3/s/s-T1/thread');
    expect(document.querySelector('.sd-step[data-at="cur"]')?.textContent).toBe('verify');
    expect(document.querySelector('[data-block="gate-actions"] [data-action="approve"]')?.textContent).toBe('去批准');
    expect(screen.getByText('退回 build 補 R3')).toBeTruthy();
    expect(screen.getByText('推播走 lib/webpush.js，失敗時直接丟掉')).toBeTruthy();
    const r1 = document.querySelector('[data-req="R1"]') as HTMLElement;
    expect(r1.textContent).toContain('lib/');
    expect(r1.textContent).toContain('verify 1 行');
    const r3 = document.querySelector('[data-req="R3"]') as HTMLElement;
    expect([...r3.querySelectorAll('.pm-miss')].map((e) => e.textContent)).toEqual(['缺', '缺']);
    expect(r3.querySelector('td.num')?.textContent).toBe('8');
    expect(screen.getByText('為什麼：推播服務偶爾回 503，馬上重送多半成功')).toBeTruthy();
    expect(screen.getByText('為什麼：plan 任務沒寫')).toBeTruthy();
    expect(screen.getByText('另外 7 個 commit')).toBeTruthy();
    expect(document.querySelector('[data-block="detail-spend"] .pm-big')?.textContent).toBe('980K');
    const spend = [...document.querySelectorAll('[data-block="detail-spend"] tbody tr')].map((tr) => [...tr.children].map((c) => c.textContent));
    expect(spend).toEqual([['survey', '120K', '90K'], ['build', '640K', '700K']]);
    expect(document.querySelector('[data-block="detail-spend"] [data-stage="survey"]')?.hasAttribute('data-over')).toBe(true);
    expect(document.querySelector('[data-action="open-task-page"]')?.getAttribute('href')).toBe('#/task/s-T1?tab=files');
  });

  it("去批准 sends the recommended option once, with the row's session and root", async () => {
    const f = open(threadOf());
    const go = await screen.findByText('去批准');
    fireEvent.click(go);
    await waitFor(() => expect(screen.getByText('已送出「Go to Audit」')).toBeTruthy());
    fireEvent.click(go);
    expect(posted(f)).toEqual([{ nonce: '', id: 's-T1', root: 'F:/ws/fankeel', answers: JSON.stringify({ [Q]: 'Go to Audit (Recommended)' }) }]);
  });

  it('a new gate after an approval gets its own 去批准', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      let thread = threadOf();
      serve((url) => (url === '/answer' ? new Response('ok') : thread));
      render(<Detail id="T1" row={rowOf('T1')} onClose={() => {}} />);
      fireEvent.click(await screen.findByText('去批准'));
      await waitFor(() => expect(screen.getByText('已送出「Go to Audit」')).toBeTruthy());
      thread = threadOf({ gate: { question: 'Audit -> Land | fankeel : 落地嗎？', options: ['Land (Recommended)', '再等等'] } });
      await vi.advanceTimersByTimeAsync(15000);
      await waitFor(() => expect(screen.getByText('Audit -> Land | fankeel : 落地嗎？')).toBeTruthy());
      expect((screen.getByText('去批准') as HTMLButtonElement).disabled).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a refused answer says why and leaves 去批准 to press again', async () => {
    open(threadOf(), () => new Response('boom', { status: 500 }));
    fireEvent.click(await screen.findByText('去批准'));
    await waitFor(() => expect(screen.getByText('沒送出：station 回了 500：boom')).toBeTruthy());
    expect((screen.getByText('去批准') as HTMLButtonElement).disabled).toBe(false);
  });

  it.each([
    ['before-design', 'design 站之後才有需求線'],
    ['legacy', '舊格式，沒有需求線'],
  ] as const)('a %s thread says %s and has no approve', async (state, text) => {
    open(threadOf({ state, reqs: [], gate: null }));
    await waitFor(() => expect(screen.getByText(text)).toBeTruthy());
    expect(document.querySelector('[data-action="approve"]')).toBeNull();
  });

  it('a spec with no R ids gives one row marked 缺', async () => {
    open(threadOf({ state: 'no-ids', reqs: [] }));
    await waitFor(() => expect(screen.getByText('spec 沒有 R 編號')).toBeTruthy());
    expect(document.querySelector('[data-block="detail-thread"] .pm-miss')?.textContent).toBe('缺');
  });

  it('with no finished task to compare, each stage shows its tokens beside —', async () => {
    open(threadOf({ spend: { stages: [{ stage: 'survey', tokens: 120_000 }], median: null } }));
    await waitFor(() => expect(document.querySelector('[data-block="detail-spend"] tbody tr')?.textContent).toBe('survey120K—'));
    expect(screen.getByText('同類中位數')).toBeTruthy();
  });

  it('a median of 0, or a stage the median map lacks, shows — and is not flagged over', async () => {
    open(threadOf({ spend: { stages: [{ stage: 'survey', tokens: 120_000 }, { stage: 'build', tokens: 640_000 }], median: { survey: 0 } } }));
    await waitFor(() => expect(document.querySelectorAll('[data-block="detail-spend"] tbody tr')).toHaveLength(2));
    const rows = [...document.querySelectorAll('[data-block="detail-spend"] tbody tr')];
    expect(rows.map((tr) => tr.textContent)).toEqual(['survey120K—', 'build640K—']);
    expect(rows.map((tr) => tr.hasAttribute('data-over'))).toEqual([false, false]);
  });

  it('with the row not loaded yet, 去批准 waits and says why', async () => {
    serve(() => threadOf());
    render(<Detail id="s-T9" row={null} onClose={() => {}} />);
    expect(((await screen.findByText('去批准')) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText('這個任務還沒載到，載到才能批准')).toBeTruthy();
  });

  it('a stage report is read only when its details open, and its markdown is drawn', async () => {
    const f = open(threadOf());
    await waitFor(() => expect(screen.getByText('看這站的全文')).toBeTruthy());
    const url = '/station/v3/s/s-T1/report?stage=survey';
    expect(f.mock.calls.map((c) => String(c[0]))).not.toContain(url);
    f.mockImplementation(async (input: RequestInfo | URL) => new Response(JSON.stringify(String(input) === url ? { text: '# survey 全文', tooBig: false } : threadOf())));
    const d = screen.getByText('看這站的全文').closest('details') as HTMLDetailsElement;
    d.open = true;
    fireEvent(d, new Event('toggle'));
    await waitFor(() => expect(d.querySelector('.pm-md h4')?.textContent).toBe('survey 全文'));
    expect(d.querySelector('pre')).toBeNull();
    expect(f.mock.calls.map((c) => String(c[0]))).toContain(url);
  });

  it('before the row loads a stamp in the URL is not sent as a session id', async () => {
    const f = serve(() => threadOf());
    render(<Detail id="20261126T090000" row={null} onClose={() => {}} />);
    expect(document.querySelector('[data-block="detail-thread"][data-state="loading"]')).not.toBeNull();
    expect(f).not.toHaveBeenCalled();
  });

  it('a failed thread read says so in the thread block', async () => {
    open(new Response(JSON.stringify({ error: 'no such task' }), { status: 404 }));
    await waitFor(() => expect(document.querySelector('[data-block="detail-thread"][data-state="error"]')?.textContent).toContain('no such task'));
  });

  it("a 400 refusal shows the first line of the server's text", async () => {
    open(threadOf(), () => new Response('answers every question asked\nsecond line', { status: 400 }));
    fireEvent.click(await screen.findByText('去批准'));
    await waitFor(() => expect(screen.getByText('沒送出：station 回了 400：answers every question asked')).toBeTruthy());
  });

  it('a terminal-only gate says to answer it in the terminal, with no buttons', async () => {
    open(threadOf({ gate: { question: '', options: [] } }));
    await waitFor(() => expect(screen.getByText('這題在終端機問，回終端機答')).toBeTruthy());
    expect(document.querySelector('.pm-ask')).toBeNull();
    expect(document.querySelector('[data-block="gate-actions"] button')).toBeNull();
  });

  it('a gate with no (Recommended) option shows only the option buttons', async () => {
    const f = open(threadOf({ gate: { question: Q, options: ['Go to Audit', '退回 build 補 R3'] } }));
    await waitFor(() => expect(screen.getByText('Go to Audit')).toBeTruthy());
    expect(document.querySelector('[data-action="approve"]')).toBeNull();
    expect([...document.querySelectorAll('[data-action="answer-other"]')].map((b) => b.textContent)).toEqual(['Go to Audit', '退回 build 補 R3']);
    fireEvent.click(screen.getByText('Go to Audit'));
    await waitFor(() => expect(posted(f)).toHaveLength(1));
    expect(posted(f)[0].answers).toBe(JSON.stringify({ [Q]: 'Go to Audit' }));
  });

  it('a thread read that fails after a good one says the screen is stale and stops 去批准', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      let thread: ThreadPayload | Response = threadOf();
      serve(() => (thread instanceof Response ? thread.clone() : thread));
      render(<Detail id="T1" row={rowOf('T1')} onClose={() => {}} />);
      expect(((await screen.findByText('去批准')) as HTMLButtonElement).disabled).toBe(false);
      thread = new Response(JSON.stringify({ error: 'station down' }), { status: 503 });
      await vi.advanceTimersByTimeAsync(15000);
      await waitFor(() => expect(document.querySelector('.pm-stale')?.textContent).toContain('station down'));
      expect((screen.getByText('去批准') as HTMLButtonElement).disabled).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Detail empty values', () => {
  it("a row with no stage says — in the head line and the chain's label", async () => {
    serve(() => threadOf());
    render(<Detail id="T1" row={rowOf('T1', { stage: '' })} onClose={() => {}} />);
    await screen.findByText('推播走 lib/webpush.js，失敗時直接丟掉');
    expect(document.querySelector('[data-block="detail-head"] p.pm-dim')?.textContent).toBe('fankeel · plan 6/6 · —');
    expect(document.querySelector('.pm-chain')?.getAttribute('aria-label')).toBe('七站，現在在 —');
  });

  // lib/thread.js 在 no-ids 時放一列 id 為 '-' 的佔位：標題不寫它。
  it("a spec with no R ids heads the thread with 缺 1 and no '-' id", async () => {
    serve(() => threadOf({ state: 'no-ids', reqs: [{ id: '-', text: 'spec 沒有 R 編號', components: [], tasks: [], commits: [], evidence: [], gaps: ['task', 'commit', 'evidence'], more: { commits: 0, evidence: 0 } }] }));
    render(<Detail id="T1" row={rowOf('T1')} onClose={() => {}} />);
    await waitFor(() => expect(document.querySelector('#pm-t-h small')?.textContent).toBe('缺 1'));
  });
});

describe('Detail headings and chain', () => {
  it('with no gate, 前幾站說過什麼 is written once, not in the heading and the summary both', async () => {
    open(threadOf({ gate: null }));
    await screen.findByText('推播走 lib/webpush.js，失敗時直接丟掉');
    const sec = document.querySelector('[data-block="detail-gate"]') as HTMLElement;
    expect(sec.textContent?.split('前幾站說過什麼').length).toBe(2);
  });

  it('pm.css keeps the seven-stage chain on one line in the 440px detail, scrolling rather than clipping', () => {
    const css = readFileSync(resolve(__dirname, 'pm.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const chain = css.match(/\.pm-chain\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(chain).toMatch(/flex-wrap:\s*nowrap/);
    expect(chain).toMatch(/overflow-x:\s*auto/);
    // index.css .sd-step + .sd-step::before is the home rail's 24px joiner; seven of them overflow 440px.
    const joiner = css.match(/\.pm-chain \.sd-step \+ \.sd-step::before\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(Number(joiner.match(/inline-size:\s*(\d+)px/)?.[1] ?? 99)).toBeLessThanOrEqual(8);
  });
});
