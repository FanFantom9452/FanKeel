// station-ui/src/components/Now.tsx — 「現在」（design §0、F1；mockup.html 的 now-kpi 與 now-card-*）：首頁與進行中併成一頁。
// 依急迫程度回答三題：有沒有事卡在我身上（關卡 → 撞檔 → 停了）、額度今天夠不夠、任務進度怎樣。
// 上面四塊 KPI 磚，下面工具卡；卡在你身上最多 5 列，其餘進「看全部」。
import { useState } from 'react';
import { Activity, CircleAlert, Hourglass, Pause, Trash2, TriangleAlert } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { KpiTile, ToolCard } from '@/components/Dash';
import { heldKey, useHeld } from '@/components/GateDrawer';
import { Button } from '@/components/ui/button';
import { postForm } from '@/lib/fetch';
import { clock, costOf, dur, lastOf, ms, places, usdText } from '@/lib/live';
import type { LiveSession } from '@/lib/live';
import { isWaiting } from '@/lib/model.js';
import { median } from '@/lib/sessions';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';

type Stage = { stage: string; from: number; to?: number | null; waited?: number | null };
export type NowSession = LiveSession & { claims?: string[]; stages?: Stage[] | null; account?: string | null };
type Series = { days: string[]; landed: number[]; usd: number[]; sessions: number[] };
type Step = { from: number; to: number; v: number };
type QAcc = { key: string; windows?: { end: number; steps: Step[] }[]; forecast?: { pct: number | null; resets: number | null; out: number | null } | null; out5?: number | null };
export type Blocked =
  | { kind: 'gate'; id: string; task: string; meta: string; waitedMs: number }
  | { kind: 'clash'; file: string; holders: { id: string; task: string }[] }
  | { kind: 'stop'; list: NowSession[]; oldest: string; idleMs: number };
type Gate = Extract<Blocked, { kind: 'gate' }>;
type Stop = Extract<Blocked, { kind: 'stop' }>;
export type Quota = {
  key: string; name: string; left5: number | null; out5: number | null; reset5: number | null; steps5: Step[];
  left7: number | null; out7: number | null; reset7: number | null;
};

const ROWS = 5;
const WD = '日一二三四五六';
export const nameOf = (s: NowSession) => s.task || s.id.slice(0, 8);
/** 今天的寫「今天 21:00」，其他天寫「週四 22:00」（mockup now-7d:out）。 */
export const when = (t: number, now: number) =>
  (new Date(t).toDateString() === new Date(now).toDateString() ? '今天 ' : '週' + WD[new Date(t).getDay()] + ' ') + clock(t);
const pctText = (n: number) => Math.round(n) + '%';
const toneOf = (left: number | null): 'ok' | 'warn' | 'bad' | undefined => (left === null ? undefined : left < 20 ? 'bad' : left < 50 ? 'warn' : 'ok');
const line = (...xs: (string | false | null)[]) => xs.filter(Boolean).join(' · ') || undefined;

/** 卡在你身上：關卡（等最久的在前）→ 兩個以上在跑的 session 宣告同一個檔 → 停了沒收（併成一列）。held 裡的關卡剛送出，先不列。 */
export function blockedOf(sessions: NowSession[], now: number, held: ReadonlySet<string>): Blocked[] {
  const gates: Gate[] = sessions.filter((s) => isWaiting(s) && !held.has(heldKey(s)))
    .map((s) => ({ kind: 'gate' as const, id: s.id, task: nameOf(s), meta: [s.project, s.stage].filter(Boolean).join(' · '), waitedMs: Math.max(0, now - (ms(s.gateAt) || now)) }))
    .sort((a, b) => b.waitedMs - a.waitedMs);
  const by = new Map<string, NowSession[]>();
  for (const s of sessions) if (s.state === 'live') for (const f of new Set(s.claims ?? [])) by.set(f, [...(by.get(f) ?? []), s]);
  const clashes = [...by].filter(([, h]) => h.length > 1)
    .map(([file, h]) => ({ kind: 'clash' as const, file, holders: h.map((x) => ({ id: x.id, task: nameOf(x) })) }));
  const stale = sessions.filter((s) => s.state === 'stale' && !isWaiting(s)).sort((a, b) => lastOf(a) - lastOf(b));
  const stop: Stop[] = stale.length ? [{ kind: 'stop', list: stale, oldest: nameOf(stale[0]), idleMs: Math.max(0, now - lastOf(stale[0])) }] : [];
  return [...gates, ...clashes, ...stop];
}

