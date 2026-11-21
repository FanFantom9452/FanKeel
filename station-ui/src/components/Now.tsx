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
import { rowOutcome, whyWord } from '@/lib/outcome';
import { registerPage } from '@/lib/pages';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import './Now.css';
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
/** 在跑：live 與等你的 session 一行一個；停了但有 gate 在等的也在這（同時有 gate 卡），其他停了的只在「停了沒收」。排序先分等你、在跑、10 分鐘沒動靜，同一類照今天的花費。改的檔數是宣告的檔（去重）。 */
export function runsOf(sessions: NowSession[], now: number): Run[] {
  const day = dayOf(now);
  return sessions.filter((s) => s.state === 'live' || isWaiting(s)).map((s): Run => ({
    s,
    need: isWaiting(s) ? 'gate' : now - lastOf(s) > QUIET ? 'quiet' : 'run',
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
const FIVE_H = 5 * 3600e3;
const WD = '日一二三四五六';
// 回顧 › 花費（D 的 hrefOf 第三個參數是子分頁）。
const SPEND = hrefOf('review', undefined, 'spend');
/** 今天的寫「17:40」，其他天寫「週四 22:00」。 */
const when = (t: number, now: number) =>
  (new Date(t).toDateString() === new Date(now).toDateString() ? '' : '週' + WD[new Date(t).getDay()] + ' ') + clock(t);
const timers = {
  setTimeout: (f: () => void, t: number) => window.setTimeout(f, t),
  clearTimeout: (t: number) => window.clearTimeout(t),
};
/** 站別點：完成實心、目前大一圈、還沒到空心。 */
function Dots({ route, stage, gate }: { route: string[]; stage: string | null; gate: boolean }) {
  const p = places(route, stage, gate);
  if (!p) return <span className="now-stage">初始化中</span>;
  const at = p.findIndex((x) => x === 'cur' || x === 'gate');
  return (
    <span className="now-route" role="img" aria-label={`第 ${at + 1} 站，共 ${p.length} 站：${stage}`}>
      <span className="now-dots">{p.map((x, i) => <span key={i} className="now-dot" data-at={x === 'done' ? 'done' : i === at ? 'now' : 'todo'} />)}</span>
      <span className="now-stage">{stage}</span>
    </span>
  );
}
function GateView({ g, nonce, reload }: { g: GateCard; nonce: string; reload(): void }) {
  const [pick, setPick] = useState(0);
  const expand = hrefOf('work', g.id, 'gate');
  // 送出照 GateDrawer 那條：扣住 HOLD_MS、toast 上有復原，時間到才 POST /answer。
  const send = () => {
    const o = g.options[pick];
    if (!g.gate || !o || g.question === null) return;
    holdGate(g.key);
    sendHeld({ gate: g.gate, answers: { [g.question]: o.label }, short: o.short, nonce }, {
      fetchImpl: (url: string, opts: RequestInit) => fetch(url, opts),
      ...timers,
      notify(kind: string, p: { cancel?: () => boolean; why?: string; next?: string }) {
        if (kind === 'held') {
          toast.custom((t) => (
            <HeldToast short={o.short} task={g.task} seconds={HOLD_MS / 1000}
              onUndo={() => { if (p.cancel?.()) releaseGate(g.key); toast.dismiss(t); }}
              onDismiss={() => toast.dismiss(t)} />
          ), { duration: HOLD_MS });
        } else if (kind === 'sent') {
          toast.success('「' + o.short + '」送到了', { description: g.task + ' 會接著做' });
          reload();
        } else {
          releaseGate(g.key);
          toast.error(p.why ?? '沒有送出', { description: p.next });
        }
      },
    });
  };
  return (
    <article className="now-gate" data-gate={g.id}>
      <header className="now-gate-h">
        <Hand className="now-hand" aria-label="等你決定" />
        <a className="now-gate-t" dir="auto" href={hrefOf('work', g.id)} data-action="open-session" title={g.task}>{g.task}</a>
        <Dots route={g.route} stage={g.stage} gate />
        <span className="now-wait"><span className="sr-only">等了 </span>{dur(g.waitedMs)}</span>
        <a className="now-ib" href={expand} data-action="expand-gate" aria-label={'展開關卡：' + g.task} title="展開成 Gate 分頁"><Maximize2 aria-hidden="true" /></a>
      </header>
      <p className="now-q" dir="auto">{g.question ?? '這個關卡沒有問題可答'}</p>
      {g.direct ? (
        <div className="now-gate-f">
          <fieldset className="now-chips">
            <legend className="sr-only">{g.question}</legend>
            {g.options.map((o, i) => (
              <label key={o.label} className="now-chip">
                <input type="radio" name={'gate-' + g.id} checked={pick === i} onChange={() => setPick(i)} data-action="pick" />
                <span dir="auto">{o.short}</span>
                {o.recommended && <Star className="now-rec" aria-label="建議" />}
              </label>
            ))}
          </fieldset>
          <button type="button" className="now-send" data-action="send" onClick={send}><Send aria-hidden="true" /><span>送出回答</span></button>
        </div>
      ) : (
        <a className="now-send" href={expand} data-action="expand-gate">展開回答</a>
      )}
    </article>
  );
}
// 扣住或正在清的 session id。模組層一份：離開「現在」再回來會重掛 Also，per-mount 的 busy 擋不住第二次扣住、兩邊都 POST /clear。
const clearing = new Set<string>();
// 「仍然清掉」在工作頁：選到那個停了的 session，任務卡上有這顆鈕（Work.tsx 的 ForceClear）；「現在」沒有它。
const clearWord = (reason: string) => (/fresh/.test(reason)
  ? '沒清掉：它 12 小時內還有動作，station 不清。到工作頁的 session 清單確認那個 Claude Code 已經關了，再按「仍然清掉」。'
  : whyWord(reason));
function Also({ clashes, stop, nonce, reload }: { clashes: Clash[]; stop: Stop | null; nonce: string; reload(): void }) {
  const [, setBusy] = useState(false);
  const busy = !!stop && stop.list.some((s) => clearing.has(s.id));
  const release = (list: NowSession[]) => { for (const s of list) clearing.delete(s.id); setBusy(false); };
  // 清掉收不回來，所以先扣 HOLD_MS；toast 的「復原」在時間到前取消。一個一個清，被拒的第一個原因寫在 toast。
  const clear = (list: NowSession[]) => {
    if (list.some((s) => clearing.has(s.id))) return;
    for (const s of list) clearing.add(s.id);
    setBusy(true);
    const h = hold(async () => {
      let done = 0;
      let why = '';
      try {
        for (const s of list) {
          const r = rowOutcome(await postForm('/clear', { root: s.root, id: s.id, nonce }), clearWord);
          if (r.ok) done += 1;
          else why ||= r.lost ? '連不上 station serve；確認它還在跑再試一次' : r.why;
        }
      } finally {
        release(list);
      }
      if (done === list.length) toast.success('清掉 ' + done + ' 個停了的 session', { description: '工作頁的 session 清單裡仍查得到。' });
      else toast.error('清掉 ' + done + ' 個，' + (list.length - done) + ' 個沒清掉', { description: why });
      reload();
    }, HOLD_MS, timers);
    toast('要清掉 ' + list.length + ' 個停了的 session', {
      description: HOLD_MS / 1000 + ' 秒內可以復原', duration: HOLD_MS,
      action: { label: '復原', onClick: () => { if (h.cancel()) release(list); } },
    });
  };
  if (clashes.length === 0 && !stop) return null;
  return (
    <div className="now-also" aria-label="其他卡在你身上的事">
      {clashes.length > 0 && (
        <ul className="now-also-l" data-block="now-clash" aria-label="撞檔：不只一個 session 在改同一個檔">
          {clashes.map((c) => {
            const who = c.holders.map((x) => x.task).join('、');
            return (
              <li key={c.file} className="now-also-r">
                <CircleAlert className="now-warn" aria-label="撞檔" />
                <span className="now-also-m">
                  <code className="now-also-p" dir="ltr" title={c.file}>{mid(c.file, 52)}</code>
                  <span className="now-also-s" dir="auto" title={who}><Users aria-hidden="true" /><span className="tabular-nums">{c.holders.length}</span><span className="now-also-st">{who}</span></span>
                </span>
                <a className="now-also-b" href={hrefOf('work', c.holders[0].id)} data-action="open-clash"><Eye aria-hidden="true" /><span>看是誰在改</span></a>
              </li>
            );
          })}
        </ul>
      )}
      {stop && (
        <div className="now-also-r" data-block="now-stale">
          <Hourglass className="now-warn" aria-label="停了沒收" />
          <span className="now-also-m">
            <a href={hrefOf('work')} data-action="list-stale"><b className="tabular-nums">{stop.list.length}</b> 個停了沒收</a>
            <span className="now-also-s" dir="auto" title={stop.oldest}><span className="now-also-st">最久 {stop.oldest}</span><span className="tabular-nums">{dur(stop.idleMs)}</span></span>
          </span>
          <button type="button" className="now-also-b" data-action="clear-stale" disabled={busy} aria-busy={busy || undefined} onClick={() => clear(stop.list)}>
            <Trash2 aria-hidden="true" /><span>{busy ? '清除中…' : '清掉 ' + stop.list.length + ' 個'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
const ST = {
  gate: { Icon: Hand, word: '等你回答', cls: 'now-st now-st-gate' },
  run: { Icon: LoaderCircle, word: '在跑', cls: 'now-st now-st-run' },
  quiet: { Icon: Hourglass, word: '10 分以上沒動靜', cls: 'now-st now-st-quiet' },
} as const;
function Runs({ runs, has }: { runs: Run[]; has: boolean }) {
  const [hot, setHot] = useState<string | null>(null);
  const { total, segs } = shareOf(runs);
  return (
    <section className="now-sec" aria-labelledby="now-h-runs">
      <div className="now-runs-h">
        <h2 id="now-h-runs" className="now-h">
          <Activity aria-hidden="true" /><span>在跑</span>
          <a className="now-count" href={hrefOf('work')} data-action="list-sessions" data-count>{has ? runs.length : '—'}</a>
        </h2>
        {segs.length > 0 && (
          <div className="now-share" data-block="now-spend">
            <span className="now-share-bar" role="list" aria-label="今天每個任務占的花費">
              {segs.map((g, i) => (
                <a key={g.id} role="listitem" className="now-seg" data-tone={i % 4} data-hot={hot === g.id ? '' : undefined} style={{ flexGrow: g.usd }}
                  href={SPEND} data-action="open-spend" aria-label={`${g.task}：${usdText(g.usd)}，${pctLabel(g.pct)}`} title={`${g.task} · ${usdText(g.usd)} · ${pctLabel(g.pct)}`}
                  onMouseEnter={() => setHot(g.id)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(g.id)} onBlur={() => setHot(null)} />
              ))}
            </span>
            <a className="now-share-t" href={SPEND} data-action="open-spend" title="今天花了多少">{usdText(total)}</a>
          </div>
        )}
      </div>
      {runs.length === 0 ? (
        <p className="now-empty">{has ? '沒有任務在跑。在任何專案打 /fankeel 開一個任務，3 秒內就會出現在這裡。' : '讀取中…'}</p>
      ) : (
        <ul className="now-rows" data-block="now-runs">
          {runs.map((r) => {
            const st = ST[r.need];
            return (
              <li key={r.s.id} className="now-row" data-need={r.need} data-hot={hot === r.s.id ? '' : undefined}>
                <st.Icon className={st.cls} aria-label={st.word} />
                <a className="now-row-t" dir="auto" href={hrefOf('work', r.s.id)} data-action="open-session" title={nameOf(r.s)}>{nameOf(r.s)}</a>
                <Dots route={r.s.route ?? []} stage={r.s.stage ?? null} gate={r.need === 'gate'} />
                {r.files > 0
                  ? <a className="now-files" href={hrefOf('work', r.s.id, 'diff')} data-action="open-files" title={'宣告了 ' + r.files + ' 個檔'}><FileDiff aria-hidden="true" /><span className="tabular-nums">{r.files}</span></a>
                  : <span className="now-files" />}
                <a className="now-cost" href={SPEND} data-action="open-spend" title="這個 session 今天的花費">{usdText(r.today)}</a>
                <ChevronRight className="now-go" aria-hidden="true" />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
/** 使用中帳號這個 5h 窗：已用的階梯線，加照最近 1 小時速度推到 100% 的虛線（out5）。 */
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
    <figure className="now-plot">
      <svg viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label={label} className="now-plot-svg">
        <line x1="0" y1="0" x2="300" y2="0" stroke="currentColor" strokeOpacity="0.2" vectorEffect="non-scaling-stroke" />
        <polyline data-used points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        {q.out5 !== null && <line data-proj x1={x(now)} y1={y(used)} x2={x(q.out5)} y2="0" stroke="currentColor" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
      </svg>
      <figcaption className="now-plot-c"><span>{clock(t0)}</span><span>{clock(end)} 重設</span></figcaption>
    </figure>
  );
}
function RingView({ r, now, open, onToggle }: { r: Ring; now: number; open: boolean; onToggle(): void }) {
  const C = 2 * Math.PI * 26;
  const out = r.left !== null && r.left <= 0 ? '已用完' : r.out !== null ? '約 ' + when(r.out, now) + ' 用完' : '';
  const label = (r.left === null ? r.win + ' 沒有讀數' : `${r.win} 剩 ${Math.round(r.left)}%`) + (r.reset !== null ? `，${when(r.reset, now)} 重置` : '') + (r.warn && out ? '，' + out : '');
  return (
    <button type="button" className="now-ring" data-warn={r.warn ? '' : undefined} aria-expanded={open} aria-label={label} title={label} data-action="open-quota" onClick={onToggle}>
      <svg className="now-ring-svg" viewBox="0 0 64 64" aria-hidden="true">
        <circle className="now-ring-bg" cx="32" cy="32" r="26" />
        {r.left !== null && <circle className="now-ring-fg" cx="32" cy="32" r="26" strokeDasharray={`${((C * Math.min(100, Math.max(0, r.left))) / 100).toFixed(2)} ${C.toFixed(2)}`} transform="rotate(-90 32 32)" />}
      </svg>
      <span className="now-ring-n">{r.left === null ? '—' : Math.round(r.left)}{r.left !== null && <small>%</small>}</span>
      <span className="now-ring-w">{r.win}</span>
      <span className="now-ring-r">
        {r.warn ? <><TriangleAlert aria-hidden="true" />{r.left !== null && r.left <= 0 ? '已用完' : r.out !== null ? when(r.out, now) : ''}</>
          : r.reset !== null ? <><RotateCcw aria-hidden="true" />{when(r.reset, now)}</> : null}
      </span>
    </button>
  );
}
function Side({ qs, tally, has, now }: { qs: Quota[]; tally: Tally; has: boolean; now: number }) {
  const [open, setOpen] = useState<string | null>(null);
  const money = (v: number | null) => (v === null ? '—' : usdText(v));
  return (
    <aside className="now-side" data-block="now-quota" aria-labelledby="now-h-quota">
      <h2 id="now-h-quota" className="now-h">額度</h2>
      {qs.length === 0 && <p className="now-empty">{has ? '讀不到額度：還沒有 session 回報 5h 或 7d 的用量。' : '讀取中…'}</p>}
      {qs.map((q) => {
        const rings = ringsOf(q);
        const shown = rings.find((r) => open === q.key + ':' + r.win);
        return (
          <div key={q.key} className="now-acct">
            <span className="now-acct-n" dir="auto" title={q.name}>{q.name}</span>
            <div className="now-rings">
              {rings.map((r) => {
                const id = q.key + ':' + r.win;
                return <RingView key={r.win} r={r} now={now} open={open === id} onToggle={() => setOpen((o) => (o === id ? null : id))} />;
              })}
            </div>
            {shown && (
              <div className="now-qd" data-block="now-quota-detail">
                {shown.win === '5h' && <QuotaPlot q={q} now={now} />}
                <p className="now-qd-t">
                  {shown.out !== null ? '照現在速度約 ' + when(shown.out, now) + ' 用完' : '重設前用不完'}
                  {shown.reset !== null && ' · ' + when(shown.reset, now) + ' 重設'}
                </p>
              </div>
            )}
          </div>
        );
      })}
      <div className="now-spend">
        <Coins aria-label="花費" />
        <a className="now-spend-i" href={SPEND} data-action="open-spend" title="今天花了多少"><span className="now-spend-l">今天</span><span className="now-big">{money(tally.today)}</span></a>
        <a className="now-spend-i" href={SPEND} data-action="open-spend" title="這週花了多少"><span className="now-spend-l">本週</span><span className="now-big">{money(tally.week)}</span></a>
      </div>
      <a className="now-landed" href={hrefOf('review')} data-block="now-landed" data-action="open-review" title="今天落地幾件、每件花多少；點進回顧">
        <PackageCheck aria-hidden="true" />
        <span className="now-spend-l">今日落地</span>
        <span className="now-landed-v"><span className="now-big">{tally.landed === null ? '—' : tally.landed}</span><span className="now-landed-u">件</span></span>
        <span className="now-landed-p">{money(tally.per)} / 件</span>
        <ChevronRight className="now-go" aria-hidden="true" />
      </a>
    </aside>
  );
}
export function Now({ data, load, now, reload }: PageProps) {
  const held = useHeld();
  const sessions = (data?.sessions ?? []) as NowSession[];
  const gates = gatesOf(sessions, now, held);
  const nonce = typeof data?.nonce === 'string' ? data.nonce : '';
  const has = load.hasData;
  return (
    <div data-block="now-page" className="now">
      <h1 className="sr-only">現在</h1>
      <div className="now-l">
        <section className="now-sec" aria-labelledby="now-h-gates">
          <h2 id="now-h-gates" className="now-h">
            <Hand aria-hidden="true" /><span>等你決定</span>
            <a className="now-count" href={hrefOf('work')} data-action="list-gates" data-count>{has ? gates.length : '—'}</a>
          </h2>
          {gates.length > 0
            ? <div className="now-gates" data-block="now-gates">{gates.map((g) => <GateView key={g.key} g={g} nonce={nonce} reload={reload} />)}</div>
            : <p className="now-empty">{has ? '沒有在等你的關卡。' : '讀取中…'}</p>}
          <Also clashes={clashesOf(sessions)} stop={staleOf(sessions, now)} nonce={nonce} reload={reload} />
        </section>
        <Runs runs={runsOf(sessions, now)} has={has} />
      </div>
      <Side qs={quotaOf(data, now)} tally={tallyOf((data?.series as Series | undefined) ?? null)} has={has} now={now} />
    </div>
  );
}
export default Now;
registerPage('now', (p) => <Now {...p} />);
