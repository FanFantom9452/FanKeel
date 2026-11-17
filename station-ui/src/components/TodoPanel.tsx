// station-ui/src/components/TodoPanel.tsx — F6 的 TODO 面板（mockup-F6.html ?view=todo，data-block todo-panel）：專案頁開一條 TODO 時
// 取代右欄，畫該條全文、上一條／下一條、關閉與「複製標題與 id」。只吃 props，不自己讀資料；檔案路徑是 folder + '/' + id + '.md'。
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Copy, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { dayOf } from '@/lib/model.js';

/** lib/station.js todoOf 的一條 open entry。 */
export type TodoEntry = {
  id: string | null; label?: string; title: string; description?: string; state: string; condition?: string;
  stamp?: string; body?: string; gap?: { now: string; gap: string; cost: string } | null; due?: boolean; dueAt?: number | null;
};

export const STATES = ['ready', 'decision', 'blocked', 'watch'] as const;
export const SNAME: Record<string, string> = { ready: 'Ready', decision: '待決定', blocked: 'Blocked', watch: 'Watch' };
export const plain = (s?: string | null) => String(s ?? '').split('**').join('');

/** `code` 與 [字](網址) 畫成 code，其餘照字面。 */
function Inline({ text }: { text?: string | null }) {
  const parts = plain(text).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '`$1`').split(/`([^`]+)`/);
  return <>{parts.map((p, i) => (i % 2 ? <code key={i} className="pp-code">{p}</code> : p))}</>;
}

/** 一行一段；「標籤：」開頭的段落，標籤加粗。 */
function Body({ text }: { text: string }) {
  const paras = text.split('\n').map((p) => p.trim()).filter(Boolean);
  return (
    <div className="pp-body-text" dir="auto">
      {paras.map((p, i) => {
        const m = /^([^：:\s]{1,8})[：:](.*)$/.exec(p);
        return <p key={i}>{m ? <><b>{m[1]}：</b><Inline text={m[2]} /></> : <Inline text={p} />}</p>;
      })}
    </div>
  );
}

/** Blocked 條目到期的日子；到了就加粗並帶時鐘。 */
export function Due({ entry, full = false }: { entry: TodoEntry; full?: boolean }) {
  if (typeof entry.dueAt !== 'number') return null;
  const d = dayOf(entry.dueAt);
  return <span className={'pp-todo-due' + (entry.due ? ' is-due' : '')}>{entry.due && <Clock aria-hidden="true" />}<span className="tabular-nums">{full ? d : d.slice(5)}</span> 到期</span>;
}

type Props = { id: string; entry: TodoEntry | null; folder: string | null; closeHref: string; index: number; count: number; onStep(dir: -1 | 1): void; clipboard?: Pick<Clipboard, 'writeText'> };

export function TodoPanel({ id, entry, folder, closeHref, index, count, onStep, clipboard }: Props) {
  const title = useRef<HTMLHeadingElement>(null);
  const [said, setSaid] = useState('');
  useEffect(() => { setSaid(''); title.current?.focus({ preventScroll: true }); }, [id]);
  if (!entry) {
    return (
      <section data-block="todo-panel" data-state="empty" className="pp-panel" aria-labelledby="tp-title">
        <div className="pp-panel-in">
          <h2 id="tp-title" ref={title} tabIndex={-1} className="pp-panel-title">找不到 <code className="pp-code">{id}</code></h2>
          <p className="text-sm text-muted-foreground">這一條可能已經做完（<code className="pp-code">todo.js done</code> 把它移到完成紀錄），或改了 id。回 TODO 清單挑另一條。</p>
          <a className="pp-link" href={closeHref} data-action="close-todo">回 TODO 清單</a>
        </div>
      </section>
    );
  }
  const name = SNAME[entry.state] ?? entry.state;
  const ref = plain(entry.title) + '（' + (entry.id ?? '') + '）';
  const file = folder && entry.id ? folder + '/' + entry.id + '.md' : null;
  const body = entry.body ?? '';
  const g = entry.gap;
  const copy = () => {
    const c = clipboard ?? (typeof navigator !== 'undefined' ? navigator.clipboard : undefined);
    const bad = () => setSaid('瀏覽器擋下剪貼簿：選取上面的 id 自己複製。');
    if (!c || typeof c.writeText !== 'function') return bad();
    c.writeText(ref).then(() => setSaid('已複製：' + ref), bad);
  };
  return (
    <section data-block="todo-panel" className="pp-panel" aria-labelledby="tp-title">
      <div className="pp-panel-in">
        <header className="pp-panel-head">
          <div className="pp-panel-bar">
            <span className="pp-state">{name}</span>
            {entry.id && <code className="pp-code">{entry.id}</code>}
            {entry.label && <span className="text-muted-foreground">label <code className="pp-code">{entry.label}</code></span>}
            <span className="pp-panel-nav">
              <span className="pp-panel-pos text-muted-foreground">{name} 第 <span className="tabular-nums">{index}</span> / <span className="tabular-nums">{count}</span> 條</span>
              <Button variant="ghost" size="sm" data-action="todo-prev" disabled={index <= 1} onClick={() => onStep(-1)}><ChevronUp aria-hidden="true" />上一條</Button>
              <Button variant="ghost" size="sm" data-action="todo-next" disabled={index >= count} onClick={() => onStep(1)}><ChevronDown aria-hidden="true" />下一條</Button>
              <Button variant="ghost" size="sm" asChild><a href={closeHref} data-action="close-todo"><X aria-hidden="true" />關閉面板</a></Button>
            </span>
          </div>
          <div className="pp-title-row">
            <h2 id="tp-title" ref={title} tabIndex={-1} dir="auto" className="pp-panel-title">{plain(entry.title)}</h2>
            <div className="pp-copy">
              <Button data-action="copy-todo" disabled={!entry.id} onClick={copy}><Copy aria-hidden="true" />複製標題與 id</Button>
              <span role="status" aria-live="polite" className="pp-copy-said text-muted-foreground">{said}</span>
            </div>
          </div>
          {(entry.condition || typeof entry.dueAt === 'number') && (
            <p className="pp-cond">
              {entry.condition && <span><span className="text-muted-foreground">等的條件 </span><span dir="auto"><Inline text={entry.condition} /></span></span>}
              <Due entry={entry} full />
            </p>
          )}
        </header>
        {g ? (
          <dl data-block="todo-gap" className="pp-gap">
            <div><dt>現在</dt><dd dir="auto"><Inline text={g.now} /></dd></div>
            <div><dt>缺什麼</dt><dd dir="auto"><Inline text={g.gap} /></dd></div>
            <div className="pp-gap-risk"><dt>不補會怎樣</dt><dd dir="auto"><Inline text={g.cost} /></dd></div>
          </dl>
        ) : (
          <p className="pp-desc" dir="auto"><Inline text={entry.description} /></p>
        )}
        <div className="pp-body">
          <h3 className="text-sm font-semibold">全文 <span className="tabular-nums text-muted-foreground">{Array.from(body).length} 字</span></h3>
          {body ? <Body text={body} /> : <p className="text-sm text-muted-foreground">這一條只有一行說明，沒有 body：它是 TODO.md 的條目，不是 todo 資料夾的檔案。</p>}
        </div>
        <footer className="pp-panel-foot">
          <dl className="pp-file">
            {file && <div><dt>檔案</dt><dd><code className="pp-code" dir="auto" title={file}>{file}</code></dd></div>}
            {entry.stamp && <div><dt>記下</dt><dd className="tabular-nums">{entry.stamp}</dd></div>}
          </dl>
        </footer>
      </div>
    </section>
  );
}
