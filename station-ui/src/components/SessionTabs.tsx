// station-ui/src/components/SessionTabs.tsx — session 詳情的分頁內容（mockup.html session-timeline、session-cost、
// session-dispatch、session-talk）。只吃 props；分頁列、讀資料、載入與錯誤狀態在 Session.tsx（B1）。
import { Fragment, useState } from 'react';
import { Coins } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Missing } from '@/components/BlockState';
import { agentViews, clockText, costByStage, dollars, talkOutline, timelineRows } from '@/lib/detail';
import { tok } from '@/lib/sessions';
import type { AgentState, AgentView, Detail, TalkItem, TalkPage, TalkTurn } from '@/lib/detail';
import './SessionTabs.css';

const GRAPHEMES = new Intl.Segmenter('zh-Hant', { granularity: 'grapheme' });

/** 從中間截（mockup.html R.mid）：頭可以省略，尾一定看得到——路徑從最後一個 / 起是尾，檔名才留得住；沒有 / 就是最後 10 個字。
 *  14 個字以內不截；以字形算，emoji 不會被切開。全文在 title。 */
function Mid({ text }: { text: string }) {
  // 兩半是 white-space: pre，換行會把列撐高。
  const seg = Array.from(GRAPHEMES.segment(text.replace(/\s*\n\s*/g, ' ')), (x) => x.segment);
  const slash = seg.lastIndexOf('/');
  const at = slash >= 0 ? slash : seg.length - 10;
  const cut = seg.length > 14 && at > 0;
  return (
    <span className="st-mid" dir="auto" title={text}>
      <span className="st-mid-h">{cut ? seg.slice(0, at).join('') : seg.join('')}</span>
      {cut && <span className="st-mid-t">{seg.slice(at).join('')}</span>}
    </span>
  );
}

function Stage({ name }: { name: string | null }) {
  return name ? <span className="whitespace-nowrap font-mono text-xs">{name}</span> : <Missing />;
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
        <table className="st-tl w-full text-sm">
          <caption className="sr-only">經過：每一站、派工與關卡，依時間排</caption>
          <thead className="st-tl-head text-left text-muted-foreground">
            <tr>
              <th scope="col" className={TH + ' w-16'}>時間</th>
              <th scope="col" className={TH + ' w-32 ps-4'}>stage</th>
              <th scope="col" className={TH + ' ps-4'}>事件</th>
              <th scope="col" className={TH + ' text-right'}>耗時</th>
              <th scope="col" className={TH + ' pe-4 text-right'}>花費</th>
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
                  <td className="st-tl-time py-2 tabular-nums text-muted-foreground">{r.time ?? <Missing />}</td>
                  <td className="st-tl-stage w-32 py-2 ps-4"><Stage name={r.stage} /></td>
                  <td className={'st-tl-text w-full max-w-0 py-2 ps-4' + (r.kind === 'start' || r.kind === 'gate' ? ' font-medium' : '')}><Mid text={r.text} /></td>
                  <td className="st-tl-took whitespace-nowrap py-2 ps-4 text-right tabular-nums">{r.took ?? <Missing />}</td>
                  <td className="st-tl-usd py-2 ps-4 pe-4 text-right tabular-nums">{r.usd ?? ''}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav aria-label="經過的分頁" className="flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
          <span className="tabular-nums">{`第 ${at * PAGE + 1}–${at * PAGE + shown.length} 列，共 ${rows.length} 列`}</span>
          <div className="flex flex-wrap gap-1">
            <Button variant="outline" size="sm" data-action="page-prev" disabled={at === 0} onClick={() => setPage(at - 1)}>上一頁</Button>
            {Array.from({ length: pages }, (_, k) => (
              <Button key={k} variant="outline" size="sm" className="tabular-nums" data-action="page" aria-label={`第 ${k + 1} 頁`} aria-current={k === at ? 'page' : undefined} onClick={() => setPage(k)}>{k + 1}</Button>
            ))}
            <Button variant="outline" size="sm" data-action="page-next" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>下一頁</Button>
          </div>
        </nav>
      )}
      {(detail.dropped || 0) > 0 && <p className="text-xs text-muted-foreground">超過 300 列，只留關卡、階段、commit 與派工，丟掉了 {detail.dropped} 列。</p>}
    </div>
  );
}

