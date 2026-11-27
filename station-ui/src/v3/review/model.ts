// station-ui/src/v3/review/model.ts — 回顧總覽（spec §6、mockup-F5.html）的純函式：期間、四個大數字、其他指標、重點、每週長條。
// 資料只有 /station/review.json、/station/docs-health 與 /station/v3/now.json 的 quota；不讀 v2 的資料檔。
import type { ReviewData, ReviewTask } from '@/lib/review';
import type { NowPayload } from '../types';

export const DAY = 864e5;
export type Tone = 'good' | 'bad' | 'flat';
export type Days = 7 | 30 | 90;
export type Health = { at: string; projects: { pkey: string; name: string; files: number; cells: Record<string, { n: number } | null> }[] };
export type Quota = NowPayload['quota'][number];
export type MetricKey = 'usd' | 'ms' | 'gateWaitMs' | 'backs';
export type TaskPick = MetricKey | 'landed' | 'total';
export type Pick = TaskPick | 'quota' | 'health';
export type Big = { k: 'landed' | 'quota' | 'health' | 'total'; label: string; v: string; unit: string; tone: Tone; s: string; go: string; goL: string };
export type Small = { k: MetricKey; label: string; v: string; d: string | null; tone: Tone; up: boolean; title: string };
export type Insight = { tone: Tone; text: string; n: string; href: string; tab: string };
export type Week = { s: number; now: boolean; v: number | null; n: number };
const PICKS: Pick[] = ['landed', 'quota', 'health', 'total', 'usd', 'ms', 'gateWaitMs', 'backs'];
export const KIND_LABEL: Record<string, string> = { drift: '要重讀', landed: '可歸檔', index: '索引要改', diagram: '圖缺檔', flows: '舊流程圖', broken: '壞連結' };
/** 週報、文件健康、探索與用量與額度還是今天的頁（spec §6 最後一點）。 */
export const V2 = '/#/review/';
const WD = '日一二三四五六';

