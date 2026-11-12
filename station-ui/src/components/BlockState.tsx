// station-ui/src/components/BlockState.tsx — 每個資料區塊的空、載入、錯誤狀態（design §5），三種都至少一張卡高，
// 版面不跳。有舊資料又讀不到時，資料留著，上面一行寫出原因與最後讀到的時間。
import type { ReactNode } from 'react';
import { readAtLabel } from '@/lib/poll.js';
import type { Load } from '@/lib/poll.js';

/** 缺值：灰色短線，螢幕閱讀器念「沒有資料」。 */
export function Missing() {
  return <span className="text-muted-foreground" aria-label="沒有資料">—</span>;
}

// 載入是 rows 張 h-20 卡加 gap-2，錯誤與空狀態取同一個高度，載入轉錯誤時版面不跳。
const HEIGHT = { 1: 'min-h-20', 2: 'min-h-42' } as const;

type Props = { load: Load; empty: boolean; emptyText: string; rows?: keyof typeof HEIGHT; children: ReactNode };

export function BlockState({ load, empty, emptyText, rows = 2, children }: Props) {
  const height = HEIGHT[rows];
  if (!load.hasData && load.loading) {
    return (
      <div data-state="loading" aria-busy="true" className={"flex flex-col gap-2 " + height}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="h-20 rounded-lg bg-muted motion-safe:animate-pulse [animation-iteration-count:3]" />
        ))}
        <span className="sr-only">讀取中</span>
      </div>
    );
  }
  if (!load.hasData && load.error) {
    return (
      <div data-state="error" role="alert" className={"flex flex-col justify-center gap-1 rounded-lg border border-destructive/40 p-4 text-sm " + height}>
        <p className="font-medium">{load.error.why}</p>
        <p className="text-muted-foreground">{load.error.next}</p>
      </div>
    );
  }
  const stale = load.error ? (
    <p data-state="stale" className="text-xs text-muted-foreground">
      {load.error.why} · 最後讀到 {readAtLabel(load.readAt)}，下面是那時的資料
    </p>
  ) : null;
  if (empty) {
    return (
      <div data-state="empty" className={"flex flex-col justify-center gap-2 " + height}>
        {stale}
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      </div>
    );
  }
  return (
    <div data-state="ok" className="flex flex-col gap-2">
      {stale}
      {children}
    </div>
  );
}
