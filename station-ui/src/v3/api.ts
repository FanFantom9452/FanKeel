// station-ui/src/v3/api.ts — v3 唯一打 fetch、送表單的地方（design §3）：每條路徑記住最後的 ETag 與 body，304 回記住的那份；
// usePoll 同一路徑共用一個計時器，首頁與外框都讀 now.json 也只打一次。不 import lib/poll.js 與 lib/spend.ts。
// postForm 加上 /v3 頁 <meta name="fk-nonce"> 的 nonce（scripts/station.js:705）；postAnswer 用關卡自己的 id 與 root 送 POST /answer（:1547）。
import { useEffect, useReducer } from 'react';
import type { GateSummary } from './types';

export const POLL_MS = 3000;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const kept = new Map<string, { etag: string; body: unknown }>();

export async function getJson<T>(path: string): Promise<T> {
  const k = kept.get(path);
  const res = await fetch(path, { cache: 'no-store', headers: k ? { 'If-None-Match': k.etag } : {} });
  if (res.status === 304 && k) return k.body as T;
  if (!res.ok) {
    let why = res.statusText || 'HTTP ' + res.status;
    try {
      const j = (await res.json()) as { error?: string };
      if (j && j.error) why = j.error;
    } catch {
      // 不是 JSON：留狀態字
    }
    throw new ApiError(res.status, why);
  }
  const body = (await res.json()) as T;
  const etag = res.headers.get('ETag');
  if (etag) kept.set(path, { etag, body });
  else kept.delete(path);
  return body;
}

type Poller = { data: unknown; error: string | null; loading: boolean; subs: Set<() => void>; timer: ReturnType<typeof setInterval> | null; busy: boolean };
const pollers = new Map<string, Poller>();

async function tick(path: string, p: Poller) {
  // 前一次還沒回來就跳過這一拍，慢的時候請求不疊起來。
  if (p.busy) return;
  p.busy = true;
  try {
    const data = await getJson(path);
    const changed = data !== p.data || p.error !== null || p.loading;
    p.data = data;
    p.error = null;
    p.loading = false;
    if (changed) p.subs.forEach((f) => f());
  } catch (e) {
    // 讀不到時留著上一份 data，外框靠 error 亮「連線中斷」。
    p.error = e instanceof Error ? e.message : String(e);
    p.loading = false;
    p.subs.forEach((f) => f());
  } finally {
    p.busy = false;
  }
}

export function usePoll<T>(path: string | null, ms = POLL_MS): { data: T | null; error: string | null; loading: boolean } {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!path) return;
    let p = pollers.get(path);
    if (!p) {
      p = { data: null, error: null, loading: true, subs: new Set(), timer: null, busy: false };
      pollers.set(path, p);
    }
    const me = p;
    const sub = () => redraw();
    me.subs.add(sub);
    // render 讀 pollers 在這個 effect 之前；中間有一拍回來就沒通知到這個元件，補畫一次拿最新的。
    redraw();
    if (me.timer === null) {
      void tick(path, me);
      me.timer = setInterval(() => void tick(path, me), ms);
    }
    return () => {
      me.subs.delete(sub);
      if (me.subs.size === 0 && me.timer !== null) {
        clearInterval(me.timer);
        me.timer = null;
      }
    };
  }, [path, ms]);
  const p = path ? pollers.get(path) : undefined;
  return p ? { data: p.data as T | null, error: p.error, loading: p.loading } : { data: null, error: null, loading: path !== null };
}

function nonceOf(): string {
  return document.querySelector<HTMLMetaElement>('meta[name="fk-nonce"]')?.content ?? '';
}

// 頁面送的每張表單都走這裡：nonce 在最前面，Accept 要 JSON（/clear-stale 才回 JSON 而不是轉址，scripts/station.js:615）。
export async function postForm(path: string, fields: Record<string, string>): Promise<{ ok: boolean; status: number; text: string }> {
  const form = new URLSearchParams();
  form.set('nonce', nonceOf());
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  try {
    const res = await fetch(path, { method: 'POST', headers: { Accept: 'application/json' }, body: form });
    return { ok: res.ok, status: res.status, text: await res.text() };
  } catch (e) {
    return { ok: false, status: 0, text: e instanceof Error ? e.message : String(e) };
  }
}

export function postAnswer(gate: GateSummary, answers: Record<string, string>): Promise<{ ok: boolean; status: number; text: string }> {
  return postForm('/answer', { id: gate.id, root: gate.root, answers: JSON.stringify(answers) });
}

// 測試之間清掉記住的 ETag 與計時器。
export function resetApi(): void {
  for (const p of pollers.values()) if (p.timer !== null) clearInterval(p.timer);
  pollers.clear();
  kept.clear();
}
