// station-ui/src/lib/settings.test.ts — F9 設定頁的純函式：機器層現值、phone.hold、手機與 peer、機器層 POST /profile。
import { describe, expect, it, vi } from 'vitest';
import { clock, holdOk, machineOf, mval, newDevice, peersOf, saveMachine } from './settings';

describe('settings', () => {
  it('reads the machine values as strings; nothing loaded is an empty machine', () => {
    const m = machineOf({ sessions: [], profiles: { machine: { values: { 'phone.hold': 600, 'ui.lang': 'zh', tags: ['a', 'b'] } } } });
    expect([mval(m, 'phone.hold'), mval(m, 'ui.lang'), mval(m, 'tags'), mval(m, 'station.remote')]).toEqual(['600', 'zh', 'a,b', '']);
    expect(machineOf(null)).toEqual({});
  });
  it('profiles without a machine layer is an empty machine', () => {
    expect(machineOf({ sessions: [], profiles: {} })).toEqual({});
  });
  it('a null value reads as empty, not "null"', () => {
    expect(mval({ 'ui.lang': null }, 'ui.lang')).toBe('');
  });
  it('phone.hold takes whole seconds from 1 to 1800', () => {
    expect(['1', '1800', '0', '1801', '9.5', '', '1e2', ' 5'].map(holdOk)).toEqual([true, true, false, false, false, false, false, false]);
  });
  it('of two new devices the later paired one is the new device, whatever the order', () => {
    const d = (id: string, paired: number) => ({ id, name: id, paired, seen: paired });
    expect(newDevice([d('a', 1)], [d('a', 1), d('b', 2), d('c', 3)])?.id).toBe('c');
    expect(newDevice([d('a', 1)], [d('c', 3), d('b', 2), d('a', 1)])?.id).toBe('c');
  });
  it('a peer url that does not parse is left out without throwing', () => {
    expect(peersOf({ machines: [{ name: 'bad', url: 'not a url' }, { name: 'nas', url: 'https://nas.tail1234.ts.net/m' }] }))
      .toEqual([{ name: 'nas', dnsName: 'nas.tail1234.ts.net', paired: true }]);
  });
  it('a peer with no name is named by the first DNS label', () => {
    expect(peersOf({ machines: [{ name: '', url: 'https://Box-1.tail1234.ts.net/m' }] }))
      .toEqual([{ name: 'box-1', dnsName: 'box-1.tail1234.ts.net', paired: true }]);
  });
  it('machines that is not a list gives no peers', () => {
    expect(peersOf({ machines: { nas: { url: 'https://nas.tail1234.ts.net/m' } } })).toEqual([]);
  });
  it('clock of NaN is the dash', () => {
    expect(clock(NaN)).toBe('—');
  });
  it('the new device is the one not seen before; peers leave out this machine', () => {
    const d = (id: string, paired: number) => ({ id, name: id, paired, seen: paired });
    expect(newDevice([d('a', 1)], [d('a', 1), d('b', 2)])?.id).toBe('b');
    expect(newDevice([d('a', 1)], [d('a', 1)])).toBeNull();
    expect(peersOf({ machines: [{ me: true, name: 'desk', url: null }, { name: 'lab-pc', url: 'https://Lab-PC.tail1234.ts.net/m', state: 'unpaired' }, { name: 'nas', url: 'https://nas.tail1234.ts.net/m', state: 'on' }] }))
      .toEqual([{ name: 'lab-pc', dnsName: 'lab-pc.tail1234.ts.net', paired: false }, { name: 'nas', dnsName: 'nas.tail1234.ts.net', paired: true }]);
    expect(peersOf(null)).toEqual([]);
  });
  it('clock shows hours and minutes, a dash when there is no time', () => {
    expect([clock(new Date(2026, 10, 17, 9, 5).getTime()), clock(null)]).toEqual(['09:05', '—']);
  });
  it('saveMachine posts one key/value on the machine scope with the nonce, and says why a refusal failed', async () => {
    const ok = vi.fn(async () => ({ ok: true, status: 200, text: async () => 'written\n' }) as Response);
    expect(await saveMachine('phone.hold', '900', 'n1', ok)).toEqual({ ok: true, data: 'written\n' });
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
    const body = init.body as URLSearchParams;
    expect([url, init.method, body.get('nonce'), body.get('scope'), body.get('project'), body.getAll('key'), body.getAll('value')])
      .toEqual(['/profile', 'POST', 'n1', 'machine', null, ['phone.hold'], ['900']]);
    const no = vi.fn(async () => ({ ok: false, status: 400, text: async () => 'not a profile key/value: ui.lang=fr\nmore' }) as Response);
    expect(await saveMachine('ui.lang', 'fr', 'n1', no)).toEqual({ ok: false, status: 400, why: 'not a profile key/value: ui.lang=fr' });
  });
});
