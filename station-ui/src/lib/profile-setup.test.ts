// station-ui/src/lib/profile-setup.test.ts — F9 專案設定的純函式：十一題、現值、推薦、改動、POST /profile。
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NAMES, QUESTIONS, applies, baseName, changes, cur, evidence, lab, postProfile, profilesOf, projectFile, recOf, short, startAnswers } from './profile-setup';
import type { Suggest } from './profile-setup';

const P = profilesOf({ sessions: [], profiles: { machine: { values: { 'phone.hold': 600 } }, projects: { 'F:\\p': { values: { worktree: 'false', 'land.integration': 'merge', guard: 'ask', 'dispatch.inflight': 8 } } } } });
const Q = (id: string) => QUESTIONS.find((q) => q.id === id)!;
const SUG: Suggest = { front: true, recs: { main: { o: 'pr', src: 'rec', v: { local: 1, pr: 9 } }, push: { o: 'nope', src: 'rec', v: {} }, sessions: { o: 'some', src: 'rec', v: { n: 3 } } }, commitFormat: '^(feat|merge): ' };

describe('profile-setup', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('eleven questions in the five groups, design.phone right after the screen question', () => {
    expect(QUESTIONS.map((q) => q.id)).toEqual(['main', 'push', 'sessions', 'inflight', 'ctx', 'lang', 'gates', 'floor', 'screen', 'phone', 'where']);
    expect(Q('inflight').opts.map((a) => a.o).slice(-2)).toEqual(['20', 'unlimited']);
  });
  it('design.phone is asked once a front end was found, unset by default, and each answer writes only that key', () => {
    expect([applies(Q('phone'), {}, null), applies(Q('phone'), {}, SUG)]).toEqual([false, true]);
    expect(Q('phone').opts.map((a) => [a.o, a.w])).toEqual([['ask', { 'design.phone': '' }], ['true', { 'design.phone': 'true' }], ['false', { 'design.phone': 'false' }]]);
    expect([Q('phone').b, startAnswers(null).phone, NAMES['design.phone']]).toEqual(['verify', 'ask', '手機版面']);
  });
  it('design.phone writes true or false, clears a set value on 未設, and leaves an unset one alone', () => {
    const on = profilesOf({ sessions: [], profiles: { projects: { 'F:\\ph': { values: { 'design.phone': true } } } } });
    const base = startAnswers(SUG);
    const pick = (p: typeof P, o: string) => changes(p, 'F:\\ph', { ...base, phone: o }, {}, SUG, false).find((c) => c.k === 'design.phone');
    expect(pick(on, 'true')).toBeUndefined();
    expect(pick(on, 'false')).toEqual({ k: 'design.phone', from: 'true', to: 'false' });
    expect(pick(on, 'ask')).toEqual({ k: 'design.phone', from: 'true', to: '' });
    expect(pick(P, 'ask')).toBeUndefined();
    expect(pick(P, 'true')).toEqual({ k: 'design.phone', from: '', to: 'true' });
  });
  it('names design.phone values the way the rail shows them', () => {
    expect([lab('design.phone', ''), lab('design.phone', 'true'), lab('design.phone', 'false')]).toEqual(['未設', '要', '不要']);
  });
  it('reads each project and the machine, values as strings', () => {
    expect([cur(P, 'F:\\p', 'dispatch.inflight'), cur(P, null, 'phone.hold'), cur(P, 'F:\\p', 'land.push')]).toEqual(['8', '600', '']);
    expect(profilesOf(null)).toEqual({ machine: {}, projects: {} });
  });
  it('a suggestion naming one of the answers wins; anything else is the author pick', () => {
    expect(recOf(Q('main'), SUG)).toEqual({ o: 'pr', src: 'rec', v: { local: 1, pr: 9 } });
    expect(recOf(Q('push'), SUG)).toEqual({ o: 'false', src: 'author', v: {} });
    expect(startAnswers(null).main).toBe('merge');
  });
  it('evidence fills the tip from the record, falls back to the raw facts, and says nothing for the author pick', () => {
    expect(evidence(Q('main'), recOf(Q('main'), SUG))).toBe(' 依據：git 本機 merge 1 次、PR 9 個。');
    expect(evidence(Q('sessions'), recOf(Q('sessions'), SUG))).toBe(' 依據：紀錄：n 3。');
    expect(evidence(Q('push'), recOf(Q('push'), SUG))).toBe('');
  });
  it('push is asked only for direct or merge; screen only once a front end was found', () => {
    expect([applies(Q('push'), { main: 'pr' }, null), applies(Q('push'), { main: 'direct' }, null)]).toEqual([false, true]);
    expect([applies(Q('screen'), {}, null), applies(Q('screen'), {}, SUG)]).toEqual([false, true]);
  });
  it('the screen question says auto still asks gate A, as lib/profile.js design.mockup does', () => {
    const auto = Q('screen').opts.find((a) => a.o === 'auto')!;
    expect(auto.e).toMatch(/關卡 A/);
    expect(auto.e).not.toMatch(/不問就畫/);
    expect(auto.w).toEqual({ 'design.mockup': 'auto' });
  });
  it('changes lists only keys whose value moves, typed text and the commit format included', () => {
    const ans = startAnswers(null);
    expect(changes(P, 'F:\\p', ans, {}, null, false).map((c) => c.k)).toEqual(['worktree', 'land.push', 'stage.agents', 'dispatch.floor', 'judge.model', 'gate.station', 'gate.away']);
    const more = changes(P, 'F:\\p', { ...ans, lang: 'other' }, { lang: ' Deutsch ' }, SUG, true);
    expect(more.find((c) => c.k === 'model.lang')).toEqual({ k: 'model.lang', from: '', to: 'Deutsch' });
    expect(more.at(-1)).toEqual({ k: 'commit.format', from: '', to: '^(feat|merge): ' });
    expect(changes(P, 'F:\\p', { ...ans, lang: 'other' }, { lang: '  ' }, null, false).some((c) => c.k === 'model.lang')).toBe(false);
  });
  it('a box with no values reads as an empty project', () => {
    const p = profilesOf({ sessions: [], profiles: { projects: { 'F:\\r': {}, 'F:\\s': null } } });
    expect(p).toEqual({ machine: {}, projects: { 'F:\\r': {}, 'F:\\s': {} } });
  });
  it('a suggestion from anything but the record counts as the author pick, and a missing record is empty', () => {
    const sug = { front: false, recs: { ctx: { o: 'all', src: 'git' } }, commitFormat: null } as unknown as Suggest;
    expect(recOf(Q('ctx'), sug)).toEqual({ o: 'all', src: 'author', v: {} });
  });
  it('blank typed text leaves a language already set alone', () => {
    const set = profilesOf({ sessions: [], profiles: { projects: { 'F:\\q': { values: { 'model.lang': 'Deutsch' } } } } });
    expect(changes(set, 'F:\\q', { ...startAnswers(null), lang: 'other' }, { lang: '  ' }, null, false).some((c) => c.k === 'model.lang')).toBe(false);
  });
  it('the commit format is written only when asked for', () => {
    expect(changes(P, 'F:\\p', startAnswers(null), {}, SUG, false).some((c) => c.k === 'commit.format')).toBe(false);
  });
  it('an answer that is none of the options writes nothing', () => {
    expect(changes(P, 'F:\\p', { main: 'nope' }, {}, null, false)).toEqual([]);
  });
  it('a value written together with other keys keeps its raw name', () => {
    expect(lab('dispatch.floor', 'haiku')).toBe('haiku');
  });
  it('a root folder is named by itself', () => {
    expect(baseName('/')).toBe('/');
  });
  it('names values the way the old page did, and the rail shows typed text over the short form', () => {
    expect([lab('land.push', ''), lab('worktree', 'bounded'), lab('dispatch.inflight', 'unlimited'), lab('judge.model', '')]).toEqual(['每次問', 'bounded 以上', '無上限', '不設']);
    expect([short(Q('lang'), { lang: 'other' }, { lang: ' Deutsch ' }), short(Q('lang'), { lang: 'other' }, {}), short(Q('inflight'), { inflight: '8' }, {})]).toEqual(['Deutsch', '其他', '一次 8 個']);
  });
  it('names a project by its last folder and points at its profile.json', () => {
    expect([baseName('F:\\ymlab\\fankeel\\'), projectFile('F:\\ymlab\\fankeel'), projectFile('/home/u/app/')]).toEqual(['fankeel', 'F:\\ymlab\\fankeel\\.fankeel\\profile.json', '/home/u/app/.fankeel/profile.json']);
  });
  it('postProfile repeats key/value pairs with the nonce and scope, and says why a refusal failed', async () => {
    const ok = vi.fn(async () => ({ ok: true, status: 200, text: async () => 'written\n' }) as Response);
    expect(await postProfile('project', 'F:\\p', [{ k: 'worktree', to: 'bounded' }, { k: 'land.push', to: '' }], 'n1', ok)).toEqual({ ok: true, data: 'written\n' });
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
    const body = init.body as URLSearchParams;
    expect([url, init.method, body.get('nonce'), body.get('scope'), body.get('project'), body.getAll('key'), body.getAll('value')])
      .toEqual(['/profile', 'POST', 'n1', 'project', 'F:\\p', ['worktree', 'land.push'], ['bounded', '']]);
    const no = vi.fn(async () => ({ ok: false, status: 400, text: async () => 'not a profile key/value: x=y\nmore' }) as Response);
    expect(await postProfile('machine', null, [{ k: 'x', to: 'y' }], 'n1', no)).toEqual({ ok: false, status: 400, why: 'not a profile key/value: x=y' });
    const blank = vi.fn(async () => ({ ok: false, status: 500, text: async () => '' }) as Response);
    expect(await postProfile('machine', null, [{ k: 'x', to: 'y' }], 'n1', blank)).toEqual({ ok: false, status: 500, why: 'HTTP 500' });
    const down = vi.fn(async () => { throw new Error('down'); });
    expect(await postProfile('machine', null, [{ k: 'x', to: 'y' }], 'n1', down)).toEqual({ ok: false, status: 0, why: 'network' });
  });
  it('postProfile sends no project for the machine scope', async () => {
    const ok = vi.fn(async () => ({ ok: true, status: 200, text: async () => '' }) as Response);
    await postProfile('machine', 'F:\\p', [{ k: 'x', to: 'y' }], 'n1', ok);
    const body = (ok.mock.calls[0] as unknown as [string, RequestInit])[1].body as URLSearchParams;
    expect([body.get('scope'), body.has('project')]).toEqual(['machine', false]);
  });
  it('postProfile still says why when the refusal body cannot be read', async () => {
    const broken = vi.fn(async () => ({ ok: false, status: 502, text: async () => { throw new Error('reset'); } }) as unknown as Response);
    expect(await postProfile('machine', null, [{ k: 'x', to: 'y' }], 'n1', broken)).toEqual({ ok: false, status: 502, why: 'HTTP 502' });
  });
  it('postProfile takes the first line of a CRLF refusal, trimmed', async () => {
    const say = (text: string) => vi.fn(async () => ({ ok: false, status: 400, text: async () => text }) as Response);
    expect([await postProfile('machine', null, [], 'n1', say('a\r\nb')), await postProfile('machine', null, [], 'n1', say('  a  \r\nb'))]).toEqual([
      { ok: false, status: 400, why: 'a' }, { ok: false, status: 400, why: 'a' }]);
  });
  it('postProfile with no fetchImpl calls the global fetch at call time, bound to globalThis', async () => {
    // Real window.fetch throws Illegal invocation when called unbound; the stub does the same.
    const net = vi.fn(function (this: unknown, _url: RequestInfo | URL) {
      if (this !== globalThis) throw new TypeError('Illegal invocation');
      return Promise.resolve({ ok: true, status: 200, text: async () => 'written' } as Response);
    });
    vi.stubGlobal('fetch', net);
    expect(await postProfile('machine', null, [{ k: 'x', to: 'y' }], 'n1')).toEqual({ ok: true, data: 'written' });
    expect(net.mock.calls[0][0]).toBe('/profile');
  });
});
