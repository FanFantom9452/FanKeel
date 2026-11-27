// station-ui/src/v3/Shell.tsx — v3 外框（design §3；mockup.html 的 shell-header、top-tabs、shell-bell）：專案切換、首頁｜任務｜回顧、即時燈、
// 鈴鐺「N 個在等你」、⌘K、偏好齒輪，下面是 <main data-block="screen">：整頁釘在視窗高，不捲；頁裡的面板自己捲。
// main.tsx 把頁包在這裡面，頁自己不畫 Shell。Shell 自己讀路由、輪詢 now.json（與首頁共用同一個輪詢），抽屜歸它管；頁用 useGateDrawer().open() 打開。
// 類別照 components/Shell.tsx（44px 盒子、目前那頁底線 2px、金色 --sd-warn）。
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Bell, ChevronDown, Clock3, FolderGit2, HistoryIcon, Search, Settings, SquareTerminal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { usePoll } from './api';
import { askable } from './gates';
import { GateDrawer } from './GateDrawer';
import { Palette, pkeyOf } from './Palette';
import { RestartBanner, useBootWatch } from './now/boot';
import type { Boot } from './now/boot';
import { goV3, hrefV3, useV3Route } from './route';
import type { V3Page } from './route';
import type { NowPayload } from './types';

export const NOW_PATH = '/station/v3/now.json';
export type ShellPage = 'home' | 'task' | 'list' | 'review' | 'spend';

// 關卡頁點亮「任務」：它是某個任務的關卡。
const SHELL: Record<V3Page, ShellPage> = { home: 'home', task: 'task', list: 'list', gate: 'task', review: 'review', spend: 'spend' };

// Shell 外面（頁自己的測試）拿到的是什麼都不做的 open。
const DrawerContext = createContext<{ open(): void }>({ open: () => {} });
export const useGateDrawer = (): { open(): void } => useContext(DrawerContext);

const TABS = [
  { key: 'home', label: '首頁', icon: Clock3, to: 'home' as V3Page, on: ['home'] },
  { key: 'tasks', label: '任務', icon: SquareTerminal, to: 'list' as V3Page, on: ['task', 'list'] },
  { key: 'review', label: '回顧', icon: HistoryIcon, to: 'review' as V3Page, on: ['review', 'spend'] },
];
const TAB = 'relative inline-flex min-h-11 min-w-11 self-stretch items-center justify-center gap-2 px-3 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-foreground after:opacity-0 aria-[current=page]:after:opacity-100';
const TOOL = 'min-h-11 min-w-11 shrink';

// 頂列專案清單：在跑與最近結束的列上的專案；名字是列的 project，沒有就取 root 的最後一段。
export function projectsOf(now: NowPayload | null): { pkey: string; label: string }[] {
  const seen = new Map<string, string>();
  for (const r of [...(now?.running ?? []), ...(now?.recent ?? [])]) {
    const k = pkeyOf(r);
    if (!seen.has(k)) seen.set(k, r.project || k.split(/[\\/]/).filter(Boolean).pop() || k);
  }
  return [...seen].map(([pkey, label]) => ({ pkey, label })).sort((a, b) => a.label.localeCompare(b.label));
}

function withProject(q: URLSearchParams, pkey: string | null): URLSearchParams {
  const n = new URLSearchParams(q);
  if (pkey) n.set('project', pkey);
  else n.delete('project');
  return n;
}

