// 自動排版：只擺未擺放的節點。結果固定（同輸入同輸出）、絕不移動已擺放的節點、不與任何節點重疊。
// 純函式：不 import React、不碰 DOM。
import { recsIn, fileOrder } from '../core/format.js';
import { approxMeasure, nodeSize, isPlaced, FORK_T } from './measure.js';
import { EDGE_LABEL_SIZE, labelPillSize } from './shapes.js';

const RIGHT_GAP = 80; // 已擺放內容右緣到第一欄（TB 是下緣到第一列）
const COL_GAP = 60;
const ROW_GAP = 24;
const PAD = 16; // frame 內距
const HEAD = 24; // frame 標題列；子節點從內距下方再空一列開始
const GAP = 24; // frame 內的間距
const EDGE_PAD = 12; // 走道裡連線標籤底框的左右各留這麼多
const LOOSE_ROWS = 6; // LR：和其他未擺放頂層節點都沒有連線的，每欄最多幾個
const TB_ROW = 4; // TB：同一層、或沒有連線的節點，每排最多幾個；多的依序折成下一個子排
const SWEEPS = 4; // 重心排序來回掃幾輪
const LANE_HEAD = 32; // 泳道標題列（LR 在帶的左邊、TB 在上面）的寬
const LANE_PAD = 16; // 泳道帶的內距
const FORK_OVER = 8; // 分岔條超出分支外緣的長度

export function layout(doc, viewId, measure = approxMeasure) {
  return arrangeView(doc, viewId, measure).boxes;
}