export const daysOf = (q: URLSearchParams): Days => ({ '7d': 7, '90d': 90 } as Record<string, Days>)[q.get('p') ?? ''] ?? 30;
export const pickOf = (q: URLSearchParams): Pick => PICKS.find((k) => k === q.get('pick')) ?? 'usd';
export function windowOf(days: number, now: number) {
  const d = new Date(now); d.setHours(0, 0, 0, 0); const from = d.getTime() - (days - 1) * DAY;
  return { from, to: d.getTime() + DAY - 1, prevFrom: from - days * DAY, prevTo: from - 1 };
}
/** 落地那天在期間裡的任務：停在 land 且結束（landed），和首頁「今日落地」同一條規則；中途停掉的不算。 */
export const landedIn = (ts: ReviewTask[], from: number, to: number) => ts.filter((t) => t.landed && t.ended != null && t.ended >= from && t.ended <= to);
/** '0.246.0' → '0.24x'：十個小版本一條版本線，和今天回顧頁的版本下拉同一條規則（components/Review.tsx bandOf；v3 不 import v2 的程式）。 */
export const bandOf = (v: string) => { const m = /^(\d+)\.(\d+)/.exec(v); return m ? m[1] + '.' + Math.floor(+m[2] / 10) + 'x' : v; };
/** 下拉的版本線，新的在前：versions 依發版日由舊到新，版本線跟著日期走。 */
export const bandsOf = (versions: ReviewData['versions']) => [...new Set(versions.map((x) => bandOf(x.version)))].reverse();
export const bandsIn = (q: URLSearchParams) => (q.get('v') ?? '').split(',').filter(Boolean);
/** 只留版本在挑中的版本線裡的任務；沒挑就是全部。沒有版本的任務只在全部版本裡。 */
export const inBands = (ts: ReviewTask[], picked: string[]) => (picked.length ? ts.filter((t) => t.version != null && picked.includes(bandOf(t.version))) : ts);
/** 明細涵蓋：每一站的 agent 花費都拆得出類型（或沒有 agent 花費）的任務數；transcript 不在了就只剩每站合計。 */
export const coveredOf = (ts: ReviewTask[]) => ts.filter((t) => t.stages.every((s) => s.agentUsd === 0 || Object.keys(s.types).length > 0)).length;
const median = (xs: number[]): number | null => { if (!xs.length) return null; const v = [...xs].sort((a, b) => a - b), m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
export const num = (v: number) => Math.round(v).toLocaleString('en-US');
export const money = (v: number) => '$' + (v >= 100 ? num(v) : v.toFixed(2));
export const when = (t: number) => { const d = new Date(t), p = (x: number) => String(x).padStart(2, '0'); return '週' + WD[d.getDay()] + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
const priced = (ts: ReviewTask[]) => ts.filter((t) => t.priced);
const sumUsd = (ts: ReviewTask[]) => priced(ts).reduce((s, t) => s + t.usd, 0);
const toneOf = (d: number | null): Tone => (d == null || Math.abs(d) < 0.05 ? 'flat' : d < 0 ? 'good' : 'bad');
const pctText = (d: number) => Math.abs(Math.round(d * 100)) + '%';

/** 一群任務在一個指標的值：沒量到花費（priced: false）、沒量到等待（null）的不算；退回率是有退回的比例。 */
export function valueOf(k: TaskPick, ts: ReviewTask[]): { v: number | null; n: number } {
  if (k === 'landed') return { v: ts.length, n: ts.length };
  if (k === 'total') { const p = priced(ts); return { v: p.length ? sumUsd(p) : null, n: p.length }; }
  if (k === 'backs') return { v: ts.length ? ts.filter((t) => t.backs > 0).length / ts.length : null, n: ts.length };
  const xs = ts.flatMap((t) => (k === 'usd' ? (t.priced ? [t.usd] : []) : k === 'ms' ? [t.ms] : t.gateWaitMs == null ? [] : [t.gateWaitMs]));
  return { v: median(xs), n: xs.length };
}
export const fmt = (k: Pick, v: number | null): string => (v == null ? '—' : k === 'usd' || k === 'total' ? money(v) : k === 'backs' ? Math.round(v * 100) + '%'
  : k === 'ms' || k === 'gateWaitMs' ? (v < 36e5 ? Math.round(v / 6e4) + ' 分' : (v / 36e5).toFixed(1) + ' 時') : String(v));

const SMALL: [MetricKey, string, string][] = [
  ['usd', '$/任務', '每個落地任務的花費中位數，主 session 加全部 subagent'], ['ms', '時長', '每個落地任務從開始到 land 的中位數，含等你的時間'],
  ['gateWaitMs', 'gate 等你', '每個落地任務停在關卡等你回答的中位數'], ['backs', '退回率', '有退回上一站的任務比例']];
export function smallOf(cur: ReviewTask[], prev: ReviewTask[]): Small[] {
  return SMALL.map(([k, label, hint]) => {
    const c = valueOf(k, cur), p = valueOf(k, prev);
    const d = c.v == null || p.v == null || !p.n ? null : k === 'backs' ? c.v - p.v : p.v ? c.v / p.v - 1 : null;
    const text = d == null ? null : (d >= 0 ? '+' : '−') + Math.abs(Math.round(d * 100)) + (k === 'backs' ? ' 點' : '%');
    return { k, label, v: fmt(k, c.v), d: text, tone: toneOf(d), up: (d ?? 0) > 0, title: hint + (d == null ? '；前期沒有紀錄' : '') + '；n=' + c.n + (p.n ? '，前期 n=' + p.n : '') };
  });
}

/** 7d 用得最多的帳號；照速度會在重設前用完就是 out。 */
export function quotaOf(q: Quota[] | null) {
  const read = (q ?? []).filter((a) => a.w7.pct != null).sort((a, b) => b.w7.pct! - a.w7.pct!);
  const tail = (a: Quota) => { const w = a.w7, out = w.runOutAt != null && (w.resetAt == null || w.runOutAt < w.resetAt); return { out, tail: out ? '約' + when(w.runOutAt!) + ' 用完' : w.resetAt != null ? when(w.resetAt) + ' 重設' : '重設時間不明' }; };
  if (!read.length) return null;
  return { top: read[0], pct: read[0].w7.pct!, ...tail(read[0]), rest: read.slice(1).map((a) => a.name + ' 已用 ' + a.w7.pct + '%，' + tail(a).tail) };
}
/** 每個專案六種要處理的條數加總，最多的那種是 worst；多的在前。 */
export function healthOf(h: Health) {
  const all = h.projects.map((p) => {
    const cells = Object.fromEntries(Object.keys(KIND_LABEL).map((k) => [k, p.cells[k]?.n ?? 0]));
    return { name: p.name, cells, sum: Object.values(cells).reduce((a, b) => a + b, 0), worst: Object.keys(cells).reduce((a, b) => (cells[b] > cells[a] ? b : a)) };
  }).sort((a, b) => b.sum - a.sum);
  return { n: all.length, sick: all.filter((p) => p.sum > 0), at: Date.parse(h.at) };
}

export function bigOf(cur: ReviewTask[], prev: ReviewTask[], days: Days, h: Health | null, q: Quota[] | null): Big[] {
  const a = cur.length, b = prev.length, qa = quotaOf(q), hs = h && healthOf(h), top = hs?.sick[0], c = sumUsd(cur), p = sumUsd(prev);
  return [
    { k: 'landed', label: '落地', v: String(a), unit: '個任務', tone: 'flat', s: `近 ${days} 天落地 ${a} 個，` + (a === b ? `和前 ${days} 天一樣` : `比前 ${days} 天${a > b ? '多' : '少'} ${Math.abs(a - b)} 個`), go: V2 + 'weekly', goL: '到週報看做了什麼' },
    { k: 'quota', label: '額度 7d', v: qa ? String(100 - qa.pct) : '—', unit: qa ? '% 剩下' : '', tone: qa?.out ? 'bad' : 'flat', s: qa ? qa.top.name + ' 已用 ' + qa.pct + '%，' + qa.tail : '還沒有 7d 讀數：帳號的 session 跑起來，pane 才會寫', go: V2 + 'spend?view=use', goL: '到花費看用量與額度' },
    { k: 'health', label: '文件健康', v: hs ? String(hs.sick.length) : '—', unit: hs ? '/' + hs.n + ' 個專案要處理' : '', tone: !hs ? 'flat' : top ? 'bad' : 'good', s: !hs ? '檢查中：每個專案要幾秒' : top ? `最嚴重是 ${top.name}：${num(top.cells[top.worst])} 條${KIND_LABEL[top.worst]}` : '每個專案的文件都沒有問題', go: V2 + 'health', goL: '到文件健康逐條修' },
    { k: 'total', label: '花費', v: '$' + num(c), unit: '', tone: toneOf(p ? c / p - 1 : null), s: `近 ${days} 天落地的任務花了 $${num(c)}，` + (p ? `比前 ${days} 天${c >= p ? '多' : '少'} $${num(Math.abs(c - p))}` : `前 ${days} 天沒有紀錄`), go: '#/review/spend?days=' + days, goL: '到花費拆開看' },
  ];
}

function topText(m: Map<string, number>, n: number) {
  const xs = [...m].sort((a, b) => b[1] - a[1]), rest = xs.slice(n);
  return xs.slice(0, n).map(([k, v]) => k + ' ' + num(v)).join('、') + (rest.length ? `、其他 ${rest.length} 個專案 ${num(rest.reduce((s, x) => s + x[1], 0))}` : '');
}
/** 重點：每句帶 n 與證明它的那頁，注意（bad）的排在前面。 */
export function insightsOf(data: ReviewData, h: Health | null, q: Quota[] | null, days: Days, now: number): Insight[] {
  const out: Insight[] = [], add = (tone: Tone, text: string, n: string, href: string, tab: string) => out.push({ tone, text, n, href, tab });
  const w = windowOf(days, now), cur = landedIn(data.tasks, w.from, w.to), prev = landedIn(data.tasks, w.prevFrom, w.prevTo), spend = '#/review/spend?days=' + days;
  const qa = quotaOf(q), hs = h && healthOf(h);
  if (qa) add(qa.out ? 'bad' : 'flat', qa.top.name + ' 的 7d 額度已用 ' + qa.pct + '%，' + (qa.out ? '照這速度' : '') + qa.tail, qa.rest.join('；') || '只有這個帳號有讀數', V2 + 'spend?view=use', '用量與額度');
  if (hs?.sick.length) { const t = hs.sick[0]; add('bad', `${hs.sick.length} 個專案的文件要處理，${t.name} 最多：${num(t.cells[t.worst])} 條${KIND_LABEL[t.worst]}`, `${hs.sick.length}/${hs.n} 個專案 · ${when(hs.at).slice(3)} 檢查`, V2 + 'health', '文件健康'); }
  const rel = [...data.versions].reverse().find((v) => v.date >= w.from && v.date <= w.to);
  if (rel) {
    const af = valueOf('usd', cur.filter((t) => t.ended! >= rel.date)), bf = valueOf('usd', cur.filter((t) => t.ended! < rel.date));
    if (af.n >= 5 && bf.n >= 5 && af.v != null && bf.v) { const d = af.v / bf.v - 1; add(toneOf(d), `${rel.version} 發版後，每個任務的花費${d >= 0 ? '多' : '少'}了 ${pctText(d)}`, `中位數 ${money(bf.v)} → ${money(af.v)} · n=${bf.n} 對 ${af.n}`, spend, '花費'); }
  }
  const cu = valueOf('usd', cur), pu = valueOf('usd', prev);
  if (cu.v != null) { const d = pu.v ? cu.v / pu.v - 1 : null; add(toneOf(d), `每個任務花 ${money(cu.v)}，` + (d == null ? `前 ${days} 天沒有紀錄` : Math.abs(d) < 0.05 ? `和前 ${days} 天差不多` : `比前 ${days} 天${d > 0 ? '多' : '少'} ${pctText(d)}`), `中位數 · 前 ${days} 天 ${fmt('usd', pu.v)} · n=${cu.n} 對 ${pu.n}`, spend, '花費'); }
  const wk = landedIn(data.tasks, now - 7 * DAY, now), by = new Map<string, number>();
  for (const t of wk) by.set(t.project, (by.get(t.project) ?? 0) + 1);
  if (wk.length) add('flat', `近 7 天落地 ${wk.length} 個：` + topText(by, 2), '依落地那天', V2 + 'weekly', '週報');
  const drift = new Map((hs?.sick ?? []).filter((p) => p.cells.drift > 0).map((p) => [p.name, p.cells.drift] as [string, number]));
  const dn = [...drift.values()].reduce((a, b) => a + b, 0);
  if (dn) add('flat', `要重讀的文件 ${num(dn)} 頁：` + topText(drift, 2), '頁面確認後程式又改了', V2 + 'health', '文件健康');
  const pc = priced(cur), total = sumUsd(cur), st = new Map<string, number>();
  for (const t of pc) for (const s of t.stages) st.set(s.stage, (st.get(s.stage) ?? 0) + s.usd);
  const ts = [...st].sort((a, b) => b[1] - a[1])[0];
  if (ts && total > 0) add('flat', `${ts[0]} 站花得最多，占 ${Math.round((100 * ts[1]) / total)}%`, `${money(ts[1])} / ${money(total)}`, spend + '&by=stage', '花費');
  const big = pc.reduce<ReviewTask | null>((m, t) => (!m || t.usd > m.usd ? t : m), null);
  if (big) add('flat', `最貴的一個任務 ${money(big.usd)}：${big.task}`, big.version ?? '沒有版本', spend + '&by=task', '花費');
  if (cur.length > pc.length) add('flat', `${cur.length - pc.length} 個任務沒有花費明細，不算進上面的花費`, `n=${cur.length - pc.length} / ${cur.length}`, V2 + 'explore', '探索');
  return [...out.filter((x) => x.tone === 'bad'), ...out.filter((x) => x.tone !== 'bad')];
}

const sunday = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - d.getDay()); return d.getTime(); };
/** 每週一根（週日起），從期間第一天那週到本週，至少 4 週；值照那週落地的任務算。 */
export function weeksOf(ts: ReviewTask[], k: TaskPick, from: number, now: number): Week[] {
  const last = sunday(now), out: Week[] = [];
  for (let s = Math.min(sunday(from), sunday(last - 21 * DAY)); s <= last; s = sunday(s + 8 * DAY)) {
    const r = valueOf(k, landedIn(ts, s, sunday(s + 8 * DAY) - 1));
    out.push({ s, now: s === last, v: r.v, n: r.n });
  }
  return out;
}
/** 圖上那條虛線：這幾週裡最近一次發版，x 是它在橫軸上的百分比。 */
export function markerOf(versions: ReviewData['versions'], weeks: Week[]) {
  if (!weeks.length) return null;
  const a = weeks[0].s, b = sunday(weeks[weeks.length - 1].s + 8 * DAY), v = [...versions].reverse().find((x) => x.date >= a && x.date < b);
  return v ? { t: v.date, ver: v.version, x: (100 * (v.date - a)) / (b - a) } : null;
}
