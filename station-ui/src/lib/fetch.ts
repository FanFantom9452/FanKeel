// station-ui/src/lib/fetch.ts — 各頁讀寫 station 的四個入口。都不丟例外：回 Got<T>，壞在哪寫在 why
// （非 2xx 是回應文字第一行，網路錯是 status 0、why 'network'）。nonce 由呼叫方放進 postForm 的 fields。
export type Got<T> = { ok: true; data: T } | { ok: false; status: number; why: string };

type Sent = { ok: true; status: number; text: string } | { ok: false; status: number; why: string };

// window.fetch 以未綁定的 this 呼叫會丟 Illegal invocation，所以預設值包一層，不是 fetch 本身。
const live: typeof fetch = (input, init) => globalThis.fetch(input, init);

async function send(url: string, init: RequestInit, fetchImpl: typeof fetch = live): Promise<Sent> {
  let r: Response;
  try {
    r = await fetchImpl(url, init);
  } catch {
    return { ok: false, status: 0, why: 'network' };
  }
  const text = await r.text().catch(() => '');
  if (r.ok) return { ok: true, status: r.status, text };
  return { ok: false, status: r.status, why: text.split(/\r?\n/, 1)[0].trim() || 'HTTP ' + r.status };
}

export async function getJson<T>(url: string, fetchImpl?: typeof fetch): Promise<Got<T>> {
  const s = await send(url, { cache: 'no-store' }, fetchImpl);
  if (!s.ok) return s;
  try {
    return { ok: true, data: JSON.parse(s.text) as T };
  } catch {
    return { ok: false, status: s.status, why: 'not json' };
  }
}

export async function getText(url: string, fetchImpl?: typeof fetch): Promise<Got<string>> {
  const s = await send(url, { cache: 'no-store' }, fetchImpl);
  return s.ok ? { ok: true, data: s.text } : s;
}

// 只讀單一句 window.<global> = <json>;（station-data.js）——第一個 = 之後、去掉結尾的 ;，與 parseStation（model.js:27）同一條。
// session detail 是兩句（lib/station.js:1280-1281），JSON.parse 不過、回 not <global>；那個用 getText 加 detailOf（detail.ts）。
export async function getScript<T>(url: string, global: string, fetchImpl?: typeof fetch): Promise<Got<T>> {
  const s = await send(url, { cache: 'no-store' }, fetchImpl);
  if (!s.ok) return s;
  const not: Got<T> = { ok: false, status: s.status, why: 'not ' + global };
  const text = s.text.trim();
  const at = text.indexOf('=');
  if (at < 0 || text.slice(0, at).trim() !== 'window.' + global) return not;
  try {
    const v: unknown = JSON.parse(text.slice(at + 1).replace(/;\s*$/, ''));
    return v !== null && typeof v === 'object' && !Array.isArray(v) ? { ok: true, data: v as T } : not;
  } catch {
    return not;
  }
}

export async function postForm(url: string, fields: Record<string, string>, fetchImpl?: typeof fetch): Promise<Got<string>> {
  const s = await send(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams(fields),
    },
    fetchImpl,
  );
  return s.ok ? { ok: true, data: s.text } : s;
}