// 同 layout，另回傳泳道帶：{ name, x, y, w, h, axis, head }，axis 是標題貼著的座標軸（LR 'x'、TB 'y'）
export function arrangeView(doc, viewId, measure = approxMeasure) {
  const nodes = recsIn(doc, viewId, 'node');
  const byId = new Map(nodes.map((r) => [r.id, r]));
  const size = new Map(nodes.map((r) => [r.id, nodeSize(r, measure)]));
  const parent = parentMap(nodes, byId);
  const kids = new Map();
  for (const r of nodes) {
    const p = parent.get(r.id);
    if (p === undefined) continue;
    if (!kids.has(p)) kids.set(p, []);
    kids.get(p).push(r.id); // nodes 依檔案順序，kids 也是
  }

  const rel = new Map(); // id → 相對父框的左上角（頂層則為絕對座標）
  const foot = new Map(); // id → 自身加上所有子孫、相對自身左上角的外框 {x1,y1,x2,y2}

  const arrange = (id) => {
    const s = size.get(id);
    const children = kids.get(id) ?? [];
    for (const c of children) arrange(c);
    const taken = [];
    for (const c of children) {
      const r = byId.get(c);
      if (!isPlaced(r)) continue;
      rel.set(c, { x: r.x, y: r.y });
      taken.push(shift(foot.get(c), r.x, r.y));
    }
    const loose = children.filter((c) => !isPlaced(byId.get(c)));
    let right = 0; // 未擺放的子節點的右下緣：框的外框長到包住它們，已擺放的子節點伸出框外不算
    let bottom = 0;
    const put = (c, cx, cy) => {
      const f = foot.get(c);
      rel.set(c, { x: cx - f.x1, y: cy - f.y1 });
      taken.push({ x1: cx, y1: cy, x2: cx + f.x2 - f.x1, y2: cy + f.y2 - f.y1 });
      right = Math.max(right, cx + f.x2 - f.x1);
      bottom = Math.max(bottom, cy + f.y2 - f.y1);
    };
    if (taken.length > 0 && loose.length > 0) {
      // 框裡已有擺放的子節點：未擺放的另起一欄放在它們右邊 2 × GAP，整欄由上往下堆，不去擠已擺放的縫隙；
      // 下一個會超出（框高 − 內距，或已擺放的下緣）且這欄已有節點就換欄
      const limit = Math.max(s.h - PAD, ...taken.map((t) => t.y2));
      let cx = Math.max(...taken.map((t) => t.x2)) + 2 * GAP;
      let cy = PAD + HEAD;
      let colW = 0;
      for (const c of loose) {
        const f = foot.get(c);
        const w = f.x2 - f.x1;
        const h = f.y2 - f.y1;
        if (cy > PAD + HEAD && cy + h > limit) {
          cx += colW + GAP;
          cy = PAD + HEAD;
          colW = 0;
        }
        put(c, cx, cy);
        cy += h + GAP;
        colW = Math.max(colW, w);
      }
    } else {
      const maxX = s.w - PAD;
      let cx = PAD;
      let cy = PAD + HEAD;
      let rowH = 0;
      for (const c of loose) {
        const f = foot.get(c);
        const w = f.x2 - f.x1;
        const h = f.y2 - f.y1;
        if (cx > PAD && cx + w > maxX) {
          cx = PAD;
          cy += rowH + GAP;
          rowH = 0;
        }
        put(c, cx, cy);
        rowH = Math.max(rowH, h);
        cx += w + GAP;
      }
    }
    if (loose.length > 0) size.set(id, { ...s, w: Math.max(s.w, right + PAD), h: Math.max(s.h, bottom + PAD) });
    const g = size.get(id);
    foot.set(id, taken.reduce(union, { x1: 0, y1: 0, x2: g.w, y2: g.h }));
  };

  const tops = nodes.filter((r) => !parent.has(r.id));
  for (const r of tops) arrange(r.id);

  // 方向取自 view 的 dir：LR（預設）一層一欄、由左往右；TB 一層一列、由上往下，就是把 LR 的 x、y 對調
  const tb = doc.recs[viewId]?.dir === 'TB';
  let startX = 0;
  let startY = 0;
  const placedTops = tops.filter((r) => isPlaced(r));
  if (placedTops.length > 0) {
    startX = tb ? Infinity : -Infinity;
    startY = tb ? -Infinity : Infinity;
    for (const r of placedTops) {
      const f = foot.get(r.id);
      rel.set(r.id, { x: r.x, y: r.y });
      if (tb) {
        startX = Math.min(startX, r.x + f.x1);
        startY = Math.max(startY, r.y + f.y2 + RIGHT_GAP);
      } else {
        startX = Math.max(startX, r.x + f.x2 + RIGHT_GAP);
        startY = Math.min(startY, r.y + f.y1);
      }
    }
  }

  const free = tops.filter((r) => !isPlaced(r)).map((r) => r.id);
  const topOf = (id) => {
    let cur = id;
    while (parent.has(cur)) cur = parent.get(cur);
    return cur;
  };
  const edges = recsIn(doc, viewId, 'edge');
  const byFile = fileOrder(doc);
  const cmp = (a, b) => byFile(byId.get(a) ?? { id: a }, byId.get(b) ?? { id: b });
  const isFork = (id) => byId.get(id)?.shape === 'fork';
  const cols = columns(free, edges, topOf, cmp, isFork, tb);
  const gaps = channelGaps(cols, edges, topOf, measure, tb);
  // 泳道：頂層未擺放、不是分岔條、lane 是字串的節點；名字依檔案裡第一次出現的順序，沒有泳道的接在最後一帶
  const laneOf = (id) => (!isFork(id) && typeof byId.get(id).lane === 'string' ? byId.get(id).lane : null);
  const names = [...new Set(free.map(laneOf).filter((l) => l !== null))];
  const ext = (id) => (tb ? foot.get(id).x2 - foot.get(id).x1 : foot.get(id).y2 - foot.get(id).y1); // 在欄裡佔的長（TB 是在列裡佔的寬）
  const thick = (id) => (tb ? foot.get(id).y2 - foot.get(id).y1 : foot.get(id).x2 - foot.get(id).x1);
  const stack = (ids) => ids.reduce((sum, id) => sum + ext(id) + ROW_GAP, -ROW_GAP);
  const bands = new Map(); // 泳道名（null 是沒有泳道的）→ { start, size }：在欄裡的起點與內容長
  if (names.length > 0) {
    let at = 0;
    for (const name of [...names, null]) {
      const size = Math.max(0, ...cols.map((col) => stack(col.filter((id) => !isFork(id) && laneOf(id) === name))));
      if (name === null && size === 0) continue;
      bands.set(name, { start: at, size });
      at += size + 2 * LANE_PAD;
    }
  }
  const base = tb ? startX : startY; // 欄裡（TB 是列裡）的起點
  let x = startX + (!tb && bands.size ? LANE_HEAD : 0);
  let y = startY + (tb && bands.size ? LANE_HEAD : 0);
  // TB：每一列依最寬的一列的中線置中，單節點的列中心 x 一致，列間的直線不折
  const rowWidth = (col) => col.reduce((sum, id) => sum + foot.get(id).x2 - foot.get(id).x1 + ROW_GAP, -ROW_GAP);
  const widest = tb ? Math.max(0, ...cols.map(rowWidth)) : 0;
  const place = (id, along, flow) => {
    const f = foot.get(id);
    rel.set(id, tb ? { x: along - f.x1, y: flow - f.y1 } : { x: flow - f.x1, y: along - f.y1 });
  };
  const colAt = []; // 每一欄（TB 是每一列）在前進方向上的起點與粗細
  cols.forEach((col, k) => {
    const flow = tb ? y : x;
    const across = Math.max(0, ...col.map(thick));
    colAt[k] = { flow, across };
    if (bands.size > 0) {
      // 每條泳道在這一欄的節點，在自己的帶裡置中往下（TB 往右）堆
      for (const [name, band] of bands) {
        const ids = col.filter((id) => !isFork(id) && laneOf(id) === name);
        let along = base + band.start + LANE_PAD + (band.size - stack(ids)) / 2;
        for (const id of ids) {
          place(id, along, flow);
          along += ext(id) + ROW_GAP;
        }
      }
      for (const id of col.filter(isFork)) place(id, base, flow);
    } else {
      let along = tb ? startX + (widest - rowWidth(col)) / 2 : startY;
      for (const id of col) {
        place(id, along, flow);
        along += ext(id) + ROW_GAP;
      }
    }
    if (tb) y += across + gaps[k];
    else x += across + gaps[k];
  });

  // 分岔條：橫跨它那一組分支（後繼與前驅取多的一邊），放在自己那一欄的正中，粗 FORK_T
  const colOf = new Map();
  cols.forEach((col, k) => col.forEach((id) => colOf.set(id, k)));
  for (const id of free) {
    if (!isFork(id)) continue;
    const outs = edges.filter((e) => topOf(e.from) === id && topOf(e.to) !== id).map((e) => topOf(e.to));
    const ins = edges.filter((e) => topOf(e.to) === id && topOf(e.from) !== id).map((e) => topOf(e.from));
    const group = (outs.length >= ins.length ? outs : ins).filter((g) => rel.has(g));
    if (group.length === 0) continue;
    const lo = Math.min(...group.map((g) => (tb ? rel.get(g).x + foot.get(g).x1 : rel.get(g).y + foot.get(g).y1)));
    const hi = Math.max(...group.map((g) => (tb ? rel.get(g).x + foot.get(g).x2 : rel.get(g).y + foot.get(g).y2)));
    const c = colAt[colOf.get(id)];
    const mid = c.flow + c.across / 2;
    const span = hi - lo + 2 * FORK_OVER;
    size.set(id, tb ? { w: span, h: FORK_T } : { w: FORK_T, h: span });
    rel.set(id, tb ? { x: lo - FORK_OVER, y: mid - FORK_T / 2 } : { x: mid - FORK_T / 2, y: lo - FORK_OVER });
  }

  // 泳道帶：橫跨全部欄，前端留標題列；沒有泳道的那一帶不畫
  const lanes = [];
  if (bands.size > 0 && cols.length > 0) {
    const flow0 = (tb ? startY : startX) - LANE_PAD;
    const last = colAt[cols.length - 1];
    const flow1 = last.flow + last.across + LANE_PAD;
    for (const [name, band] of bands) {
      if (name === null) continue;
      const a0 = base + band.start;
      const a = band.size + 2 * LANE_PAD;
      lanes.push(tb ? { name, x: a0, y: flow0, w: a, h: flow1 - flow0, axis: 'y', head: LANE_HEAD }
        : { name, x: flow0, y: a0, w: flow1 - flow0, h: a, axis: 'x', head: LANE_HEAD });
    }
  }

  const abs = new Map();
  const absOf = (id) => {
    const known = abs.get(id);
    if (known) return known;
    const r = rel.get(id);
    const p = parent.get(id);
    let a = r;
    if (p !== undefined) {
      const pa = absOf(p);
      a = { x: pa.x + r.x, y: pa.y + r.y };
    }
    abs.set(id, a);
    return a;
  };
  const out = new Map();
  for (const r of nodes) {
    const a = absOf(r.id);
    const s = size.get(r.id);
    out.set(r.id, { x: a.x, y: a.y, w: s.w, h: s.h });
  }
  // routeAll（route.js）讀它：TB 往下的線走上下邊。不可列舉，Map 的內容與相等比較都不受影響
  Object.defineProperty(out, 'dir', { value: tb ? 'TB' : 'LR' });
  return { boxes: out, lanes };
}