/** 機器 profile 的 station.accounts（`key=名字;…`）；沒取名的帳號叫「帳號 N」。 */
function namesOf(data: PageProps['data']): Record<string, string> {
  const raw = (data?.profiles as { machine?: { values?: Record<string, unknown> } } | undefined)?.machine?.values?.['station.accounts'];
  return Object.fromEntries(String(raw ?? '').split(';').map((p) => p.split('=')).filter((p) => p.length === 2 && p[0].trim()).map(([k, v]) => [k.trim(), v.trim()]));
}

/** 每個帳號：5h 只看還開著的窗（最後一步的已用 %），7d 讀 lib/quota.js forecast，5h 用完時刻是 H2 的 out5。 */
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

/** 「使用中」：最近有動靜、還在跑的 session 的帳號（sessions[].account）；沒有就取第一個有 5h 讀數的。 */
export function inUseOf(sessions: NowSession[], qs: Quota[]): Quota | null {
  const s = sessions.filter((x) => x.state === 'live' && x.account).sort((a, b) => lastOf(b) - lastOf(a))[0];
  return qs.find((q) => q.key === s?.account) ?? qs.find((q) => q.left5 !== null) ?? qs[0] ?? null;
}

function Kpis({ has, blocked, use, series, now }: { has: boolean; blocked: Blocked[]; use: Quota | null; series: Series | null; now: number }) {
  const gates = blocked.filter((b): b is Gate => b.kind === 'gate');
  const stop = blocked.find((b): b is Stop => b.kind === 'stop');
  const n = series ? series.days.length : 0;
  const today = series && n ? series.landed[n - 1] : null;
  const spent = series && n ? series.usd[n - 1] : null;
  const yest = series && n > 1 ? series.landed[n - 2] : null;
  const none = has ? '讀不到額度' : undefined;
  return (
    <div data-block="now-kpi" role="group" aria-label="現在的四個數字：等你、5h 額度、7d 額度、今日落地" className="grid grid-cols-2 gap-4 max-[22rem]:grid-cols-1 xl:grid-cols-4">
      <KpiTile label="等你" value={has ? gates.length + ' 個關卡' : '—'} emphasis={gates.length > 0}
        sub={has ? line(gates.length > 0 && '最久 ' + dur(gates[0].waitedMs), stop !== undefined && '另有 ' + stop.list.length + ' 個停了') : undefined} />
      <KpiTile label="5h 額度" value={use && use.left5 !== null ? '剩 ' + pctText(use.left5) : '—'} tone={toneOf(use ? use.left5 : null)}
        sub={!use ? none : line(use.left5 !== null && (use.out5 !== null ? '約 ' + clock(use.out5) + ' 用完' : '重設前用不完'), use.reset5 !== null && clock(use.reset5) + ' 重設')} />
      <KpiTile label="7d 額度" value={use && use.left7 !== null ? '剩 ' + pctText(use.left7) : '—'} tone={toneOf(use ? use.left7 : null)}
        sub={!use ? none : line(use.left7 !== null && (use.out7 !== null ? '約' + when(use.out7, now) + ' 用完' : '重設前用不完'), use.reset7 !== null && when(use.reset7, now) + ' 重設')} />
      <KpiTile label="今日落地" value={today === null ? '—' : today + ' 件'} spark={series ? series.landed : undefined}
        sub={today === null ? undefined : line('每件 ' + (today > 0 && spent !== null ? usdText(spent / today) : '—'), yest !== null && '昨天 ' + yest + ' 件')} />
    </div>
  );
}