export function SessionCost({ detail }: { detail: Detail }) {
  const c = costByStage(detail);
  const est = c.estimated ? ' 估' : '';
  const cell = (cents: number) => dollars(cents) + est;
  // 沒有任何用量、也沒有不認得的 model：金額就是 0，寫出來，不要一條破折號。
  const fig = (cents: number) => (c.priced ? cell(cents) : c.unpriced.length ? <Missing /> : dollars(0));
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
                  <td className="py-2 text-right tabular-nums">{cell(g.main)}</td>
                  <td className="py-2 text-right tabular-nums">{cell(g.agent)}</td>
                  <td className="py-2 text-right tabular-nums">{cell(g.total)}</td>
                </tr>
              ))
            )}
          </tbody>
          {c.priced && (
            <tfoot className="border-t font-medium">
              <tr>
                <th scope="row" className="py-2 text-left font-medium">合計</th>
                <td className="py-2 text-right tabular-nums">{cell(c.main)}</td>
                <td className="py-2 text-right tabular-nums">{cell(c.agent)}</td>
                <td className="py-2 text-right tabular-nums">{cell(c.total)}</td>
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
const STATE_INK: Record<AgentState, string> = { running: 'text-[var(--sd-ok)]', done: 'text-muted-foreground', lost: 'text-destructive' };
const STEP_LABEL: Record<string, string> = { read: '讀', edit: '改', cmd: '指令', find: '搜', other: '其他' };

/** 派工分頁的排法（synthesis.html session-dispatch）：花最多的在上；同價照 agentViews 的序（在跑的先、再新到舊）。
 *  top 是要標亮的那一列：至少兩個 agent、最貴的那個真的花了錢才標。total 單位是分。 */
export function byCost(detail: Detail, now: number): { agents: AgentView[]; top: string | null; total: number } {
  const cents = new Map((detail.rows || []).map((r) => [r.id, Math.round((r.usd || 0) * 100)]));
  const agents = agentViews(detail, now).sort((a, b) => (cents.get(b.id) ?? 0) - (cents.get(a.id) ?? 0));
  const total = [...cents.values()].reduce((n, c) => n + c, 0);
  const top = agents.length > 1 && (cents.get(agents[0].id) ?? 0) > 0 ? agents[0].id : null;
  return { agents, top, total };
}

export function SessionDispatch({ detail, now }: { detail: Detail; now: number }) {
  const { agents, top, total } = byCost(detail, now);
  const [open, setOpen] = useState<string | null>(null);
  const run = agents.filter((a) => a.state === 'running').length;
  return (
    <div data-block="session-dispatch" className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        <b data-total className="font-medium text-foreground tabular-nums">{dollars(total)}</b>
        {' · '}<span className="tabular-nums">{agents.length}</span> 個 agent · <span className="tabular-nums">{(detail.dispatches || []).length}</span> 次派工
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
              <th scope="col" className={TH + ' pe-4 text-right'}>花費</th>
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
                    <tr data-state={a.state} data-top={a.id === top ? '' : undefined} className={'border-t' + (a.id === top ? ' bg-accent/40' : '')}>
                      {/* Without the 10rem floor the six other columns squeeze this one to ~14px at 412 (render b6-2). */}
                      <td className="w-full min-w-40 max-w-0 py-2">
                        <button
                          type="button"
                          data-action="agent-steps"
                          aria-expanded={on}
                          onClick={() => setOpen(on ? null : a.id)}
                          className="flex min-h-11 w-full items-center rounded-sm text-left outline-none transition-colors duration-150 hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 active:bg-accent/70"
                        >
                          <Mid text={a.label} />
                        </button>
                      </td>
                      <td className="max-w-40 py-2 ps-4"><code className="font-mono text-xs"><Mid text={a.role} /></code></td>
                      <td className="whitespace-nowrap py-2 ps-4">{a.model ?? <Missing />}</td>
                      <td className="py-2 ps-4"><Stage name={a.stage} /></td>
                      <td className="whitespace-nowrap py-2 ps-4">
                        <span className={'inline-flex items-center gap-1 text-xs ' + STATE_INK[a.state]}><span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{STATE_LABEL[a.state]}</span>
                      </td>
                      <td className="whitespace-nowrap py-2 ps-4 text-right tabular-nums">{a.took ?? <Missing />}</td>
                      <td className="py-2 ps-4 pe-4 text-right tabular-nums" title={a.unpriced.length ? '價目表不認得：' + a.unpriced.join('、') : undefined}>
                        {a.id === top && <><Coins aria-hidden="true" className="me-1 inline size-3.5 align-[-2px]" /><span className="sr-only">花最多</span></>}
                        {a.usd ?? <Missing />}
                      </td>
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
                                    <span className="w-8 shrink-0 text-muted-foreground">{s.k === 'edit' && s.w ? '寫' : STEP_LABEL[s.k] ?? s.k}</span>
                                    <div className="min-w-0 break-all font-mono">
                                      {s.f ?? s.c ?? ''}
                                      {!s.p && s.r && <div className="text-muted-foreground">{s.r}</div>}
                                    </div>
                                    {s.p && <span className="shrink-0">進行中</span>}
                                  </li>
                                ))}
                              </ol>
                            )}
                            {a.more > 0 && (
                              <p className="text-muted-foreground">
                                上限 40 步，另有 {a.more} 步沒列出
                                {Object.keys(a.dropped).length > 0 && '（' + Object.entries(a.dropped).map(([k, n]) => (STEP_LABEL[k] ?? k) + ' ' + n).join('、') + '）'}。
                              </p>
                            )}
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

