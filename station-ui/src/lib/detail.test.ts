// station-ui/src/lib/detail.test.ts — Detail 的讀法與四個分頁的列。
import { describe, expect, it } from 'vitest';
import { agentViews, blankDetail, clockText, costByStage, detailOf, detailUrl, dollars, modelLabel, money, talkOutline, timelineRows, took } from './detail';
import { usd } from './model.js';
import type { DayRow, Detail, DetailEvent } from './detail';

const T0 = new Date(2026, 10, 17, 0, 12).getTime();
const MIN = 60e3;
const Z = { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
const day = (stage: string | null, who: DayRow['who'], usd: number | null): DayRow => ({
  day: '2026-11-17', stage, model: 'claude-opus-5-5', who, type: null, tokens: Z, cost: null, usd, estimated: false,
});
const row = (id: string, over: Partial<Detail['rows'][number]>): Detail['rows'][number] => ({
  id, surface: 'agent', disp: null, turn: null, label: id, agentType: 'fankeel:fankeel-reader', alias: null, phase: null, parent: null,
  requests: 1, model: 'claude-sonnet-5-5', tokens: 0, peak: 0, durMs: 0, from: null, to: null, usd: 0, unpriced: [], estimated: [],
  cost: null, c: 0, k: 0, s: 0, ...over,
});
const EVENTS: DetailEvent[] = [
  { t: T0, kind: 'stage', turn: 1, verb: 'start', stage: 'survey', text: '' },
  { t: T0 + 2 * MIN, kind: 'out', disp: 0, turn: 2, surface: 'agent', text: 'survey stage agent', agentType: 'fankeel:fankeel-brain', alias: 'opus' },
  { t: T0 + 19 * MIN, kind: 'gate', turn: 3, askedAt: T0 + 19 * MIN - 169e3, qs: [{ q: 'Survey？', a: 'Go to Design', own: false, labels: ['Go to Design'] }] },
  { t: T0 + 22 * MIN, kind: 'stage', turn: 4, verb: 'stage', stage: 'design', text: '' },
  { t: T0 + 30 * MIN, kind: 'prompt', text: '繼續', cmd: null },
];
const full = (): Detail => ({
  ...blankDetail('s1'),
  route: ['survey', 'design', 'plan'],
  seq: [{ stage: 'survey', at: T0, source: 'cmd' }, { stage: 'design', at: T0 + 22 * MIN, source: 'cmd' }],
  points: [{ n: 1, t: T0, y: 1, model: null }, { n: 2, t: T0 + 73 * MIN, y: 2, model: null }],
  events: EVENTS,
  dispatches: [{ key: 'k0', turn: 2, surface: 'agent', text: 'survey stage agent', agentType: 'fankeel:fankeel-brain', alias: 'opus', out: T0 + 2 * MIN, back: T0 + 20 * MIN, ret: 900, launch: 0, run: null, agentId: 'a0', ids: ['a0'], phases: [] }],
  rows: [row('a0', { disp: 0, usd: 1.84, from: T0 + 2 * MIN, durMs: 18 * MIN })],
  days: [day('survey', 'main', 1.104), day('survey', 'agent', 1.836), day('design', 'main', 0.894), day('design', 'workflow', 0.376), day('plan', 'main', null)],
});

describe('detail script', () => {
  it('reads the two-line station/detail/<id>.js serializeDetail writes, for that id only', () => {
    const text = 'window.STATION_DETAIL = window.STATION_DETAIL || {};\nwindow.STATION_DETAIL["s 1"] = ' + JSON.stringify(blankDetail('s 1')) + ';\n';
    expect(detailUrl('s 1')).toBe('/station/detail/s%201.js');
    expect(detailOf(text, 's 1')?.sessionId).toBe('s 1');
    expect(detailOf(text, 's2')).toBeNull();
    expect(detailOf('window.STATION_DETAIL["s 1"] = {oops;', 's 1')).toBeNull();
  });
});

describe('formats', () => {
  it('durations, clocks, cents and model ids read the way the mockup writes them', () => {
    expect([took(9e3), took(169e3), took(19 * MIN), took(66 * MIN), took(-1), took(null)]).toEqual(['9 秒', '2 分 49 秒', '19 分', '1 小時 6 分', null, null]);
    expect(clockText(T0)).toBe('00:12');
    expect(clockText(null)).toBeNull();
    expect(dollars(421)).toBe('$4.21');
    expect(money).toBe(usd);
    expect(['claude-opus-5-5', 'claude-haiku-4-5-20251001', 'claude-sonnet-4-20250514', 'claude-haiku-5', 'gpt-x', null].map(modelLabel))
      .toEqual(['opus 5.5', 'haiku 4.5', 'sonnet 4', 'haiku 5', 'gpt-x', null]);
  });
});

describe('timelineRows', () => {
  it('a stage runs to the next stage or the last request, a dispatch to its return, a gate from its question', () => {
    const rows = timelineRows(full(), T0 + 80 * MIN);
    expect(rows.map((r) => r.kind)).toEqual(['start', 'agent', 'gate', 'start', 'prompt']);
    expect(rows[0]).toMatchObject({ time: '00:12', stage: 'survey', text: '開始 survey', took: '22 分', usd: '$2.94' });
    expect(rows[1]).toMatchObject({ stage: 'survey', text: '派出 survey stage agent · fankeel:fankeel-brain · opus', took: '18 分', usd: '$1.84' });
    expect(rows[2]).toMatchObject({ text: '關卡「Survey？」：你選了 Go to Design', took: '等了 2 分 49 秒', usd: null });
    expect(rows[3]).toMatchObject({ stage: 'design', took: '51 分', usd: '$1.27' });
    expect(rows[4]).toMatchObject({ stage: 'design', text: '你：繼續' });
  });
  it('a dispatch not back yet counts from now, and a stage entered twice is paid once', () => {
    const d = full();
    d.dispatches[0].back = null;
    d.events = [...EVENTS, { t: T0 + 40 * MIN, kind: 'stage', turn: 5, verb: 'stage', stage: 'survey', text: '' }];
    const rows = timelineRows(d, T0 + 6 * MIN);
    expect(rows[1].took).toBe('進行中 4 分');
    expect(rows[5].usd).toBeNull();
  });
  it('a stage costs the same cents here as on the cost tab, rounded once per stage', () => {
    const d = { ...full(), days: [day('survey', 'main', 0.004), day('survey', 'main', 0.004)] };
    expect(timelineRows(d, T0)[0].usd).toBe(dollars(costByStage(d).stages[0].total));
    expect(timelineRows(d, T0)[0].usd).toBe('$0.01');
  });
  it('a gate answered before it was asked shows no wait, not "等了 null"', () => {
    const d = { ...full(), events: [{ ...EVENTS[2], askedAt: T0 + 20 * MIN } as DetailEvent] };
    expect(timelineRows(d, T0)[0].took).toBeNull();
  });
});

describe('costByStage', () => {
  it('each stage is rounded to the cent once and every total is the sum of those rows, in route order', () => {
    const c = costByStage({ ...full(), compacts: [{ n: 3, t: T0, pre: 1, post: 0, trigger: 'auto' }] });
    expect(c.stages.map((g) => [g.stage, g.main, g.agent, g.total])).toEqual([['survey', 110, 184, 294], ['design', 89, 38, 127]]);
    expect([c.priced, c.main, c.agent, c.total, c.compacts]).toEqual([true, 199, 222, 421, 1]);
  });
  it('nothing priced is not $0.00, and an old cache missing its arrays still reads', () => {
    expect(costByStage({ ...blankDetail('x'), days: [day('plan', 'main', null)], unpriced: ['claude-new-9'] })).toMatchObject({ priced: false, stages: [], unpriced: ['claude-new-9'] });
    const old = { ...blankDetail('x'), days: undefined, events: undefined, rows: undefined } as unknown as Detail;
    expect(costByStage(old).priced).toBe(false);
    expect(timelineRows(old, T0)).toEqual([]);
    expect(agentViews(old, T0)).toEqual([]);
  });
});

describe('agentViews', () => {
  it('running agents first, then the newest; a running one counts from now; its stage is where its first request fell', () => {
    const d: Detail = {
      ...full(),
      rows: [
        row('a2', { from: T0 + 40 * MIN, durMs: 3 * MIN, usd: 0.13 }),
        row('a1', { from: T0 + 60 * MIN, label: 'mockup shell and session', model: 'claude-opus-5-5', usd: 0.25 }),
        row('a3', { from: T0 + 10 * MIN, durMs: 18 * MIN, unpriced: ['claude-new-9'] }),
      ],
      states: { a1: 'running', a2: 'done' },
    };
    const a = agentViews(d, T0 + 64 * MIN);
    expect(a.map((x) => [x.id, x.state, x.took, x.usd, x.stage])).toEqual([
      ['a1', 'running', '4 分', '$0.25', 'design'],
      ['a2', 'done', '3 分', '$0.13', 'design'],
      ['a3', 'done', '18 分', null, 'survey'],
    ]);
    expect(a[0].model).toBe('opus 5.5');
  });
});

describe('talkOutline', () => {
  it('prompts are yours, a stage is a divider, each gate question is one item with its answer', () => {
    expect(talkOutline(full()).map((t) => [t.kind, t.text])).toEqual([
      ['sep', 'survey'], ['gate', 'Survey？ → Go to Design'], ['sep', 'design'], ['you', '繼續'],
    ]);
  });
});