// 手機寬度下按鈕換到第二列，名字才有地方；名字最多兩行，副標一行截斷（長路徑、長專案名）。
const ROW = 'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b py-2 text-sm last:border-b-0 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto]';
const BTN = 'h-auto min-h-8 whitespace-normal pointer-coarse:min-h-11 max-sm:col-[2/-1] max-sm:justify-self-end';
const NAME = 'line-clamp-2 [overflow-wrap:anywhere]';
const SUB = 'truncate text-xs text-muted-foreground';
// 任務進度表在手機寬度收掉專案欄與路線圓點（站名與第幾站仍在），任務名才不會被擠成一個字寬。
const WAIT = 'whitespace-nowrap tabular-nums text-muted-foreground';

function BlockedCard({ rows, load, nonce, reload, go }: { rows: Blocked[]; load: PageProps['load']; nonce: string; reload(): void; go(hash: string): void }) {
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const lead = rows.findIndex((r) => r.kind === 'gate');
  // 一個一個清（scripts/station.js 的 /clear 一次一個）；被拒的不強制，第一個原因寫在卡底。
  async function clear(list: NowSession[]) {
    setBusy(true);
    let done = 0;
    let why = '';
    for (const s of list) {
      const r = await postForm('/clear', { root: s.root, id: s.id, nonce });
      if (r.ok) done += 1;
      else why ||= r.status === 0 ? '連不上 station serve；確認它還在跑再試一次' : r.why;
    }
    setBusy(false);
    setSaid(done === list.length ? `清掉 ${done} 個停了的 session；全部清單裡仍查得到。` : `清掉 ${done} 個，${list.length - done} 個沒清掉：${why}`);
    reload();
  }
  return (
    <ToolCard title="卡在你身上" count={rows.length} more={hrefOf('sessions')} block="now-card-blocked">
      <BlockState load={load} empty={rows.length === 0} emptyText="沒有在等你的。關卡、撞檔和停了的 session 會排在這裡，等最久的在最上面。" rows={1}>
        <ul aria-label="卡在你身上的事：先關卡，再撞檔，再停了的 session；同一類等最久的在最上面" className="flex flex-col">
          {rows.slice(0, ROWS).map((r, i) => (
            <li key={r.kind === 'gate' ? r.id : r.kind === 'clash' ? 'c:' + r.file : 'stop'} data-kind={r.kind} className={ROW}>
              {r.kind === 'gate' ? (
                <>
                  <Pause className="size-4" aria-hidden="true" />
                  <span className="flex min-w-0 flex-col">
                    <span dir="auto" title={r.task} className={NAME + ' font-medium'}>{r.task}</span>
                    <span dir="auto" title={r.meta || undefined} className={SUB}>關卡{r.meta && ' · ' + r.meta}</span>
                  </span>
                  <span className={WAIT}><span className="sr-only">等了 </span>{dur(r.waitedMs)}</span>
                  <Button size="sm" variant={i === lead ? 'default' : 'outline'} data-action="answer" className={BTN} onClick={() => go(hrefOf('gate', r.id))}>
                    回答<span className="sr-only">「{r.task}」</span>
                  </Button>
                </>
              ) : r.kind === 'clash' ? (
                <>
                  <CircleAlert className="size-4 text-sd-warn" aria-hidden="true" />
                  <span className="flex min-w-0 flex-col">
                    <span title={r.file} className={NAME}><code dir="ltr" className="font-mono">{r.file}</code> 有不只一個 session 在改</span>
                    <span dir="auto" className={SUB}>撞檔 · {r.holders.map((h) => h.task).join('、')}</span>
                  </span>
                  <span className={WAIT}>{r.holders.length} 個 session</span>
                  <Button asChild size="sm" variant="outline" className={BTN}><a href={hrefOf('session', r.holders[0].id)} data-action="open-clash">看是誰在改</a></Button>
                </>
              ) : (
                <>
                  <Hourglass className="size-4 text-sd-warn" aria-hidden="true" />
                  <span className="flex min-w-0 flex-col">
                    <span><span className="tabular-nums">{r.list.length}</span> 個 session 停了沒收</span>
                    <span dir="auto" className={SUB}>停了 · 最久的是 {r.oldest}</span>
                  </span>
                  <span className={WAIT}><span className="sr-only">停了 </span>{dur(r.idleMs)}</span>
                  <Button size="sm" variant="outline" data-action="clear-stale" disabled={busy} aria-busy={busy || undefined} className={BTN} onClick={() => void clear(r.list)}>
                    <Trash2 aria-hidden="true" />{busy ? '清除中…' : '清掉這 ' + r.list.length + ' 個'}
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      </BlockState>
      <p role="status" data-clear-said className={said ? 'text-sm text-muted-foreground' : 'sr-only'}>{said}</p>
    </ToolCard>
  );
}

export type Progress = { s: NowSession; need: 'wait' | 'run' | 'quiet'; spentMs: number | null; median: number | null; over: boolean };
const QUIET = 10 * 60e3;
const FIVE_H = 5 * 3600e3;

/** 每一站做事時間的中位：頭尾都有計時的停留，扣掉等你的時間。 */
export function mediansOf(sessions: NowSession[]): Map<string, number> {
  const by = new Map<string, number[]>();
  for (const s of sessions) {
    for (const x of s.stages ?? []) {
      if (!x || typeof x.from !== 'number' || typeof x.to !== 'number' || !(x.to > x.from)) continue;
      by.set(x.stage, [...(by.get(x.stage) ?? []), x.to - x.from - Math.min(Math.max(x.waited ?? 0, 0), x.to - x.from)]);
    }
  }
  return new Map([...by].map(([g, xs]) => [g, median(xs) ?? 0]));
}

/** 任務進度：每個沒結束的 session 一列；本站耗時從這一站最後一次開始算；超過中位的排最上面，同類耗時久的在前。 */
export function progressOf(sessions: NowSession[], now: number): Progress[] {
  const med = mediansOf(sessions);
  return sessions.filter((s) => s.state === 'live' || s.state === 'stale' || isWaiting(s)).map((s): Progress => {
    const cur = [...(s.stages ?? [])].reverse().find((x) => x && x.stage === s.stage);
    const spentMs = cur && typeof cur.from === 'number' ? Math.max(0, now - cur.from) : null;
    const median = s.stage ? med.get(s.stage) ?? null : null;
    const need = isWaiting(s) ? 'wait' : s.state === 'stale' || now - lastOf(s) > QUIET ? 'quiet' : 'run';
    return { s, need, spentMs, median, over: spentMs !== null && median !== null && spentMs > median };
  }).sort((a, b) => Number(b.over) - Number(a.over) || (b.spentMs ?? -1) - (a.spentMs ?? -1));
}

const outText = (q: Quota) =>
  q.left5 === null ? '沒有 5h 讀數' : q.left5 <= 0 ? '已用完' + (q.reset5 !== null ? '，' + clock(q.reset5) + ' 重設' : '') : q.out5 !== null ? '約 ' + clock(q.out5) + ' 用完' : '重設前用不完';

/** 使用中帳號這個 5h 窗：已用的階梯線，加照最近 1 小時速度推到 100% 的虛線（H2 的 out5）。 */
function QuotaPlot({ q, now }: { q: Quota; now: number }) {
  const lastStep = q.steps5[q.steps5.length - 1];
  if (q.reset5 === null || q.left5 === null || !lastStep) return null;
  const end = q.reset5, t0 = end - FIVE_H;
  const x = (t: number) => ((Math.min(Math.max(t, t0), end) - t0) / FIVE_H) * 300;
  const y = (v: number) => 100 - Math.min(100, Math.max(0, v));
  const pts = [...q.steps5.flatMap((p) => [[x(p.from), y(p.v)], [x(p.to), y(p.v)]]), [x(now), y(lastStep.v)]];
  const used = 100 - q.left5;
  const label = `${q.name} 這個 5 小時窗已用 ${Math.round(used)}%` + (q.out5 !== null ? `，照最近 1 小時的速度約 ${clock(q.out5)} 用到 100%` : '') + `，${clock(end)} 重設`;
  return (
    <figure data-plot className="flex flex-col gap-1">
      <svg viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label={label} className="h-24 w-full text-foreground">
        <line x1="0" y1="0" x2="300" y2="0" stroke="currentColor" strokeOpacity="0.2" vectorEffect="non-scaling-stroke" />
        <polyline data-used points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        {q.out5 !== null && (
          <line data-proj x1={x(now)} y1={y(used)} x2={x(q.out5)} y2="0" stroke="currentColor" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" className="text-muted-foreground" />
        )}
      </svg>
      <figcaption className="flex justify-between text-xs text-muted-foreground"><span>{clock(t0)}</span><span>{clock(end)} 重設</span></figcaption>
    </figure>
  );
}

function QuotaCard({ qs, use, load, now }: { qs: Quota[]; use: Quota | null; load: PageProps['load']; now: number }) {
  return (
    <ToolCard title="額度 5h" count={qs.length} more={hrefOf('spend')} block="now-card-quota">
      <BlockState load={load} empty={qs.length === 0} emptyText="讀不到額度：還沒有 session 回報 5h 或 7d 的用量。" rows={1}>
        {use && <QuotaPlot q={use} now={now} />}
        <table className="w-full text-sm min-[25rem]:whitespace-nowrap">
          <caption className="sr-only">各帳號剩下的額度</caption>
          <thead>
            <tr className="whitespace-nowrap"><th scope="col" className="text-start">帳號</th><th scope="col" className="ps-2 text-end sm:ps-4">5h 剩</th><th scope="col" className="ps-2 text-end sm:ps-4">7d 剩</th><th scope="col" className="ps-2 text-start sm:ps-4">照現在速度</th></tr>
          </thead>
          <tbody>
            {qs.map((q) => (
              <tr key={q.key} data-low={q.left5 !== null && q.left5 < 20 ? '' : undefined}>
                {/* w-full + max-w-0：名字欄吃掉剩下的寬，長名字截斷而不是把表撐開或折成好幾行；min-w-16 留住最窄時的名字。 */}
                <th scope="row" className="w-full min-w-16 max-w-0 text-start font-normal">
                  <span className="flex items-baseline gap-2"><span dir="auto" title={q.name} className="truncate">{q.name}</span>{q.key === use?.key && <span className="shrink-0 text-xs text-muted-foreground">使用中</span>}</span>
                </th>
                <td className="whitespace-nowrap ps-2 text-end tabular-nums sm:ps-4">{q.left5 === null ? <Missing /> : pctText(q.left5)}</td>
                <td className="whitespace-nowrap ps-2 text-end tabular-nums sm:ps-4">{q.left7 === null ? <Missing /> : pctText(q.left7)}</td>
                <td className="ps-2 sm:ps-4">{outText(q)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </BlockState>
    </ToolCard>
  );
}

const NEED = { wait: { Icon: Pause, word: '等你回答' }, run: { Icon: Activity, word: '在跑' }, quiet: { Icon: Hourglass, word: '10 分以上沒動靜' } } as const;

function ProgressRow({ r }: { r: Progress }) {
  const { s } = r;
  const { Icon, word } = NEED[r.need];
  const p = places(s.route ?? undefined, s.stage, r.need === 'wait');
  const at = p ? p.findIndex((x) => x === 'cur' || x === 'gate') : -1;
  const k = costOf(s);
  return (
    <tr data-need={r.need} data-over={r.over ? '' : undefined} className="border-b last:border-b-0">
      <td className="py-2 pe-2 sm:pe-4">
        <span className="flex items-center gap-2">
          <Icon className={'size-4 shrink-0' + (r.need === 'quiet' ? ' text-sd-warn' : '')} aria-hidden="true" /><span className="sr-only">{word}：</span>
          <a href={hrefOf('session', s.id)} dir="auto" title={nameOf(s)} className={'min-w-24 hover:underline ' + NAME}>{nameOf(s)}</a>
        </span>
      </td>
      <td dir="auto" className="pe-4 text-muted-foreground max-sm:hidden" title={s.project || undefined}><span className="block max-w-48 truncate">{s.project || <Missing />}</span></td>
      <td className="pe-2 sm:pe-4">
        {p && s.route ? (
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <span data-route role="img" className="inline-flex gap-1 max-sm:hidden"
              aria-label={`第 ${at + 1} 站，共 ${p.length} 站：` + s.route.map((n, i) => n + (p[i] === 'done' ? '（完成）' : i === at ? '（目前）' : '')).join('、')}>
              {p.map((x, i) => <span key={i} data-at={x === 'done' ? 'done' : i === at ? 'now' : 'todo'} className={'size-2 rounded-full ' + (x === 'todo' ? 'border border-muted-foreground' : 'bg-foreground')} />)}
            </span>
            <span>{s.stage}</span><span className="tabular-nums text-muted-foreground">{at + 1}/{p.length}</span>
          </span>
        ) : <span className="text-muted-foreground">初始化中，還沒有路線</span>}
      </td>
      <td className="pe-2 text-end tabular-nums sm:whitespace-nowrap sm:pe-4">
        {r.over && <><TriangleAlert className="me-1 inline size-4 text-sd-warn" aria-hidden="true" /><span className="sr-only">超過這站的中位，</span></>}
        <b className="whitespace-nowrap font-medium">{r.spentMs === null ? <Missing /> : dur(r.spentMs)}</b>{' '}
        <span className="whitespace-nowrap text-muted-foreground">/ {r.median === null ? '—' : dur(r.median)}</span>
      </td>
      <td className="whitespace-nowrap text-end tabular-nums">{k ? usdText(k.all) : <Missing />}</td>
    </tr>
  );
}

function ProgressCard({ rows, load }: { rows: Progress[]; load: PageProps['load'] }) {
  return (
    <ToolCard title="任務進度" count={rows.length} more={hrefOf('sessions')} block="now-card-progress" scroll>
      <BlockState load={load} empty={rows.length === 0} emptyText="沒有任務在跑。在任何專案打 /fankeel 開一個任務，3 秒內就會出現在這裡。">
        <table className="w-full text-sm">
          <caption className="sr-only">每個進行中的任務走到哪一站、本站耗時與花費，全部列出、在卡片裡捲；超過這站中位的排在最上面</caption>
          <thead>
            <tr><th scope="col" className="text-start">任務</th><th scope="col" className="text-start max-sm:hidden">專案</th><th scope="col" className="text-start">路線</th>
              <th scope="col" className="text-end sm:whitespace-nowrap">本站耗時 / 中位</th><th scope="col" className="text-end">花費</th></tr>
          </thead>
          <tbody>{rows.map((r) => <ProgressRow key={r.s.id} r={r} />)}</tbody>
        </table>
      </BlockState>
    </ToolCard>
  );
}

export default function Now({ data, load, now, reload, go }: PageProps) {
  const held = useHeld();
  const sessions = (data?.sessions ?? []) as NowSession[];
  const blocked = blockedOf(sessions, now, held);
  const qs = quotaOf(data, now);
  const use = inUseOf(sessions, qs);
  const series = (data?.series as Series | undefined) ?? null;
  // 桌機整頁不捲（design：1440×900 typical）：頁高封頂在視窗減 Shell 的頁首 57、main 上下 padding 64、頁尾 49，
  // 卡片格吃掉 KPI 下面剩的高，任務進度在卡內捲。main 不是 flex 容器，h-full 量不到高，只能用 dvh 算。
  return (
    <div data-block="now-page" className="flex min-w-0 flex-col gap-6 xl:max-h-[calc(100dvh-170px)]">
      <h1 className="sr-only">現在</h1>
      <Kpis has={load.hasData} blocked={blocked} use={use} series={series} now={now} />
      <div data-block="now-cards" className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:min-h-0 xl:flex-1 xl:grid-cols-2 xl:grid-rows-[auto_minmax(7rem,1fr)]">
        <BlockedCard rows={blocked} load={load} nonce={typeof data?.nonce === 'string' ? data.nonce : ''} reload={reload} go={go} />
        <QuotaCard qs={qs} use={use} load={load} now={now} />
        <div className="flex min-h-0 flex-col *:flex-1 xl:col-span-2"><ProgressCard rows={progressOf(sessions, now)} load={load} /></div>
      </div>
    </div>
  );
}
