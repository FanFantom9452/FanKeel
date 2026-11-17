// station-ui/src/lib/route.ts — station v2 的 hash 路由：#/… 對到 12 個頁面鍵；hrefOf 是 parseRoute 的反函式。
// 各頁元件的 props 也在這裡（PageProps），App（W 組）照它把資料與動作交給每一頁。
import type { Session } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';

export type PageKey = 'home' | 'live' | 'session' | 'gate' | 'sessions' | 'list' | 'spend' | 'projects' | 'project' | 'docs' | 'weekly' | 'settings';
export type Route = { page: PageKey; parts: string[]; query: URLSearchParams };
export type StationData = { sessions: Session[]; nonce?: string; [key: string]: unknown };
export type PageProps = {
  data: StationData | null;
  load: Load;
  now: number;
  route: Route;
  go(hash: string): void;
  reload(): void;
  openGate(id: string): void;
};

// 沒有子路徑的頁：#/<key>，後面多的段不看。
const PLAIN = new Set<string>(['live', 'sessions', 'list', 'projects', 'settings']);
const SPEND_TABS = new Set(['quota7', 'quota5h']);

function decode(seg: string): string {
  try {
    return decodeURIComponent(seg);
  } catch {
    return seg;
  }
}

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#/, '');
  const q = raw.indexOf('?');
  const query = new URLSearchParams(q < 0 ? '' : raw.slice(q + 1));
  const [head, ...rest] = (q < 0 ? raw : raw.slice(0, q)).split('/').filter(Boolean).map(decode);
  const to = (page: PageKey, parts: string[] = []): Route => ({ page, parts, query });
  if (head === 's' && rest[0]) return rest.length === 2 && rest[1] === 'gate' ? to('gate', [rest[0]]) : to('session', rest);
  if (head === 'p' && rest[0]) return to('project', rest);
  if (head === 'spend') return to('spend', SPEND_TABS.has(rest[0]) ? [rest[0]] : []);
  if (head === 'docs') return to('docs', rest[0] === 'prose' ? ['prose'] : []);
  if (head === 'weekly') return to('weekly', rest[0] ? [rest[0]] : []);
  if (head !== undefined && PLAIN.has(head)) return to(head as PageKey);
  return to('home');
}

const join = (parts: string[]) => parts.map(encodeURIComponent).join('/');

export function hrefOf(page: PageKey, ...parts: string[]): string {
  if (page === 'home') return '#/';
  if (page === 'session') return '#/s/' + join(parts);
  if (page === 'gate') return '#/s/' + join(parts.slice(0, 1)) + '/gate';
  if (page === 'project') return '#/p/' + join(parts);
  return '#/' + join([page, ...parts]);
}
