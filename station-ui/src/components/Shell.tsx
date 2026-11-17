// station-ui/src/components/Shell.tsx — 外殼：頂列（shell-header）、側邊導覽（side-nav，照 mockup.html）、手機底部分頁列。
// 每個可點的盒子至少 44x44、相鄰的隔 8px（render.js --a11y 量實際盒子，不分 pointer）；呼吸燈只閃 3 次；只用邏輯屬性，使用者文字 dir="auto"。
// 每個連結都是 hrefOf(key) 寫的 #/… hash；current 是現在這頁，有子項的列把 aria-current 交給子項、自己標 data-in-section。
import type { ReactNode } from 'react';
import { Activity, Bell, Calendar, ChevronRight, DollarSign, FileText, Hexagon, List, Moon, Radio, Search, Settings, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Missing } from '@/components/BlockState';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { footerOf } from '@/lib/model.js';
import type { Footer, RunningRow, WaitingCard } from '@/lib/model.js';
import { readAtLabel } from '@/lib/poll.js';
import type { Load } from '@/lib/poll.js';
import { hrefOf } from '@/lib/route';
import type { PageKey } from '@/lib/route';

const ROW = 'flex min-h-11 items-center gap-2 rounded-md px-2 text-sm transition-colors duration-150 hover:bg-accent active:bg-accent/70';
const TAB = 'flex min-h-14 flex-col items-center justify-center gap-1 text-xs transition-colors duration-150 active:bg-accent/70 aria-[current=page]:font-medium';
const CHIP = 'shrink-0 rounded-sm px-1 text-xs';
// shrink 蓋掉 Button 的 shrink-0：字被拉長（render.js --stress）時讓字縮成刪節號，不撐出頂列。
const TOOL = 'min-h-11 min-w-11 shrink';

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
  footer?: Footer;
  children: ReactNode;
};

