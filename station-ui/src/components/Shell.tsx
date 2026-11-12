// station-ui/src/components/Shell.tsx — 外殼：頂列（mockup data-block shell-header）、側邊導覽（side-nav）、
// 手機底部分頁列。規則模組的修正：列高 40px，coarse pointer 下 44px（min-h，因為 pointer-coarse 排在 md 之後，
// 寫 h-11 會壓掉 md:h-14），點擊區 44px（品牌連結撐滿列高，不寫死 min-h-11，免得細指標下撐破 40px 的列）、safe-area 加在列高之外；主題與鈴鐺在 sm 以上寫出文字；呼吸燈只閃 3 次；
// 只用邏輯屬性（ms-、border-e、text-start），使用者文字 dir="auto"。
// md 以上整頁固定 100dvh、只有 main 與側欄各自捲動，側欄就排在頂列（含讀取失敗那條）下面，不靠猜頂列高度的 top-*；
// 手機的分頁列用 sticky 不用 fixed，自己佔位，main 不用為了讓開它加底部留白。
import type { ReactNode } from 'react';
import { Bell, Calendar, DollarSign, FileText, Hexagon, List, Moon, Radio, Search, Settings, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { PAGES } from '@/lib/model.js';
import type { RunningRow, WaitingCard } from '@/lib/model.js';
import { readAtLabel } from '@/lib/poll.js';
import type { Load } from '@/lib/poll.js';

const ICONS = { now: Radio, sessions: List, spend: DollarSign, docs: FileText, weekly: Calendar, settings: Settings } as const;
const ROW = 'flex min-h-9 items-center gap-2 rounded-md px-2 text-sm transition-colors duration-150 hover:bg-accent active:bg-accent/70 pointer-coarse:min-h-11';
const TAB = 'flex min-h-14 flex-col items-center justify-center gap-1 text-xs transition-colors duration-150 active:bg-accent/70';

type Props = {
  waiting: WaitingCard[];
  running: RunningRow[];
  load: Load;
  theme: 'dark' | 'light';
  host: string;
  onTheme(): void;
  onPalette(): void;
  onOpenGate(id: string): void;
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
      <span aria-hidden="true" className={cn('size-2 rounded-full', down ? 'bg-destructive' : 'bg-emerald-500 motion-safe:animate-pulse [animation-iteration-count:3]')} />
      {down ? '連線中斷' : '即時'}
    </span>
  );
}

export function Shell({ waiting, running, load, theme, host, onTheme, onPalette, onOpenGate, children }: Props) {
  const n = waiting.length;
  const nav = PAGES.filter((p) => p.key !== 'settings');
  const settings = PAGES.find((p) => p.key === 'settings');
  const others = running.slice(0, Math.max(0, 8 - n));
  return (
    <div data-v2-ready="1" className="flex min-h-dvh flex-col bg-background text-foreground md:h-dvh md:overflow-hidden">
      <header data-block="shell-header" className="sticky top-0 z-30 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="flex h-10 items-center gap-2 px-2 pointer-coarse:min-h-11 md:h-14 md:gap-4 md:px-4">
          <a href="/v2" className="inline-flex min-w-11 shrink-0 self-stretch items-center justify-center gap-2 font-semibold pointer-coarse:min-h-11 sm:justify-start">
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
            <span data-block="language" className="hidden px-2 text-sm text-muted-foreground sm:inline" title="介面語言：第一段只有繁體中文；切換英文跟下一段的頁面一起做">繁中</span>
            <Button variant="ghost" size="sm" data-action="theme" onClick={onTheme} aria-label={theme === 'dark' ? '外觀：切到淺色' : '外觀：切到深色'}>
              {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
              <span className="hidden sm:inline">{theme === 'dark' ? '淺色' : '深色'}</span>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <a href="#home-waiting" aria-label={'等你：' + n + ' 個關卡'}>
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
              {nav.map((p) => {
                const Icon = ICONS[p.key as keyof typeof ICONS];
                const here = p.key === 'now';
                return (
                  <li key={p.key}>
                    <a href={p.href} aria-current={here ? 'page' : undefined} className={cn(ROW, here && 'bg-accent font-medium')}>
                      <Icon className="size-4" aria-hidden="true" />
                      {p.label}
                      {here && n > 0 && <span className="ms-auto text-xs tabular-nums text-primary">{n} 等你</span>}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="flex flex-col gap-2">
            <div className="flex px-2 text-xs text-muted-foreground">
              <span>開著的 session</span>
              <span className="ms-auto tabular-nums">{n + running.length}</span>
            </div>
            <ul className="flex flex-col gap-1">
              {waiting.slice(0, 8).map((c) => (
                <li key={c.id}>
                  <button type="button" onClick={() => onOpenGate(c.id)} className={cn(ROW, 'w-full text-start')} title={c.task ?? c.id}>
                    <span className="size-2 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    <span className="sr-only">等你：</span>
                    <span dir="auto" className="truncate">{c.task ?? c.id.slice(0, 8)}</span>
                  </button>
                </li>
              ))}
              {others.map((r) => (
                <li key={r.id}>
                  <a href={'/#/s/' + encodeURIComponent(r.id)} className={ROW} title={r.task ?? r.id}>
                    <span className="size-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                    <span className="sr-only">在跑：</span>
                    <span dir="auto" className="truncate">{r.task ?? r.id.slice(0, 8)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
          {settings && (
            <div className="mt-auto flex flex-col gap-2">
              <a href={settings.href} className={ROW}>
                <Settings className="size-4" aria-hidden="true" />
                {settings.label}
              </a>
              <span className="px-2 font-mono text-xs text-muted-foreground">{host}</span>
            </div>
          )}
        </aside>
        <main className="min-w-0 flex-1 p-4 md:overflow-y-auto md:p-8">{children}</main>
      </div>
      <nav aria-label="分頁" className="sticky bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-4">
          <li><a href="/v2" aria-current="page" className={TAB}><Radio className="size-5" aria-hidden="true" />現在</a></li>
          <li><a href="#home-waiting" className={TAB}><Bell className="size-5" aria-hidden="true" />{n > 0 ? '等你 ' + n : '等你'}</a></li>
          <li><a href="/#/sessions" className={TAB}><List className="size-5" aria-hidden="true" />Sessions</a></li>
          <li><button type="button" onClick={onPalette} className={cn(TAB, 'w-full')}><Search className="size-5" aria-hidden="true" />搜尋</button></li>
        </ul>
      </nav>
    </div>
  );
}
