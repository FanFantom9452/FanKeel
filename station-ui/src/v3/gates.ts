// station-ui/src/v3/gates.ts — 哪些 waiting 關卡真的有題可答。
import type { GateSummary } from './types';
/** 伺服器的 waiting 只看 gateAt；沒有題目也沒有選項的（只問答、停掉的 session 留下的 gateAt）關卡頁會說「不在關卡」，所以首頁與鈴鐺都不算它。 */
export const askable = (gates: GateSummary[]): GateSummary[] => gates.filter((g) => g.question.trim() !== "" || g.options.length > 0);
