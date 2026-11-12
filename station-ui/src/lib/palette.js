// station-ui/src/lib/palette.js — ⌘K 的四組（design §5）：等你 → 執行中 → 頁面 → 動作。cmdk 用 value 過濾，
// 所以每個 value 都是唯一的，session 的 value 帶著 id、任務與專案名。
import { PAGES } from './model.js';

/**
 * @typedef {{ key: string, kind: 'gate'|'href'|'theme'|'reload', label: string, hint: string|null,
 *   value: string, id?: string, href?: string, sub?: string|null }} PaletteItem
 * @typedef {{ heading: string, items: PaletteItem[] }} PaletteGroup
 */

const join = (...parts) => parts.filter(Boolean).join(' ');

/**
 * @param {import('./model.js').WaitingCard[]|null|undefined} waiting
 * @param {import('./model.js').RunningRow[]|null|undefined} running
 * @returns {PaletteGroup[]} 空的組不列。
 */
export function paletteGroups(waiting, running) {
  /** @type {PaletteGroup[]} */
  const groups = [
    {
      heading: '等你',
      items: (waiting || []).map((c) => ({
        key: 'w:' + c.id,
        kind: 'gate',
        id: c.id,
        label: c.question || c.task || c.id.slice(0, 8),
        // Gates at one stage ask the same question, so the session name is what tells the rows apart.
        sub: c.question ? c.task : null,
        hint: join(c.project, c.id.slice(0, 8)) || null,
        value: join('等你', c.task, c.project, c.id, c.question),
      })),
    },
    {
      heading: '執行中',
      items: (running || []).map((r) => ({
        key: 'r:' + r.id,
        kind: 'href',
        href: '/#/s/' + encodeURIComponent(r.id),
        label: r.task || '未命名的任務',
        hint: join(r.project, r.stage, r.id.slice(0, 8)) || null,
        value: join('執行中', r.task, r.project, r.id),
      })),
    },
    {
      heading: '頁面',
      items: PAGES.map((p) => ({
        key: 'p:' + p.key,
        kind: 'href',
        href: p.href,
        label: p.label,
        hint: p.key === 'now' ? null : '舊版',
        value: join('頁面', p.label, p.key),
      })),
    },
    {
      heading: '動作',
      items: [
        { key: 'a:theme', kind: 'theme', label: '切換深色／淺色', hint: null, value: '動作 主題 theme 深色 淺色' },
        { key: 'a:reload', kind: 'reload', label: '現在重新讀取資料', hint: null, value: '動作 重新讀取 reload' },
        { key: 'a:old', kind: 'href', href: '/', label: '開舊版 station', hint: null, value: '動作 舊版 old station' },
      ],
    },
  ];
  return groups.filter((g) => g.items.length > 0);
}
