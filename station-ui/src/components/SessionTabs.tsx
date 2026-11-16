// station-ui/src/components/SessionTabs.tsx — session 詳情的分頁內容（mockup.html session-timeline、session-cost、
// session-dispatch、session-talk）。只吃 props；分頁列、讀資料、載入與錯誤狀態在 Session.tsx（B1）。
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Missing } from '@/components/BlockState';
import { costByStage, dollars, timelineRows } from '@/lib/detail';
import type { Detail } from '@/lib/detail';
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
