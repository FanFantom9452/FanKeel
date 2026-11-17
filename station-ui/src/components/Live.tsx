// station-ui/src/components/Live.tsx — 進行中（F2，mockup-F2.html）：等你回答、正在跑、可能停了、未登記四區，欄位相同的表。
// 從 assets/station/live-page.js 搬來，照 mockups.md 的偏離：拿掉「進行中｜全部」子分頁，改成「看全部 N 個 session」；
// hover 預覽改成一直顯示在列上；子 agent 收在每列底下可展開；清除被拒時才給「強制清除」（Task 3）。
import { useEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import { ArrowRight, Check, ChevronRight, CircleAlert, Hourglass, Smartphone, Trash2, User } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { Button, buttonVariants } from '@/components/ui/button';
import { postForm } from '@/lib/fetch';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import { PER, accounts, acctNames, agentsOf, ago, byGate, byLast, clock, costOf, dur, entries, groupsOf, idOf, interceptsOf, lastOf, ms, pageOf, places, stamp, unregOf, usdText, whyOf } from '@/lib/live';
import type { Kind, LiveSession, Unreg } from '@/lib/live';
import './Live.css';
const TITLE = { wait: '等你回答', run: '正在跑', stop: '可能停了', unreg: '未登記' } as const;
const EMPTY = { wait: '沒有 gate 在等你。有 session 停在關卡時，它會排在這一區最上面，按「去回答」直接到那一題。',
  run: '沒有 session 在跑。在任何專案打 /fankeel 開一個任務，3 秒內就會出現在這裡。', stop: '沒有看起來停了的 session。', unreg: '沒有未登記的 session。' } as const;
const WORD = { done: '走完', cur: '目前', gate: '停在關卡', todo: '還沒到' } as const;
const NOTE = { wait: '等最久的排最上面', run: '依最後動靜排', stop: '還登記著，卻一陣子沒有動靜；確定不再用就清除' } as const;
type Ctx = {
  now: number; names: Record<string, string>; badges: boolean; pick: string; setPick(id: string): void; all: LiveSession[];
  page: Record<Kind, number>; setPage(kind: Kind, p: number): void; open: Record<Kind, boolean>; setOpen(kind: Kind, v: boolean): void;
  jump(e: MouseEvent<HTMLAnchorElement>, session: string, label: string): void;
  act(s: LiveSession, kind: Kind, first: boolean): ReactNode; after(s: LiveSession, kind: Kind): ReactNode;
};
const id8 = (id: string) => id.slice(0, 8);
const nameOf = (s: LiveSession) => s.task || id8(s.id);
const byOf = (kind: Kind) => (kind === 'wait' ? byGate : byLast);
function focusRow(row: HTMLElement) {
  row.scrollIntoView({ block: 'center' });
  row.querySelector<HTMLElement>('.lv-task-t')?.focus({ preventScroll: true });
}
const Sk = () => <span className="lv-sk-c rounded-sm bg-muted motion-safe:animate-pulse" data-sk="" aria-hidden="true" />;
function Route({ s, gate }: { s: LiveSession; gate: boolean }) {
  const p = places(s.route, s.stage, gate);
  if (!p || !s.route) return <span className="lv-init">初始化中，還沒有路線</span>;
  const at = p.findIndex((x) => x === 'cur' || x === 'gate');
  return (
    <div className="lv-route">
      <span className="lv-route-n tabular-nums" aria-hidden="true"><b>{at + 1}</b>/{p.length}</span>
      <ol className="lv-st-list" aria-label={`route 第 ${at + 1} 站，共 ${p.length} 站`}>
        {s.route.map((name, i) => <li key={i} className="lv-st" data-at={p[i]} aria-current={i === at ? 'step' : undefined}><span className="lv-st-mark" aria-hidden="true" />{name}<span className="sr-only">（{WORD[p[i]]}）</span></li>)}
      </ol>
    </div>
  );
}
function Acct({ x, names }: { x: { accountId?: string | null }; names: Record<string, string> }) {
  const id = idOf(x);
  if (id === 'none') return null;
  if (id === 'unknown') return <span className="lv-acct" title="讀不到這個 session 的帳號：它的設定目錄沒有 .claude.json，或裡面沒有 oauthAccount"><CircleAlert className="lv-ic" aria-hidden="true" />帳號不明</span>;
  const name = names[id];
  return <span className="lv-acct" title={name ? `帳號：${name}（${id}）` : `帳號 ${id}；可用 profile 的 station.accounts 取名`}><User className="lv-ic" aria-hidden="true" />{name ? <span dir="auto">{name}</span> : <code className="font-mono">{id}</code>}</span>;
}
const Rc = ({ on }: { on?: boolean }) =>
  on ? <span className="lv-rc" title="Remote Control 連著"><Smartphone className="lv-ic" aria-hidden="true" />Remote Control</span> : null;
function Cost({ s }: { s: LiveSession }) {
  const k = costOf(s);
  if (!k) return <span title="還沒算出花費：這個 session 的 transcript 還沒讀到模型"><Missing /></span>;
  return <>{usdText(k.all)}{k.agents > 0 && <span className="lv-sub">主 {usdText(k.main)} · 派工 {usdText(k.agents)}</span>}</>;
}
function Row({ s, kind, first, c }: { s: LiveSession; kind: Kind; first: boolean; c: Ctx }) {
  const since = kind === 'wait' ? ms(s.gateAt) : ms(s.started);
  const st = ms(s.started);
  return (
    <>
      <tr className="lv-row" data-row={s.id} id={`row-${id8(s.id)}-${kind}`}>
        <td className="lv-c-task">
          <div className="lv-task">
            <a className="lv-task-t" dir="auto" href={hrefOf('session', s.id)}>{s.task || <span className="lv-un">未命名 · {Number.isFinite(st) ? stamp(st, c.now) : '—'} 開始</span>}</a>
            <p className="lv-meta">{s.project && <span dir="auto" className="rounded-sm bg-muted px-2" title={s.project}>{s.project}</span>}<code className="font-mono">{id8(s.id)}</code>
              {s.model && <span>{s.model}{s.effort ? ' · ' + s.effort : ''}</span>}{c.badges && <Acct x={s} names={c.names} />}<Rc on={s.bridge} /></p>
          </div>
        </td>
        <td className="lv-c-stage" data-cell="stage"><Route s={s} gate={kind === 'wait'} /></td>
        <td className="text-end tabular-nums" data-cell="since" data-label={kind === 'wait' ? '已等' : '經過'}>{Number.isFinite(since) ? <>{dur(c.now - since)}<span className="lv-sub">{stamp(since, c.now)} {kind === 'wait' ? '起' : '開始'}</span></> : <Missing />}</td>
        <td className="text-end tabular-nums" data-label="最後動靜">{ago(lastOf(s), c.now)}</td>
        <td className="text-end tabular-nums" data-label="花費"><Cost s={s} /></td>
        <td className="lv-c-act">{c.act(s, kind, first)}</td>
      </tr>
      {c.after(s, kind)}
    </>
  );
}
function Under({ s, c }: { s: LiveSession; c: Ctx }) {
  const ag = agentsOf(s);
  const w = s.waitFor;
  const waiters = s.waitedBy ? c.all.filter((x) => x.waitFor?.session === s.id) : [];
  if (!ag && !w && !s.waitedBy) return null;
  const at = w ? ms(w.since) : NaN;
  return (
    <tr className="lv-under">
      <td colSpan={6}>
        <div className="lv-under-in">
          {w && (
            <p className="lv-mark"><Hourglass className="lv-ic" aria-hidden="true" /><b>等</b>
              <a className="lv-jump text-primary underline-offset-4 hover:underline" href={`#row-${id8(w.session)}`} data-action="jump-waited" onClick={(e) => c.jump(e, w.session, w.task || id8(w.session))}>{w.task || id8(w.session)}</a>
              <span className="text-muted-foreground">（{[w.why, Number.isFinite(at) ? clock(at) + ' 起' : ''].filter(Boolean).join('，')}）</span>
            </p>
          )}
          {s.waitedBy ? (
            <p className="lv-mark"><User className="lv-ic" aria-hidden="true" /><b>有 {s.waitedBy} 個 session 在等它</b>
              {waiters.slice(0, 2).map((x) => <a key={x.id} className="lv-jump text-primary underline-offset-4 hover:underline" href={`#row-${id8(x.id)}`} data-action="jump-waited" onClick={(e) => c.jump(e, x.id, nameOf(x))}>{nameOf(x)}</a>)}
              {waiters.length > 2 && <span className="text-muted-foreground">另 {waiters.length - 2} 個</span>}</p>
          ) : null}
          {ag && (
            <details className="lv-agents">
              <summary className="lv-agents-sum">
                <ChevronRight className="lv-ic lv-chev" aria-hidden="true" /><b>現在在跑</b><span>{ag.summary}</span>
                {Number.isFinite(ag.oldest) && <span className="tabular-nums text-muted-foreground">最久 {dur(c.now - ag.oldest)}</span>}
              </summary>
              <div className="sd-scroll">
                <table className="lv-agent-table w-full">
                  <caption className="sr-only">「{nameOf(s)}」裡現在在跑的 agent</caption>
                  <thead><tr><th scope="col">agent</th><th scope="col">模型</th><th scope="col">在做</th><th scope="col" className="text-end">已跑</th></tr></thead>
                  <tbody>
                    {ag.inflight && (
                      <tr><td><code className="font-mono">stage agent</code></td><td>{ag.inflight.stage}</td>
                        <td className="text-muted-foreground">{ag.inflight.at !== null ? clock(ag.inflight.at) + ' 送出，還沒交回' : '還沒交回'}</td>
                        <td className="text-end tabular-nums">{ag.inflight.at !== null ? dur(c.now - ag.inflight.at) : <Missing />}</td></tr>
                    )}
                    {ag.subs.map((a) => (
                      <tr key={a.id}>
                        <td><code className="font-mono" title={a.agentType || 'agent'}>{a.agentType || 'agent'}</code></td>
                        <td className="whitespace-nowrap">{a.ranModel || a.model || <Missing />}{a.effort ? ' · ' + a.effort : ''}</td>
                        <td className="lv-c-desc" dir="auto" title={a.description}>{a.description}</td>
                        <td className="text-end tabular-nums">{dur(c.now - a.startedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </div>
      </td>
    </tr>
  );
}
function Fold({ un, kind, c }: { un: LiveSession[]; kind: Kind; c: Ctx }) {
  const open = c.open[kind];
  const sum = un.reduce((n, s) => n + (costOf(s)?.all ?? 0), 0);
  const projects = new Set(un.map((s) => s.project || ''));
  return (
    <>
      <tbody>
        <tr className="lv-row lv-fold">
          <td className="lv-c-task">
            <button type="button" className="lv-fold-btn" aria-expanded={open} aria-controls={'un-' + kind} onClick={() => c.setOpen(kind, !open)}>
              <ChevronRight className="lv-ic lv-chev" aria-hidden="true" /><span><span className="tabular-nums">{un.length}</span> 個未命名</span>
            </button>
            <p className="lv-meta">{projects.size === 1 ? <span dir="auto" className="rounded-sm bg-muted px-2">{un[0].project}</span> : <span>{projects.size} 個專案</span>}<span>沒有任務名的 session，多半是 eval 或沒打 /fankeel 就結束的</span></p>
          </td>
          <td className="lv-c-stage"><span className="lv-init">多半在初始化中</span></td><td />
          <td className="text-end tabular-nums" data-label="最後動靜">{ago(lastOf(un[0]), c.now)}</td><td className="text-end tabular-nums" data-label="花費">{usdText(sum)}<span className="lv-sub">合計</span></td><td />
        </tr></tbody>
      <tbody id={'un-' + kind} className="lv-fold-rows" hidden={!open}>{un.map((s) => <Row key={s.id} s={s} kind={kind} first={false} c={c} />)}</tbody>
    </>
  );
}
function Table({ list, kind, c }: { list: LiveSession[]; kind: Kind; c: Ctx }) {
  const ents = entries(list, byOf(kind));
  const pg = pageOf(ents.length, c.page[kind]);
  const btn = buttonVariants({ variant: 'outline', size: 'sm' });
  return (
    <>
      <div className="sd-scroll">
        <table className="lv-table lv-stack w-full text-sm">
          <caption className="sr-only">{TITLE[kind]}，依最後動靜排</caption>
          <colgroup><col /><col className="lv-col-stage" /><col className="lv-col-time" /><col className="lv-col-time" /><col className="lv-col-cost" /><col className="lv-col-act" /></colgroup>
          <thead><tr><th scope="col">任務</th><th scope="col">stage</th><th scope="col" className="text-end">{kind === 'wait' ? '已等' : '經過'}</th>
            <th scope="col" className="text-end">最後動靜</th><th scope="col" className="text-end">花費</th><th scope="col"><span className="sr-only">動作</span></th></tr></thead>
          {ents.length === 0 && (
            <tbody><tr><td colSpan={6} className="text-muted-foreground">
              {c.pick ? <>這個帳號在這一區沒有 session。<button type="button" className="lv-textbtn" onClick={() => c.setPick('')}>看全部帳號</button></> : EMPTY[kind]}
            </td></tr></tbody>
          )}
          {ents.slice(pg.from, pg.to).map((e, i) =>
            'fold' in e ? <Fold key="fold" un={e.fold} kind={kind} c={c} />
              : <tbody key={e.row.id}><Row s={e.row} kind={kind} first={pg.p === 1 && i === 0} c={c} /></tbody>,
          )}
        </table>
      </div>
      {pg.pages > 1 && (
        <nav className="flex flex-wrap items-center gap-2" aria-label={TITLE[kind] + '的分頁'}>
          <span className="text-sm text-muted-foreground">第 <span className="tabular-nums">{pg.from + 1}–{pg.to}</span> 列，共 <span className="tabular-nums">{ents.length}</span> 列（未命名的算一列）</span>
          <button type="button" className={btn} data-action={kind + '-page'} disabled={pg.p === 1} onClick={() => c.setPage(kind, pg.p - 1)}>上一頁</button>
          <span className="text-sm tabular-nums">第 {pg.p} / {pg.pages} 頁</span>
          <button type="button" className={btn} data-action={kind + '-page'} disabled={pg.p === pg.pages} onClick={() => c.setPage(kind, pg.p + 1)}>下一頁</button>
        </nav>
      )}
    </>
  );
}
// n 是數字，或還沒讀到時的骨架／短線（不寫 0）。
function Head({ kind, n, children }: { kind: Kind | 'unreg'; n: ReactNode; children?: ReactNode }) {
  return (
    <div className="lv-sec-head"><h2 className="text-base font-semibold" id={'h-' + kind}>{TITLE[kind]}</h2>
      {typeof n === 'number' ? <span className={'lv-n tabular-nums' + (kind === 'wait' && n ? ' lv-n-wait' : '')}>{n}</span> : n}{children}</div>
  );
}
function Intercepts({ data }: { data: PageProps['data'] }) {
  const ic = interceptsOf(data);
  const zero = !ic.error && ic.n === 0;
  return (
    <span className={'lv-intercepts' + (zero ? ' text-muted-foreground' : '')} data-block="today-intercepts"
      data-state={ic.error ? 'error' : ic.n === null ? 'loading' : 'count'} role={ic.error ? 'alert' : undefined}>
      {ic.error ? <>今天的攔截日誌讀不到：{ic.error}；數字先不顯示，下一次讀取會再試。</>
        : ic.n === null ? <><span className="text-muted-foreground">今日攔截讀取中</span><span className="lv-sk-n rounded-sm bg-muted motion-safe:animate-pulse" /></>
        : zero ? '今日沒有攔截'
        : <><span className="text-muted-foreground" title="今天 gate 被 profile 預答或擋下的次數">今日攔截</span><b className="tabular-nums">{ic.n.toLocaleString('en-US')}</b></>}
    </span>
  );
}
function UnregTable({ list, c }: { list: Unreg[]; c: Ctx }) {
  if (!list.length) return <p className="text-sm text-muted-foreground">{c.pick ? '這個帳號沒有未登記的 session。' : EMPTY.unreg}</p>;
  return (
    <div className="sd-scroll">
      <table className="lv-table w-full text-sm">
        <caption className="sr-only">未登記：還開著、fankeel 沒在追的 session</caption>
        <colgroup><col /><col className="lv-col-stage" /><col className="lv-col-time" /><col className="lv-col-time" /><col className="lv-col-cost" /></colgroup>
        <thead><tr><th scope="col">session</th><th scope="col">資料夾</th><th scope="col" className="text-end">經過</th><th scope="col" className="text-end">狀態</th><th scope="col" className="text-end">開在</th></tr></thead>
        <tbody>
          {list.map((u) => (
            <tr key={u.id} className="lv-row" id={`row-${id8(u.id)}-unreg`}>
              <td className="lv-c-task">
                <div className="lv-task">
                  <span className={'lv-task-t' + (u.name ? '' : ' lv-un')} dir="auto">{u.label}</span>
                  <p className="lv-meta"><code className="font-mono">{id8(u.id)}</code>{c.badges && <Acct x={u} names={c.names} />}<Rc on={u.bridge} /></p>
                </div>
              </td>
              <td><code className="font-mono break-all" title={u.cwd}>{u.cwd}</code></td>
              <td className="text-end tabular-nums">{u.started !== null ? <>{dur(c.now - u.started)}<span className="lv-sub">{stamp(u.started, c.now)} 開始</span></> : <Missing />}</td>
              <td className="text-end"><span className="lv-busy" data-busy={u.busy ? 1 : 0}>{u.busy ? '忙碌' : '閒置'}</span></td>
              <td className="text-end">{u.via || <Missing />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
type Refusal = { why: string; force: boolean };
// 清除：按下就 busy；成功就把列拿掉、念一句、叫頁面重讀；「not cleared:」的 409 說原因並給「強制清除」（這只拿掉登記，不會關掉程序）。
// 其他拒絕（404 已不在登記、409 其實還在跑）給了 force 也一樣被拒（scripts/station.js 的 /clear），所以不給，改成重讀讓列回到對的區。
function useClear(nonce: string, reload: () => void) {
  const [busy, setBusy] = useState<Record<string, 'clear' | 'force'>>({});
  const [gone, setGone] = useState<Set<string>>(() => new Set());
  const [refused, setRefused] = useState<Record<string, Refusal>>({});
  const [said, setSaid] = useState('');
  const drop = <T,>(m: Record<string, T>, id: string) => Object.fromEntries(Object.entries(m).filter(([k]) => k !== id));
  async function run(s: LiveSession, force: boolean) {
    setBusy((b) => ({ ...b, [s.id]: force ? 'force' : 'clear' }));
    const fields: Record<string, string> = { root: s.root, id: s.id, nonce };
    if (force) fields.force = '1';
    const got = await postForm('/clear', fields);
    setBusy((b) => drop(b, s.id));
    if (got.ok) {
      setGone((g) => new Set(g).add(s.id));
      setRefused((r) => drop(r, s.id));
      setSaid(`已清除「${nameOf(s)}」。它不會再出現在這裡，全部清單裡仍查得到。`);
      reload();
      return;
    }
    const why = got.status === 0 ? '連不上 station serve；確認它還在跑再試一次' : whyOf(got.why);
    const can = got.status === 409 && /^not cleared:/.test(why);
    setRefused((r) => ({ ...r, [s.id]: { why, force: can } }));
    if (got.status !== 0 && !can) reload();
  }
  return { busy, gone, refused, said, run };
}
function ClearCell({ s, k }: { s: LiveSession; k: ReturnType<typeof useClear> }) {
  const busy = k.busy[s.id] === 'clear';
  return (
    <Button variant="outline" size="sm" data-action="clear" disabled={Boolean(k.busy[s.id])} aria-busy={busy || undefined} onClick={() => void k.run(s, false)}>
      {!busy && <Trash2 aria-hidden="true" />}{busy ? '清除中…' : '清除'}<span className="sr-only">「{nameOf(s)}」</span>
    </Button>
  );
}
function Refused({ s, k }: { s: LiveSession; k: ReturnType<typeof useClear> }) {
  const r = k.refused[s.id];
  if (!r) return null;
  const busy = k.busy[s.id] === 'force';
  return (
    <tr className="lv-err-row">
      <td colSpan={6}>
        <div role="alert" className="flex flex-wrap items-start gap-2 rounded-lg border border-destructive/40 p-4 text-sm">
          <CircleAlert className="lv-ic mt-1 text-destructive" aria-hidden="true" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p><b>沒清掉「{nameOf(s)}」：{r.why}</b></p>
            {r.force && <p className="text-muted-foreground">fankeel 看它像還在用，所以沒拿掉。確定那個視窗已經不用了，就強制清除；這只拿掉登記，不會關掉程序。</p>}
          </div>
          {r.force && (
            <Button variant="outline" size="sm" data-action="clear-force" autoFocus disabled={Boolean(k.busy[s.id])} aria-busy={busy || undefined} onClick={() => void k.run(s, true)}>
              {busy ? '強制清除中…' : '強制清除'}<span className="sr-only">「{nameOf(s)}」</span>
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}
export function Live({ data, load, now, reload }: PageProps) {
  const [pick, setPick] = useState('');
  const k = useClear(typeof data?.nonce === 'string' ? data.nonce : '', reload);
  const sessions = (data?.sessions ?? []) as LiveSession[];
  const g = groupsOf(sessions.filter((x) => !k.gone.has(x.id)));
  const un = unregOf(data);
  const open = [...g.wait, ...g.run, ...g.stop, ...un];
  const badges = open.some((x) => x.accountId);
  const acc = badges ? accounts(open) : [];
  const cur = acc.length >= 2 && acc.some((a) => a.id === pick) ? pick : '';
  const keep = <T extends { accountId?: string | null }>(x: T) => !cur || idOf(x) === cur;
  const [w, r, s, u] = [g.wait.filter(keep), g.run.filter(keep), g.stop.filter(keep), un.filter(keep)];
  const names = acctNames(data);
  const [page, setPage] = useState<Record<Kind, number>>({ wait: 1, run: 1, stop: 1 });
  const [fold, setFold] = useState<Record<Kind, boolean>>({ wait: false, run: false, stop: false });
  const [hint, setHint] = useState('');
  // 目標列被帳號、分頁或折疊藏著時，先改那些狀態，等重畫後才捲過去；tick 保證一定重畫。
  const target = useRef('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const row = target.current && document.getElementById(target.current);
    target.current = '';
    if (row) focusRow(row);
  }, [tick]);
  // 「等」記號的連結：捲到那一列並把焦點放在它的任務，不碰 location.hash（#row-… 不是路由）。
  function jump(e: MouseEvent<HTMLAnchorElement>, session: string, label: string) {
    e.preventDefault();
    const same = (x: { id: string }) => id8(x.id) === id8(session);
    const kind = (['wait', 'run', 'stop'] as const).find((k) => g[k].some(same));
    if (!kind) {
      const un8 = un.find(same);
      const hidden = Boolean(un8) && !keep(un8!);
      setHint(un8 ? `「${label}」沒有登記在 fankeel，列在下面的未登記。` : `「${label}」已不在進行中；到全部 session 裡找它。`);
      if (!un8) return;
      const rid = `row-${id8(un8.id)}-unreg`;
      if (hidden) { setPick(''); target.current = rid; setTick((t) => t + 1); return; }
      document.getElementById(rid)?.scrollIntoView({ block: 'center' });
      return;
    }
    const x = g[kind].find(same)!;
    const id = `row-${id8(x.id)}-${kind}`;
    const row = document.getElementById(id);
    setHint('');
    if (row && !row.closest('[hidden]')) return focusRow(row);
    const other = Boolean(cur) && idOf(x) !== cur;
    const ents = entries(other ? g[kind] : g[kind].filter(keep), byOf(kind));
    const at = ents.findIndex((en) => ('fold' in en ? en.fold.includes(x) : en.row === x));
    if (other) { setPick(''); setHint(`「${label}」在另一個帳號，已切回全部帳號。`); }
    setPage((p) => ({ ...p, [kind]: Math.floor(at / PER) + 1 }));
    if ('fold' in ents[at]) setFold((f) => ({ ...f, [kind]: true }));
    target.current = id;
    setTick((t) => t + 1);
  }
  const c: Ctx = {
    now, names, badges, pick: cur, setPick, all: sessions, jump,
    page, setPage: (kind, p) => setPage((m) => ({ ...m, [kind]: p })), open: fold, setOpen: (kind, v) => setFold((m) => ({ ...m, [kind]: v })),
    act: (x, kind, first) =>
      kind === 'wait' ? (
        <a href={hrefOf('gate', x.id)} data-action="open-gate" className={buttonVariants({ variant: first ? 'default' : 'outline', size: 'sm' })}>
          去回答<span className="sr-only">「{nameOf(x)}」的關卡</span>
        </a>
      ) : kind === 'stop' ? <ClearCell s={x} k={k} /> : null,
    after: (x, kind) => (kind === 'run' ? <Under s={x} c={c} /> : kind === 'stop' ? <Refused s={x} k={k} /> : null),
  };
  const total = open.length;
  const none = load.loading ? <Sk /> : <Missing />;
  const shown = (n: number) => (load.hasData ? n : none);
  return (
    <div className="lv-page" data-block="live-page">
      <div className="lv-head-in" data-block="live-head">
        <nav aria-label="位置" className="flex items-center gap-1 text-sm text-muted-foreground">
          <a className="lv-crumb inline-flex min-h-6 items-center hover:underline" href={hrefOf('sessions')}>Sessions</a>
          <ChevronRight className="lv-ic" aria-hidden="true" /><span aria-current="page">進行中</span>
        </nav>
        <div className="lv-top">
          <div className="lv-top-title">
            <h1 className="text-xl font-semibold">進行中</h1>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span><b className="lv-strong tabular-nums">{shown(w.length + r.length + s.length + u.length)}</b> 個開著</span>
              <span>等你 <span className="tabular-nums">{shown(w.length)}</span></span>
              <span>在跑 <span className="tabular-nums">{shown(r.length)}</span></span>
              <span>可能停了 <span className="tabular-nums">{shown(s.length)}</span></span>
              {u.length > 0 && <span>未登記 <span className="tabular-nums">{u.length}</span></span>}
              <span>資料時間 <span className="tabular-nums">{clock(now)}</span></span>
            </p>
          </div>
          <a className="lv-all inline-flex min-h-6 shrink-0 items-center gap-1 text-sm text-primary underline-offset-4 hover:underline" href={hrefOf('sessions')}>
            看全部 <span className="tabular-nums">{load.hasData ? sessions.length.toLocaleString('en-US') : none}</span> 個 session<ArrowRight className="lv-ic" aria-hidden="true" />
          </a>
        </div>
        {acc.length >= 2 && (
          <div className="lv-filter" data-block="live-account-filter">
            <span className="lv-filter-l" id="acct-l">帳號</span>
            <div role="group" aria-labelledby="acct-l" className="lv-seg flex flex-wrap rounded-md border">
              <button type="button" data-acct-pick="" aria-pressed={!cur} onClick={() => setPick('')}>全部 <span className="lv-seg-n tabular-nums">{total}</span></button>
              {acc.map((a) => (
                <button key={a.id} type="button" data-acct-pick={a.id} aria-pressed={cur === a.id} onClick={() => setPick(a.id)}>
                  {a.id === 'unknown' ? <><CircleAlert className="lv-ic" aria-hidden="true" />帳號不明</>
                    : <><User className="lv-ic" aria-hidden="true" />{names[a.id] ? <span dir="auto">{names[a.id]}</span> : <code className="font-mono">{a.id}</code>}</>}
                  <span className="lv-seg-n tabular-nums">{a.n}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        <p role="status" data-jump-said="" className={hint ? 'text-sm text-muted-foreground' : 'sr-only'}>{hint}</p>
      </div>
      <section className="lv-sec" data-block="live-wait" aria-labelledby="h-wait">
        <Head kind="wait" n={shown(w.length)}>
          {w.length ? <span className="lv-sec-note text-muted-foreground">{NOTE.wait}</span>
            : !load.hasData ? null
            : cur && g.wait.length ? (
              <span className="lv-sec-note text-muted-foreground" role="status">這個帳號沒有 gate 在等你，其他帳號有 <span className="tabular-nums">{g.wait.length}</span> 個。
                <button type="button" className="lv-textbtn" onClick={() => setPick('')}>看全部帳號</button></span>
            ) : <span className="lv-ok" role="status"><Check className="lv-ic" aria-hidden="true" />沒有 gate 在等你</span>}
          {(load.hasData || load.loading) && <Intercepts data={data} />}
        </Head>
        <BlockState load={load} empty={false} emptyText={EMPTY.wait}>{w.length > 0 && <Table list={w} kind="wait" c={c} />}</BlockState>
      </section>
      {(['run', 'stop'] as const).map((kind) => (
        <section key={kind} className="lv-sec" data-block={'live-' + kind} aria-labelledby={'h-' + kind}>
          <Head kind={kind} n={shown((kind === 'run' ? r : s).length)}><span className="lv-sec-note text-muted-foreground">{NOTE[kind]}</span></Head>
          {kind === 'stop' && <p role="status" data-clear-said className={k.said ? 'text-sm text-muted-foreground' : 'sr-only'}>{k.said}</p>}
          <BlockState load={load} empty={false} emptyText={EMPTY[kind]}><Table list={kind === 'run' ? r : s} kind={kind} c={c} /></BlockState>
        </section>
      ))}
      {(un.length > 0 || !load.hasData) && (
        <section className="lv-sec" data-block="live-unreg" aria-labelledby="h-unreg">
          <Head kind="unreg" n={shown(u.length)}><span className="lv-sec-note text-muted-foreground">還開著、fankeel 沒在追：沒打過 /fankeel，或 fankeel 已結束但 Remote Control 還連著</span></Head>
          {load.hasData ? <UnregTable list={u} c={c} /> : <BlockState load={load} empty={false} emptyText={EMPTY.unreg} rows={1}>{null}</BlockState>}
        </section>
      )}
    </div>
  );
}
