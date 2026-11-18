import { describe, expect, it } from 'vitest';
import { hrefOf, parseRoute } from './route';
import type { PageKey } from './route';

// 新網址：hrefOf 寫得出、parseRoute 讀得回。
const CASES: [string, PageKey, string[]][] = [
  ['#/', 'now', []],
  ['#/s/1f5af144', 'session', ['1f5af144']],
  ['#/s/1f5af144/talk', 'session', ['1f5af144', 'talk']],
  ['#/s/1f5af144/report/survey', 'session', ['1f5af144', 'report', 'survey']],
  ['#/s/1f5af144/gate', 'gate', ['1f5af144']],
  ['#/s/1f5af144/gate/x', 'session', ['1f5af144', 'gate', 'x']],
  ['#/sessions', 'sessions', []],
  ['#/spend', 'spend', []],
  ['#/spend/quota7', 'spend', ['quota7']],
  ['#/spend/quota5h', 'spend', ['quota5h']],
  ['#/projects', 'projects', []],
  ['#/projects/fankeel', 'projects', ['fankeel']],
  ['#/projects/fankeel/todo/station-101', 'projects', ['fankeel', 'todo', 'station-101']],
  ['#/docs', 'docs', []],
  ['#/docs/prose', 'docs', ['prose']],
  ['#/settings', 'settings', []],
];

// 舊網址：轉到新頁；週報是 docs 的 query：tab=weekly、until=那一期。
const OLD: [string, PageKey, string[], string | null, string | null][] = [
  ['', 'now', [], null, null],
  ['#', 'now', [], null, null],
  ['#/live', 'now', [], null, null],
  ['#/now', 'now', [], null, null],
  ['#/list', 'sessions', [], null, null],
  ['#/p/fankeel', 'projects', ['fankeel'], null, null],
  ['#/p/fankeel/todo', 'projects', ['fankeel', 'todo'], null, null],
  ['#/p/fankeel/todo/station-101', 'projects', ['fankeel', 'todo', 'station-101'], null, null],
  ['#/weekly', 'docs', [], 'weekly', null],
  ['#/weekly/2026-11-14', 'docs', [], 'weekly', '2026-11-14'],
  ['#/docs?tab=weekly', 'docs', [], 'weekly', null],
  ['#/docs?tab=weekly&until=2026-11-14', 'docs', [], 'weekly', '2026-11-14'],
];

describe('parseRoute', () => {
  it.each(CASES)('%s is %s %j', (hash, page, parts) => {
    const r = parseRoute(hash);
    expect([r.page, r.parts]).toEqual([page, parts]);
  });
  it.each(OLD)('the old %s lands on %s %j with tab %s until %s', (hash, page, parts, tab, until) => {
    const r = parseRoute(hash);
    expect([r.page, r.parts, r.query.get('tab'), r.query.get('until')]).toEqual([page, parts, tab, until]);
  });
  it('anything else is now', () => {
    for (const h of ['#/nope', '#/s', '#/s/', '#/p', '#/days', '#/home', '#home-waiting', 'garbage']) expect(parseRoute(h).page).toBe('now');
  });
  it('a tab it does not know on spend or docs is the plain page', () => {
    expect(parseRoute('#/spend/x').parts).toEqual([]);
    expect(parseRoute('#/docs/x').parts).toEqual([]);
  });
  it('a query after the path is read apart from the parts', () => {
    const r = parseRoute('#/docs?path=docs%2F03-decisions%2Fa.md&q=x');
    expect([r.page, r.parts]).toEqual(['docs', []]);
    expect(r.query.get('path')).toBe('docs/03-decisions/a.md');
    expect(r.query.get('q')).toBe('x');
    expect(parseRoute('#/p/k/todo?id=station-101').parts).toEqual(['k', 'todo']);
    expect(parseRoute('#/list?task=x').query.get('task')).toBe('x');
  });
  it('a broken escape is kept as written', () => {
    expect(parseRoute('#/s/a%zz').parts).toEqual(['a%zz']);
  });
});

describe('hrefOf', () => {
  it('is the inverse of parseRoute for every new page', () => {
    for (const [hash, page, parts] of CASES) expect(hrefOf(page, ...parts)).toBe(hash);
  });
  it('an old key still writes a link, and it is the new address', () => {
    expect(hrefOf('home')).toBe('#/');
    expect(hrefOf('live')).toBe('#/');
    expect(hrefOf('list')).toBe('#/sessions');
    expect(hrefOf('project', 'k', 'todo')).toBe('#/projects/k/todo');
    expect(hrefOf('weekly')).toBe('#/docs?tab=weekly');
    expect(hrefOf('weekly', '2026-11-14')).toBe('#/docs?tab=weekly&until=2026-11-14');
    for (const h of [hrefOf('list'), hrefOf('project', 'k'), hrefOf('weekly', '2026-11-14')]) expect(parseRoute(h).page).not.toBe('now');
    expect(parseRoute(hrefOf('weekly', '2026-11-14')).query.get('until')).toBe('2026-11-14');
  });
  it('encodes each part, so an id with / # or ? comes back whole', () => {
    const h = hrefOf('session', 'eeee/f#1?x');
    expect(h).toBe('#/s/eeee%2Ff%231%3Fx');
    expect(parseRoute(h).parts).toEqual(['eeee/f#1?x']);
    expect(parseRoute(hrefOf('gate', 'a/b')).parts).toEqual(['a/b']);
    expect(parseRoute(hrefOf('projects', 'a/b')).parts).toEqual(['a/b']);
  });
});
