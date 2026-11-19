import { describe, expect, it } from 'vitest';
import { pageOf, registerPage } from './pages';
import { hrefOf, parseRoute, withQuery } from './route';
import type { LegacyKey, PageKey } from './route';

type Want = [hash: string, page: PageKey, legacy: LegacyKey | null, parts: string[], id?: string, tab?: string];
// 新網址：hrefOf 寫得出、parseRoute 讀得回；legacy 與 parts 是還沒換掉的舊頁要讀的（回顧沒有舊頁時 legacy 是 null）。
const NEW: Want[] = [
  ['#/', 'now', 'now', []],
  ['#/work', 'work', 'sessions', []],
  ['#/work/1f5af144', 'work', 'session', ['1f5af144'], '1f5af144'],
  ['#/work/1f5af144/chat', 'work', 'session', ['1f5af144', 'talk'], '1f5af144', 'chat'],
  ['#/work/1f5af144/trail', 'work', 'session', ['1f5af144', 'timeline'], '1f5af144', 'trail'],
  ['#/work/1f5af144/dispatch', 'work', 'session', ['1f5af144', 'dispatch'], '1f5af144', 'dispatch'],
  ['#/work/1f5af144/diff', 'work', 'session', ['1f5af144'], '1f5af144', 'diff'],
  ['#/work/1f5af144/gate', 'work', 'gate', ['1f5af144'], '1f5af144', 'gate'],
  ['#/files', 'files', 'docs', []],
  ['#/files/prose', 'files', 'docs', ['prose'], undefined, 'prose'],
  ['#/review', 'review', null, []],
  ['#/review/explore', 'review', null, [], undefined, 'explore'],
  ['#/review/spend', 'review', null, [], undefined, 'spend'],
  ['#/review/weekly', 'review', 'docs', [], undefined, 'weekly'],
  ['#/review/health', 'review', 'docs', [], undefined, 'health'],
  ['#/prefs', 'prefs', 'settings', []],
  ['#/prefs/about', 'prefs', 'settings', [], undefined, 'about'],
];
// 舊網址（spec §1 舊 8 頁的去處）：轉到新頁，舊頁的分段照舊在 parts。
const OLD: Want[] = [
  ['', 'now', 'now', []],
  ['#/live', 'now', 'now', []],
  ['#/s/1f5af144', 'work', 'session', ['1f5af144'], '1f5af144'],
  ['#/s/1f5af144/talk', 'work', 'session', ['1f5af144', 'talk'], '1f5af144', 'chat'],
  ['#/s/1f5af144/timeline', 'work', 'session', ['1f5af144', 'timeline'], '1f5af144', 'trail'],
  ['#/s/1f5af144/report/survey', 'work', 'session', ['1f5af144', 'report', 'survey'], '1f5af144', 'report'],
  ['#/s/1f5af144/gate', 'work', 'gate', ['1f5af144'], '1f5af144', 'gate'],
  ['#/s/1f5af144/gate/x', 'work', 'session', ['1f5af144', 'gate', 'x'], '1f5af144', 'gate'],
  ['#/sessions', 'work', 'sessions', []],
  ['#/list', 'work', 'sessions', []],
  ['#/projects', 'work', 'projects', []],
  ['#/projects/fankeel', 'work', 'projects', ['fankeel']],
  ['#/p/fankeel/todo', 'work', 'projects', ['fankeel', 'todo']],
  ['#/projects/fankeel/todo/station-101', 'work', 'projects', ['fankeel', 'todo', 'station-101']],
  ['#/spend', 'review', null, [], undefined, 'spend'],
  ['#/spend/quota7', 'review', null, ['quota7'], undefined, 'spend'],
  ['#/docs', 'files', 'docs', []],
  ['#/docs/prose', 'files', 'docs', ['prose'], undefined, 'prose'],
  ['#/docs?health=1', 'review', 'docs', [], undefined, 'health'],
  ['#/docs?tab=weekly', 'review', 'docs', [], undefined, 'weekly'],
  ['#/weekly/2026-11-14', 'review', 'docs', [], undefined, 'weekly'],
  ['#/settings', 'prefs', 'settings', []],
];
const shape = (h: string) => { const r = parseRoute(h); return [r.page, r.legacy, r.parts, r.id, r.tab]; };

