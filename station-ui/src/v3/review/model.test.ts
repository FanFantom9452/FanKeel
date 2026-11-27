// covers: v3-review#rv-big
// covers: v3-review#rv-metrics
// covers: v3-review#rv-insights
// covers: v3-review#rv-chart
// station-ui/src/v3/review/model.test.ts — 回顧總覽的純函式：期間、四個大數字、其他指標、重點（注意在前）、每週長條與發版線。
import { describe, expect, it } from 'vitest';
import { HEALTH, LONG, NOW, QUOTA, REVIEW } from './fixtures';
import { bigOf, daysOf, insightsOf, landedIn, markerOf, pickOf, smallOf, weeksOf, windowOf } from './model';
const q = (s: string) => new URLSearchParams(s);
const w = windowOf(30, NOW), cur = landedIn(REVIEW.tasks, w.from, w.to), prev = landedIn(REVIEW.tasks, w.prevFrom, w.prevTo);
describe('review model', () => {
  it('periods fall back to 30d, the window counts by landing day, and small tiles compare with the period before', () => {
    expect([daysOf(q('p=7d')), daysOf(q('p=1y')), pickOf(q('pick=health')), pickOf(q('pick=x'))]).toEqual([7, 30, 'health', 'usd']);
    expect([cur.length, prev.length]).toEqual([7, 3]);
    expect(smallOf(cur, prev)[0]).toMatchObject({ k: 'usd', v: '$35.00', d: '+250%', tone: 'bad', up: true });
    expect(smallOf(cur, prev)[1]).toMatchObject({ k: 'ms', v: '2.0 時', tone: 'flat' });
    const none = smallOf(cur, [])[0];
    expect([none.d, none.tone, none.title.includes('前期沒有紀錄')]).toEqual([null, 'flat', true]);
  });
  it('the four figures answer Q7 in sentences', () => {
    const b = bigOf(cur, prev, 30, HEALTH, QUOTA);
    expect(b.map((x) => [x.k, x.v, x.unit, x.tone])).toEqual([['landed', '7', '個任務', 'flat'], ['quota', '91', '% 剩下', 'bad'], ['health', '2', '/3 個專案要處理', 'bad'], ['total', '$550', '', 'bad']]);
    expect(b.map((x) => x.s)).toEqual(['近 30 天落地 7 個，比前 30 天多 4 個', '帳號 2 已用 9%，約週日 12:00 用完', '最嚴重是 Telung：55,170 條壞連結', '近 30 天落地的任務花了 $550，比前 30 天多 $520']);
    expect(bigOf(cur, prev, 30, null, null).map((x) => x.v)).toEqual(['7', '—', '—', '$550']);
  });
  it('重點 puts 注意 first, and each one links to the page that proves it', () => {
    const ins = insightsOf(REVIEW, HEALTH, QUOTA, 30, NOW);
    expect(ins.map((x) => x.text)).toEqual([
      '帳號 2 的 7d 額度已用 9%，照這速度約週日 12:00 用完', '2 個專案的文件要處理，Telung 最多：55,170 條壞連結', '每個任務花 $35.00，比前 30 天多 250%',
      '近 7 天落地 6 個：fankeel 6', '要重讀的文件 78 頁：fankeel 44、Telung 34', 'build 站花得最多，占 60%', '最貴的一個任務 $400：' + LONG, '1 個任務沒有花費明細，不算進上面的花費']);
    expect(ins[0]).toMatchObject({ n: '帳號 1 已用 0%，週四 12:00 重設', href: '/#/review/spend?view=use', tab: '用量與額度' });
    expect([ins[1].href, ins[5].href]).toEqual(['/#/review/health', '#/review/spend?days=30&by=stage']);
  });
  it('重點 sorts 注意 ahead of a flat quota line that was generated first', () => {
    const calm = QUOTA.map((a) => ({ ...a, w7: { ...a.w7, runOutAt: null } }));
    const ins = insightsOf(REVIEW, HEALTH, calm, 30, NOW);
    const at = (tab: string) => ins.findIndex((x) => x.tab === tab);
    expect(ins.find((x) => x.tab === '用量與額度')?.tone).toBe('flat');
    expect(at('文件健康')).toBeLessThan(at('用量與額度'));
    expect(ins.findIndex((x) => x.text.startsWith('每個任務花'))).toBeLessThan(at('用量與額度'));
  });
  it('weekly bars run from the first week of the period to this one, four at least, with the release line', () => {
    const w30 = weeksOf(REVIEW.tasks, 'landed', w.from, NOW);
    expect(w30.map((x) => x.n)).toEqual([3, 0, 0, 2, 5]);
    expect(w30.map((x) => x.now)).toEqual([false, false, false, false, true]);
    expect(weeksOf(REVIEW.tasks, 'landed', windowOf(7, NOW).from, NOW)).toHaveLength(4);
    expect(markerOf(REVIEW.versions, w30)?.ver).toBe('0.262.0');
  });
});
