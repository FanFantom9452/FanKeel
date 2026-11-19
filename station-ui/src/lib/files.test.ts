import { describe, expect, it, vi } from 'vitest';
import { downloadHref, fetchDiff, fetchRead, fetchTree, searchFiles, writeFile } from './files';

const reply = (body: string, status = 200) => vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => new Response(body, { status }));
const as = (f: unknown) => f as typeof fetch;
const query = (url: unknown) => new URL(String(url), 'http://x');

describe('files', () => {
  it('fetchTree defaults scope to worktree and drops an empty path', async () => {
    const f = reply('{"entries":[]}');
    expect(await fetchTree({ project: 'p', mode: 'tree', path: '' }, as(f))).toEqual({ ok: true, data: { entries: [] } });
    const u = query(f.mock.calls[0][0]);
    expect(u.pathname).toBe('/station/files/tree');
    expect([...u.searchParams]).toEqual([['project', 'p'], ['mode', 'tree'], ['scope', 'worktree']]);
    await fetchTree({ project: 'p', mode: 'path', scope: 'branch', path: 'lib' }, as(f));
    expect(query(f.mock.calls[1][0]).searchParams.get('scope')).toBe('branch');
    expect(query(f.mock.calls[1][0]).searchParams.get('path')).toBe('lib');
  });

  it('fetchRead and fetchDiff hit their routes', async () => {
    const f = reply('{"path":"a.js"}');
    expect(await fetchRead({ project: 'p', path: 'a.js' }, as(f))).toEqual({ ok: true, data: { path: 'a.js' } });
    expect(String(f.mock.calls[0][0])).toBe('/station/files/read?project=p&path=a.js');
    await fetchDiff({ project: 'p', path: 'a.js' }, as(f));
    expect(String(f.mock.calls[1][0])).toBe('/station/files/diff?project=p&path=a.js&scope=worktree');
  });

  it('searchFiles passes q and kind', async () => {
    const f = reply('{"hits":[]}');
    expect(await searchFiles({ project: 'p', q: 'a b', kind: 'text' }, as(f))).toEqual({ ok: true, data: { hits: [] } });
    const u = query(f.mock.calls[0][0]);
    expect(u.pathname).toBe('/station/files/search');
    expect(u.searchParams.get('q')).toBe('a b');
    expect(u.searchParams.get('kind')).toBe('text');
  });

  it('downloadHref encodes project and path', () => {
    expect(downloadHref('my proj', 'docs/a&b #1.md')).toBe('/station/files/download?project=my+proj&path=docs%2Fa%26b+%231.md');
  });

  it('writeFile posts the form with nonce and force and parses the result', async () => {
    const f = reply('{"ok":false,"reason":"claimed","by":"s1"}');
    expect(await writeFile({ nonce: 'n', project: 'p', path: 'a.js', text: 'x=1\n', force: true }, as(f))).toEqual({
      ok: true,
      data: { ok: false, reason: 'claimed', by: 's1' },
    });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('/station/files/write');
    expect(init?.method).toBe('POST');
    expect(Object.fromEntries(new URLSearchParams(String(init?.body)))).toEqual({ nonce: 'n', project: 'p', path: 'a.js', text: 'x=1\n', force: '1' });
  });

  it('writeFile omits force when not set and reports non-json and http errors', async () => {
    const f = reply('<html>');
    expect(await writeFile({ nonce: 'n', project: 'p', path: 'a.js', text: '' }, as(f))).toEqual({ ok: false, status: 200, why: 'not json' });
    expect(new URLSearchParams(String(f.mock.calls[0][1]?.body)).has('force')).toBe(false);
    expect(await writeFile({ nonce: 'bad', project: 'p', path: 'a.js', text: '' }, as(reply('bad nonce', 403)))).toEqual({ ok: false, status: 403, why: 'bad nonce' });
  });
});
