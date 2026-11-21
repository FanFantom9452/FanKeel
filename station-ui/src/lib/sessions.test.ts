// station-ui/src/lib/sessions.test.ts — sessions.ts 留下的小函式；Sessions 頁拿掉後（todo station-ui-19）期間、篩選、分頁與比較表都不在了。
import { describe, expect, it } from 'vitest';
import * as sessions from './sessions';
import { NEED_WORD, costOf, lastOf, needOf, startOf, tok } from './sessions';
import type { Sess } from './sessions';

const NOW = new Date(2026, 10, 17, 12, 0, 0).getTime();
const DAY = 864e5;
const mk = (i: number, over: Partial<Sess> = {}): Sess => ({
  id: 'id' + i, task: '任務 ' + i, project: i % 2 ? 'Trovara' : 'fankeel', pkey: i % 2 ? 'r/Trovara' : 'r/fankeel',
  state: 'down', stage: 'land', route: ['survey', 'plan', 'land'], updated: NOW - i * DAY, usd: i, agentUsd: 0, hasDetail: true, ...over,
});

describe('sessions lib', () => {
  it('needOf reads stale before a gate, then gate, live, land and the rest', () => {
    expect([
      mk(0, { state: 'stale', gateAt: NOW }), mk(1, { state: 'live', gateAt: NOW }), mk(2, { state: 'live' }),
      mk(3), mk(4, { stage: 'plan' }),
    ].map(needOf)).toEqual(['stop', 'wait', 'run', 'land', 'done']);
    expect(NEED_WORD.done).toBe('已結束，沒走完');
  });
  it('lastOf is the later of updated and started; startOf and costOf read plainly', () => {
    expect(lastOf(mk(0, { started: NOW - DAY, updated: NOW }))).toBe(NOW);
    expect(lastOf(mk(0, { started: new Date(NOW).toISOString(), updated: null }))).toBe(NOW);
    expect([startOf(mk(0, { started: 'x' })), startOf(mk(0, { started: NOW }))]).toEqual([0, NOW]);
    expect(costOf(mk(3, { agentUsd: 1.5 }))).toBe(4.5);
  });
  it('tok shortens a token count to k and M', () => {
    expect([tok(900), tok(35_400), tok(1_234_567), tok(12_300_000)]).toEqual(['900', '35k', '1.2M', '12M']);
  });
  it('keeps only the names something outside its tests imports (todo station-ui-19)', () => {
    expect(Object.keys(sessions).sort()).toEqual(['NEED_WORD', 'ROUTE', 'costOf', 'lastOf', 'needOf', 'startOf', 'tok']);
  });
});