// mockup.html .sd-turn：只有你的那一輪有框；長得斷不開的字在 412 寬也不撐寬列。
const TURN = 'flex min-w-0 max-w-full flex-col gap-1 text-sm [overflow-wrap:anywhere]';
const YOU = TURN + ' self-end items-end rounded-[10px] bg-muted px-4 py-2';
const SEP = 'flex min-w-0 max-w-full items-center gap-2 border-t pt-2 text-xs text-muted-foreground [overflow-wrap:anywhere]';
const TALK = 'flex max-w-[72ch] flex-col gap-4';
const SAID = 'whitespace-pre-wrap leading-[1.7]';
const STAMP = 'text-xs tabular-nums text-[var(--sd-muted-ink)]';
const PREFIX: Partial<Record<TalkTurn['kind'], string>> = { interrupt: '中斷：', summary: '摘要：' };
/** act 那一輪（lib/conversation.js turnsOf { acts: true }）沒有 text，帶的是工具呼叫與派出的 agent。 */
type Act = { tools?: { name: string; brief?: string }[]; agents?: { description?: string; agentType?: string | null; model?: string | null }[] };

function Turn({ t }: { t: TalkTurn }) {
  const stamp = <span className={STAMP}>{(t.at ? clockText(Date.parse(t.at)) : null) ?? <Missing />}</span>;
  if (t.kind === 'act') {
    const { tools = [], agents = [] } = t as TalkTurn & Act;
    const head = [tools.length ? `工具 ${tools.length} 次 · ${[...new Set(tools.map((x) => x.name))].join('、')}` : '', agents.length ? `派工 ${agents.length} 個` : ''].filter(Boolean).join(' · ');
    if (!head) return null;
    return (
      <li data-kind="act" className={TURN}>
        <details className="text-muted-foreground">
          <summary className="min-h-6 cursor-pointer rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:text-foreground pointer-coarse:min-h-11">{head}</summary>
          <ul className="mt-1 ps-4 font-mono text-xs">
            {tools.map((x, i) => <li key={'t' + i}><b className="font-medium">{x.name}</b> {x.brief}</li>)}
            {agents.map((a, i) => <li key={'a' + i}><b className="font-medium">{a.description || a.agentType}</b> {[a.description ? a.agentType : null, a.model].filter(Boolean).join(' · ')}</li>)}
          </ul>
        </details>
        {stamp}
      </li>
    );
  }
  if (t.kind === 'compact') {
    return (
      <li data-kind="compact" className={TURN + ' text-muted-foreground'}>
        <p><b className="font-medium">compact</b>{typeof t.preTokens === 'number' ? ' · 壓縮前 context ' + tok(t.preTokens) : ''}</p>
        {stamp}
      </li>
    );
  }
  return (
    <li data-kind={t.kind} className={t.kind === 'user' ? YOU : TURN}>
      <p dir="auto" className={SAID}>{PREFIX[t.kind] ?? ''}{t.text}</p>
      {stamp}
    </li>
  );
}