// 有效的父框：同一 view、shape 是 frame、不是自己；成環的節點一律當成頂層
function parentMap(nodes, byId) {
  const raw = new Map();
  for (const r of nodes) {
    const p = r.frame;
    if (typeof p === 'string' && p !== r.id && byId.get(p)?.shape === 'frame') raw.set(r.id, p);
  }
  const parent = new Map(raw);
  for (const r of nodes) {
    const seen = [];
    let cur = r.id;
    while (raw.has(cur) && !seen.includes(cur)) {
      seen.push(cur);
      cur = raw.get(cur);
    }
    if (raw.has(cur) && seen.includes(cur)) {
      let c = cur;
      do {
        parent.delete(c);
        c = raw.get(c);
      } while (c !== cur);
    }
  }
  return parent;
}

// 頂層未擺放節點分欄。彼此有連線的：DFS 拿掉回邊 → 最長路徑分層 → 依前驅重心排一次，再來回各掃 SWEEPS 輪
// （由右到左依後繼、由左到右依前驅；這一側沒有鄰居的以目前位置當重心，同分保持目前順序，起始順序是檔案順序）。
// TB 時一層超過 TB_ROW 個就依序折成每排 TB_ROW 個的子排，子排屬於同一層，下一層接在最後一個子排之後。
// 和其他未擺放頂層節點都沒有連線的：依檔案順序接在後面，LR 每欄最多 LOOSE_ROWS 個、TB 每排最多 TB_ROW 個
function columns(ids, edges, topOf, cmp, isFork, tb = false) {
  const set = new Set(ids);
  const succ = new Map(ids.map((id) => [id, []]));
  const linked = new Set();
  for (const e of edges) {
    const a = topOf(e.from);
    const b = topOf(e.to);
    if (a === b || !set.has(a) || !set.has(b)) continue;
    linked.add(a);
    linked.add(b);
    if (!succ.get(a).includes(b)) succ.get(a).push(b);
  }
  for (const list of succ.values()) list.sort(cmp);

  const ranked = ids.filter((id) => linked.has(id));
  const preds = new Map(ranked.map((id) => [id, []]));
  const next = new Map(ranked.map((id) => [id, []])); // 拿掉回邊之後的後繼
  const state = new Map(); // 1 = 在堆疊上，2 = 完成
  const visit = (u) => {
    state.set(u, 1);
    for (const v of succ.get(u)) {
      if (state.get(v) === 1) continue; // 回邊
      preds.get(v).push(u);
      next.get(u).push(v);
      if (!state.has(v)) visit(v);
    }
    state.set(u, 2);
  };
  for (const id of ranked) if (!state.has(id)) visit(id);

  const floor = new Map(); // 分岔對齊後，一個節點最淺能在第幾層
  const layer = new Map();
  const layerOf = (id) => {
    if (layer.has(id)) return layer.get(id);
    let l = floor.get(id) ?? 0;
    for (const p of preds.get(id)) l = Math.max(l, layerOf(p) + 1);
    layer.set(id, l);
    return l;
  };
  // 分岔的後繼、匯合的前驅排在同一層：都推到其中最深的一層再重算；層只往深處走，所以會停
  const forks = ranked.filter(isFork);
  for (let pass = 0; pass <= ranked.length; pass++) {
    let moved = false;
    for (const f of forks) {
      for (const group of [next.get(f), preds.get(f)]) {
        if (group.length < 2) continue;
        const deepest = Math.max(...group.map(layerOf));
        for (const id of group) {
          if (layerOf(id) < deepest) {
            floor.set(id, deepest);
            moved = true;
          }
        }
      }
    }
    if (!moved) break;
    layer.clear();
  }
  const cols = [];
  for (const id of ranked) {
    const l = layerOf(id);
    if (!cols[l]) cols[l] = [];
    cols[l].push(id);
  }
  for (let k = 0; k < cols.length; k++) if (!cols[k]) cols[k] = []; // 對齊後可能空出一層

  const pos = new Map();
  for (const col of cols) col.forEach((id, n) => pos.set(id, n));
  const order = (col, nbrs) => {
    const bary = new Map(col.map((id) => {
      const ns = nbrs.get(id);
      return [id, ns.length ? ns.reduce((sum, p) => sum + pos.get(p), 0) / ns.length : pos.get(id)];
    }));
    col.sort((a, b) => bary.get(a) - bary.get(b) || pos.get(a) - pos.get(b));
    col.forEach((id, n) => pos.set(id, n));
  };
  for (let k = 1; k < cols.length; k++) order(cols[k], preds);
  for (let s = 0; s < SWEEPS; s++) {
    for (let k = cols.length - 2; k >= 0; k--) order(cols[k], next);
    for (let k = 1; k < cols.length; k++) order(cols[k], preds);
  }

  const rows = tb ? cols.flatMap((col) => chunk(col, TB_ROW)) : cols;
  const loose = ids.filter((id) => !linked.has(id));
  const per = tb ? TB_ROW : LOOSE_ROWS;
  for (let k = 0; k < loose.length; k += per) rows.push(loose.slice(k, k + per));
  return rows;
}

