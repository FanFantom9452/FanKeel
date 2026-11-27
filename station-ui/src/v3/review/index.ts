// station-ui/src/v3/review/index.ts — 回顧這組頁的入口：main.tsx 的 import.meta.glob 載入時登記 #/review（總覽）與 #/review/spend（花費）。
import { registerPage } from '../pages';
import { ReviewOverview } from './Overview';
import { ReviewSpend } from './Spend';

registerPage('review', ReviewOverview);
registerPage('spend', ReviewSpend);
