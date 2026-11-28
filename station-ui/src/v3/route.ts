// station-ui/src/v3/route.ts — v3 的 hash 路由：#/、#/task/<id>、#/list（mockup 的 #/tasks 也算）、#/gate/<id>、#/review、#/review/spend。
// 沒 id 的 task、gate 與認不得的網址都回首頁；? 之後是 query（例如 project）。
import { useEffect, useMemo, useState } from 'react';

export type V3Page = 'home' | 'task' | 'list' | 'gate' | 'review' | 'spend';
export type PmTab = 'projects' | 'tasks' | 'reqs' | 'commits' | 'evidence' | 'spend';
export const PM_TABS: PmTab[] = ['projects', 'tasks', 'reqs', 'commits', 'evidence', 'spend'];
export type PmRoute = { tab: PmTab; id: string | null };
// pm：#/pm/<tab> 與 #/pm/tasks/<stamp>（design §3）；page 照舊回 home，V3Page 不加成員（Shell.tsx 的 SHELL 是 Record<V3Page, …>）。
export type V3Route = { page: V3Page; id: string | null; query: URLSearchParams; pm?: PmRoute };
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
  const [head, a, b] = (q < 0 ? raw : raw.slice(0, q)).split('/').filter(Boolean).map(decode);
  if (head === 'pm') {
    const tab = PM_TABS.includes(a as PmTab) ? (a as PmTab) : 'tasks';
    return { page: 'home', id: null, query, pm: { tab, id: tab === 'tasks' && b ? b : null } };
  }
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

/** PM 外框畫哪一 tab、哪個任務（design §3 R11、R18）：#/pm/…；#/、#/gate/<id> 與不帶 ?tab= 的 #/task/<id> 開任務 tab。
 *  #/review/spend 開花費 tab；#/task/<id>?tab=… 是原本的 v3 任務頁，留給檔案、diff、對話、派工；#/list、#/review 照舊。 */
export function pmOf(r: V3Route): PmRoute | null {
  if (r.pm) return r.pm;
  if (r.page === 'home') return { tab: 'tasks', id: null };
  // 花費 tab 包著 ReviewSpend，它的控制項寫 #/review/spend?…（review/Spend.tsx:163），所以這個網址也留在外框裡。
  if (r.page === 'spend') return { tab: 'spend', id: null };
  if (r.page === 'gate' || (r.page === 'task' && !r.query.has('tab'))) return { tab: 'tasks', id: r.id };
  return null;
}

export function hrefPm(tab: PmTab, id?: string | null, query?: Query): string {
  const s = query ? new URLSearchParams(query).toString() : '';
  return '#/pm/' + tab + (tab === 'tasks' && id ? '/' + encodeURIComponent(id) : '') + (s ? '?' + s : '');
}

export function goPm(tab: PmTab, id?: string | null, query?: Query): void {
  const h = hrefPm(tab, id, query);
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
