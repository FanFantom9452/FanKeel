// station-ui/src/v3/task/TaskPage.tsx — v3 任務頁 #/task/<id>（design §5，mockup.html?frame=task）：頁首、每站用時與花費的路線、
// 停在關卡時的回答框、六個分頁。只抓 /station/v3/s/<id>/card；分頁點開才抓自己的 tab。1440×900 不捲，分頁在自己的框裡捲。
import { ChevronLeft } from 'lucide-react';
import { usePoll } from '../api';
import { TERMINAL_HELP, TERMINAL_Q, isAskable } from '../gates';
import { registerPage } from '../pages';
import { goV3 } from '../route';
import type { Card } from '../types';
import { GateAnswer, answered, hourMin, receiptOf, usdText, waitText } from './GateAnswer';
import { ChangeMap, blocksOf } from './ChangeMap';
import { TASK_TABS, TabPanel, tabBadge, tabKeyOf } from './Tabs';
import './task.css';
const STATE = { live: '在跑', stale: '停了', down: '已結束' } as const;
export function TaskPage({ id, query }: { id: string | null; query: URLSearchParams }) {
  const { data: card, error, loading } = usePoll<Card>(id ? '/station/v3/s/' + encodeURIComponent(id) + '/card' : null);
  if (!id || !card) {
    if (id && loading && !error) return <div className="tp" data-block="task-page" data-state="loading" aria-busy="true"><div className="tp-skel" /><span className="sr-only">讀取中</span></div>;
    const gone = !id || /404|no such session/.test(error ?? '');
    return (
      <div className="tp" data-block="task-page" data-state={gone ? 'empty' : 'error'}>
        <h1 className="tp-q">{gone ? '找不到這個任務' : '讀不到這個任務'}</h1>
        <p className="tp-empty" role={gone ? undefined : 'alert'}>{gone ? '連結可能過期了，或 session 已經清掉。' : error + '；確認 station serve 還在跑，頁面每 3 秒會再試。'}</p>
        <p className="tp-empty"><a className="tp-link" href="#/">回首頁</a> · <a className="tp-link" href="#/list">任務清單</a></p>
      </div>
    );
  }
  const tab = tabKeyOf(query.get('tab'));
  const go = (q: Record<string, string>) => goV3('task', id, new URLSearchParams(q));
  const r = card.row;
  const g = card.gate && !answered(card.gate) ? card.gate : null;
  const sent = receiptOf(card.gate, id);
  const waited = g ? waitText(Date.now() - g.askedAt) : '';
  // 只在終端問的關卡，關卡頁比這裡多的只有依據檔；沒有依據就不放連結。
  const here = !!g && isAskable(g);
  const lastNote = card.notes[card.notes.length - 1];
  const blocks = blocksOf(card);
  return (
    <div className="tp" data-block="task-page">
      <header className="tp-head" data-block="card-head">
        <a className="tp-back" href="#/" data-action="back-home"><ChevronLeft aria-hidden="true" />回首頁</a>
        <div className="tp-ht">
          <h1 dir="auto" className="clamp2" title={r.task || '沒有任務名 ' + r.sid8}>{r.task || <>沒有任務名 <span className="mono">{r.sid8}</span> · {r.flags.ask ? '只問答（ask）' : r.stage ?? ''}</>}</h1>
          <p className="tp-meta"><span dir="auto">{r.project}</span><span className="mono">session {r.sid8}</span><span>{STATE[r.state]}{r.stage ? ' · ' + r.stage : ''}</span>
            <span>最後動靜 {hourMin(r.endedAt ?? r.updatedAt)}</span><span>花費 <b>{usdText(r.usd)}</b></span></p>
          {lastNote && <p className="tp-note"><span>筆記 {card.notes.length}</span><span className="clamp1" dir="auto" title={card.notes.join('\n')}>{lastNote}</span></p>}
        </div>
      </header>
      {error && <p className="tp-empty tp-stale" role="status">連線中斷，下面是最後一次讀到的內容，關卡可能已經有人回答：{error}</p>}
      <ol className="tc-route" data-block="card-route" style={{ gridTemplateColumns: 'repeat(' + Math.max(1, card.stages.length) + ', minmax(0, 1fr))' }}
        aria-label={'路線：' + card.stages.length + ' 站，用時與花費'}>
        {card.stages.map((s) => (
          <li key={s.name} data-at={s.state}>
            <b><span className="tp-dot" data-at={s.state} aria-hidden="true" />{s.name}</b>
            <span>{s.state === 'todo' ? '還沒到' : <>{waitText(s.ms)} · {s.usd === null ? <span className="tc-unk" title="這站沒有記花費">未記</span> : usdText(s.usd)}</>}</span>
            {s.state === 'now' && g && <span className="w">關卡 · 等你 {waited}</span>}
          </li>
        ))}
      </ol>
      {g ? (
        <section className="tp-gate" data-block="task-gate" data-state={here ? undefined : 'terminal'} aria-labelledby="tp-gq">
          <p className="tp-gate-h"><span>{g.stage} 關卡 · 等你 {waited}</span>
            {g.basis.length > 0 && <span className="tp-basis" data-block="gate-basis">依據 {g.basis.slice(0, 3).map((b) => <code key={b.path} className="mono" dir="ltr" title={b.path}>{b.label}</code>)}</span>}</p>
          <h2 id="tp-gq" className="tp-q clamp2" dir="auto" title={here ? g.question : TERMINAL_Q}>{here ? g.question : TERMINAL_Q}</h2>
          {here ? <GateAnswer gate={g} compact /> : <p className="tp-empty">{TERMINAL_HELP}</p>}
          {(here || g.basis.length > 0) && <a className="tp-full" href={'#/gate/' + id} data-action="expand-gate">完整關卡頁 ›</a>}
        </section>
      ) : sent ? (
        <p className="tp-sent" role="status" data-block="task-gate" data-state="sent"><b>已送出</b>「{sent.what}」· {hourMin(sent.at)}，session 收到後接著做</p>
      ) : null}
      {blocks.length > 0 && <ChangeMap blocks={blocks} />}
      <section className="tp-detail" data-block="card-detail" aria-label="任務細節分頁">
        <nav className="tp-tabs" data-block="card-tabs" aria-label="任務細節">
          {TASK_TABS.map((t) => {
            const n = tabBadge(card, t.key);
            return (
              <button key={t.key} type="button" className="tp-tab" data-action="tab" data-tab={t.key} aria-current={t.key === tab ? 'page' : undefined} onClick={() => go({ tab: t.key })}>
                <span>{t.label}</span>{n && <>{" "}<span className="tp-n">{n}</span></>}
              </button>
            );
          })}
        </nav>
        <TabPanel card={card} tab={tab} pick={query.get('f')} onPick={(f) => go({ tab: 'diff', f })} />
      </section>
    </div>
  );
}
registerPage('task', (p) => <TaskPage id={p.id} query={p.query} />);
