import { describe, expect, it } from 'vitest';
import { hrefOf, parseRoute } from './route';
import type { PageKey } from './route';

const CASES: [string, PageKey, string[]][] = [
  ['', 'home', []],
  ['#', 'home', []],
  ['#/', 'home', []],
  ['#/live', 'live', []],
  ['#/s/1f5af144', 'session', ['1f5af144']],
  ['#/s/1f5af144/talk', 'session', ['1f5af144', 'talk']],
  ['#/s/1f5af144/report/survey', 'session', ['1f5af144', 'report', 'survey']],
  ['#/s/1f5af144/gate', 'gate', ['1f5af144']],
  ['#/s/1f5af144/gate/x', 'session', ['1f5af144', 'gate', 'x']],
  ['#/sessions', 'sessions', []],
  ['#/list', 'list', []],
  ['#/spend', 'spend', []],
  ['#/spend/quota7', 'spend', ['quota7']],
  ['#/spend/quota5h', 'spend', ['quota5h']],
  ['#/projects', 'projects', []],
  ['#/p/fankeel', 'project', ['fankeel']],
  ['#/p/fankeel/todo', 'project', ['fankeel', 'todo']],
  ['#/p/fankeel/todo/station-101', 'project', ['fankeel', 'todo', 'station-101']],
  ['#/docs', 'docs', []],
  ['#/docs/prose', 'docs', ['prose']],
  ['#/weekly', 'weekly', []],
  ['#/weekly/2026-11-14', 'weekly', ['2026-11-14']],
  ['#/settings', 'settings', []],
];

describe('parseRoute', () => {
  it.each(CASES)('%s is %s %j', (hash, page, parts) => {
    const r = parseRoute(hash);
    expect([r.page, r.parts]).toEqual([page, parts]);
  });
  it('anything else is home', () => {
    for (const h of ['#/nope', '#/s', '#/s/', '#/p', '#/days', '#home-waiting', 'garbage']) expect(parseRoute(h).page).toBe('home');
  });
  it('a tab it does not know on spend or docs is the plain page; a project keeps every later segment', () => {
    expect(parseRoute('#/spend/x').parts).toEqual([]);
    expect(parseRoute('#/docs/x').parts).toEqual([]);
    expect(parseRoute('#/p/fankeel/x').parts).toEqual(['fankeel', 'x']);
    expect(parseRoute('#/p/k/todo').parts).toEqual(['k', 'todo']);
  });
  it('a query after the path is read apart from the parts', () => {
    const r = parseRoute('#/docs?path=docs%2F03-decisions%2Fa.md&q=x');
    expect([r.page, r.parts]).toEqual(['docs', []]);
    expect(r.query.get('path')).toBe('docs/03-decisions/a.md');
    expect(r.query.get('q')).toBe('x');
    const d = parseRoute('#/docs?path=a.md');
    expect([d.page, d.parts, d.query.get('path')]).toEqual(['docs', [], 'a.md']);
    expect(parseRoute('#/p/k/todo?id=station-101').parts).toEqual(['k', 'todo']);
    expect(parseRoute('#/live').query.toString()).toBe('');
  });
  it('a broken escape is kept as written', () => {
    expect(parseRoute('#/s/a%zz').parts).toEqual(['a%zz']);
  });
});

describe('hrefOf', () => {
  it('is the inverse of parseRoute for every page', () => {
    for (const [hash, page, parts] of CASES) {
      if (hash === '' || hash === '#') continue;
      expect(hrefOf(page, ...parts)).toBe(hash);
    }
  });
  it('encodes each part, so an id with / # or ? comes back whole', () => {
    const h = hrefOf('session', 'eeee/f#1?x');
    expect(h).toBe('#/s/eeee%2Ff%231%3Fx');
    expect(parseRoute(h).parts).toEqual(['eeee/f#1?x']);
    expect(parseRoute(hrefOf('gate', 'a/b')).parts).toEqual(['a/b']);
  });
});