function TalkTurns({ talk, onMore }: { talk: TalkPage; onMore?(): void }) {
  const shown = talk.from + talk.turns.length;
  return (
    <div data-block="session-talk" className="flex flex-col gap-4">
      <ol className={TALK}>
        {talk.turns.map((t, i) => <Turn key={talk.from + i} t={t} />)}
      </ol>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="tabular-nums">{`已顯示 ${shown} / ${talk.total} 輪`}</span>
        {shown < talk.total && onMore && <Button variant="outline" size="sm" data-action="talk-more" onClick={onMore}>再載入 100 輪</Button>}
      </div>
    </div>
  );
}

function OutlineItem({ t }: { t: TalkItem }) {
  if (t.kind === 'sep') {
    return (
      <li data-kind="sep" className={SEP}>
        <Stage name={t.text} /><span className="tabular-nums">{t.time ?? <Missing />}</span>
      </li>
    );
  }
  return (
    <li data-kind={t.kind} className={t.kind === 'you' ? YOU : TURN}>
      <p dir="auto" className={SAID}>{t.kind === 'gate' ? '關卡：' : ''}{t.text}</p>
      <span className={STAMP}>{t.time ?? <Missing />}</span>
    </li>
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
        <ol className={TALK}>
          {items.map((t) => <OutlineItem key={t.key} t={t} />)}
        </ol>
      )}
    </div>
  );
}

// 概要的三張卡（mockup-session.html session-cards）：卡框、標題列與「看全部」是 Dash.tsx 的 ToolCard，由 Session.tsx 畫；這裡只畫列。
const LINE = 'flex min-h-6 items-start gap-2 border-t py-2 text-sm first:border-t-0';
const EMPTY = 'text-sm text-muted-foreground';

export function TimelineRows({ detail, now, max = 30 }: { detail: Detail; now: number; max?: number }) {
  const rows = timelineRows(detail, now).reverse().slice(0, max);
  if (!rows.length) return <p data-state="empty" className={EMPTY}>這個 session 還沒有動靜。它跑第一個工具或派出第一個 agent 後，經過會從新到舊列在這裡。</p>;
  return (
    <ul className="flex flex-col" aria-label="這個 session 的經過，新的在上">
      {rows.map((r) => (
        <li key={r.key} data-kind={r.kind} className={LINE}>
          <span className="flex min-w-0 flex-1 flex-col">
            <Mid text={r.text} />
            <span className="text-xs text-muted-foreground">{[r.stage, r.time].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="shrink-0 tabular-nums text-muted-foreground">{r.took ?? <Missing />}</span>
        </li>
      ))}
    </ul>
  );
}

export function TalkRecent({ detail, n = 8 }: { detail: Detail; n?: number }) {
  const items = talkOutline(detail).slice(-n);
  if (!items.length) return <p data-state="empty" className={EMPTY}>這個 session 還沒有提示或關卡。</p>;
  return <ol className={TALK} aria-label="最近的對話，新的在下">{items.map((t) => <OutlineItem key={t.key} t={t} />)}</ol>;
}

export function DispatchRows({ detail, now, max = 5 }: { detail: Detail; now: number; max?: number }) {
  const agents = agentViews(detail, now).slice(0, max);
  if (!agents.length) return <p data-state="empty" className={EMPTY}>這個 session 還沒派出 agent。派出第一個後，誰在跑、跑了多久、花多少會列在這裡。</p>;
  return (
    <ul className="flex flex-col" aria-label="派出去的 agent，在跑的在上，再來是新的">
      {agents.map((a) => (
        <li key={a.id} data-state={a.state} className={LINE}>
          <span className="flex min-w-0 flex-1 flex-col">
            <Mid text={a.label} />
            <span className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <code className="font-mono">{a.role}</code><Stage name={a.stage} />
              <span className={STATE_INK[a.state]}>{STATE_LABEL[a.state]}</span>
              <span className="tabular-nums">{a.took ?? '—'}</span>
            </span>
          </span>
          <span className="shrink-0 tabular-nums">{a.usd ?? <Missing />}</span>
        </li>
      ))}
    </ul>
  );
}
