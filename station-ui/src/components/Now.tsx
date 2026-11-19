// station-ui/src/components/Now.tsx — 「現在」（spec §2；synthesis.html 的 now-* 區塊）。
// 由上到下：gate 卡（選項直接送、展開進工作 › Gate）、撞檔、停了沒收、在跑（今日花費占比條）、各帳號 5h／7d 額度環、今日落地。
// 上半是純函式（Now.test.tsx 直接測），下半是畫面；頁由模組頂層 registerPage('now', …) 掛上，App.tsx 不動。
import { useState } from 'react';
import { toast } from 'sonner';
import { Activity, ChevronRight, CircleAlert, Coins, Eye, FileDiff, Hand, Hourglass, LoaderCircle, Maximize2, PackageCheck, RotateCcw, Send, Star, Trash2, TriangleAlert, Users } from 'lucide-react';
import { HeldToast, heldKey, holdGate, releaseGate, useHeld } from '@/components/GateDrawer';
import { HOLD_MS, hold, optionsOf, sendHeld } from '@/lib/answer.js';
import { postForm } from '@/lib/fetch';
import { dur } from '@/lib/format';
import { clock, lastOf, ms, places, usdText } from '@/lib/live';
import type { LiveSession } from '@/lib/live';
import { gateOf, isWaiting } from '@/lib/model.js';
import type { Gate } from '@/lib/model.js';
import { registerPage } from '@/lib/pages';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
type Stage = { stage: string; from: number; to?: number | null; waited?: number | null };
export type NowSession = LiveSession & { claims?: string[]; stages?: Stage[] | null; account?: string | null };
export type Series = { days: string[]; landed: number[]; usd: number[]; sessions: number[] };
type Step = { from: number; to: number; v: number };
type QAcc = { key: string; windows?: { end: number; steps: Step[] }[]; forecast?: { pct: number | null; resets: number | null; out: number | null } | null; out5?: number | null };
export type Quota = {
  key: string; name: string; left5: number | null; out5: number | null; reset5: number | null; steps5: Step[];
  left7: number | null; out7: number | null; reset7: number | null;
};
export type Option = ReturnType<typeof optionsOf>[number];
export type GateCard = {
  id: string; key: string; task: string; stage: string | null; route: string[]; waitedMs: number;
  gate: Gate | null; question: string | null; options: Option[]; direct: boolean;
};
export type Clash = { file: string; holders: { id: string; task: string }[] };
export type Stop = { list: NowSession[]; oldest: string; idleMs: number };
export type Run = { s: NowSession; need: 'gate' | 'run' | 'quiet'; today: number; files: number };
export type Seg = { id: string; task: string; usd: number; pct: number };
export type Ring = { win: '5h' | '7d'; left: number | null; reset: number | null; out: number | null; warn: boolean };
export type Tally = { landed: number | null; per: number | null; today: number | null; week: number | null };
const QUIET = 10 * 60e3;
const RANK = { gate: 0, run: 1, quiet: 2 } as const;
export const nameOf = (s: NowSession) => s.task || s.id.slice(0, 8);
/** 今天的本機日，與 lib/detail.js:524 dayOf 同形狀（:666 daysOf 以它記 session 每日花費）；不用 toISOString 的 UTC 日。 */
export const dayOf = (now: number) => { const d = new Date(now); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
/** 結尾才不同的長路徑從中間截；全文留在 title。 */
export function mid(s: string, n: number): string {
  const a = Array.from(s);
  return a.length <= n ? s : a.slice(0, Math.ceil(n / 2) - 1).join('') + '…' + a.slice(a.length - Math.floor(n / 2)).join('');
}
export const pctLabel = (p: number) => (p >= 1 ? Math.round(p) + '%' : p < 0.1 ? '<0.1%' : Math.round(p * 10) / 10 + '%');
/** gate 卡：等最久的在前；只有一題單選、有選項時卡上直接送，其他一律「展開」到工作 › Gate。held 裡的剛送出，先不列。 */
export function gatesOf(sessions: NowSession[], now: number, held: ReadonlySet<string>): GateCard[] {
  return sessions.filter((s) => isWaiting(s) && !held.has(heldKey(s))).map((s): GateCard => {
    const gate = gateOf(sessions, s.id, now) as Gate | null;
    const qs = gate ? gate.questions : [];
    const q = qs[0] ?? null;
    const options = q ? optionsOf(q) : [];
    return {
      id: s.id, key: heldKey(s), task: nameOf(s), stage: s.stage ?? null, route: s.route ?? [],
      waitedMs: Math.max(0, now - (ms(s.gateAt) || now)), gate, question: q ? q.question : null, options,
      direct: qs.length === 1 && !q?.multiSelect && options.length > 0,
    };
  }).sort((a, b) => b.waitedMs - a.waitedMs);
}
/** 撞檔：兩個以上在跑的 session 宣告同一個檔。 */
export function clashesOf(sessions: NowSession[]): Clash[] {
  const by = new Map<string, NowSession[]>();
  for (const s of sessions) if (s.state === 'live') for (const f of new Set(s.claims ?? [])) by.set(f, [...(by.get(f) ?? []), s]);
  return [...by].filter(([, h]) => h.length > 1).map(([file, h]) => ({ file, holders: h.map((x) => ({ id: x.id, task: nameOf(x) })) }));
}
/** 停了沒收：併成一列，停最久的在前。 */
export function staleOf(sessions: NowSession[], now: number): Stop | null {
  const list = sessions.filter((s) => s.state === 'stale' && !isWaiting(s)).sort((a, b) => lastOf(a) - lastOf(b));
  return list.length ? { list, oldest: nameOf(list[0]), idleMs: Math.max(0, now - lastOf(list[0])) } : null;
}
const todayUsd = (s: NowSession, day: string) => (s.days ?? []).reduce((a, d) => a + (d && d.day === day && typeof d.usd === 'number' ? d.usd : 0), 0);
/** 在跑：沒結束的 session 一行一個；等你的在前，其餘照今天的花費。改的檔數是宣告的檔（去重）。 */
export function runsOf(sessions: NowSession[], now: number): Run[] {
  const day = dayOf(now);
  return sessions.filter((s) => s.state === 'live' || s.state === 'stale' || isWaiting(s)).map((s): Run => ({
    s,
    need: isWaiting(s) ? 'gate' : s.state === 'stale' || now - lastOf(s) > QUIET ? 'quiet' : 'run',
    today: todayUsd(s, day),
    files: new Set(s.claims ?? []).size,
  })).sort((a, b) => RANK[a.need] - RANK[b.need] || b.today - a.today);
}
/** 今日花費占比條：今天有花錢的 session，大的在前。 */
export function shareOf(runs: Run[]): { total: number; segs: Seg[] } {
  const xs = runs.filter((r) => r.today > 0);
  const total = Math.round(xs.reduce((a, r) => a + r.today, 0) * 100) / 100;
  const segs = xs.map((r) => ({ id: r.s.id, task: nameOf(r.s), usd: r.today, pct: total ? (r.today / total) * 100 : 0 })).sort((a, b) => b.usd - a.usd);
  return { total, segs };
}
/** 機器 profile 的 station.accounts（`key=名字;…`）；沒取名的帳號叫「帳號 N」。 */
function namesOf(data: PageProps['data']): Record<string, string> {
  const raw = (data?.profiles as { machine?: { values?: Record<string, unknown> } } | undefined)?.machine?.values?.['station.accounts'];
  return Object.fromEntries(String(raw ?? '').split(';').map((p) => p.split('=')).filter((p) => p.length === 2 && p[0].trim()).map(([k, v]) => [k.trim(), v.trim()]));
}
/** 每個帳號：5h 只看還開著的窗（最後一步的已用 %），7d 讀 lib/quota.js forecast，5h 用完時刻是 out5。 */
export function quotaOf(data: PageProps['data'], now: number): Quota[] {
  const names = namesOf(data);
  const list = (data?.quota as { accounts?: QAcc[] } | undefined)?.accounts ?? [];
  return list.map((a, i) => {
    const w = a.windows?.at(-1);
    const open = w && w.end > now ? w : undefined;
    const last = open?.steps?.at(-1);
    const f = a.forecast ?? null;
    return {
      key: a.key, name: names[a.key] || '帳號 ' + (i + 1),
      left5: last ? Math.max(0, 100 - last.v) : null, out5: typeof a.out5 === 'number' ? a.out5 : null, reset5: open ? open.end : null, steps5: open?.steps ?? [],
      left7: f && typeof f.pct === 'number' ? Math.max(0, 100 - f.pct) : null, out7: f?.out ?? null, reset7: f?.resets ?? null,
    };
  });
}
const warnOf = (left: number | null, out: number | null, reset: number | null) =>
  left !== null && (left <= 0 || (out !== null && (reset === null || out < reset)));
/** 一個帳號兩個環；只有照現在速度會在重置前用完（或已用完）的才上色。 */
export const ringsOf = (q: Quota): Ring[] => [
  { win: '5h', left: q.left5, reset: q.reset5, out: q.out5, warn: warnOf(q.left5, q.out5, q.reset5) },
  { win: '7d', left: q.left7, reset: q.reset7, out: q.out7, warn: warnOf(q.left7, q.out7, q.reset7) },
];
/** 今日落地件數、每件 $、今天與近 7 天的花費（lib/station.js seriesOf 的最後一天是今天）。 */
export function tallyOf(series: Series | null): Tally {
  const n = series ? series.days.length : 0;
  if (!series || !n) return { landed: null, per: null, today: null, week: null };
  const landed = series.landed[n - 1] ?? 0;
  const today = series.usd[n - 1] ?? 0;
  const week = Math.round(series.usd.slice(-7).reduce((a, v) => a + (v || 0), 0) * 100) / 100;
  return { landed, per: landed > 0 ? Math.round((today / landed) * 100) / 100 : null, today, week };
}