describe('parseRoute', () => {
  it.each([...NEW, ...OLD])('%s is %s, drawn by the old %s %j until that page registers', (hash, page, legacy, parts, id, tab) => {
    expect(shape(hash)).toEqual([page, legacy, parts, id, tab]);
  });
  it('the old weekly keeps its issue in the query, and an old project lands on the TODO side of 工作', () => {
    for (const h of ['#/weekly/2026-11-14', '#/docs?tab=weekly&until=2026-11-14']) {
      const w = parseRoute(h).query;
      expect([w.get('tab'), w.get('until'), w.get('mode')]).toEqual(['weekly', '2026-11-14', null]);
    }
    const p = parseRoute('#/projects/fankeel/todo/station-101').query;
    expect([p.get('left'), p.get('project'), p.get('todo')]).toEqual(['todo', 'fankeel', 'station-101']);
    expect(shape('#/work?left=todo&project=fankeel&todo=station-101')).toEqual(['work', 'projects', ['fankeel', 'todo', 'station-101'], undefined, undefined]);
  });
  it('the 檔案 hash carries project, path and mode in its query, and the old #/docs opens the rendered doc view', () => {
    const r = parseRoute('#/files?project=F%3A%2Ffk&path=lib%2Fa.js&mode=diff');
    expect([r.page, r.query.get('project'), r.query.get('path'), r.query.get('mode')]).toEqual(['files', 'F:/fk', 'lib/a.js', 'diff']);
    expect(parseRoute('#/docs').query.get('mode')).toBe('doc');
    expect(parseRoute('#/docs?path=docs%2Fa.md').query.toString()).toBe('path=docs%2Fa.md&mode=doc');
  });
  it('anything else is now, and a broken escape is kept as written', () => {
    for (const h of ['#/nope', '#/s', '#/s/', '#/p', '#/home', 'garbage']) expect(parseRoute(h).page).toBe('now');
    expect(parseRoute('#/s/a%zz').id).toBe('a%zz');
  });
});

describe('hrefOf', () => {
  it('is the inverse of parseRoute for every new address', () => {
    for (const [hash, page, , , id, tab] of NEW) expect(hrefOf(page, id, tab)).toBe(hash);
  });
  it('an old key still writes its old address, which parseRoute turns to the new page', () => {
    expect(hrefOf('session', 'a', 'talk')).toBe('#/s/a/talk');
    expect(hrefOf('gate', 'a')).toBe('#/s/a/gate');
    expect(hrefOf('projects', 'fk', 'todo', 'x')).toBe('#/projects/fk/todo/x');
    for (const k of ['session', 'gate', 'sessions', 'projects', 'docs', 'settings'] as const) expect(parseRoute(hrefOf(k, 'a')).legacy).toBe(k);
    expect(parseRoute(hrefOf('spend', 'quota7'))).toMatchObject({ page: 'review', tab: 'spend', legacy: null, parts: ['quota7'] });
  });
  it('encodes each part, so an id with / # or ? comes back whole', () => {
    const h = hrefOf('work', 'eeee/f#1?x', 'chat');
    expect(h).toBe('#/work/eeee%2Ff%231%3Fx/chat');
    expect(parseRoute(h).id).toBe('eeee/f#1?x');
    expect(parseRoute(hrefOf('session', 'a/b')).id).toBe('a/b');
  });
});

describe('withQuery', () => {
  it('sets, replaces and drops one key, keeping the path and the other keys', () => {
    expect(withQuery('#/work/a?x=1', 'project', 'F:/fk')).toBe('#/work/a?x=1&project=F%3A%2Ffk');
    expect(withQuery('#/?project=a', 'project', 'b')).toBe('#/?project=b');
    expect(withQuery('#/files?project=a', 'project', null)).toBe('#/files');
    expect(withQuery('', 'project', 'a')).toBe('#/?project=a');
  });
});

describe('pages', () => {
  it('a page nobody registered is null, and the last registration wins', () => {
    expect(pageOf('files')).toBeNull();
    const a = () => 'a', b = () => 'b';
    registerPage('files', a);
    registerPage('files', b);
    expect(pageOf('files')).toBe(b);
  });
});
