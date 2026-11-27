// covers: v3-home#gate-drawer
// covers: v3-home#cmdk-palette
// station-ui/src/v3/shell.test.tsx — v3 外框（design §3）：閘門抽屜、⌘K、外框、入口與第二個 build。
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetApi } from './api';
import { GateDrawer, waitedLabel } from './GateDrawer';
import { Palette } from './Palette';
import type { GateSummary, Row } from './types';

type Reply = { status?: number; body?: unknown; etag?: string };
// 依網址回覆的假 fetch；mock.calls 留著每次的 url 與 init。
function fakeFetch(route: (url: string) => Reply) {
  const f = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
    const r = route(String(input));
    const status = r.status ?? 200;
    const body = status === 304 || r.body === undefined ? null : JSON.stringify(r.body);
    return new Response(body, { status, headers: r.etag ? { ETag: r.etag } : {} });
  });
  vi.stubGlobal('fetch', f);
  return f;
}
const urls = (f: ReturnType<typeof fakeFetch>) => f.mock.calls.map((c) => String(c[0]));

const gateFixture = (id: string, task: string, askedAt: number): GateSummary => ({
  id,
  sid8: id.slice(0, 8),
  root: 'F:/ws',
  task,
  stage: 'design',
  next: 'plan',
  header: 'Design→Plan',
  question: '這份設計可以進 plan 嗎？',
  options: [
    { label: 'Go (Recommended)', description: '照設計走', recommended: true },
    { label: 'Stay', description: '再改一輪', recommended: false },
  ],
  plain: null,
  askedAt,
  basis: [],
  lastAnswer: null,
});
const rowFixture = (id: string, task: string): Row => ({
  id,
  sid8: id.slice(0, 8),
  root: 'F:/ws',
  project: 'fankeel',
  task,
  state: 'live',
  stage: 'build',
  route: ['survey', 'design', 'plan', 'build', 'verify', 'land'],
  usd: 1.5,
  waitedMs: null,
  endedAt: null,
  updatedAt: 1,
  flags: { stuck: false, clash: false, gate: false, ask: false },
  lastAnswer: null,
});

beforeEach(() => resetApi());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('GateDrawer', () => {
  it('says how long each gate has waited', () => {
    expect(waitedLabel(0, 30_000)).toBe('剛問');
    expect(waitedLabel(0, 5 * 60_000)).toBe('已等 5 分');
    expect(waitedLabel(0, 2 * 3_600_000)).toBe('已等 2 小時');
    expect(waitedLabel(0, 3 * 86_400_000)).toBe('已等 3 天');
  });

  it('lists the waiting gates, each a link to its gate page, and closing calls onClose', () => {
    const onClose = vi.fn();
    const now = Date.now();
    render(<GateDrawer open onClose={onClose} gates={[gateFixture('s1aaaaaaaa', '改 Station 首頁', now - 6 * 60_000), gateFixture('s2bbbbbbbb', '', now)]} />);
    const drawer = document.querySelector('[data-block="gate-drawer"]');
    expect(drawer).not.toBeNull();
    expect(screen.getByText('2 個在等你')).toBeTruthy();
    const links = [...document.querySelectorAll('[data-action="open-gate-page"]')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['#/gate/s1aaaaaaaa', '#/gate/s2bbbbbbbb']);
    expect(screen.getByText('已等 6 分')).toBeTruthy();
    expect(screen.getByText('未命名的任務')).toBeTruthy();
    fireEvent.keyDown(drawer as Element, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('says so when nothing waits', () => {
    render(<GateDrawer open onClose={() => {}} gates={[]} />);
    expect(screen.getByText('沒有關卡在等你。')).toBeTruthy();
  });
});

describe('Palette', () => {
  it('asks the server for tasks and files, and picking a task opens its page', async () => {
    const f = fakeFetch((url) =>
      url.startsWith('/station/v3/sessions')
        ? { body: { rows: [rowFixture('s1aaaaaaaa', 'pane 改版')], next: null, total: 1, counts: { all: 1, live: 1, stale: 0, down: 0 } } }
        : { body: { hits: [{ path: 'hooks/pane.ts', line: null, text: null }] } },
    );
    const onOpenChange = vi.fn();
    location.hash = '#/';
    render(<Palette open onOpenChange={onOpenChange} gates={[]} project="F:/ws/fankeel" />);
    fireEvent.change(screen.getByPlaceholderText('搜尋任務名、session id、專案或檔名'), { target: { value: 'pane' } });
    await waitFor(() => expect(screen.getByText('pane 改版')).toBeTruthy());
    expect(urls(f)).toContain('/station/v3/sessions?q=pane&limit=8');
    expect(urls(f)).toContain('/station/files/search?project=F%3A%2Fws%2Ffankeel&q=pane&kind=name');
    expect(screen.getByText('hooks/pane.ts')).toBeTruthy();
    fireEvent.click(screen.getByText('pane 改版'));
    expect(location.hash).toBe('#/task/s1aaaaaaaa');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('with no project it says files need one, and the pages are always there', async () => {
    fakeFetch(() => ({ body: { rows: [], next: null, total: 0, counts: { all: 0, live: 0, stale: 0, down: 0 } } }));
    render(<Palette open onOpenChange={() => {}} gates={[]} project={null} />);
    expect(screen.getByText('回顧・花費')).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText('搜尋任務名、session id、專案或檔名'), { target: { value: 'x' } });
    await waitFor(() => expect(screen.getByText('先在頂列選一個專案才搜得到檔案')).toBeTruthy());
  });
});
