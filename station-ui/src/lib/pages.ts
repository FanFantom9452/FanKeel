// station-ui/src/lib/pages.ts — 頁元件註冊表：Now.tsx、Work.tsx、Files.tsx 在模組頂層 registerPage，App.tsx 用 pageOf 找；回顧由 App 自己註冊（review.js 的外殼）。
// 沒註冊的頁由 App 畫「尚未完成」條，底下照舊畫 route.legacy 的舊頁。render 當元件畫（<Render {...props} />），所以裡面可以用 hook。
import type { ReactNode } from 'react';
import type { PageKey, PageProps } from '@/lib/route';

export type PageRender = (p: PageProps) => ReactNode;
const PAGES = new Map<PageKey, PageRender>();

export function registerPage(key: PageKey, render: PageRender): void {
  PAGES.set(key, render);
}

export function pageOf(key: PageKey): PageRender | null {
  return PAGES.get(key) ?? null;
}
