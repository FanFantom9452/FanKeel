// station-ui/src/v3/GateDrawer.tsx — 鈴鐺打開的右側抽屜（mockup shell-bell「開浮動答題框」）：等你決定的關卡，等最久的在上面。只有 Shell 畫它。
// 每張是一個連到 #/gate/<id> 的盒子；答題由關卡頁（G 組）做，這裡不 import 它，免得 E2 等 G。焦點鎖、Esc 與焦點歸還由 Radix Dialog 給。
import { XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { hrefV3 } from './route';
import type { GateSummary } from './types';

type Props = { open: boolean; onClose(): void; gates: GateSummary[] };

export function waitedLabel(askedAt: number, now: number): string {
  const m = Math.max(0, Math.floor((now - askedAt) / 60_000));
  if (m < 1) return '剛問';
  if (m < 60) return '已等 ' + m + ' 分';
  const h = Math.floor(m / 60);
  if (h < 24) return '已等 ' + h + ' 小時';
  return '已等 ' + Math.floor(h / 24) + ' 天';
}

export function GateDrawer({ open, onClose, gates }: Props) {
  const now = Date.now();
  return (
    <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent side="right" showCloseButton={false} data-block="gate-drawer" className="flex w-full flex-col gap-0 sm:max-w-md">
        <SheetClose asChild>
          <Button variant="ghost" size="icon" aria-label="關閉" className="absolute top-3 end-3 min-h-11 min-w-11"><XIcon /></Button>
        </SheetClose>
        <SheetHeader className="border-b">
          <SheetTitle className="tabular-nums">{gates.length} 個在等你</SheetTitle>
          <SheetDescription>等最久的在最上面；點一張去答。</SheetDescription>
        </SheetHeader>
        <ol data-block="gate-drawer-list" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain p-4">
          {gates.length === 0 && <li className="text-sm text-muted-foreground">沒有關卡在等你。</li>}
          {gates.map((g) => {
            const rec = g.options.find((o) => o.recommended);
            return (
              <li key={g.id + '@' + g.askedAt}>
                <a href={hrefV3('gate', g.id)} onClick={onClose} data-action="open-gate-page" className="flex min-h-11 flex-col gap-1 rounded-md border p-3 transition-colors duration-150 hover:bg-accent">
                  <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                    <span title={g.header} className="truncate rounded-sm bg-muted px-1">{g.header}</span>
                    <span className="font-mono">{g.sid8}</span>
                    <span className="ms-auto shrink-0 tabular-nums text-sd-warn">{waitedLabel(g.askedAt, now)}</span>
                  </span>
                  <span dir="auto" title={g.task} className="truncate text-sm font-medium">{g.task || '未命名的任務'}</span>
                  <span dir="auto" title={g.question} className="line-clamp-2 text-sm">{g.question}</span>
                  {rec && <span dir="auto" title={rec.label} className="truncate text-xs text-muted-foreground">{rec.label}</span>}
                </a>
              </li>
            );
          })}
        </ol>
      </SheetContent>
    </Sheet>
  );
}
