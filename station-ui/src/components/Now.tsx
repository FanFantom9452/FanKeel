// station-ui/src/components/Now.tsx — 「現在」（design §0、F1；mockup.html 的 now-kpi 與 now-card-*）：首頁與進行中併成一頁。
// 依急迫程度回答三題：有沒有事卡在我身上（關卡 → 撞檔 → 停了）、額度今天夠不夠、任務進度怎樣。
// 上面四塊 KPI 磚，下面工具卡；卡在你身上最多 5 列，其餘進「看全部」。
import { useState } from 'react';
import { CircleAlert, Hourglass, Pause, Trash2 } from 'lucide-react';
import { BlockState } from '@/components/BlockState';
import { KpiTile, ToolCard } from '@/components/Dash';
import { heldKey, useHeld } from '@/components/GateDrawer';
import { Button } from '@/components/ui/button';
import { postForm } from '@/lib/fetch';
import { clock, dur, lastOf, ms, usdText } from '@/lib/live';
import type { LiveSession } from '@/lib/live';
import { isWaiting } from '@/lib/model.js';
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
const lastIn = <T,>(xs: T[] | undefined): T | undefined => (xs && xs.length ? xs[xs.length - 1] : undefined);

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
    const w = lastIn(a.windows);
    const open = w && w.end > now ? w : undefined;
    const last = lastIn(open?.steps);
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
    <div data-block="now-kpi" role="group" aria-label="現在的四個數字：等你、5h 額度、7d 額度、今日落地" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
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

const ROW = 'grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-1 border-b py-2 text-sm last:border-b-0';
const BTN = 'h-auto min-h-8 whitespace-normal pointer-coarse:min-h-11';

function BlockedCard({ rows, load, nonce, reload, go }: { rows: Blocked[]; load: PageProps['load']; nonce: string; reload(): void; go(hash: string): void }) {
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const lead = rows.findIndex((r) => r.kind === 'gate');
  // 一個一個清（scripts/station.js 的 /clear 一次一個）；被拒的不強制，留給 Sessions 頁說原因。
  async function clear(list: NowSession[]) {
    setBusy(true);
    let done = 0;
    for (const s of list) if ((await postForm('/clear', { root: s.root, id: s.id, nonce })).ok) done += 1;
    setBusy(false);
    setSaid(done === list.length ? `清掉 ${done} 個停了的 session；全部清單裡仍查得到。` : `清掉 ${done} 個，${list.length - done} 個沒清掉：到 Sessions 看原因。`);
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
                    <span dir="auto" className="break-words font-medium">{r.task}</span>
                    <span dir="auto" className="text-xs text-muted-foreground">關卡{r.meta && ' · ' + r.meta}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground"><span className="sr-only">等了 </span>{dur(r.waitedMs)}</span>
                  <Button size="sm" variant={i === lead ? 'default' : 'outline'} data-action="answer" className={BTN} onClick={() => go(hrefOf('gate', r.id))}>
                    回答<span className="sr-only">「{r.task}」</span>
                  </Button>
                </>
              ) : r.kind === 'clash' ? (
                <>
                  <CircleAlert className="size-4 text-sd-warn" aria-hidden="true" />
                  <span className="flex min-w-0 flex-col">
                    <span className="break-words"><code dir="ltr" className="font-mono">{r.file}</code> 有不只一個 session 在改</span>
                    <span dir="auto" className="text-xs text-muted-foreground">撞檔 · {r.holders.map((h) => h.task).join('、')}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground">{r.holders.length} 個 session</span>
                  <Button asChild size="sm" variant="outline" className={BTN}><a href={hrefOf('session', r.holders[0].id)} data-action="open-clash">看是誰在改</a></Button>
                </>
              ) : (
                <>
                  <Hourglass className="size-4 text-sd-warn" aria-hidden="true" />
                  <span className="flex min-w-0 flex-col">
                    <span><span className="tabular-nums">{r.list.length}</span> 個 session 停了沒收</span>
                    <span dir="auto" className="text-xs text-muted-foreground">停了 · 最久的是 {r.oldest}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground"><span className="sr-only">停了 </span>{dur(r.idleMs)}</span>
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

export default function Now({ data, load, now, reload, go }: PageProps) {
  const held = useHeld();
  const sessions = (data?.sessions ?? []) as NowSession[];
  const blocked = blockedOf(sessions, now, held);
  const qs = quotaOf(data, now);
  const use = inUseOf(sessions, qs);
  const series = (data?.series as Series | undefined) ?? null;
  return (
    <div data-block="now-page" className="flex flex-col gap-6">
      <h1 className="sr-only">現在</h1>
      <Kpis has={load.hasData} blocked={blocked} use={use} series={series} now={now} />
      <div data-block="now-cards" className="grid gap-6 xl:grid-cols-2">
        <BlockedCard rows={blocked} load={load} nonce={typeof data?.nonce === 'string' ? data.nonce : ''} reload={reload} go={go} />
      </div>
    </div>
  );
}
