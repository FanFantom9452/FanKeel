// station-ui/src/v3/task/ChangeMap.tsx — 任務卡 B 改動地圖（.fankeel/build/2026-11-28-task-card/mockup.html 的 change-map、block-panel）：
// 每塊一顆按鈕，標 ＋～－、證據、檔數與 +/− 行；點一塊右側出現為什麼改、怎麼證明、還沒驗、檔案。地圖與面板各在自己的框裡捲。
// Block 是 plan index 共用介面 `blocks`（lib/taskcard.js blocksOf 產生）；untested 和 lib/taskcard.js evidenceOf 同一條測試檔名規則。
// v3 Card 型別（../types.ts）沒有 blocks，blocksOf 這裡讀，不改它。
import { useState } from 'react';
import type { Card } from '../types';
export type Block = { name: string; kind: '+' | '~' | '-'; files: string[]; add: number; del: number; evidence: 'verified' | 'partial' | 'none'; why: string };
/** /station/v3/s/<id>/card 帶了 blocks 就是它，沒帶是空陣列：任務頁不畫地圖。 */
export function blocksOf(card: Card): Block[] {
  const b = (card as Card & { blocks?: unknown }).blocks;
  return Array.isArray(b) ? (b as Block[]) : [];
}
const CODE = /\.(?:[cm]?js|tsx?|jsx)$/;
const isTest = (f: string) => /(^|\/)tests?\//.test(f) || /\.test\.[cm]?[jt]sx?$/.test(f);
const baseOf = (f: string) => f.slice(f.lastIndexOf('/') + 1);
const stemOf = (f: string) => baseOf(f).replace(/\.[^.]+$/, '');
/** 這塊裡沒有對應測試的程式檔：這次改到的測試檔名以 `<stem>.` 或 `<stem>-` 開頭才算。 */
export function untested(block: Block, all: Block[]): string[] {
  const tests = all.flatMap((b) => b.files).filter(isTest);
  return block.files
    .filter((f) => CODE.test(f) && !isTest(f))
    .filter((f) => !tests.some((t) => baseOf(t).startsWith(stemOf(f) + '.') || baseOf(t).startsWith(stemOf(f) + '-')));
}
const GLYPH = { '+': '＋', '~': '～', '-': '－' } as const;
const KIND_TEXT = { '+': '新增', '~': '修改', '-': '刪除' } as const;
const EVIDENCE = { verified: '已驗', partial: '部分', none: '沒驗' } as const;
const MARK = { verified: '✓', partial: '◐', none: '○' } as const;
const PROOF = {
  verified: '這塊的程式檔都有這次改到的測試，suite 過了。',
  partial: '只有一部分程式檔有這次改到的測試。',
  none: '沒有這次改到的測試，或 suite 沒過、沒紀錄。',
} as const;
export function ChangeMap({ blocks }: { blocks: Block[] }) {
  const [at, setAt] = useState<number | null>(null);
  const files = blocks.reduce((n, b) => n + b.files.length, 0);
  const max = Math.max(1, ...blocks.map((b) => b.add + b.del));
  const b = at === null ? null : blocks[at] ?? null;
  const gaps = b ? untested(b, blocks) : [];
  return (
    <div className="tc-body" data-block="card-body">
      <section className="tc-map" data-block="change-map" aria-labelledby="tc-map-t">
        <div className="tc-map-h">
          <h2 id="tc-map-t">改了哪些塊</h2>
          <span>{blocks.length} 塊 · {files} 檔</span>
          <ul className="tc-legend" aria-label="圖例">
            <li>＋ 新增</li><li>～ 修改</li><li>－ 刪除</li><li>✓ 已驗 · ◐ 部分 · ○ 沒驗</li>
          </ul>
        </div>
        <div className="tc-board" data-block="map-board">
          {blocks.map((x, i) => (
            <button key={x.name} type="button" className="tc-node" data-action="pick-block" data-kind={x.kind} data-ev={x.evidence}
              aria-pressed={i === at} title={x.name} onClick={() => setAt(i === at ? null : i)}>
              <span className="tc-node-t">
                <span className="tc-g" aria-hidden="true">{GLYPH[x.kind]}</span>
                <span className="tc-name" dir="auto">{x.name}</span>
                <span className="tc-ev" aria-hidden="true">{MARK[x.evidence]}</span>
                <span className="sr-only">{KIND_TEXT[x.kind]}，{EVIDENCE[x.evidence]}</span>
              </span>
              <span className="tc-node-m"><span>{x.files.length} 檔</span><span>+{x.add}</span><span>−{x.del}</span></span>
              <span className="tc-bar" aria-hidden="true">
                <i style={{ inlineSize: (x.add / max) * 100 + '%' }} />
                <i style={{ inlineSize: (x.del / max) * 100 + '%' }} />
              </span>
            </button>
          ))}
        </div>
      </section>
      <aside className="tc-side" data-block="block-panel" data-state={b ? undefined : 'empty'} aria-label="選中的塊" aria-live="polite">
        {b ? (
          <>
            <h2 className="tc-p-h" title={b.name}>
              <span aria-hidden="true">{GLYPH[b.kind]}</span><span dir="auto">{b.name}</span>
              <span className="tc-p-of">{b.files.length} 檔 · +{b.add} −{b.del}</span>
            </h2>
            <section className="tc-sec"><h3>為什麼改</h3><p dir="auto">{b.why || '沒有寫'}</p></section>
            <section className="tc-sec" data-ev={b.evidence}><h3>怎麼證明</h3><p><b>{EVIDENCE[b.evidence]}</b> {PROOF[b.evidence]}</p></section>
            <section className="tc-sec">
              <h3>還沒驗</h3>
              {gaps.length
                ? <ul className="tc-list">{gaps.map((f) => <li key={f} className="mono" dir="ltr" title={f}>{f}</li>)}</ul>
                : <p>{b.evidence === 'verified' ? '沒有' : PROOF.none}</p>}
            </section>
            <section className="tc-sec">
              <h3>檔案</h3>
              <ul className="tc-files">
                {b.files.map((f) => {
                  const k = f.lastIndexOf('/') + 1;
                  return <li key={f} className="tc-file mono" dir="ltr" title={f}><span className="tc-dir">{f.slice(0, k)}</span><span className="tc-base">{f.slice(k)}</span></li>;
                })}
              </ul>
            </section>
          </>
        ) : <p className="tp-empty">點地圖上一塊，看為什麼改、怎麼證明、還沒驗與檔案。</p>}
      </aside>
    </div>
  );
}
