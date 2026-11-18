// station-ui/src/components/Project.tsx — F5 專案頁右欄的「全部 TODO」（mockup-projects.html proj-todos 的「看全部」）：
// #/projects/<pkey>/todo 分頁列出 Ready、待決定、Blocked、Watch；#/projects/<pkey>/todo/<id> 時 TodoPanel 取代清單。
// 只吃 props，不讀 station 資料，也不 import Projects.tsx——Projects.tsx 引這個檔，反過來會成環。
import { useEffect, useState, type KeyboardEvent } from 'react';
import { ChevronLeft } from 'lucide-react';
import { hrefOf } from '@/lib/route';
import { Due, SNAME, STATES, TodoPanel, plain, todoOrder, type TodoEntry } from './TodoPanel';

/** 一份 TODO 清單：資料夾（面板用來寫檔案路徑）與開著的條目。 */
export type TodoSource = { folder: string | null; open: TodoEntry[] };
type Props = { pkey: string; lists: TodoSource[]; todoId: string | null; go(hash: string): void };

function TodoRow({ x, pkey }: { x: TodoEntry; pkey: string }) {
  const inner = (
    <>
      <span className="pp-todo-title" dir="auto">{plain(x.title)}</span>
      {x.id && <code className="pp-todo-id">{x.id}</code>}
      {x.gap && <span className="pp-todo-gap" dir="auto" title={'缺：' + plain(x.gap.gap)}>缺：{plain(x.gap.gap)}</span>}
      <Due entry={x} />
    </>
  );
  if (!x.id) return <div className="pp-todo">{inner}</div>;
  return <a className="pp-todo" href={hrefOf('projects', pkey, 'todo', x.id)} data-action="open-todo" data-todo={x.id}>{inner}</a>;
}

export function ProjectTodos({ pkey, lists, todoId, go }: Props) {
  const open = lists.flatMap((t) => t.open ?? []);
  const listHref = hrefOf('projects', pkey, 'todo');
  const [tab, setTab] = useState<string | null>(null);
  useEffect(() => {
    if (!todoId) return;
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role="dialog"]')) go(listHref); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [todoId, listHref, go]);

  const by: Record<string, TodoEntry[]> = Object.fromEntries(STATES.map((s) => [s, open.filter((x) => x.state === s).sort(todoOrder)]));
  const cur = todoId ? open.find((x) => x.id === todoId) ?? null : null;
  const shown = tab && by[tab] ? tab : cur && by[cur.state] ? cur.state : STATES.find((s) => by[s].length) ?? 'ready';
  const due = open.filter((x) => x.due).length;
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? STATES.length - 1 : null;
    if (j === null) return;
    e.preventDefault();
    const s = STATES[(j + STATES.length) % STATES.length];
    setTab(s);
    document.getElementById('tdtab-' + s)?.focus();
  };
  const ids = cur && by[cur.state] ? by[cur.state].map((x) => x.id).filter((x): x is string => Boolean(x)) : [];
  const at = cur?.id ? ids.indexOf(cur.id) : -1;
  const step = (dir: -1 | 1) => { const next = ids[at + dir]; if (next) go(hrefOf('projects', pkey, 'todo', next)); };
  const folder = lists.find((t) => cur && t.open.includes(cur))?.folder ?? lists[0]?.folder ?? null;

  return (
    <section data-block="proj-todos-all" className="pp-all" data-view={todoId ? 'todo' : 'list'} aria-labelledby="pp-todo-h">
      <header className="pp-lists-head">
        <a className="pp-link" href={hrefOf('projects', pkey)} data-action="close-todos"><ChevronLeft aria-hidden="true" />回關卡與 TODO</a>
        <h2 id="pp-todo-h" className="text-lg font-semibold">全部 TODO</h2>
        <span className="text-muted-foreground"><span className="tabular-nums">{open.length}</span> 條開著 · <span className="tabular-nums">{due}</span> 條到期</span>
      </header>
      {todoId ? (
        <TodoPanel id={todoId} entry={cur} folder={folder} closeHref={listHref} index={at + 1} count={ids.length} onStep={step} />
      ) : !open.length ? (
        <p className="pj-empty">這個專案沒有 TODO 條目。在專案裡用 node scripts/todo.js new 記第一條，這裡就會分 Ready、待決定、Blocked、Watch 列出。</p>
      ) : (
        <>
          <div role="tablist" aria-label="TODO 狀態" className="pp-tablist">
            {STATES.map((s, i) => {
              const d = by[s].filter((x) => x.due).length;
              return (
                <button key={s} type="button" role="tab" id={'tdtab-' + s} aria-controls="tdpanel" aria-selected={s === shown} tabIndex={s === shown ? 0 : -1}
                  data-td-tab={s} className="pp-tab" onClick={() => setTab(s)} onKeyDown={(e) => onTabKey(e, i)}>
                  {SNAME[s]} <span className="pp-tab-n tabular-nums">{by[s].length}</span>{d ? <span className="pp-tab-due">{d} 到期</span> : null}
                </button>
              );
            })}
          </div>
          <div role="tabpanel" id="tdpanel" aria-labelledby={'tdtab-' + shown} className="pp-scroll">
            {by[shown].length ? (
              <ul className="pp-todos">{by[shown].map((x, i) => <li key={x.id ?? i}><TodoRow x={x} pkey={pkey} /></li>)}</ul>
            ) : <p className="pj-empty">這個狀態沒有條目。其他狀態的條目在上面的分頁。</p>}
          </div>
        </>
      )}
    </section>
  );
}
