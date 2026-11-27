// station-ui/src/v3/route.ts — v3 的 hash 路由：#/、#/task/<id>、#/list（mockup 的 #/tasks 也算）、#/gate/<id>、#/review、#/review/spend。
// 沒 id 的 task、gate 與認不得的網址都回首頁；? 之後是 query（例如 project）。
import { useEffect, useMemo, useState } from 'react';

export type V3Page = 'home' | 'task' | 'list' | 'gate' | 'review' | 'spend';
export type V3Route = { page: V3Page; id: string | null; query: URLSearchParams };
type Query = URLSearchParams | Record<string, string> | null;

function decode(seg: string): string {
  try {
    return decodeURIComponent(seg);
  } catch {
    return seg;
  }
}

export function parseV3(hash: string): V3Route {
  const raw = hash.replace(/^#/, '');
  const q = raw.indexOf('?');
  const query = new URLSearchParams(q < 0 ? '' : raw.slice(q + 1));
  const [head, a] = (q < 0 ? raw : raw.slice(0, q)).split('/').filter(Boolean).map(decode);
  if ((head === 'task' || head === 'gate') && a) return { page: head, id: a, query };
  if (head === 'list' || head === 'tasks') return { page: 'list', id: null, query };
  if (head === 'review') return { page: a === 'spend' ? 'spend' : 'review', id: null, query };
  return { page: 'home', id: null, query };
}

const PATH: Record<V3Page, string> = { home: '/', list: '/list', review: '/review', spend: '/review/spend', task: '/task/', gate: '/gate/' };

export function hrefV3(page: V3Page, id?: string | null, query?: Query): string {
  const base = page === 'task' || page === 'gate' ? PATH[page] + encodeURIComponent(id ?? '') : PATH[page];
  const s = query ? new URLSearchParams(query).toString() : '';
  return '#' + base + (s ? '?' + s : '');
}

export function goV3(page: V3Page, id?: string | null, query?: Query): void {
  const h = hrefV3(page, id, query);
  if (location.hash !== h) location.hash = h;
}

export function useV3Route(): V3Route {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return useMemo(() => parseV3(hash), [hash]);
}
