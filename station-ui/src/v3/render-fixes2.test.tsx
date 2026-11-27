// station-ui/src/v3/render-fixes2.test.tsx — render 審查第二輪：右欄可捲、改的檔欄對齊、沒有題的 waiting 關卡不算也不攤開。CSS 只讀規則文字，版面由 render.js 的 shot 證明。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('./api', () => ({ usePoll: vi.fn(), getJson: vi.fn(), postForm: vi.fn(), postAnswer: vi.fn() }));
vi.mock('./Shell', () => ({ useGateDrawer: () => ({ open: vi.fn() }) }));
vi.mock('./task/GateAnswer', () => ({ GateAnswer: () => <div data-testid="answer" /> }));
import { HomeBody } from './home/Home';
import { askable } from './gates';
import { GATE_FX } from './task/fixtures';
import type { NowPayload } from './types';

afterEach(cleanup);
const here = import.meta.url;
const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, here)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const body = (css: string, sel: string) => { const r = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) => m[1].trim().split(/\s*,\s*/).includes(sel)); expect(r, sel).toBeTruthy(); return r![2]; };
const now = (waiting: NowPayload['waiting']): NowPayload => ({ at: 1, waiting, running: [], recent: [], counts: { all: 1, live: 0, stale: 1, down: 0 }, quota: [],
  spend: { today: 0, week: 0, total30: 0, days: [] }, landedToday: { n: 0, usdPer: null }, stopped: { n: 0, oldestId: null, oldestMs: null } });
const empty = { ...GATE_FX, question: '', options: [] };

describe('render round 2', () => {
  it('the home rail scrolls inside itself, so the stopped block\'s clear button stays reachable', () => {
    expect(body(read('./home/home.css'), '.hm-rail')).toMatch(/overflow-y: auto/);
  });
  it('files-tab rows centre their cells so the path and the numbers share a line', () => {
    expect(body(read('./task/tabs.css'), '.tc-files td')).toMatch(/vertical-align: middle/);
    expect(read('./task/Tabs.tsx')).toMatch(/className="tc-trail tc-files"/);
  });
  it('askable drops a waiting gate with no question and no options, and keeps one with either', () => {
    expect(askable([empty, GATE_FX, { ...empty, question: '問題' }, { ...empty, options: GATE_FX.options }])).toHaveLength(3);
    expect(askable([empty])).toEqual([]);
  });
  it('home shows the empty waiting state and no answer box when the only waiting gate has no question and no options', () => {
    render(<HomeBody now={now([empty])} error={null} onMore={() => {}} />);
    expect(screen.queryByTestId('answer')).toBeNull();
    expect(document.querySelector('[data-block="list-waiting"] .hm-count')!.textContent).toBe('0');
    expect(document.querySelector('[data-block="list-waiting"]')!.getAttribute('data-state')).toBe('empty');
  });
});
