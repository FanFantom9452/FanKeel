// station-ui/src/v3/home/Rail.tsx — 首頁右欄（spec §4、mockup.html?frame=home 的 home-rail）：額度長條、今天／本週、30 天花費、今日落地、停了沒收。
import { useState } from 'react';
import { ChevronRight, Hourglass, Trash2 } from 'lucide-react';
import type { Kind, NowPayload } from '../types';
import { Cost, dayLabel, dur, hhmm, md, usd, wdhm } from './bits';

type Quota = NowPayload['quota'][number];
type Day = NowPayload['spend']['days'][number];

export function quotaNotes(a: Quota): { n5: string; n7: string; warn7: boolean } {
  const n5 = a.w5.pct == null ? '沒有讀數' + (a.w5.lastReadAt ? ' · 最後讀數 ' + md(a.w5.lastReadAt) : '') : a.w5.resetAt ? hhmm(a.w5.resetAt) + ' 重設' : '';
  const warn7 = a.w7.runOutAt != null;
  const n7 = a.w7.pct == null ? '沒有讀數' : a.w7.runOutAt != null ? '約 ' + wdhm(a.w7.runOutAt) + ' 用完' : a.w7.resetAt ? wdhm(a.w7.resetAt) + ' 重設' : '';
  return { n5, n7, warn7 };
}
function Bar({ acct, w, pct, note, warn }: { acct: string; w: '5h' | '7d'; pct: number | null; note: string; warn: boolean }) {
  const p = pct == null ? null : Math.round(Math.min(100, Math.max(0, pct)));
  const label = acct + ' · ' + w + (p == null ? ' ' + note : ' 已用 ' + p + '%（剩 ' + (100 - p) + '%）' + (note ? '，' + note : ''));
  return (
    <a className={'qb' + (p == null ? ' qb-none' : '')} href="#/review" data-action="open-quota" data-warn={warn ? '' : undefined} aria-label={label} title={label}>
      <span className="qb-w">{w}</span>
      {p != null && <span className="qb-t" aria-hidden="true"><i style={{ inlineSize: p + '%' }} /></span>}
      {p != null && <span className="qb-n">{p}<small>%</small></span>}
      <span className="qb-r" title={note || undefined}>{note}</span>
    </a>
  );
}
export function QuotaBars({ quota }: { quota: Quota[] }) {
  if (quota.length === 0) return <section className="hm-quota" data-block="quota" data-state="error"><h2>額度</h2><p>讀不到額度：還沒有 session 回報 5h 或 7d 的用量。下一個 session 回報後就會出現。</p></section>;
  return (
    <section className="hm-quota" data-block="quota" aria-labelledby="h-quota">
      <h2 id="h-quota">額度 <span className="hm-hs">已用 %</span></h2>
      {quota.map((a) => {
        const n = quotaNotes(a);
        return (
          <div className="qb-acct" key={a.key}>
            <span className="qb-name" dir="auto" title={a.name}>{a.name}</span>
            <Bar acct={a.name} w="5h" pct={a.w5.pct} note={n.n5} warn={false} />
            <Bar acct={a.name} w="7d" pct={a.w7.pct} note={n.n7} warn={n.warn7} />
          </div>
        );
      })}
    </section>
  );
}
const KN: [Kind, string][] = [['cacheRead', 'cache read'], ['cacheWrite1h', 'cache write 1h'], ['cacheWrite5m', 'cache write 5m'], ['output', 'output'], ['input', 'input']];
// 前 n 名加「其他」，一張圖最多 5 色
export function topModels(m: Record<string, number>, n = 4): [string, number][] {
  const s = Object.entries(m).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const other: [string, number] = ['其他', s.slice(n).reduce((t, [, v]) => t + v, 0)];
  return s.length <= n + 1 ? s : [...s.slice(0, n), other];
}
export const chartTop = (days: Day[]) => Math.max(200, Math.ceil((Math.max(0, ...days.map((d) => d.usd)) * 1.1) / 200) * 200);
function Part({ title, items }: { title: string; items: [string, number][] }) {
  return (
    <>
      <h4>{title}</h4>
      {items.map(([k, v], i) => v > 0 && (
        <div className="sp-tip-row" key={k}><i className="sp-sw" style={{ background: 'var(--hm-sp-' + (i + 1) + ')' }} /><span>{k}</span><span>{usd(v)}</span></div>
      ))}
    </>
  );
}
export function Spend30({ days, total }: { days: Day[]; total: number }) {
  const [cur, setCur] = useState(-1);
  const last = days.length - 1;
  if (total === 0 || last < 0) return <figure className="sc" data-block="spend-30d" data-state="empty"><figcaption className="sc-cap"><span>近 30 天每天花費</span><span>共 <b>$0.00</b></span></figcaption><p>近 30 天沒有花費。session 跑起來之後，每天一根長條會從右邊長出來。</p></figure>;
  const top = chartTop(days);
  const show = (i: number) => setCur(Math.max(0, Math.min(last, i)));
  const d = cur >= 0 ? days[cur] : null;
  const wd = (s: string) => '日一二三四五六'[new Date(s + 'T00:00').getDay()];
  const keys: Record<string, number> = { ArrowLeft: cur - 1, ArrowRight: cur + 1, Home: 0, End: last };
  return (
    <figure className="sc" data-block="spend-30d">
      <figcaption className="sc-cap"><span>近 30 天每天花費</span><span>共 <b>{usd(total)}</b></span></figcaption>
      <div className="sc-plot" tabIndex={0} role="group" aria-label="近 30 天每天花費長條圖；左右鍵逐日看成分和 model 的拆分" aria-describedby="sc-tip"
        onPointerLeave={() => setCur(-1)} onFocus={() => show(cur < 0 ? last : cur)} onBlur={() => setCur(-1)}
        onKeyDown={(e) => { if (e.key in keys) { e.preventDefault(); show(keys[e.key]); } if (e.key === 'Escape') setCur(-1); }}>
        <span className="sc-g sc-g1" aria-hidden="true"><span>${top.toLocaleString('en')}</span></span>
        <span className="sc-g sc-g2" aria-hidden="true"><span>${(top / 2).toLocaleString('en')}</span></span>
        <span className="sc-cols" aria-hidden="true">
          {days.map((x, i) => (
            <span key={x.day} className={'sc-col' + (i === cur ? ' on' : '')} data-today={i === last ? '' : undefined} onPointerMove={() => i !== cur && show(i)}>
              {x.usd > 0 && <i className="sc-bar" style={{ blockSize: ((x.usd / top) * 100).toFixed(1) + '%' }} />}
            </span>
          ))}
        </span>
        <table className="sr-only"><caption>近 30 天每天花費</caption><tbody>{days.map((x, i) => <tr key={x.day}><th scope="row">{dayLabel(x.day)}{i === last ? ' 今天' : ''}</th><td>{usd(x.usd)}</td></tr>)}</tbody></table>
      </div>
      <p className="sc-x" aria-hidden="true"><span>{dayLabel(days[0].day)}</span><span className="sc-x-t"><i />今天 {dayLabel(days[last].day)}</span></p>
      <div id="sc-tip" className="sc-tip" role="status" hidden={!d} style={{ insetInlineStart: 'clamp(0px, calc(' + (((cur + 0.5) / days.length) * 100).toFixed(1) + '% - 7.5rem), calc(100% - 15rem))' }}>
        {d && <>
          <h3><span>{dayLabel(d.day)}（{wd(d.day)}）{cur === last ? ' 今天，還沒過完' : ''}</span><span>{usd(d.usd)}</span></h3>
          <Part title="依成分" items={KN.map(([k, n]): [string, number] => [n, d.kinds[k] ?? 0])} />
          <Part title="依 model" items={topModels(d.models)} />
        </>}
      </div>
    </figure>
  );
}
export function SpendBox({ spend }: { spend: NowPayload['spend'] }) {
  return (
    <section className="hm-spend" data-block="spend" aria-labelledby="h-spend">
      <h2 id="h-spend">花費<a className="hs-go" href="#/review/spend" data-action="open-spend">回顧・花費<ChevronRight aria-hidden="true" /></a></h2>
      <div className="hm-today" data-block="spend-today">
        <a href="#/review/spend" data-action="open-spend" title="今天花了多少；點進回顧・花費"><span>今天</span><b>{usd(spend.today)}</b></a>
        <a href="#/review/spend" data-action="open-spend" title="這週一起花了多少；點進回顧・花費"><span>本週</span><b>{usd(spend.week)}</b></a>
      </div>
      <Spend30 days={spend.days} total={spend.total30} />
    </section>
  );
}
export function Landed({ n, usdPer }: NowPayload['landedToday']) {
  if (n === 0) return <p className="hm-landed" data-block="landed-today" data-state="empty">今天還沒有落地。任務跑完 land 那一站，這裡會加一件，點進回顧看每件花多少。</p>;
  return (
    <a className="hm-landed" href="#/review" data-block="landed-today" data-action="open-review" title="今天落地幾件、每件花多少；點進回顧">
      <span>今日落地</span><span><b>{n}</b> 件</span><span><Cost v={usdPer} />{usdPer != null && ' / 件'}</span>
    </a>
  );
}
// 清掉：onClear（首頁給 clearStale）每個 root POST 一次 /clear-stale，回一句話；沒給 onClear 時連到任務頁「停了沒收」
export function Stopped({ stopped, onClear }: { stopped: NowPayload['stopped']; onClear?: () => Promise<string> }) {
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const { n, oldestId, oldestMs } = stopped;
  // 清掉成功後下一次輪詢 n 會變 0：結果那句話要留著，不能跟著區塊一起消失
  if (n === 0) return <><p className="hm-stop-s" data-block="stopped" data-state="empty">沒有停了沒收的 session。關掉視窗但沒收的 session 會出現在這裡，可以一次清掉。</p>{said && <p className="hm-stop-s" role="status">{said}</p>}</>;
  const go = async (clear: () => Promise<string>) => {
    setBusy(true);
    try { setSaid(await clear()); } catch (e) { setSaid('沒有清掉：' + (e instanceof Error ? e.message : String(e))); } finally { setBusy(false); }
  };
  return (
    <div className="hm-stop" data-block="stopped">
      <Hourglass className="hm-eic warn" aria-label="停了沒收" />
      <a className="hm-stop-n" href="#/list?state=stale" data-action="list-stopped"><b>{n}</b> 個停了沒收</a>
      {oldestId && <p className="hm-stop-s">最久 <span className="mono">{oldestId.slice(0, 8)}</span>{oldestMs != null && <>，停了 <span>{dur(oldestMs)}</span></>}</p>}
      {onClear
        ? <button type="button" className="hm-stop-b" data-action="clear-stale" disabled={busy} aria-busy={busy || undefined} onClick={() => void go(onClear)}>
            <Trash2 aria-hidden="true" /><span>{busy ? '清除中…' : '清掉 ' + n + ' 個 session'}</span></button>
        : <a className="hm-stop-b" href="#/list?state=stale" data-action="clear-stale">到任務頁清掉 {n} 個</a>}
      {said && <p className="hm-stop-s" role="status">{said}</p>}
    </div>
  );
}
