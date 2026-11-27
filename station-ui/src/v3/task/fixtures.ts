// station-ui/src/v3/task/fixtures.ts — G 組三個測試共用的真實長度資料（mockup.html?frame=task 的那一關與那張卡）；只給 *.test.tsx import。
// 時間用本機時區建，hourMin 印出的字在任何時區都一樣。
import type { Card, GateSummary } from '../types';
export const atFx = (h: number, m: number) => new Date(2026, 10, 27, h, m).getTime();
export const QUESTION_FX = '重畫的首頁加任務頁照這樣，接著畫回顧・花費和 Pane 嗎？';
export const LONG_FX = '不行 這邊有個盲點 你要先知道所有 SESSION 但是現在所有 SESSION 已經到了 950幾個 每次 LOADING 都要很久 你看看有沒有優化的方法';
const ID = '20e8a5f8-8952-46ed-9fc3-d05ac8782b31';
const TASK = 'Station 前端重新設計：先談使用定義、使用者場景、每個功能做什麼，分清 overview 與點進去看的 detail';
export const GATE_FX: GateSummary = {
  id: ID, sid8: '20e8a5f8', root: 'F:\\ymlab\\fankeel', task: TASK, stage: 'design', next: 'plan', header: 'Design -> Plan', question: QUESTION_FX,
  options: [
    { label: '照這樣，畫其餘 (Recommended)', description: '首頁三欄總覽與任務頁定案；回顧・花費（四類加三個檢視、30 天、模型單價、stage）和 Pane 各派一個 mockup agent（opus）同時畫，沿用這頁外殼。', recommended: true },
    { label: '先改這塊', description: '在 Other 寫要改哪裡，只重畫那一塊，其餘畫面等改完再畫。', recommended: false },
    { label: '暫停', description: '停在 design，next 設為「看完重畫的第一塊再決定」。', recommended: false },
  ],
  plain: { done: '首頁與任務頁重畫完', result: '1440×900 不捲', decide: '照這樣畫其餘嗎', risk: '320px 的等你欄會疊到在跑' },
  askedAt: atFx(10, 27),
  basis: [{ label: 'mockup 第二版', path: '.fankeel/build/2026-11-27-station-redesign/mockup-v2.html' }],
  lastAnswer: { text: LONG_FX, at: atFx(10, 20) },
};
export const CARD_FX: Card = {
  row: { id: ID, sid8: '20e8a5f8', root: 'F:\\ymlab\\fankeel', project: 'fankeel', task: TASK, state: 'live', stage: 'design',
    route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], usd: 38.72, waitedMs: 23 * 60e3, endedAt: null, updatedAt: atFx(11, 19),
    flags: { stuck: false, clash: false, gate: true, ask: false }, lastAnswer: LONG_FX },
  stages: [
    { name: 'survey', state: 'done', ms: 12 * 60e3, usd: 3.32, files: 2, outputs: ['.fankeel/build/task-20261127T011637/survey-2.md'], decision: 'Go to Design：四件放進同一份 design' },
    { name: 'design', state: 'now', ms: 104 * 60e3, usd: 35.08, files: 11, outputs: ['.fankeel/build/task-20261127T011637/design-2.md'], decision: LONG_FX },
    { name: 'plan', state: 'todo', ms: null, usd: null, files: 0, outputs: [], decision: null },
  ],
  gate: null, notes: ['圖圖=TODO：使用者要把相關 TODO 拉進來'], counts: { files: 13, diffLines: 2552, chat: 76, dispatch: 27 },
};
