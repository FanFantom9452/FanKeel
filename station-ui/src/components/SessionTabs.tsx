// station-ui/src/components/SessionTabs.tsx — session 詳情的分頁內容（mockup.html session-timeline、session-cost、
// session-dispatch、session-talk）。只吃 props；分頁列、讀資料、載入與錯誤狀態在 Session.tsx（B1）。
import { Fragment, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Missing } from '@/components/BlockState';
import { agentViews, clockText, costByStage, dollars, talkOutline, timelineRows } from '@/lib/detail';
import type { AgentState, Detail, TalkPage } from '@/lib/detail';
import './SessionTabs.css';

/** 從中間截：頭可以省略，尾 10 個字一定看得到；全文在 title。 */
function Mid({ text }: { text: string }) {
  const cut = Math.max(0, text.length - 10);
  return (
    <span className="st-mid" dir="auto" title={text}>
      <span className="st-mid-h">{text.slice(0, cut)}</span>
      <span className="st-mid-t">{text.slice(cut)}</span>
    </span>
  );
}

function Stage({ name }: { name: string | null }) {
  return name ? <span className="whitespace-nowrap rounded-sm bg-muted px-2 text-xs">{name}</span> : <Missing />;
}

const TH = 'py-2 font-normal';
const PAGE = 100;

export function SessionTimeline({ detail, now }: { detail: Detail; now: number }) {
  const rows = timelineRows(detail, now);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const at = Math.min(page, pages - 1);
  const shown = rows.slice(at * PAGE, at * PAGE + PAGE);
  return (
    <div data-block="session-timeline" className="flex flex-col gap-4">
      <div className="sd-scroll">
        <table className="w-full text-sm">
          <caption className="sr-only">經過：每一站、派工與關卡，依時間排</caption>
          <thead className="text-left text-muted-foreground">
            <tr>
              <th scope="col" className={TH + ' w-16'}>時間</th>
              <th scope="col" className={TH + ' w-24'}>stage</th>
              <th scope="col" className={TH}>事件</th>
              <th scope="col" className={TH + ' text-right'}>耗時</th>
              <th scope="col" className={TH + ' text-right'}>花費</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr data-state="empty" className="border-t">
                <td colSpan={5} className="py-4 text-muted-foreground">這個 session 還沒有事件。進入第一站、派工或回答關卡後，會依時間列在這裡。</td>
              </tr>
            ) : (
              shown.map((r) => (
                <tr key={r.key} data-kind={r.kind} className="border-t">
                  <td className="py-2 tabular-nums text-muted-foreground">{r.time ?? <Missing />}</td>
                  <td className="py-2"><Stage name={r.stage} /></td>
                  <td className="w-full max-w-0 py-2"><Mid text={r.text} /></td>
                  <td className="whitespace-nowrap py-2 ps-4 text-right tabular-nums">{r.took ?? <Missing />}</td>
                  <td className="py-2 ps-4 text-right tabular-nums">{r.usd ?? ''}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="tabular-nums">{`第 ${at * PAGE + 1}–${at * PAGE + shown.length} 列，共 ${rows.length} 列`}</span>
          <Button variant="outline" size="sm" className="ms-auto" data-action="page-prev" disabled={at === 0} onClick={() => setPage(at - 1)}>上一頁</Button>
          <Button variant="outline" size="sm" data-action="page-next" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>下一頁</Button>
        </div>
      )}
      {(detail.dropped || 0) > 0 && <p className="text-xs text-muted-foreground">超過 300 列，只留關卡、階段、commit 與派工，丟掉了 {detail.dropped} 列。</p>}
    </div>
  );
}

