// station-ui/src/v3/now/boot.tsx — station-118：now.json 的 boot（這次 serve() 的 id）與 stale（磁碟上的 plugin 換了）。
// 頁面記住第一次看到的 boot；之後的輪詢帶別的 boot 就是 station 重啟過，stale 就是程式已換、重載會重啟到新版（scripts/station.js 的 restartPage）。
// 橫幅不自動重載：關卡抽屜裡打到一半的答案不該被輪詢拿走。
import { useRef } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type Boot = { boot?: string; stale?: boolean } | null | undefined;
export type BootState = 'same' | 'restarted' | 'stale';

export function bootState(first: string | null, now: Boot): BootState {
  if (!now) return 'same';
  if (first !== null && typeof now.boot === 'string' && now.boot !== first) return 'restarted';
  if (now.stale === true) return 'stale';
  return 'same';
}

// 第一份帶 boot 的資料定下這頁的 boot；之後一直拿它比，換了就停在 restarted，直到重載。
export function useBootWatch(now: Boot): BootState {
  const first = useRef<string | null>(null);
  if (first.current === null && now && typeof now.boot === 'string') first.current = now.boot;
  return bootState(first.current, now);
}

const SAYS: Record<Exclude<BootState, 'same'>, string> = {
  restarted: 'station 重新啟動過了，這一頁還是舊 station 的程式。',
  stale: 'station 的程式在磁碟上更新了，重新載入會換上新版。',
};

export function RestartBanner({ state, onReload = () => location.reload() }: { state: BootState; onReload?: () => void }) {
  if (state === 'same') return null;
  return (
    <div role="alert" data-block="shell-restart" data-state={state} className="flex flex-wrap items-center gap-2 border-t bg-sd-warn/10 px-4 py-2 text-sm">
      <span className="min-w-0 flex-1">{SAYS[state]}</span>
      <Button variant="outline" size="sm" data-action="reload" onClick={onReload} title="重新載入這一頁" className="min-h-11 min-w-11">
        <RefreshCw aria-hidden="true" />
        重新載入
      </Button>
    </div>
  );
}
