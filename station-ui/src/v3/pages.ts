// station-ui/src/v3/pages.ts — v3 的頁註冊：各頁組（home、task、review）在自己的 index.ts 頂層 registerPage，main.tsx 照路由的 page 取。
import type { JSX } from 'react';

export type PageView = (props: { id: string | null; query: URLSearchParams }) => JSX.Element;

const pages = new Map<string, PageView>();

export function registerPage(page: string, component: PageView): void {
  pages.set(page, component);
}

export function pageOf(page: string): PageView | null {
  return pages.get(page) ?? null;
}

// 測試用：清掉已註冊的頁。
export function clearPages(): void {
  pages.clear();
}