export function Shell({ children }: { children: ReactNode }) {
  const route = useV3Route();
  const page = SHELL[route.page];
  // 讀不到時 usePoll 留著上一份 data，error 就是「即時」燈的錯。
  const { data: now, error: live } = usePoll<NowPayload & NonNullable<Boot>>(NOW_PATH);
  // station-118：輪詢到別的 boot（station 重啟過）或 stale（程式已換）就在頂列下畫橫幅。
  const boot = useBootWatch(now);
  const [palette, setPalette] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const drawerApi = useMemo(() => ({ open: () => setDrawer(true) }), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const gates = askable(now?.waiting ?? []);
  const waiting = gates.length;
  const projects = useMemo(() => projectsOf(now), [now]);
  const project = route.query.get('project');
  const keep = project ? { project } : null;
  const lost = project !== null && !projects.some((p) => p.pkey === project);
  const here = project === null ? '全部專案' : (projects.find((p) => p.pkey === project)?.label ?? '找不到的專案');
  // ⌘K 的檔案搜尋要一個專案：選了就用它，沒選就用第一個在跑的列的專案。
  const searchIn = project ?? (now?.running[0] ? pkeyOf(now.running[0]) : null);
  const wait = waiting + ' 個在等你';

  return (
    <DrawerContext.Provider value={drawerApi}>
      <div data-v3-ready="1" className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
        <header data-block="shell-header" className="z-30 shrink-0 border-b bg-background pt-[env(safe-area-inset-top)]">
          <div className="flex min-h-14 flex-wrap items-center gap-2 px-2 md:px-4">
            <label data-block="project-switch" title={'切換專案：' + here} className="hidden h-11 min-w-0 shrink items-center gap-2 rounded-md border bg-background px-3 text-sm font-semibold hover:bg-accent has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50 sm:inline-flex">
              <FolderGit2 className="size-4 shrink-0" aria-hidden="true" />
              <select data-action="switch-project" aria-label="切換專案" title={here} dir="auto" value={project ?? ''} onChange={(e) => goV3(route.page, route.id, withProject(route.query, e.target.value || null))} className="h-11 min-w-0 max-w-40 appearance-none truncate bg-transparent outline-none field-sizing-content">
                <option value="">全部專案</option>
                {lost && <option value={project}>找不到的專案</option>}
                {projects.map((p) => <option key={p.pkey} value={p.pkey} dir="auto">{p.label}</option>)}
              </select>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </label>
            <nav aria-label="主導覽" data-block="top-tabs" className="flex min-w-0 self-stretch gap-2">
              {TABS.map(({ key, label, icon: Icon, to, on }) => (
                <a key={key} href={hrefV3(to, null, keep)} data-action={'nav-' + key} title={label} aria-current={on.includes(page) ? 'page' : undefined} className={TAB}>
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span title={label} className="truncate">{label}</span>
                </a>
              ))}
            </nav>
            <div className="ms-auto flex min-w-0 items-center gap-2">
              <span role="status" data-block="shell-live" title={live ? live : '伺服器推送有變的列；沒變時輪詢回 304，不再整包重抓'} className="hidden min-w-0 items-center gap-2 px-2 text-xs text-muted-foreground sm:inline-flex">
                <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', live ? 'bg-destructive' : 'bg-sd-ok motion-safe:animate-pulse [animation-iteration-count:3]')} />
                <span title={live ? '連線中斷' : '即時'} className="truncate">{live ? '連線中斷' : '即時'}</span>
              </span>
              <Button variant="outline" size="sm" data-block="shell-bell" data-action="open-gate" onClick={drawerApi.open} aria-label={wait} title="開浮動答題框" className={cn(TOOL, waiting > 0 && 'border-sd-warn/50')}>
                <Bell aria-hidden="true" className={waiting > 0 ? 'text-sd-warn' : undefined} />
                <span title={wait} className="truncate tabular-nums"><span data-count="waiting">{waiting}</span><span className="hidden md:inline"> 個在等你</span></span>
              </Button>
              <Button variant="outline" size="sm" data-action="open-palette" onClick={() => setPalette(true)} aria-label="⌘K 搜尋任務、檔案" title="⌘K 搜尋任務、檔案" className={TOOL}>
                <Search aria-hidden="true" />
                <kbd title="⌘K" className="hidden truncate font-mono text-xs md:inline">⌘K</kbd>
              </Button>
              <Button variant="outline" size="sm" className={TOOL} asChild>
                <a href="/#/prefs" data-action="nav-prefs" aria-label="偏好" title="偏好">
                  <Settings aria-hidden="true" />
                </a>
              </Button>
            </div>
          </div>
          {live && (
            <div role="alert" className="border-t bg-destructive/10 px-4 py-2 text-sm">
              讀不到 station：{live}。station 還在跑的話，3 秒後會自己再讀。
            </div>
          )}
          <RestartBanner state={boot} />
        </header>
        <main data-block="screen" data-page={page} className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</main>
        <GateDrawer open={drawer} onClose={() => setDrawer(false)} gates={gates} />
        <Palette open={palette} onOpenChange={setPalette} gates={gates} project={searchIn} />
      </div>
    </DrawerContext.Provider>
  );
}
