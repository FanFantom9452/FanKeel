// station-ui/src/lib/route.ts — station 的 hash 路由（spec §1）：四分頁 now、work、files、review 加偏好 prefs；舊 8 頁的網址由 parseRoute 轉到新頁。
// legacy 與 parts 是過渡用：還沒換成新頁的舊元件（Session、GatePage、Sessions、Projects、Spend、Docs、Settings）照舊讀 parts，App 照 legacy 挑它；回顧（週報、文件健康以外）沒有舊頁，legacy 是 null。
// hrefOf 收新鍵寫新網址；收舊鍵照舊寫舊網址（舊元件與它們的測試不必動），parseRoute 再轉。各頁元件的 props 也在這裡（PageProps）。
import type { Session } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';

export type PageKey = 'now' | 'work' | 'files' | 'review' | 'prefs';
export type LegacyKey = 'now' | 'session' | 'gate' | 'sessions' | 'projects' | 'spend' | 'docs' | 'settings';
export type Route = { page: PageKey; id?: string; tab?: string; query: URLSearchParams; legacy: LegacyKey | null; parts: string[] };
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

export const PAGE_KEYS: readonly PageKey[] = ['now', 'work', 'files', 'review', 'prefs'];
const SPEND_TABS = new Set(['quota7', 'quota5h']);
// 舊 session 分頁名 ↔ 工作分頁鍵（WorkTab.key：diff、gate、dispatch、trail、chat）。
const TO_NEW: Record<string, string> = { talk: 'chat', timeline: 'trail' };
const TO_OLD: Record<string, string> = { chat: 'talk', trail: 'timeline' };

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
  const to = (page: PageKey, legacy: LegacyKey | null, parts: string[] = [], id?: string, tab?: string): Route =>
    ({ page, legacy, parts, query, ...(id ? { id } : {}), ...(tab ? { tab } : {}) });
  const work = (id: string, tab: string | undefined, more: string[]) => {
    if (tab === 'gate' && more.length === 0) return to('work', 'gate', [id], id, tab);
    return to('work', 'session', [id, ...(tab && tab !== 'diff' ? [TO_OLD[tab] ?? tab] : []), ...more], id, tab);
  };
  // TODO 在工作左欄：?left=todo&project=<pkey>&todo=<id>；舊 Projects 讀 [pkey, 'todo', id]。
  const todo = () => {
    query.set('left', 'todo');
    const pk = query.get('project');
    const t = query.get('todo');
    return to('work', 'projects', pk ? [pk, ...(t === null ? [] : ['todo', ...(t ? [t] : [])])] : []);
  };
  const files = (tab: string | undefined) => {
    if (query.get('tab') === 'weekly') return to('review', 'docs', [], undefined, 'weekly');
    if (query.get('health') === '1') return to('review', 'docs', [], undefined, 'health');
    return to('files', 'docs', tab === 'prose' ? ['prose'] : [], undefined, tab);
  };
  // 回顧子分頁：overview、dashboard、explore、spend、weekly、health；weekly、health 還由舊 Docs 畫，其餘沒有舊頁。
  const review = (tab: string | undefined, more: string[]) => {
    if (tab === 'weekly') query.set('tab', 'weekly');
    if (tab === 'health') query.set('health', '1');
    if (tab === 'weekly' || tab === 'health') return to('review', 'docs', [], undefined, tab);
    return to('review', null, tab === 'spend' && SPEND_TABS.has(more[0]) ? [more[0]] : [], undefined, tab);
  };
  switch (head) {
    case 's':
      return rest[0] ? work(rest[0], TO_NEW[rest[1]] ?? rest[1], rest.slice(2)) : to('now', 'now');
    case 'work':
      if (rest[0]) return work(rest[0], rest[1], rest.slice(2));
      return query.get('left') === 'todo' ? todo() : to('work', 'sessions');
    case 'sessions':
    case 'list':
      return to('work', 'sessions');
    case 'p':
    case 'projects':
      if (head === 'p' && !rest[0]) return to('now', 'now');
      if (rest[0]) query.set('project', rest[0]);
      if (rest[1] === 'todo') query.set('todo', rest[2] ?? '');
      return todo();
    case 'files':
      return files(rest[0]);
    case 'docs': {
      // 舊 #/docs 是文件的已算繪檢視：檔案頁 mode=doc（轉到回顧的週報、文件健康不帶 mode）。
      const r = files(rest[0] === 'prose' ? 'prose' : undefined);
      if (r.page === 'files' && !query.has('mode')) query.set('mode', 'doc');
      return r;
    }
    case 'weekly':
      // 舊 #/weekly/<until>：週報在回顧，那一期放在 query.until。
      query.set('tab', 'weekly');
      if (rest[0]) query.set('until', rest[0]);
      return to('review', 'docs', [], undefined, 'weekly');
    case 'review':
      return review(rest[0], rest.slice(1));
    case 'spend':
      return review('spend', rest);
    case 'settings':
      return to('prefs', 'settings');
    case 'prefs':
      return to('prefs', 'settings', [], undefined, rest[0]);
    default:
      return to('now', 'now');
  }
}

const join = (parts: string[]) => parts.map(encodeURIComponent).join('/');

// 新鍵：work 是 [id, tab]；files、review、prefs 沒有 id，tab 放第三個參數（第二個傳 undefined）。
export function hrefOf(page: PageKey, id?: string, tab?: string): string;
export function hrefOf(page: LegacyKey, ...parts: string[]): string;
export function hrefOf(page: PageKey | LegacyKey, ...args: (string | undefined)[]): string {
  const parts = args.filter((x): x is string => Boolean(x));
  if (page === 'now') return '#/';
  if (page === 'session') return '#/s/' + join(parts);
  if (page === 'gate') return '#/s/' + join(parts.slice(0, 1)) + '/gate';
  return '#/' + join([page, ...parts]);
}

// 換掉 hash 裡一個 query 鍵（null 或空字串就拿掉），路徑與其他鍵不動；頂列專案切換用它帶 ?project=。
export function withQuery(hash: string, key: string, value: string | null): string {
  const raw = hash.replace(/^#/, '') || '/';
  const q = raw.indexOf('?');
  const query = new URLSearchParams(q < 0 ? '' : raw.slice(q + 1));
  if (value) query.set(key, value);
  else query.delete(key);
  const s = query.toString();
  return '#' + (q < 0 ? raw : raw.slice(0, q)) + (s ? '?' + s : '');
}