export function SessionCost({ detail }: { detail: Detail }) {
  const c = costByStage(detail);
  const est = c.estimated ? ' 估' : '';
  const fig = (cents: number) => (c.priced ? dollars(cents) + est : <Missing />);
  return (
    <div data-block="session-cost" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-8">
        <div className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">這個 session 花了</span>
          <span data-total className="text-3xl font-semibold tabular-nums">{fig(c.total)}</span>
        </div>
        <dl className="flex flex-wrap gap-8 text-sm">
          <div><dt className="text-muted-foreground">主 session</dt><dd className="tabular-nums">{fig(c.main)}</dd></div>
          <div><dt className="text-muted-foreground">派工</dt><dd className="tabular-nums">{fig(c.agent)}</dd></div>
          <div><dt className="text-muted-foreground">壓縮 context</dt><dd className="tabular-nums">{c.compacts} 次</dd></div>
        </dl>
      </div>
      <div className="sd-scroll">
        <table className="w-full text-sm">
          <caption className="sr-only">每一站的花費</caption>
          <thead className="text-left text-muted-foreground">
            <tr>
              <th scope="col" className={TH}>stage</th>
              <th scope="col" className={TH + ' text-right'}>主 session</th>
              <th scope="col" className={TH + ' text-right'}>派工</th>
              <th scope="col" className={TH + ' text-right'}>合計</th>
            </tr>
          </thead>
          <tbody>
            {c.stages.length === 0 ? (
              <tr data-state="empty" className="border-t">
                <td colSpan={4} className="py-4 text-muted-foreground">這個 session 沒有算得出價錢的用量。</td>
              </tr>
            ) : (
              c.stages.map((g) => (
                <tr key={String(g.stage)} className="border-t">
                  <td className="py-2">{g.stage ?? '第一步之前'}</td>
                  <td className="py-2 text-right tabular-nums">{dollars(g.main)}</td>
                  <td className="py-2 text-right tabular-nums">{dollars(g.agent)}</td>
                  <td className="py-2 text-right tabular-nums">{dollars(g.total)}</td>
                </tr>
              ))
            )}
          </tbody>
          {c.priced && (
            <tfoot className="border-t font-medium">
              <tr>
                <th scope="row" className="py-2 text-left font-medium">合計</th>
                <td className="py-2 text-right tabular-nums">{dollars(c.main)}</td>
                <td className="py-2 text-right tabular-nums">{dollars(c.agent)}</td>
                <td className="py-2 text-right tabular-nums">{dollars(c.total)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {c.unpriced.length > 0 && <p className="text-xs text-muted-foreground">價目表不認得：{c.unpriced.join('、')}；這些 model 的用量不算在上面的金額裡。</p>}
    </div>
  );
}

const STATE_LABEL: Record<AgentState, string> = { running: '在跑', done: '完成', lost: '中斷' };
const STATE_DOT: Record<AgentState, string> = { running: 'bg-[var(--sd-ok)]', done: 'bg-muted-foreground', lost: 'bg-[var(--sd-warn)]' };
const STEP_LABEL: Record<string, string> = { read: '讀', edit: '改', cmd: '指令', find: '搜', other: '其他' };

export function SessionDispatch({ detail, now }: { detail: Detail; now: number }) {
  const agents = agentViews(detail, now);
  const [open, setOpen] = useState<string | null>(null);
  const run = agents.filter((a) => a.state === 'running').length;
  return (
    <div data-block="session-dispatch" className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        <span className="tabular-nums">{agents.length}</span> 個 agent · <span className="tabular-nums">{(detail.dispatches || []).length}</span> 次派工
        {run > 0 && <> · <span className="tabular-nums">{run}</span> 個在跑</>}
      </p>
      <div className="sd-scroll">
        <table className="w-full text-sm">
          <caption className="sr-only">派工：這個 session 派了誰、花在哪</caption>
          <thead className="text-left text-muted-foreground">
            <tr>
              <th scope="col" className={TH}>派工</th>
              <th scope="col" className={TH}>角色</th>
              <th scope="col" className={TH}>model</th>
              <th scope="col" className={TH}>stage</th>
              <th scope="col" className={TH}>狀態</th>
              <th scope="col" className={TH + ' text-right'}>做了多久</th>
              <th scope="col" className={TH + ' text-right'}>花費</th>
            </tr>
          </thead>
          <tbody>
            {agents.length === 0 ? (
              <tr data-state="empty" className="border-t">
                <td colSpan={7} className="py-4 text-muted-foreground">這個 session 還沒派出 agent。派出第一個後，誰在跑、跑了多久會列在這裡。</td>
              </tr>
            ) : (
              agents.map((a) => {
                const on = open === a.id;
                return (
                  <Fragment key={a.id}>
                    <tr data-state={a.state} className="border-t">
                      <td className="w-full max-w-0 py-2">
                        <button
                          type="button"
                          data-action="agent-steps"
                          aria-expanded={on}
                          onClick={() => setOpen(on ? null : a.id)}
                          className="flex min-h-6 w-full items-center rounded-sm text-left outline-none transition-colors duration-150 hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 active:bg-accent/70 pointer-coarse:min-h-11"
                        >
                          <Mid text={a.label} />
                        </button>
                      </td>
                      <td className="max-w-40 py-2 ps-4"><code className="font-mono text-xs"><Mid text={a.role} /></code></td>
                      <td className="whitespace-nowrap py-2 ps-4">{a.model ?? <Missing />}</td>
                      <td className="py-2 ps-4"><Stage name={a.stage} /></td>
                      <td className="whitespace-nowrap py-2 ps-4">
                        <span className="inline-flex items-center gap-2"><span aria-hidden="true" className={'size-2 rounded-full ' + STATE_DOT[a.state]} />{STATE_LABEL[a.state]}</span>
                      </td>
                      <td className="whitespace-nowrap py-2 ps-4 text-right tabular-nums">{a.took ?? <Missing />}</td>
                      <td className="py-2 ps-4 text-right tabular-nums" title={a.unpriced.length ? '價目表不認得：' + a.unpriced.join('、') : undefined}>{a.usd ?? <Missing />}</td>
                    </tr>
                    {on && (
                      <tr data-steps={a.id}>
                        <td colSpan={7} className="pb-4">
                          <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-4 text-xs">
                            {a.prompt !== null ? <pre className="max-h-24 overflow-auto whitespace-pre-wrap">{a.prompt}</pre> : <p className="text-muted-foreground">transcript 裡沒有它的 prompt。</p>}
                            {a.steps.length === 0 ? (
                              <p className="text-muted-foreground">還沒有步驟。</p>
                            ) : (
                              <ol className="flex flex-col gap-1">
                                {a.steps.map((s, i) => (
                                  <li key={i} className="flex gap-2">
                                    <span className="w-8 shrink-0 text-muted-foreground">{STEP_LABEL[s.k] ?? s.k}</span>
                                    <span className="min-w-0 break-all font-mono">{s.f ?? s.c ?? ''}</span>
                                    {s.p && <span className="shrink-0">進行中</span>}
                                  </li>
                                ))}
                              </ol>
                            )}
                            {a.more > 0 && <p className="text-muted-foreground">上限 40 步，另有 {a.more} 步沒列出。</p>}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const BUBBLE = 'flex max-w-prose flex-col gap-1 rounded-lg p-4 text-sm';
const PREFIX: Record<TalkPage['turns'][number]['kind'], string> = { user: '', claude: '', interrupt: '中斷：', compact: 'compact ', summary: '摘要：', act: '' };

function TalkTurns({ talk, onMore }: { talk: TalkPage; onMore?(): void }) {
  const shown = talk.from + talk.turns.length;
  return (
    <div data-block="session-talk" className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">使用者 {talk.counts.user} 輪 · Claude {talk.counts.claude} 輪 · compact {talk.counts.compact} 次</p>
      <ol className="flex flex-col gap-2">
        {talk.turns.map((t, i) => (
          <li key={talk.from + i} data-kind={t.kind} className={BUBBLE + (t.kind === 'user' ? ' self-end bg-muted' : ' border')}>
            <p dir="auto" className="whitespace-pre-wrap break-words">{PREFIX[t.kind]}{t.text}</p>
            <span className="text-xs tabular-nums text-[var(--sd-muted-ink)]">{(t.at ? clockText(Date.parse(t.at)) : null) ?? <Missing />}</span>
          </li>
        ))}
      </ol>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="tabular-nums">{`已顯示 ${shown} / ${talk.total} 輪`}</span>
        {shown < talk.total && onMore && <Button variant="outline" size="sm" data-action="talk-more" onClick={onMore}>再載入 100 輪</Button>}
      </div>
    </div>
  );
}

export function SessionTalk({ detail, talk = null, onMore }: { detail: Detail; now: number; talk?: TalkPage | null; onMore?(): void }) {
  if (talk) return <TalkTurns talk={talk} onMore={onMore} />;
  const items = talkOutline(detail);
  return (
    <div data-block="session-talk" className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">這裡列的是 session 自己記下的提示、stage 與關卡；每一輪的全文在 transcript 裡。</p>
      {items.length === 0 ? (
        <p data-state="empty" className="text-sm text-muted-foreground">這個 session 還沒有提示或關卡。</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {items.map((t) =>
            t.kind === 'sep' ? (
              <li key={t.key} data-kind="sep" className="flex items-center gap-2 text-xs text-muted-foreground">
                <Stage name={t.text} /><span className="tabular-nums">{t.time}</span>
              </li>
            ) : (
              <li key={t.key} data-kind={t.kind} className={BUBBLE + (t.kind === 'you' ? ' self-end bg-muted' : ' border')}>
                <p dir="auto" className="whitespace-pre-wrap break-words">{t.kind === 'gate' ? '關卡：' : ''}{t.text}</p>
                <span className="text-xs tabular-nums text-[var(--sd-muted-ink)]">{t.time ?? <Missing />}</span>
              </li>
            ),
          )}
        </ol>
      )}
    </div>
  );
}