// 依序切成每段最多 n 個；不超過 n 的（含空的一層）原樣當一段
function chunk(list, n) {
  if (list.length <= n) return [list];
  const out = [];
  for (let k = 0; k < list.length; k += n) out.push(list.slice(k, k + n));
  return out;
}

// 欄 k 與 k + 1 之間的走道寬（TB 是列與列之間的高）：COL_GAP，或跨過它的有標籤連線裡，最寬（TB 是最高）的
// 標籤底框加兩側各 EDGE_PAD。標籤的量法與 scene 相同（注入的 measure、字級 EDGE_LABEL_SIZE）；跨好幾欄的連線，每條走道都算
function channelGaps(cols, edges, topOf, measure, tb = false) {
  const colOf = new Map();
  cols.forEach((col, k) => col.forEach((id) => colOf.set(id, k)));
  const gaps = cols.map(() => COL_GAP);
  for (const e of edges) {
    if (typeof e.label !== 'string' || e.label === '') continue;
    const a = colOf.get(topOf(e.from));
    const b = colOf.get(topOf(e.to));
    if (a === undefined || b === undefined || a === b) continue;
    const pill = labelPillSize({ label: e.label, labelSize: measure(e.label, EDGE_LABEL_SIZE) });
    const need = (tb ? pill.h : pill.w) + 2 * EDGE_PAD;
    for (let k = Math.min(a, b); k < Math.max(a, b); k++) gaps[k] = Math.max(gaps[k], need);
  }
  return gaps;
}

function shift(f, dx, dy) {
  return { x1: f.x1 + dx, y1: f.y1 + dy, x2: f.x2 + dx, y2: f.y2 + dy };
}

function union(a, b) {
  return { x1: Math.min(a.x1, b.x1), y1: Math.min(a.y1, b.y1), x2: Math.max(a.x2, b.x2), y2: Math.max(a.y2, b.y2) };
}
