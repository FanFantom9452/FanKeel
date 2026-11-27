// station-ui/src/v3/task/Tabs.tsx — 任務頁的六個分頁（design §5，mockup.html?frame=task&tab=…）：經過從 Card 來，
// 其餘五個點開才抓 /station/v3/s/<id>/tab/<tab>（每 3 秒 ETag 輪詢，沒變是 304）；每個分頁在自己的框裡捲。
import { useEffect, useMemo, useRef, type ReactElement, type ReactNode } from 'react';
import { usePoll } from '../api';
import type { Card, Kind, SpendPayload, TabPayload } from '../types';
import { hourMin, usdText, waitText } from './GateAnswer';
import './tabs.css';
export type TabKey = 'trail' | 'files' | 'diff' | 'chat' | 'dispatch' | 'spend';
export const TASK_TABS: { key: TabKey; label: string }[] = [
  { key: 'trail', label: '經過' }, { key: 'files', label: '改的檔' }, { key: 'diff', label: 'diff' },
  { key: 'chat', label: '對話' }, { key: 'dispatch', label: '派工' }, { key: 'spend', label: '花費' },
];
export const tabKeyOf = (s: string | null): TabKey => (TASK_TABS.find((t) => t.key === s)?.key ?? 'trail');
export function tabBadge(card: Card, k: TabKey): string | null {
  const c = card.counts;
  return { trail: null, files: String(c.files), diff: c.diffLines.toLocaleString('en') + ' 行', chat: String(c.chat), dispatch: String(c.dispatch), spend: card.row.usd === null ? null : usdText(card.row.usd) }[k];
}
/** 長路徑從中間省略（mockup 改的檔欄）：留頭 24 字與尾巴，總長 n；全名放 title。 */
export const midCut = (p: string, n = 52) => (p.length <= n ? p : p.slice(0, 24) + '…' + p.slice(p.length - (n - 25)));
export type DiffFile = { path: string; lines: { k: 'h' | 'a' | 'd' | 'c'; t: string }[] };
/** diff 全文切成每個檔一段（`diff --git a/<p> b/<p>` 開頭）；檔頭與 @@ 是 h，+ 是 a，- 是 d，其餘 c。沒有檔頭的字留成路徑空白的一段。 */
export function splitDiff(text: string): DiffFile[] {
  const out: DiffFile[] = [];
  for (const t of text.split('\n')) {
    const m = /^diff --git a\/(.+?) b\//.exec(t);
    if (m) { out.push({ path: m[1], lines: [] }); continue; }
    if (!out.length) out.push({ path: '', lines: [] });
    const k = /^(@@|index |--- |\+\+\+ |new file|deleted file)/.test(t) ? 'h' : t[0] === '+' ? 'a' : t[0] === '-' ? 'd' : 'c';
    out[out.length - 1].lines.push({ k, t });
  }
  return out.filter((f) => f.path || f.lines.some((l) => l.t));
}
const KIND: Record<Kind, string> = { input: '輸入', output: '輸出', cacheRead: '快取讀', cacheWrite5m: '快取寫 5 分', cacheWrite1h: '快取寫 1 時' };
const DASH = <span className="dash" aria-label="沒有">—</span>;
const base = (p: string) => p.split('/').pop() || p;
const Empty = ({ children }: { children: string }) => <p className="tp-empty">{children}</p>;
function Trail({ card }: { card: Card }) {
  return (
    <table className="tc-trail">
      <thead><tr><th scope="col">站</th><th scope="col">產出</th><th scope="col">決定</th><th scope="col" className="num">改的檔</th><th scope="col" className="num">用時</th><th scope="col" className="num">花費</th></tr></thead>
      <tbody>{card.stages.map((s) => (
        <tr key={s.name} data-at={s.state}>
          <th scope="row">{s.name}{s.state === 'now' && <small>{card.gate ? '進行中・等你' : '進行中'}</small>}</th>
          <td>{s.outputs.length ? s.outputs.map((o, i) => <span key={o}>{i ? '、' : ''}<code className="mono" dir="ltr" title={o}>{base(o)}</code></span>) : DASH}</td>
          <td>{s.decision ? <span className="clamp2" dir="auto" title={s.decision}>{s.decision}</span> : DASH}</td>
          <td className="num">{s.files ? s.files : DASH}</td>
          <td className="num">{s.ms === null ? DASH : waitText(s.ms)}</td>
          <td className="num">{s.usd === null ? DASH : usdText(s.usd)}</td>
        </tr>
      ))}</tbody>
    </table>
  );
}
function Files({ items, onPick }: { items: { path: string; adds: number; dels: number }[]; onPick(p: string): void }) {
  if (!items.length) return <Empty>這個任務還沒有改到檔案。</Empty>;
  return (
    <>
      <p className="tp-older">共 {items.length} 個檔；路徑太長從中間省略，滑過看全名，點一個看它的 diff</p>
      <table className="tc-trail tc-files">
        <thead><tr><th scope="col">檔案</th><th scope="col" className="num">加</th><th scope="col" className="num">刪</th></tr></thead>
        <tbody>{items.map((f) => (
          <tr key={f.path}>
            <th scope="row"><button type="button" className="tp-fn mono" dir="ltr" title={f.path} data-action="open-diff" onClick={() => onPick(f.path)}>{midCut(f.path)}</button></th>
            <td className="num add">+{f.adds.toLocaleString('en')}</td><td className="num del">{f.dels ? '−' + f.dels.toLocaleString('en') : 0}</td>
          </tr>
        ))}</tbody>
      </table>
    </>
  );
}
function Diff({ text, truncated, pick, onPick }: { text: string; truncated: boolean; pick: string | null; onPick(p: string): void }) {
  const files = useMemo(() => splitDiff(text), [text]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (pick) [...(box.current?.querySelectorAll<HTMLElement>('[data-file]') ?? [])].find((e) => e.dataset.file === pick)?.scrollIntoView({ block: 'start' });
  }, [pick, files]);
  if (!files.length) return <Empty>沒有可顯示的差異。</Empty>;
  const missing = pick !== null && !files.some((f) => f.path === pick);
  return (
    <div className="tp-diff">
      <ul className="tp-dl" aria-label="改的檔">{files.map((f) => (
        <li key={f.path}><button type="button" data-action="pick-file" aria-current={f.path === pick || undefined} onClick={() => onPick(f.path)}>
          <span className="mono" dir="ltr" title={f.path}>{base(f.path) || '（沒有檔名）'}</span>
          <span className="tp-ad"><span className="add">+{f.lines.filter((l) => l.k === 'a').length}</span> <span className="del">−{f.lines.filter((l) => l.k === 'd').length}</span></span>
        </button></li>
      ))}</ul>
      <div className="tp-dv" ref={box}>
        {missing && <p className="tp-older" role="status">這個檔不在載入的 diff 裡</p>}
        {truncated && <p className="tp-older">diff 超過 200 KB，只載前面一段；整個檔用 ⌘K 打開看</p>}
        {files.map((f) => (
          <section key={f.path} data-file={f.path}>
            <p className="tp-dvh"><code className="mono" dir="ltr" title={f.path}>{f.path || 'diff'}</code></p>
            <pre className="tp-code" tabIndex={0} aria-label={(f.path || 'diff') + ' 的 diff'}>{f.lines.map((l, i) => <span key={i} className="ln" data-k={l.k}>{l.t || ' '}</span>)}</pre>
          </section>
        ))}
      </div>
    </div>
  );
}
function Chat({ items, truncated }: { items: { who: 'user' | 'assistant'; at: number; text: string }[]; truncated: boolean }) {
  const box = useRef<HTMLOListElement>(null);
  useEffect(() => { const p = box.current?.closest('.tp-panel'); if (p) p.scrollTop = p.scrollHeight; }, [items.length]);
  if (!items.length) return <Empty>這個 session 還沒有對話。</Empty>;
  return (
    <>
      {truncated && <p className="tp-older">只載最後 300 則；更早的在 session 的對話紀錄檔</p>}
      <ol className="tp-msgs" ref={box}>{items.map((m, i) => (
        <li key={i} data-who={m.who}><p className="tp-mh"><b>{m.who === 'user' ? '你' : 'Claude'}</b><time>{hourMin(m.at)}</time></p><p className="tp-mx" dir="auto">{m.text}</p></li>
      ))}</ol>
    </>
  );
}
function Dispatch({ items }: { items: { agent: string; model: string | null; at: number; usd: number | null; desc: string }[] }) {
  if (!items.length) return <Empty>這個任務沒有派過 agent。</Empty>;
  return (
    <table className="tc-trail">
      <thead><tr><th scope="col" className="num">開始</th><th scope="col">agent</th><th scope="col">模型</th><th scope="col">做什麼</th><th scope="col" className="num">花費</th></tr></thead>
      <tbody>{items.map((d, i) => (
        <tr key={i}><td className="num">{hourMin(d.at)}</td><th scope="row" className="mono">{d.agent}</th><td>{d.model ?? DASH}</td>
          <td dir="auto"><span className="clamp2" title={d.desc}>{d.desc}</span></td><td className="num">{d.usd === null ? DASH : usdText(d.usd)}</td></tr>
      ))}</tbody>
    </table>
  );
}
/** ran：這一站跑過了，沒有金額就是沒計價，不是「還沒到」。 */
type Part = { label: string; usd: number | null; ran?: boolean };
function Share({ caption, rows }: { caption: string; rows: Part[] }) {
  const total = rows.reduce((n, r) => n + (r.usd ?? 0), 0);
  return (
    <table className="tc-trail tp-sp">
      <caption>{caption}</caption>
      <thead><tr><th scope="col">項目</th><th scope="col" className="num">金額</th><th scope="col">占比</th></tr></thead>
      <tbody>{rows.map((r) => {
        const pct = r.usd === null || !total ? null : Math.round((r.usd / total) * 100);
        return (
          <tr key={r.label}><th scope="row" dir="auto">{r.label}</th><td className="num">{usdText(r.usd)}</td>
            <td>{pct === null ? (r.usd === null && r.ran ? DASH : <span className="dash">還沒到</span>) :<><span className="tp-bar" aria-hidden="true"><span style={{ inlineSize: Math.max(1, pct) + '%' }} /></span><span className="tp-pct">{pct < 1 ? '<1%' : pct + '%'}</span></>}</td></tr>
        );
      })}</tbody>
    </table>
  );
}
function Spend({ card, spend }: { card: Card; spend: SpendPayload }) {
  const desc = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]);
  return (
    <div className="tp-spend">
      <Share caption="依 stage" rows={card.stages.map((s) => ({ label: s.name, usd: s.usd, ran: s.state !== 'todo' }))} />
      <Share caption="依模型" rows={desc(spend.detail.models).map(([k, v]) => ({ label: k, usd: v }))} />
      <Share caption="依種類" rows={desc(spend.detail.kinds).map(([k, v]) => ({ label: KIND[k as Kind] ?? k, usd: v }))} />
      <p className="tp-sp-n"><a href="#/review/spend" data-action="open-spend">在回顧・花費看近 30 天全部任務 ›</a></p>
    </div>
  );
}
function Loaded({ card, tab, pick, onPick }: { card: Card; tab: Exclude<TabKey, 'trail'>; pick: string | null; onPick(p: string): void }) {
  const { data, error } = usePoll<TabPayload>('/station/v3/s/' + encodeURIComponent(card.row.id) + '/tab/' + tab);
  if (!data || data.tab !== tab) return <p className="tp-empty" data-state={error ? 'error' : 'loading'} aria-busy={!error || undefined}>{error ? '讀不到這個分頁：' + error : '讀取中…'}</p>;
  const body = data.tab === 'files' ? <Files items={data.items} onPick={onPick} />
    : data.tab === 'diff' ? <Diff text={data.text} truncated={data.truncated} pick={pick} onPick={onPick} />
    : data.tab === 'chat' ? <Chat items={data.items} truncated={data.truncated} />
    : data.tab === 'dispatch' ? <Dispatch items={data.items} />
    : <Spend card={card} spend={data.spend} />;
  // usePoll 失敗時留著上一份 data（api.ts tick），所以這裡 error 與 data 可同時有：內容照舊，加一行說它可能不是最新。
  return <>{error && <p className="tp-empty tp-stale" role="status">連線中斷，下面是最後一次讀到的內容：{error}</p>}{body}</>;
}
type PanelProps = { className: string; 'aria-label': string; children: ReactNode };
// scripts/blocks.js reads only a literal data-block; {'card-' + tab} left the six covers: lines in Tabs.test.tsx guarding nothing.
const PANEL: Record<TabKey, (p: PanelProps) => ReactElement> = {
  trail: (p) => <section {...p} data-block="card-trail" />,
  files: (p) => <section {...p} data-block="card-files" />,
  diff: (p) => <section {...p} data-block="card-diff" />,
  chat: (p) => <section {...p} data-block="card-chat" />,
  dispatch: (p) => <section {...p} data-block="card-dispatch" />,
  spend: (p) => <section {...p} data-block="card-spend" />,
};
export function TabPanel({ card, tab, pick, onPick }: { card: Card; tab: TabKey; pick: string | null; onPick(path: string): void }) {
  const label = TASK_TABS.find((t) => t.key === tab)!.label;
  return PANEL[tab]({
    className: 'tp-panel' + (tab === 'diff' ? ' tp-panel-diff' : ''),
    'aria-label': label,
    children: tab === 'trail' ? <Trail card={card} /> : <Loaded key={tab} card={card} tab={tab} pick={pick} onPick={onPick} />,
  });
}
