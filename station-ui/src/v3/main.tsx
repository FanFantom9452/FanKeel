// station-ui/src/v3/main.tsx — v3 的入口（design §3）：<V3App /> 掛到 /v3 的 #root。路由選頁，頁由各頁組在自己的 index.ts 註冊（pages.ts）；
// PM 外框的 tab 註冊成 pm-<tab>，包在 <PmShell> 裡，其他頁包在舊的 <Shell> 裡。eager glob 在 build 時變成靜態 import，檔案還不在就不載。
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import { pageOf } from './pages';
import { pmOf, useV3Route } from './route';
import type { V3Page } from './route';
import { Shell } from './Shell';
import { PM_NAME, PmShell } from './pm/Shell';

// pm/Tasks.tsx 自己登記任務 tab（pm-tasks）；pm-tabs/index.ts 是 F 組的其他 tab（pm-projects、pm-reqs、pm-commits、pm-evidence、pm-spend），還不在就不載。
import.meta.glob(['./home/index.ts', './task/index.ts', './review/index.ts', './pm/Tasks.tsx', './pm-tabs/index.ts'], { eager: true });

const NAME: Record<V3Page, string> = { home: '首頁', task: '任務', list: '任務清單', gate: '關卡', review: '回顧', spend: '回顧・花費' };

// PM 外框的 main 是 flex 列，不加 self-start 這行會被拉成整欄高；舊外框照舊。
const Pending = ({ name, pin }: { name: string; pin?: true }) => (
  <p data-block="page-pending" className={(pin ? 'self-start ' : '') + 'm-4 rounded-md border border-dashed px-4 py-2 text-sm text-muted-foreground'}>「{name}」還沒做好。</p>
);

// design §3 R11、R18：#/、#/task/<id>、#/gate/<id> 開 PM 外框，前提是那個 tab 有人登記（pm-<tab>）；#/pm/… 一律開外框，沒登記的 tab 說還沒做好。
// 沒登記時其他網址照舊畫舊外框（shell.test.tsx 清掉所有頁之後還對 #/、#/gate/<id> 斷言）。
export function V3App() {
  const route = useV3Route();
  const pm = pmOf(route);
  const Tab = pm ? pageOf('pm-' + pm.tab) : null;
  if (pm && (Tab || route.pm)) {
    return <PmShell tab={pm.tab}>{Tab ? <Tab id={pm.id} query={route.query} /> : <Pending name={PM_NAME[pm.tab]} pin />}</PmShell>;
  }
  const Page = pageOf(route.page);
  return <Shell>{Page ? <Page id={route.id} query={route.query} /> : <Pending name={NAME[route.page]} />}</Shell>;
}

const root = document.getElementById('root');
if (root) {
  // 與 v2 同一把外觀設定（App.tsx 的 fk-v2-theme）。
  document.documentElement.classList.toggle('dark', localStorage.getItem('fk-v2-theme') !== 'light');
  createRoot(root).render(<StrictMode><V3App /></StrictMode>);
}
