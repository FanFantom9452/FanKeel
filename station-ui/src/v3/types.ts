// station-ui/src/v3/types.ts — v3 端點回的形狀，照 2026-11-27-station-v3-index.md 的 ## 共用介面，一字不改。
export type Kind = 'input' | 'output' | 'cacheRead' | 'cacheWrite5m' | 'cacheWrite1h';
export type By = 'task' | 'kind' | 'model' | 'session' | 'stage' | 'agent';
export type Counts = { all: number; live: number; stale: number; down: number };

export type Row = {
  id: string;
  sid8: string;
  root: string;
  project: string;
  task: string;
  state: 'live' | 'stale' | 'down';
  stage: string | null;
  route: string[];
  usd: number | null;
  waitedMs: number | null;
  endedAt: number | null;
  updatedAt: number;
  flags: { stuck: boolean; clash: boolean; gate: boolean; ask: boolean };
  lastAnswer: string | null;
};

export type GateSummary = {
  id: string;
  sid8: string;
  root: string;
  task: string;
  stage: string;
  next: string | null;
  header: string;
  question: string;
  options: { label: string; description: string; recommended: boolean }[];
  plain: { done: string; result: string; decide: string; risk: string } | null;
  askedAt: number;
  basis: { label: string; path: string }[];
  lastAnswer: { text: string; at: number } | null;
};

export type NowPayload = {
  at: number;
  waiting: GateSummary[];
  running: Row[];
  recent: Row[];
  counts: Counts;
  quota: {
    key: string;
    name: string;
    w5: { pct: number | null; resetAt: number | null; lastReadAt: number | null };
    w7: { pct: number | null; resetAt: number | null; runOutAt: number | null };
  }[];
  spend: { today: number; week: number; total30: number; days: { day: string; usd: number; kinds: Record<Kind, number>; models: Record<string, number> }[] };
  landedToday: { n: number; usdPer: number | null };
  stopped: { n: number; oldestId: string | null; oldestMs: number | null };
};

export type SessionsPage = { rows: Row[]; next: string | null; total: number; counts: Counts };

export type SpendPayload = {
  days: 7 | 30 | 90;
  by: By;
  account: string | null;
  total: number;
  avgPerDay: number;
  rows: {
    key: string;
    label: string;
    usd: number;
    pct: number;
    main: number;
    agent: number;
    spark: number[];
    prices: { input: number; output: number; cacheRead: number; cacheWrite5m: number; cacheWrite1h: number } | null;
  }[];
  other: { n: number; usd: number };
  selected: string | null;
  detail: {
    label: string;
    daily: { day: string; usd: number }[];
    kinds: Record<Kind, number>;
    models: Record<string, number>;
    agents: Record<string, number>;
    heat: { stages: string[]; days: string[]; cells: number[][] };
  };
};

// B 的 station-ui/src/v3/task/ChangeMap.tsx 的 Block 尚未落地：先照 index 介面表內嵌同形狀，落地後換成 import type。
type Block = { name: string; kind: '+' | '~' | '-'; files: string[]; add: number; del: number; evidence: 'verified' | 'partial' | 'none'; why: string };

export type Card = {
  row: Row;
  stages: { name: string; state: 'done' | 'now' | 'todo'; ms: number | null; usd: number | null; files: number; outputs: string[]; decision: string | null }[];
  gate: GateSummary | null;
  notes: string[];
  counts: { files: number; diffLines: number; chat: number; dispatch: number };
  // 第六輪 L 組：lib/station-v3-card.js cardOf 接上 lib/taskcard.js blocksFor；沒有任務 commit 時是空陣列。
  blocks?: Block[];
};

export type TabPayload =
  | { tab: 'files'; items: { path: string; adds: number; dels: number }[] }
  | { tab: 'diff'; text: string; truncated: boolean }
  | { tab: 'chat'; items: { who: 'user' | 'assistant'; at: number; text: string }[]; truncated: boolean }
  | { tab: 'dispatch'; items: { agent: string; model: string | null; at: number; usd: number | null; desc: string }[] }
  | { tab: 'spend'; spend: SpendPayload };
