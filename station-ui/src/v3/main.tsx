// station-ui/src/v3/main.tsx — v3 的入口（design §3）：<V3App /> 掛到 /v3 的 #root。路由選頁，頁由各頁組在自己的 index.ts 註冊（pages.ts），
// 一律包在 <Shell> 裡；eager glob 在 build 時變成靜態 import，檔案還不在就不載（F、G、H 未落地時畫「還沒做好」）。
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { pageOf } from './pages';
import { useV3Route } from './route';
import type { V3Page } from './route';
import { Shell } from './Shell';

import.meta.glob(['./home/index.ts', './task/index.ts', './review/index.ts'], { eager: true });

const NAME: Record<V3Page, string> = { home: '首頁', task: '任務', list: '任務清單', gate: '關卡', review: '回顧', spend: '回顧・花費' };

export function V3App() {
  const route = useV3Route();
  const Page = pageOf(route.page);
  return (
    <Shell>
      {Page ? (
        <Page id={route.id} query={route.query} />
      ) : (
        <p data-block="page-pending" className="m-4 rounded-md border border-dashed px-4 py-2 text-sm text-muted-foreground">「{NAME[route.page]}」還沒做好。</p>
      )}
    </Shell>
  );
}

const root = document.getElementById('root');
if (root) {
  // 與 v2 同一把外觀設定（App.tsx 的 fk-v2-theme）。
  document.documentElement.classList.toggle('dark', localStorage.getItem('fk-v2-theme') !== 'light');
  createRoot(root).render(<StrictMode><V3App /></StrictMode>);
}
