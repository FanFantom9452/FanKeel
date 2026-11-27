// station-ui/src/v3/Palette.tsx — v3 的 ⌘K（design §3，取代舊檔案頁）：打字 200 ms 後問 /station/v3/sessions?q= 與 /station/files/search，
// 結果由伺服器篩，所以 cmdk 不再篩（shouldFilter={false}）；頁面項目在這裡比對。檔案開到現有的檔案頁（/#/files），v3 沒有自己的檔案檢視。
import { useEffect, useState } from 'react';
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { getJson } from './api';
import { hrefV3 } from './route';
import type { V3Page } from './route';
import type { GateSummary, Row, SessionsPage } from './types';

type Hit = { path: string; line: number | null; text: string | null };
type Props = { open: boolean; onOpenChange(open: boolean): void; gates: GateSummary[]; project: string | null };

// /station/files/search 的 project 是 pkey：root 加上 session 的 project（lib/docsearch.js:30）。
export const pkeyOf = (r: { root: string; project: string }): string => (r.project ? r.root + '/' + r.project : r.root);

const PAGES: { page: V3Page; label: string }[] = [
  { page: 'home', label: '首頁' },
  { page: 'list', label: '任務清單' },
  { page: 'review', label: '回顧' },
  { page: 'spend', label: '回顧・花費' },
];
const ITEM = 'min-h-11 gap-4 transition-colors duration-150 active:bg-accent/70 data-selected:ring-2 data-selected:ring-ring/50 data-selected:ring-inset';

export function Palette({ open, onOpenChange, gates, project }: Props) {
  const [q, setQ] = useState('');
  const [tasks, setTasks] = useState<Row[]>([]);
  const [files, setFiles] = useState<Hit[]>([]);
  const [bad, setBad] = useState(false);
  // 最後一次問完的 query：舊列在打字當下就清掉，找不到的訊息要等這一次問完才出，不然打字時一直閃。
  const [settled, setSettled] = useState<string | null>(null);
  const text = q.trim();

  useEffect(() => {
    setTasks([]);
    setFiles([]);
    setBad(false);
    setSettled(null);
    if (!open || !text) return;
    let alive = true;
    const t = setTimeout(() => {
      const asks = [
        getJson<SessionsPage>('/station/v3/sessions?' + new URLSearchParams({ q: text, limit: '8' })).then(
          (p) => alive && setTasks(p.rows),
          () => alive && (setBad(true), setTasks([])),
        ),
      ];
      if (project) {
        asks.push(
          getJson<{ hits: Hit[] }>('/station/files/search?' + new URLSearchParams({ project, q: text, kind: 'name' })).then(
            (r) => alive && setFiles(r.hits.slice(0, 8)),
            () => alive && (setBad(true), setFiles([])),
          ),
        );
      }
      void Promise.all(asks).then(() => alive && setSettled(text));
    }, 200);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [open, text, project]);

  const go = (href: string) => {
    onOpenChange(false);
    location.href = href;
  };
  const low = text.toLowerCase();
  const shownGates = gates.filter((g) => !low || (g.task + ' ' + g.question + ' ' + g.sid8).toLowerCase().includes(low));
  const shownPages = PAGES.filter((p) => !low || p.label.toLowerCase().includes(low));

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="搜尋" description="找任務、檔案或頁面；Enter 開啟，Esc 關閉">
      <Command data-block="cmdk-palette" shouldFilter={false}>
        <CommandInput placeholder="搜尋任務名、session id、專案或檔名" value={q} onValueChange={setQ} className="rounded-sm focus-visible:ring-2 focus-visible:ring-ring/50" />
        <CommandList>
          {bad && <div role="alert" className="px-3 py-2 text-sm text-sd-warn">搜尋失敗，稍後再試</div>}
          {!bad && settled === text && <CommandEmpty>找不到符合的項目。試試任務名、session id 的前 8 碼或檔名。</CommandEmpty>}
          {shownGates.length > 0 && (
            <CommandGroup heading="等你決定">
              {shownGates.map((g) => (
                <CommandItem key={'g' + g.id} value={'gate ' + g.id} onSelect={() => go(hrefV3('gate', g.id))} className={ITEM}>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span dir="auto" title={g.task || '未命名的任務'} className="truncate">{g.task || '未命名的任務'}</span>
                    <span dir="auto" title={g.question} className="truncate text-xs text-muted-foreground">{g.question}</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">{g.sid8}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {tasks.length > 0 && (
            <CommandGroup heading="任務">
              {tasks.map((r) => (
                <CommandItem key={'t' + r.id} value={'task ' + r.id} onSelect={() => go(hrefV3('task', r.id))} className={ITEM}>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span dir="auto" title={r.task || r.sid8} className="truncate">{r.task || r.sid8}</span>
                    <span dir="auto" title={r.project + (r.stage ? ' · ' + r.stage : '')} className="truncate text-xs text-muted-foreground">{r.project}{r.stage ? ' · ' + r.stage : ''}</span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-muted-foreground">{r.sid8}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {text && project && files.length > 0 && (
            <CommandGroup heading="檔案">
              {files.map((h) => (
                <CommandItem key={'f' + h.path} value={'file ' + h.path} onSelect={() => go('/#/files?' + new URLSearchParams({ project, path: h.path, mode: 'content' }))} className={ITEM}>
                  <span dir="auto" title={h.path} className="min-w-0 flex-1 truncate font-mono text-sm">{h.path}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {text && !project && (
            <CommandGroup heading="檔案">
              <CommandItem value="file none" disabled className={ITEM}>先在頂列選一個專案才搜得到檔案</CommandItem>
            </CommandGroup>
          )}
          {shownPages.length > 0 && (
            <CommandGroup heading="頁面">
              {shownPages.map((p) => (
                <CommandItem key={'p' + p.page} value={'page ' + p.page} onSelect={() => go(hrefV3(p.page))} className={ITEM}>
                  <span title={p.label} className="min-w-0 flex-1 truncate">{p.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
