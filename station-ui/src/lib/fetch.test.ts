import { afterEach, describe, expect, it, vi } from 'vitest';
import { getJson, getScript, getText, postForm } from './fetch';

const reply = (body: string, status = 200) => vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => new Response(body, { status }));
const down = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit): Promise<Response> => {
  throw new TypeError('Failed to fetch');
});
const as = (f: unknown) => f as typeof fetch;

afterEach(() => vi.unstubAllGlobals());

describe('getJson', () => {
  it('reads JSON and asks the browser not to cache', async () => {
    const f = reply('{"a":1}');
    expect(await getJson<{ a: number }>('/x.json', as(f))).toEqual({ ok: true, data: { a: 1 } });
    expect(f.mock.calls[0][0]).toBe('/x.json');
    expect(f.mock.calls[0][1]?.cache).toBe('no-store');
  });
  it('a refusal carries its status and the first line of the body', async () => {
    expect(await getJson('/x', as(reply('not waiting\n  at stack', 409)))).toEqual({ ok: false, status: 409, why: 'not waiting' });
    expect(await getJson('/x', as(reply('', 500)))).toEqual({ ok: false, status: 500, why: 'HTTP 500' });
  });
  it('a network failure is status 0, why network', async () => {
    expect(await getJson('/x', as(down))).toEqual({ ok: false, status: 0, why: 'network' });
  });
  it('a 200 that is not JSON says so', async () => {
    expect(await getJson('/x', as(reply('<html>')))).toEqual({ ok: false, status: 200, why: 'not json' });
  });
});

describe('getText', () => {
  it('hands back the body as it came, no-store; a refusal and a network failure the way getJson tells them', async () => {
    const f = reply('a = 1;\nb = 2;\n');
    expect(await getText('/station/detail/a.js', as(f))).toEqual({ ok: true, data: 'a = 1;\nb = 2;\n' });
    expect(f.mock.calls[0][1]?.cache).toBe('no-store');
    expect(await getText('/x', as(reply('gone', 404)))).toEqual({ ok: false, status: 404, why: 'gone' });
    expect(await getText('/x', as(down))).toEqual({ ok: false, status: 0, why: 'network' });
  });
  it('with no fetchImpl it reads the global fetch at call time', async () => {
    vi.stubGlobal('fetch', reply('hi'));
    expect(await getText('/z')).toEqual({ ok: true, data: 'hi' });
  });
});

describe('getScript', () => {
  it('reads the single statement window.<global> = {…}; the way parseStation does', async () => {
    const f = reply('window.STATION = {"sessions":[],"n":2};\n');
    expect(await getScript<{ n: number }>('/station-data.js', 'STATION', as(f))).toEqual({ ok: true, data: { sessions: [], n: 2 } });
    expect(f.mock.calls[0][1]?.cache).toBe('no-store');
  });
  it('another global, two statements, an array, a number or broken JSON is not <global>, at status 200', async () => {
    const two = 'window.STATION_DETAIL = window.STATION_DETAIL || {};\nwindow.STATION_DETAIL["a"] = {"id":"a"};\n';
    for (const body of ['window.STATION = {"id":"a"};', two, 'window.STATION_DETAIL = [1];', 'window.STATION_DETAIL = 3;', 'window.STATION_DETAIL = {', 'nothing here']) {
      expect(await getScript('/d.js', 'STATION_DETAIL', as(reply(body)))).toEqual({ ok: false, status: 200, why: 'not STATION_DETAIL' });
    }
  });
  it('a 404 and a network failure are told the way getJson tells them', async () => {
    expect(await getScript('/d.js', 'STATION_DETAIL', as(reply('no such session', 404)))).toEqual({ ok: false, status: 404, why: 'no such session' });
    expect(await getScript('/d.js', 'STATION_DETAIL', as(down))).toEqual({ ok: false, status: 0, why: 'network' });
  });
});

describe('postForm', () => {
  it('posts the fields form-encoded, asking for JSON, and hands back the text', async () => {
    const f = reply('{"ok":true}');
    expect(await postForm('/clear', { id: 'a b', nonce: 'n' }, as(f))).toEqual({ ok: true, data: '{"ok":true}' });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('/clear');
    expect(init?.method).toBe('POST');
    const h = new Headers(init?.headers);
    expect(h.get('Content-Type')).toBe('application/x-www-form-urlencoded');
    expect(h.get('Accept')).toBe('application/json');
    expect(String(init?.body)).toBe('id=a+b&nonce=n');
  });
  it('a refusal carries its status and first line; a network failure is status 0', async () => {
    expect(await postForm('/clear', {}, as(reply('{"ok":false,"why":"live"}', 409)))).toEqual({ ok: false, status: 409, why: '{"ok":false,"why":"live"}' });
    expect(await postForm('/clear', {}, as(down))).toEqual({ ok: false, status: 0, why: 'network' });
  });
});
