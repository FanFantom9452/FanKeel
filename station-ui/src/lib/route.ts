// station-ui/src/lib/route.ts — station v2 的 hash 路由：#/… 對到 8 個頁面鍵；舊網址（home、live、list、p、weekly）由 parseRoute 轉到新頁。
// hrefOf 是 parseRoute 的反函式；它也收舊鍵，寫出的是新網址，讓還沒改的頁照樣連得到。各頁元件的 props 也在這裡（PageProps）。
import type { Session } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';

export type PageKey = 'now' | 'session' | 'gate' | 'sessions' | 'projects' | 'spend' | 'docs' | 'settings';
type OldKey = 'home' | 'live' | 'list' | 'project' | 'weekly';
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
  if (head === 'projects' || (head === 'p' && rest[0])) return to('projects', rest);
  if (head === 'spend') return to('spend', SPEND_TABS.has(rest[0]) ? [rest[0]] : []);
  if (head === 'weekly') {
    // 舊 #/weekly/<until>：週報是文件的一個分頁，那一期放在 query.until。
    query.set('tab', 'weekly');
    if (rest[0]) query.set('until', rest[0]);
    return to('docs');
  }
  if (head === 'docs') return to('docs', rest[0] === 'prose' ? ['prose'] : []);
  if (head === 'sessions' || head === 'list') return to('sessions');
  if (head === 'settings') return to('settings');
  return to('now');
}

const join = (parts: string[]) => parts.map(encodeURIComponent).join('/');

export function hrefOf(page: PageKey | OldKey, ...parts: string[]): string {
  if (page === 'now' || page === 'home' || page === 'live') return '#/';
  if (page === 'session') return '#/s/' + join(parts);
  if (page === 'gate') return '#/s/' + join(parts.slice(0, 1)) + '/gate';
  if (page === 'list') return '#/sessions';
  if (page === 'project') return '#/' + join(['projects', ...parts]);
  if (page === 'weekly') return '#/docs?tab=weekly' + (parts[0] ? '&until=' + encodeURIComponent(parts[0]) : '');
  return '#/' + join([page, ...parts]);
}
