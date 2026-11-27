// station-ui/src/v3/review/SubNav.tsx — 回顧的子分頁列（mockup-F5、F4 的 rv-subnav）：總覽、花費在 v3；週報、文件健康、探索連到今天的頁（spec §6）。
import type { ReactNode } from 'react';
import '@/components/Review.css';

const TABS: [string, string, string][] = [['overview', '總覽', '#/review'], ['spend', '花費', '#/review/spend'], ['weekly', '週報', '/#/review/weekly'], ['health', '文件健康', '/#/review/health'], ['explore', '探索', '/#/review/explore']];

export function SubNav({ at, children }: { at: 'overview' | 'spend'; children?: ReactNode }) {
  return (
    <div className="rv-sub" data-block="rv-subnav">
      <nav className="rv-tabs" aria-label="回顧的子分頁">
        {TABS.map(([k, label, href]) => <a key={k} className="rv-tab" data-action="sub-tab" href={href} aria-current={k === at ? 'page' : undefined}><span>{label}</span></a>)}
      </nav>
      <span className="rv-sp" />
      {children}
    </div>
  );
}
