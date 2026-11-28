// station-ui/src/v3/pm/api.test.ts — PM 的路由與各條路的網址（design §3 R18、§4 R22）：#/、#/task、#/gate、#/review/spend 開哪一 tab，path 與 token 的 K。
import { describe, expect, it } from 'vitest';
import { hrefPm, parseV3, pmOf } from '../route';
import { reportPath, tasksPath, threadPath, threadsPath, tokText } from './api';

describe('PM routes', () => {
  it.each([
    ['#/', 'tasks', null],
    ['#/pm/reqs', 'reqs', null],
    ['#/pm/tasks/20261126T090000', 'tasks', '20261126T090000'],
    ['#/pm/nope', 'tasks', null],
    ['#/task/s1', 'tasks', 's1'],
    ['#/gate/s1', 'tasks', 's1'],
    ['#/review/spend?days=30', 'spend', null],
  ])('%s opens the %s tab on %s', (hash, tab, id) => {
    expect(pmOf(parseV3(hash))).toEqual({ tab, id });
  });
  it('the old task page keeps #/task/<id>?tab=, and review and list stay outside', () => {
    expect(pmOf(parseV3('#/task/s1?tab=files'))).toBeNull();
    expect(pmOf(parseV3('#/review'))).toBeNull();
    expect(pmOf(parseV3('#/list'))).toBeNull();
  });
  it('hrefPm writes what parseV3 reads', () => {
    expect(hrefPm('tasks', 'a b', { seg: 'wait' })).toBe('#/pm/tasks/a%20b?seg=wait');
    expect(hrefPm('commits', 'ignored')).toBe('#/pm/commits');
    expect(pmOf(parseV3(hrefPm('tasks', 'a b')))).toEqual({ tab: 'tasks', id: 'a b' });
  });
});

describe('pm/api.ts', () => {
  it('builds the paths of 共用介面 and the report read', () => {
    expect(tasksPath()).toBe('/station/v3/tasks?limit=100');
    expect(tasksPath('c2')).toBe('/station/v3/tasks?cursor=c2&limit=100');
    expect(threadPath('a/b')).toBe('/station/v3/s/a%2Fb/thread');
    expect(threadsPath('evidence', 'c3', 'F:/ws')).toBe('/station/v3/threads?kind=evidence&cursor=c3&limit=100&project=F%3A%2Fws');
    expect(threadsPath('req')).toBe('/station/v3/threads?kind=req&limit=100');
    // build/ 被 .fankeel/.gitignore 忽略，/station/files/read 只給 tracked 路徑：報告走 session 自己的 report 路，只帶站名。
    expect(reportPath('a/b', 'design')).toBe('/station/v3/s/a%2Fb/report?stage=design');
  });
  it('writes tokens in K', () => {
    expect([tokText(0), tokText(980_000), tokText(12_400_000), tokText(400)]).toEqual(['0', '980K', '12,400K', '1K']);
  });
});
