// station-ui/src/v3/gates.ts — 哪些 waiting 關卡真的有題可答。
import type { GateSummary } from './types';
/** 有題目或選項：station 拿到了題目。沒有的是只在終端問的（只問答 ask，或關卡沒交給 station），POST /answer 沒有 pending 可對，會回 409。 */
export const isAskable = (g: GateSummary): boolean => g.question.trim() !== '' || g.options.length > 0;
/** 關卡頁與任務頁替這種關卡說的兩句：題目的位置放第一句，回答框的位置放第二句。 */
export const TERMINAL_Q = '這一關在終端問的，station 沒拿到題目';
export const TERMINAL_HELP = '題目和選項只在終端上，這裡不能送出：到這個 session 的終端回答。';
/** 伺服器的 waiting 只看 gateAt；只在終端問的關卡這裡答不了，所以首頁與鈴鐺都不算它，關卡頁與任務頁改說「到終端回答」。 */
export const askable = (gates: GateSummary[]): GateSummary[] => gates.filter(isAskable);
