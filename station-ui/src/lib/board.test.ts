// station-ui/src/lib/board.test.ts — lib/board.ts 的純函式與端點讀寫。
import { describe, expect, it, vi } from 'vitest';
import {
  boxOfSvg, cleanPath, fileOf, lastLive, merge, newId, nonceOf, opFor, panBy, pctOf, postBoard, readBoard, startView,
  stepZoom, textFor, toChanges, zoomAt,
} from '@/lib/board';
import type { BoardState, RawChange } from '@/lib/board';

const ch = (o: Partial<RawChange>): RawChange => ({ at: 1, kind: 'edit', text: 't', target: null, inverse: null, sent: false, dropped: false, ...o });
const res = (ok: boolean, status: number, text: string) => vi.fn(async () => ({ ok, status, text: async () => text }) as unknown as Response);

describe('lib/board changes', () => {
  it('keeps only live rows and names the node each one touched', () => {
    const list = [
      ch({ kind: 'mark', target: 'n3', text: '標記 n3：看這裡' }),
      ch({ inverse: { ops: [{ op: 'del', id: 'e2' }] } }),
      ch({ inverse: { ops: [{ op: 'add', rec: { node: 'n9' } }] } }),
      ch({ sent: true }),
      ch({ dropped: true }),
    ];
    expect(toChanges(list)).toEqual([
      { node: 'n3', kind: 'mark', text: '標記 n3：看這裡' }, { node: 'e2', kind: 'edit', text: 't' }, { node: 'n9', kind: 'edit', text: 't' },
    ]);
    expect(lastLive(list)).toBe(2);
    expect(lastLive([ch({ dropped: true })])).toBe(-1);
  });
});

describe('lib/board edits', () => {
  it('writes the batch and the change text the station records', () => {
    expect(opFor({ t: 'dir', id: 'v', dir: 'BT' })).toEqual({ ops: [{ op: 'set', id: 'v', f: { dir: 'TB', flip: true } }] });
    expect(opFor({ t: 'add-edge', id: 'e1', view: 'v', from: 'a', to: 'b', loop: true }).ops[0].rec)
      .toEqual({ edge: 'e1', in: 'v', from: 'a', to: 'b', arrow: 'end', dash: true });
    expect(opFor({ t: 'delete', id: 'a' })).toEqual({ ops: [{ op: 'del', id: 'a' }] });
    expect(opFor({ t: 'move', id: 'a', x: 1, y: 2, w: 3, h: 4 })).toEqual({ ops: [{ op: 'set', id: 'a', f: { x: 1, y: 2, w: 3, h: 4 } }] });
    expect(textFor({ t: 'rename', id: 'a', label: '乙' }, '甲')).toBe('改名 a：甲 → 乙');
    expect(textFor({ t: 'rename', id: 'e1', label: '是', edge: true }, '否')).toBe('改連線 e1 文字：否 → 是');
    expect(textFor({ t: 'add-edge', id: 'e1', view: 'v', from: 'a', to: 'b', loop: false })).toBe('新增連線 a → b');
    expect(textFor({ t: 'dir', id: 'v', dir: 'TB' })).toBe('排版改成由上往下');
  });
  it('picks an id no view of the board uses yet', () => {
    const st = { svg: null, views: [{ svg: '<g data-id="n1"></g><g data-id="n2"></g>' }] } as unknown as BoardState;
    expect(newId('n', st)).toBe('n3');
    expect(newId('e', st)).toBe('e1');
  });
});

describe('lib/board view', () => {
  it('zooms about a point and stops at 67 percent', () => {
    const vb = { x: 0, y: 0, w: 400, h: 200, s: 1 };
    expect(zoomAt(vb, 2, 100, 50)).toEqual({ x: 50, y: 25, w: 200, h: 100, s: 2 });
    expect(stepZoom(vb, 1, 400, 200).s).toBe(1.25);
    expect(stepZoom(vb, -1, 400, 200).s).toBe(0.8);
    expect(stepZoom({ ...vb, s: 0.67 }, -1, 400, 200).s).toBe(0.67);
    expect(zoomAt({ ...vb, s: 0.4 }, 0.1, 0, 0).s).toBe(0.4);
  });
  it('starts readable, pans in board units and names the zoom', () => {
    expect(startView([0, 0, 400, 200], { width: 800, height: 400 })).toBeNull();
    expect(startView([0, 0, 4000, 200], { width: 800, height: 400 })).toEqual({ x: 0, y: (200 - 400 / 0.86) / 2, w: 800 / 0.86, h: 400 / 0.86, s: 0.86 });
    expect(panBy({ x: 0, y: 0, w: 10, h: 10, s: 2 }, 20, -10)).toEqual({ x: -10, y: 5, w: 10, h: 10, s: 2 });
    expect([pctOf(null), pctOf({ x: 0, y: 0, w: 1, h: 1, s: 1.25 })]).toEqual(['依寬度', '125%']);
    expect(boxOfSvg('<svg viewBox="-40 -24 1050 520">')).toEqual([-40, -24, 1050, 520]);
  });
  it('keeps only the views the board has', () => {
    const st = { root: 'main', views: [{ id: 'main' }, { id: 'd1' }] } as unknown as BoardState;
    expect(cleanPath(['main', 'gone'], st)).toEqual(['main']);
    expect(cleanPath(['main', 'd1'], st)).toEqual(['main', 'd1']);
    expect(cleanPath([], st)).toEqual(['main']);
  });
});

describe('lib/board station', () => {
  it('posts to the board without .json and says why a write was refused', async () => {
    const f = res(false, 422, '{"errors":[{"code":"bad-ref","message":"no node x"}]}');
    expect(await postBoard('/station/board/s1/p.json', { op: 'drop', at: '0' }, 'n0', f)).toEqual({ ok: false, status: 422, why: 'no node x' });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect([url, init.method, String(init.body)]).toEqual(['/station/board/s1/p', 'POST', 'nonce=n0&op=drop&at=0']);
  });
  it('says the station is unreachable when the body read fails', async () => {
    const cut = vi.fn(async () => ({ ok: true, status: 200, text: async () => { throw new Error('reset'); } }) as unknown as Response);
    expect(await postBoard('/station/board/s1/p.json', { op: 'drop', at: '0' }, 'n0', cut)).toEqual({ ok: false, status: 0, why: '連不到 station' });
  });
  it('reads, keeps the last drawing and finds the nonce', async () => {
    const down = vi.fn(async () => { throw new Error('down'); });
    expect(await readBoard('/x.json', down as unknown as typeof fetch)).toEqual({ ok: false, status: 0, why: '連不到 station' });
    expect(await readBoard('/x.json', res(false, 409, 'not at a gate\nmore'))).toEqual({ ok: false, status: 409, why: 'not at a gate' });
    const prev = { svg: '<svg></svg>', views: [] } as unknown as BoardState;
    expect(merge(prev, { svg: null, views: null } as unknown as BoardState)).toMatchObject({ svg: '<svg></svg>', views: [] });
    expect([nonceOf('window.STATION = {"nonce":"abc","sessions":[]};'), nonceOf('not a script')]).toEqual(['abc', '']);
    expect(fileOf('/station/board/s1/plan%20v2.json')).toBe('plan v2.board');
  });
});
