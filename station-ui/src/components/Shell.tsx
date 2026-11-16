// station-ui/src/components/Shell.tsx — 外殼：頂列（shell-header）、側邊導覽（side-nav，照 mockup.html）、手機底部分頁列。
// 列高 40px、coarse 下 44px（min-h，免得壓掉 md:h-14）；呼吸燈只閃 3 次；只用邏輯屬性，使用者文字 dir="auto"。
// 每個連結都是 hrefOf(key) 寫的 #/… hash；current 是現在這頁，有子項的列把 aria-current 交給子項、自己標 data-in-section。
import type { ReactNode } from 'react';
import { Activity, Bell, Calendar, ChevronRight, DollarSign, FileText, Hexagon, List, Moon, Radio, Search, Settings, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { RunningRow, WaitingCard } from '@/lib/model.js';
import { readAtLabel } from '@/lib/poll.js';
import type { Load } from '@/lib/poll.js';
import { hrefOf } from '@/lib/route';
import type { PageKey } from '@/lib/route';

const ROW = 'flex min-h-9 items-center gap-2 rounded-md px-2 text-sm transition-colors duration-150 hover:bg-accent active:bg-accent/70 pointer-coarse:min-h-11';
const TAB = 'flex min-h-14 flex-col items-center justify-center gap-1 text-xs transition-colors duration-150 active:bg-accent/70 aria-[current=page]:font-medium';
const CHIP = 'shrink-0 rounded-sm px-1 text-xs';

type Item = { key: PageKey; label: string; icon: LucideIcon; subs?: { key: PageKey; label: string }[]; also?: PageKey[] };

// also：沒有自己一列、但算在這一區的頁——session 詳情與關卡整頁在 Sessions 下，專案頁在花費下。
const NAV: Item[] = [
  { key: 'home', label: '現在', icon: Radio },
  { key: 'sessions', label: 'Sessions', icon: List, subs: [{ key: 'live', label: '進行中' }, { key: 'sessions', label: '最近' }, { key: 'list', label: '全部清單' }], also: ['session', 'gate'] },
  { key: 'spend', label: '花費', icon: DollarSign, subs: [{ key: 'spend', label: '近 30 天' }, { key: 'projects', label: '依專案' }], also: ['project'] },
  { key: 'docs', label: '文件', icon: FileText },
  { key: 'weekly', label: '週報', icon: Calendar },
];

const TABS: { key: PageKey; label: string; icon: LucideIcon }[] = [
  { key: 'home', label: '現在', icon: Radio },
  { key: 'live', label: '進行中', icon: Activity },
  { key: 'sessions', label: 'Sessions', icon: List },
];

const mark = (on: boolean) => (on ? ('page' as const) : undefined);
const inSection = (item: Item, current?: PageKey) =>
  current !== undefined && (item.key === current || Boolean(item.subs?.some((s) => s.key === current)) || Boolean(item.also?.includes(current)));

type Props = {
  waiting: WaitingCard[];
  running: RunningRow[];
  load: Load;
  theme: 'dark' | 'light';
  host: string;
  onTheme(): void;
  onPalette(): void;
  onOpenGate(id: string): void;
  current?: PageKey;
  children: ReactNode;
};

function LiveDot({ load }: { load: Load }) {
  const down = load.error !== null;
  return (
    <span
      role="status"
      className="hidden items-center gap-2 px-2 text-xs text-muted-foreground sm:inline-flex"
      title={load.error ? load.error.why + '；' + load.error.next : '每 3 秒讀一次 station-data.js，變了的地方才重畫'}
    >
      <span aria-hidden="true" className={cn('size-2 rounded-full', down ? 'bg-destructive' : 'bg-sd-ok motion-safe:animate-pulse [animation-iteration-count:3]')} />
      {down ? '連線中斷' : '即時'}
    </span>
  );
}

function OpenSessions({ waiting, running, onOpenGate }: Pick<Props, 'waiting' | 'running' | 'onOpenGate'>) {
  const shown = waiting.slice(0, 8);
  const others = running.slice(0, 8 - shown.length);
  return (
    <details open className="group">
      <summary className={cn(ROW, 'cursor-pointer list-none text-muted-foreground [&::-webkit-details-marker]:hidden')}>
        <ChevronRight className="size-4 transition-transform duration-150 group-open:rotate-90" aria-hidden="true" />
        <span>開著的 session</span>
        <span className="ms-auto tabular-nums">{waiting.length + running.length}</span>
      </summary>
      <ul className="flex flex-col gap-1 ps-2">
        {shown.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => onOpenGate(c.id)} className={cn(ROW, 'w-full text-start')} title={c.task ?? c.id}>
              <span className={cn(CHIP, 'bg-primary text-primary-foreground')}>等你</span>
              <span dir="auto" className="truncate">{c.task ?? c.id.slice(0, 8)}</span>
            </button>
          </li>
        ))}
        {others.map((r) => (
          <li key={r.id}>
            <a href={hrefOf('session', r.id)} className={ROW} title={r.task ?? r.id}>
              <span className={cn(CHIP, 'text-sd-ok ring-1 ring-inset ring-current')}>在跑</span>
              <span dir="auto" className="truncate">{r.task ?? r.id.slice(0, 8)}</span>
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function Shell({ waiting, running, load, theme, host, onTheme, onPalette, onOpenGate, current, children }: Props) {
  const n = waiting.length;
  const next = theme === 'dark' ? '切到淺色' : '切到深色';
  return (
    <div data-v2-ready="1" className="flex min-h-dvh flex-col bg-background text-foreground md:h-dvh md:overflow-hidden">
      <header data-block="shell-header" className="sticky top-0 z-30 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="flex h-10 items-center gap-2 px-2 pointer-coarse:min-h-11 md:h-14 md:gap-4 md:px-4">
          <a href={hrefOf('home')} className="inline-flex min-w-11 shrink-0 self-stretch items-center justify-center gap-2 font-semibold pointer-coarse:min-h-11 sm:justify-start">
            <Hexagon className="size-5" aria-hidden="true" />
            <span className="hidden sm:inline">fankeel</span>
            <span className="sr-only sm:hidden">fankeel 首頁</span>
          </a>
          <button
            type="button"
            data-action="open-palette"
            onClick={onPalette}
            className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border px-2 text-start text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent active:bg-accent/70 pointer-coarse:h-11 md:max-w-md"
          >
            <Search className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">搜尋 session、任務、頁面或動作</span>
            <kbd className="ms-auto hidden rounded border px-1 font-mono text-xs md:inline">Ctrl K</kbd>
          </button>
          <div className="ms-auto flex shrink-0 items-center gap-1">
            <LiveDot load={load} />
            <span data-block="language" className="px-2 text-sm text-muted-foreground" title="介面語言：這一段只有繁體中文">繁中</span>
            <Button variant="ghost" size="sm" data-action="theme" onClick={onTheme} aria-label={'外觀：' + next}>
              {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
              <span className="hidden sm:inline">{next}</span>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <a href={hrefOf('settings')} aria-label="設定" aria-current={mark(current === 'settings')}>
                <Settings aria-hidden="true" />
                <span className="hidden sm:inline">設定</span>
              </a>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <a href={hrefOf('home')} aria-label={'等你：' + n + ' 個關卡'}>
                <Bell aria-hidden="true" />
                <span className="hidden sm:inline">等你</span>
                {n > 0 && <span className="rounded-full bg-primary px-2 text-xs tabular-nums text-primary-foreground">{n}</span>}
              </a>
            </Button>
          </div>
        </div>
        {load.error && (
          <div role="alert" className="border-t bg-destructive/10 px-4 py-2 text-sm">
            {load.error.why}。{load.error.next}。{load.readAt !== null && <>最後讀到 {readAtLabel(load.readAt)}。</>}
          </div>
        )}
      </header>
      <div className="flex min-h-0 flex-1">
        <aside data-block="side-nav" aria-label="主要導覽" className="hidden w-60 shrink-0 flex-col gap-8 overflow-y-auto border-e p-4 md:flex">
          <nav aria-label="頁面">
            <ul className="flex flex-col gap-1">
              {NAV.map((item) => {
                const Icon = item.icon;
                const on = inSection(item, current);
                return (
                  <li key={item.key} className="flex flex-col gap-1">
                    <a
                      href={hrefOf(item.key)}
                      title={item.label}
                      aria-current={mark(!item.subs && item.key === current)}
                      data-in-section={on ? '1' : undefined}
                      className={cn(ROW, on && 'bg-accent font-medium')}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {item.label}
                      {item.key === 'home' && n > 0 && <span className="ms-auto text-xs tabular-nums text-primary">{n} 等你</span>}
                    </a>
                    {item.subs && (
                      <ul className="flex flex-col gap-1 ps-6">
                        {item.subs.map((s) => (
                          <li key={s.key}>
                            <a href={hrefOf(s.key)} aria-current={mark(s.key === current)} className={cn(ROW, 'text-muted-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground')}>
                              {s.label}
                            </a>
                          </li>
                        ))}
                        {item.key === 'sessions' && (
                          <li>
                            <OpenSessions waiting={waiting} running={running} onOpenGate={onOpenGate} />
                          </li>
                        )}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
          <span className="mt-auto px-2 font-mono text-xs text-muted-foreground">{host}</span>
        </aside>
        <main className="min-w-0 flex-1 p-4 md:overflow-y-auto md:p-8">{children}</main>
      </div>
      <nav aria-label="分頁" className="sticky bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-4">
          {TABS.map(({ key, label, icon: Icon }) => (
            <li key={key}>
              <a href={hrefOf(key)} aria-current={mark(key === current)} className={TAB}>
                <Icon className="size-5" aria-hidden="true" />
                {key === 'home' && n > 0 ? '等你 ' + n : label}
              </a>
            </li>
          ))}
          <li>
            <button type="button" onClick={onPalette} className={cn(TAB, 'w-full')}>
              <Search className="size-5" aria-hidden="true" />
              搜尋
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
