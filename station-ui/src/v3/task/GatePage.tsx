// station-ui/src/v3/task/GatePage.tsx — v3 關卡頁 #/gate/<id>（design §5）：題目、白話四行、依據、選項、自己打字、送出與回條。
// 只抓 /station/v3/s/<id>/gate；答過的關卡與 200 null 只畫回條、不畫表單，找不到 session（404）另外說。
import { usePoll } from '../api';
import { TERMINAL_HELP, TERMINAL_Q, isAskable } from '../gates';
import { registerPage } from '../pages';
import type { GateSummary } from '../types';
import { GateAnswer, answered, hourMin, receiptOf, waitText } from './GateAnswer';
const PLAIN = [['done', '做了什麼'], ['result', '結果'], ['decide', '要你決定'], ['risk', '沒驗過或風險']] as const;
/** lib/station-v3-card.js gateFrom 多帶的 html（lib/mdhtml.js reportHtml 轉好的報告本文）；舊 server 沒有這一欄。types.ts 不歸這組，在這裡擴。 */
/** 報告本文超過這麼多字就收進關著的 <details>（v2 的 report-fold）：412 寬整頁一起捲，攤開的長報告會把選項推到好幾屏之後。 */
const FOLD_AT = 600;
type GateWithHtml = GateSummary & { html?: string | null };
export function GatePage({ id }: { id: string | null }) {
  const { data: g, error, loading } = usePoll<GateWithHtml | null>(id ? '/station/v3/s/' + encodeURIComponent(id) + '/gate' : null);
  if (id && loading && !g && !error) {
    return <div className="gp3" data-block="gate-page" data-state="loading" aria-busy="true"><div className="gp3-skel" /><span className="sr-only">讀取中</span></div>;
  }
  if (!id || !g || answered(g)) {
    const s = id ? receiptOf(g, id) : null;
    const gone = !id || /404|no such session/.test(error ?? '');
    const lost = !!error && !gone;
    return (
      <div className="gp3" data-block="gate-page" data-state={lost ? 'error' : g ? 'answered' : 'empty'}>
        <h1 className="gp3-q">{lost ? '讀不到這一關' : gone ? '找不到這個 session' : g ? '這一關已經答過了' : '這個 session 現在沒有停在關卡'}</h1>
        <p className="gp3-help" role={lost ? 'alert' : undefined}>{lost ? error + '；確認 station serve 還在跑，頁面每 3 秒會再試。' : gone ? '連結可能過期了，或 session 已經清掉。'
          : s ? '已送出「' + s.what + '」· ' + hourMin(s.at) + (g ? '' : '，session 收到後關卡就不在了。') : '它可能已經答完了。'}</p>
        <p className="gp3-help"><a href="#/">回首頁</a>{id && <> · <a href={'#/task/' + encodeURIComponent(id)}>看這個任務</a></>}</p>
      </div>
    );
  }
  const here = isAskable(g);
  // reportHtml links path:line to v2's #/files, which parseV3 reads as home: point them at / (as Palette does)
  const md = g.html && <div className="gp3-md" dir="auto" dangerouslySetInnerHTML={{ __html: g.html.replace(/(<a class="md-ref" href=")#\/files\?/g, '$1/#/files?') }} />;
  return (
    <div className="gp3" data-block="gate-page" data-state={here ? undefined : 'terminal'}>
      <header className="gp3-head" data-block="gate-head">
        <nav aria-label="位置" className="gp3-crumb"><a href="#/">首頁</a><span aria-hidden="true">›</span>
          <a href={'#/task/' + encodeURIComponent(g.id)} dir="auto" className="clamp1" title={g.task}>{g.task || '沒有任務名 ' + g.sid8}</a><span aria-hidden="true">›</span><span aria-current="page">關卡</span></nav>
        <p className="gp3-meta"><span>{g.stage + (g.next ? ' → ' + g.next : '')}</span><span className="mono">{g.sid8}</span><b>等了 {waitText(Date.now() - g.askedAt)}</b>{g.header && <span dir="auto">{g.header}</span>}</p>
        <h1 className="gp3-q" dir="auto">{here ? g.question : TERMINAL_Q}</h1>
      </header>
      <div className="gp3-body">
        <div className="gp3-read">
          <section data-block="gate-plain" aria-labelledby="gp3-ph"><h2 id="gp3-ph">這一站的報告</h2>
            {g.plain ? <dl className="gp3-kv">{PLAIN.map(([k, t]) => g.plain![k] ? <div key={k}><dt>{t}</dt><dd dir="auto">{g.plain![k]}</dd></div> : null)}</dl>
              : <p className="gp3-help">這一站的報告沒寫白話四行；看下面的依據檔。</p>}
          </section>
          <section data-block="gate-basis" aria-labelledby="gp3-bh"><h2 id="gp3-bh">依據 <span className="gp3-n">{g.basis.length}</span></h2>
            {g.basis.length ? <ul className="gp3-basis">{g.basis.map((b) => <li key={b.path}><span dir="auto">{b.label}</span><code className="mono" dir="ltr" title={b.path}>{b.path}</code></li>)}</ul>
              : <p className="gp3-help">這關沒有附依據檔。</p>}
          </section>
          {g.html && (
            <section data-block="gate-report" aria-labelledby="gp3-rh">
              {g.html.replace(/<[^>]+>/g, '').length > FOLD_AT ? <details className="gp3-fold"><summary><h2 id="gp3-rh">報告本文</h2></summary>{md}</details> : <><h2 id="gp3-rh">報告本文</h2>{md}</>}
            </section>
          )}
        </div>
        <section className="gp3-ans" aria-label="回答這關">{here ? <GateAnswer gate={g} /> : <p className="gp3-help">{TERMINAL_HELP}</p>}</section>
      </div>
    </div>
  );
}
registerPage('gate', (p) => <GatePage id={p.id} />);
