// station-ui/src/lib/phoneWhy.test.ts — 停止與送訊息被拒時的那句話，叫人去的是四頁外殼裡真的有的頁與鈕（station-115）。
import { describe, expect, it } from 'vitest';
import { sayRefusal, stopWhy } from './phoneWhy';

const STOP: [number, string][] = [
  [409, 'no such session on this page'], [409, 'that session is not running: no live process'], [409, 'that process is the station itself'],
  [409, 'could not end process 4242'], [500, 'process 4242 ended but its entry could not be marked stopped'],
  [403, 'wrong nonce'], [0, 'network'], [418, 'something new'],
];
const SAY: [number, string][] = [
  [409, 'the message is empty'], [409, 'the phone has not attached this session'], [409, 'a message is already waiting for this turn to end'],
  [404, 'no such session'], [413, 'a message is at most 4000 characters'], [0, ''],
];

describe('phoneWhy', () => {
  it('a stop whose entry could not be marked stopped sends you to 工作 and its 仍然清掉, not the old Sessions page', () => {
    expect(stopWhy(500, 'process 4242 ended but its entry could not be marked stopped'))
      .toBe('程序已經停了，但紀錄沒改成已停止，頁面可能還顯示在跑。重新整理；還在的話到 station 的「工作」頁選它，按「仍然清掉」。');
  });
  it('no stop or say reason names a page the shell no longer has', () => {
    for (const [status, why] of STOP) expect(stopWhy(status, why)).not.toMatch(/Sessions|Projects/);
    for (const [status, why] of SAY) expect(sayRefusal(status, why)).not.toMatch(/Sessions|Projects/);
  });
});