function LiveDot({ load }: { load: Load }) {
  const down = load.error !== null;
  return (
    <span
      role="status"
      className="hidden min-w-0 items-center gap-2 px-2 text-xs text-muted-foreground sm:inline-flex"
      title={load.error ? load.error.why + '；' + load.error.next : '每 3 秒讀一次 station-data.js，變了的地方才重畫'}
    >
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', down ? 'bg-destructive' : 'bg-sd-ok motion-safe:animate-pulse [animation-iteration-count:3]')} />
      <span className="truncate">{down ? '連線中斷' : '即時'}</span>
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
      <ul className="flex flex-col gap-2 ps-2">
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

// mockup.html 的 shell-footer；App 沒交 footer 就讀 window.STATION，兩邊都沒有的事實寫缺值，不編數字。
function ShellFooter({ footer, load }: { footer?: Footer; load: Load }) {
  const station = typeof window === 'undefined' ? undefined : (window as { STATION?: unknown }).STATION;
  const f = footer ?? (station === undefined ? null : footerOf(station));
  const v = (x: string | number | null | undefined) => (x === null || x === undefined ? <Missing /> : <span className="tabular-nums">{x}</span>);
  return (
    <footer data-block="shell-footer" className="flex flex-wrap gap-x-4 gap-y-1 border-t p-4 text-xs text-muted-foreground md:px-8">
      <span>fankeel {v(f?.version)}</span>
      <span>掃描於 {v(f?.scanned)}</span>
      <span>價目表 {v(f?.prices)}</span>
      <span>每 3 秒重讀一次，最後一次 <span className="tabular-nums">{readAtLabel(load.readAt)}</span></span>
      <span>{v(f?.registries)} 個 registry</span>
      <span>{v(f?.sessions)} sessions</span>
      <span>config dir {f?.configDir ? <code className="font-mono">{f.configDir}</code> : <Missing />}</span>
    </footer>
  );
}

export function Shell({ waiting, running, load, theme, host, onTheme, onPalette, onOpenGate, current, footer, children }: Props) {
  const n = waiting.length;
  const next = theme === 'dark' ? '切到淺色' : '切到深色';
  return (
    <div data-v2-ready="1" className="flex min-h-dvh flex-col bg-background text-foreground md:h-dvh md:overflow-hidden">
      <header data-block="shell-header" className="sticky top-0 z-30 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="flex h-14 items-center gap-2 px-2 md:gap-4 md:px-4">
          <a href={hrefOf('home')} title="fankeel 首頁" className="inline-flex min-w-11 self-stretch items-center justify-center gap-2 font-semibold sm:justify-start">
            <Hexagon className="size-5 shrink-0" aria-hidden="true" />
            <span className="hidden truncate sm:inline">fankeel</span>
            <span className="sr-only sm:hidden">fankeel 首頁</span>
          </a>
          <button
            type="button"
            data-action="open-palette"
            onClick={onPalette}
            title="搜尋 session、任務、頁面或動作（Ctrl K）"
            className="flex h-11 min-w-11 flex-1 items-center gap-2 rounded-md border px-2 text-start text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent active:bg-accent/70 md:max-w-md"
          >
            <Search className="size-4 shrink-0" aria-hidden="true" />
            <span className="truncate">搜尋 session、任務、頁面或動作</span>
            <kbd className="ms-auto hidden min-w-0 truncate rounded border px-1 font-mono text-xs md:inline">Ctrl K</kbd>
          </button>
          <div className="ms-auto flex min-w-0 items-center gap-2">
            <LiveDot load={load} />
            <span data-block="language" className="truncate px-2 text-sm text-muted-foreground" title="介面語言：這一段只有繁體中文">繁中</span>
            <Button variant="ghost" size="sm" className={TOOL} data-action="theme" onClick={onTheme} aria-label={'外觀：' + next} title={'外觀：' + next}>
              {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
              <span className="hidden truncate sm:inline">{next}</span>
            </Button>
            <Button variant="ghost" size="sm" className={TOOL} asChild>
              <a href={hrefOf('settings')} aria-label="設定" title="設定" aria-current={mark(current === 'settings')}>
                <Settings aria-hidden="true" />
                <span className="hidden truncate sm:inline">設定</span>
              </a>
            </Button>
            {/* 手機的分頁列「等你 N」已經帶這個數字；320px 寬放不下第四個 44px 鈕。 */}
            <Button variant="ghost" size="sm" className={cn(TOOL, 'hidden sm:inline-flex')} asChild>
              <a href={hrefOf('home')} aria-label={'等你：' + n + ' 個關卡'} title={'等你：' + n + ' 個關卡'}>
                <Bell aria-hidden="true" />
                <span className="hidden truncate sm:inline">等你</span>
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
        <aside data-block="side-nav" aria-label="主要導覽" className="hidden w-60 shrink-0 flex-col overflow-hidden border-e md:flex">
          {/* 開著的 session 多時只有這一段捲，底下的 host 列留在畫面上。 */}
          <nav aria-label="頁面" className="relative min-h-0 flex-1 overflow-y-auto p-4 [scrollbar-color:var(--color-border)_transparent] [scrollbar-width:thin]">
            <ul className="flex flex-col gap-2">
              {NAV.map((item) => {
                const Icon = item.icon;
                const on = inSection(item, current);
                return (
                  <li key={item.key} className="flex flex-col gap-2">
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
                      <ul className="flex flex-col gap-2 ps-6">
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
          <span className="shrink-0 border-t px-6 py-4 font-mono text-xs text-muted-foreground">{host}</span>
        </aside>
        <div className="relative flex min-w-0 flex-1 flex-col md:overflow-y-auto">
          <main className="flex-1 p-4 md:p-8">{children}</main>
          <ShellFooter footer={footer} load={load} />
        </div>
      </div>
      <nav aria-label="分頁" className="sticky bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-4 gap-2">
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
