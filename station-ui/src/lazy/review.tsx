// station-ui/src/lazy/review.tsx — review.js 延後 bundle 的入口（index 共用介面「延後載入的 bundle」「loadLazy」兩列）。
// 只有這裡 import Review，連帶 Explore、SpendTab 與回顧的圖都只進 review.js，不進 app.js。
import { Review } from '@/components/Review';

((window as unknown as { __fkLazy?: Record<string, unknown> }).__fkLazy ??= {}).review = { Review };
