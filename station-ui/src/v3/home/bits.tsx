// station-ui/src/v3/home/bits.tsx — 首頁與任務清單共用的欄位收法（mockup.html 的 nameHtml、tip、dots、usd）。
import type { Row } from '../types';
import './base.css';

const MIN = 60_000;
const pad = (n: number) => String(n).padStart(2, '0');
const WD = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];

// 等了多久：23 分、8 時 53 分、9 天 1 時
export function dur(ms: number): string {
  const m = Math.max(0, Math.floor(ms / MIN));
  if (m < 60) return m + ' 分';
  const h = Math.floor(m / 60);
  return h < 24 ? h + ' 時 ' + (m % 60) + ' 分' : Math.floor(h / 24) + ' 天 ' + (h % 24) + ' 時';
}
export const usd = (v: number) => (v > 0 && v < 0.01 ? '<$0.01' : '$' + v.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
export const hhmm = (t: number) => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
export const md = (t: number) => { const d = new Date(t); return d.getMonth() + 1 + '/' + d.getDate(); };
export const wdhm = (t: number) => WD[new Date(t).getDay()] + ' ' + hhmm(t);
// 結束時間：今天只寫 HH:MM，別天加 M/D
export const endLabel = (t: number, now: number) => (new Date(t).toDateString() === new Date(now).toDateString() ? hhmm(t) : md(t) + ' ' + hhmm(t));
// 'YYYY-MM-DD' → 'M/D'
export const dayLabel = (day: string) => { const [, m, d] = day.split('-'); return Number(m) + '/' + Number(d); };
// 提示框放全文，封頂 400 字：9,201 字的選項說明不變成 9,201 字的提示框
export const tip = (s: string) => (s.length > 400 ? s.slice(0, 400) + '…（全文在關卡頁）' : s);
export function dotsOf(route: string[], stage: string | null): ('done' | 'now' | 'todo')[] {
  const at = stage ? route.indexOf(stage) : -1;
  return route.map((_, i) => (at >= 0 && i < at ? 'done' : i === at ? 'now' : 'todo'));
}
export function Dots({ route, stage }: { route: string[]; stage: string | null }) {
  return <span className="hm-dots" aria-hidden="true">{dotsOf(route, stage).map((a, i) => <span key={i} className="hm-dot" data-at={a} />)}</span>;
}
// 沒有任務名：說沒有，再接 id（不截）和站
export function Name({ row }: { row: Pick<Row, 'task' | 'sid8' | 'stage' | 'flags'> }) {
  if (row.task) return <b className="clamp2" dir="auto" title={tip(row.task)}>{row.task}</b>;
  const ask = row.flags.ask;
  return (
    <b className="noname" title={ask ? 'ask：只問問題的 session，沒有任務名也沒有路線' : undefined}>
      沒有任務名 <span className="mono">{row.sid8}</span> · {ask ? '只問答（ask）' : row.stage ?? '—'}
    </b>
  );
}
export const Dash = ({ label }: { label: string }) => <span className="dash" aria-label={label}>—</span>;
export const Cost = ({ v }: { v: number | null }) => (v == null ? <Dash label="沒有花費紀錄" /> : <>{usd(v)}</>);
