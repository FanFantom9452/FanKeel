// station-ui/src/lib/mreport.test.ts — reportBlocks 拆真實的 gate 報告（scratch/real/samples.json 的 deck、g9、ask4 摘錄）。
import { describe, expect, it } from 'vitest';
import { foldable, itemsIn, pathOnly, reportBlocks, warnsOf, withoutPlain } from './mreport';
import type { Block } from './mreport';

type Section = Extract<Block, { kind: 'section' }>;
const secs = (bs: Block[]) => bs.filter((b): b is Section => b.kind === 'section');

// deck（2026-11-19 Trovara 簡報 gate）摘錄：## 分段、整行粗體子段、⚠、--- 之後一段話。
const DECK = [
  '以下是現在檔案裡每一頁的每一步，照 demo.js 的字幕原文列出：主線 13 頁、共 57 步，簡報時按一次 → 走一步。已知的問題標了 ⚠。',
  '## 區塊 1　主管看全局\n**p04 專案健康總覽（6 步）**\n1. 全部 27 台裝備，一台一列 ⚠ 頁首卻寫「每份合約一列」，兩句要統一\n2. 篩「逾期」：7 台',
  '⚠ 聊天室裡寫純水機「已核定 10 張、兩張草稿」，跟其他頁的已核定 4、草稿 3 對不上。',
  '## 區塊 2　作業員起點\n**p07 我的待辦（6 步）**\n1. 左邊待辦、右邊聊天室；紅點是其他聊天室的新訊息',
  '## 區塊 3　建 BOM\n**p09 BOM 編輯台（2 步）** ⚠ 只有兩步，偏少\n1. BOM 編輯台：一列一個零件，依裝備、分組、零件分層',
  '---',
  '流程上我還看到一個斷點：區塊 4 在 p14n 送出的是 A0042。',
].join('\n\n');
// g9（2026-11-13 Design→Plan gate）摘錄：表格、「**標題：** 內文」的段、plain 的兩行。
const G9 = [
  '做法是把剩下的項目分成 9 組，組和組之間不碰同一個檔案，所以可以同時做。',
  '| 組 | 內容 | 派誰做 |\n|---|---|---|\n| G1 作業員首頁 p07 | 筆記區接回、「審查意見」改成「我的備註」、草稿依裝備分組 | implementer, sonnet |\n| G2 主管總覽 p04 | 加裝備篩選；「卡在哪」備註和 @ 檔案先做預覽 | implementer, sonnet |\n| G3 BOM 浮窗 | 核定後真的回填料號並變綠；一層再一層挑料號先做預覽 | implementer, opus（要改後端） |\n| G4 BOM 表 | 基本資料補四欄、核對縮排；Excel 對欄先做預覽 | implementer, sonnet |\n| G5 料編單 | 廠家代號（CAGE）重複提示；欄位歷程、AI 常駐助手先做預覽 | implementer, sonnet |',
  '**怎樣算做完：** 每組新加或修改的測試要先紅後綠；`check_deck.py` 檢查 v3 要過：10 頁、禁字零命中。',
  '**還沒驗：** DEMO 資料裡有沒有可以回填的核定單、有沒有純水機草稿。',
  '做了什麼：逐項跟你確認了 17 個還沒做或只做一部分的項目，加上簡報骨架，寫成 9 組設計。\n結果：11 項 11/20 前實作，7 項先做前端預覽。',
].join('\n\n');
// ask4（2026-10-14 survey gate）摘錄：開頭一行整行粗體、縮排的子項、「**標題：** 內文」。
const ASK4 = [
  '**盤點清單：44 則 TODO 全部列在下面，跟 TODO 裡的 44 則對得上。**',
  '說明：「可以直接做」＝不用你拍板就能動手。',
  '**Needs a decision（30 則）**\n- 部分已做完，剩下的要你拍板：\n  - 料編單匯出剩四項（application-export-leftovers）\n  - Select 字被垂直裁掉（select-vertical-clip）\n- 內容已經過時，要改寫：',
  '**Watch（7 則）：全部保留。** 觸發事件都還沒發生。',
].join('\n\n');

describe('reportBlocks', () => {
  it('splits on ## and nests the bold headings under it, keeping what follows --- outside', () => {
    const bs = reportBlocks(DECK);
    expect(bs[0]).toEqual({ kind: 'para', text: DECK.split('\n')[0] });
    expect(secs(bs).map((s) => s.title)).toEqual(['區塊 1　主管看全局', '區塊 2　作業員起點', '區塊 3　建 BOM']);
    const p04 = secs(secs(bs)[0].body)[0];
    expect(p04.title).toBe('p04 專案健康總覽（6 步）');
    expect(p04.body[0]).toEqual({ kind: 'list', ordered: true, items: ['全部 27 台裝備，一台一列 ⚠ 頁首卻寫「每份合約一列」，兩句要統一', '篩「逾期」：7 台'] });
    expect(p04.body[1]).toEqual({ kind: 'warn', text: '⚠ 聊天室裡寫純水機「已核定 10 張、兩張草稿」，跟其他頁的已核定 4、草稿 3 對不上。' });
    expect(secs(secs(bs)[2].body)[0].title).toBe('p09 BOM 編輯台（2 步） ⚠ 只有兩步，偏少');
    expect(bs.at(-1)).toEqual({ kind: 'para', text: '流程上我還看到一個斷點：區塊 4 在 p14n 送出的是 A0042。' });
  });

  it('reads a table into its head and rows with every cell kept', () => {
    const t = reportBlocks(G9)[1];
    if (t.kind !== 'table') throw new Error('expected a table, got ' + t.kind);
    expect(t.head).toEqual(['組', '內容', '派誰做']);
    expect(t.rows).toHaveLength(5);
    expect(t.rows[2]).toEqual(['G3 BOM 浮窗', '核定後真的回填料號並變綠；一層再一層挑料號先做預覽', 'implementer, opus（要改後端）']);
  });

  it('makes 「**標題：** 內文」 a section whose first block is the text', () => {
    const s = secs(reportBlocks(G9));
    expect(s.map((x) => x.title)).toEqual(['怎樣算做完', '還沒驗']);
    expect(s[0].body[0]).toEqual({ kind: 'para', text: '每組新加或修改的測試要先紅後綠；`check_deck.py` 檢查 v3 要過：10 頁、禁字零命中。' });
  });

  it('reads a leading all-bold line as the opening sentence and folds indented items into the item above', () => {
    const bs = reportBlocks(ASK4);
    expect(bs[0]).toEqual({ kind: 'para', text: '**盤點清單：44 則 TODO 全部列在下面，跟 TODO 裡的 44 則對得上。**' });
    expect(secs(bs).map((s) => s.title)).toEqual(['Needs a decision（30 則）', 'Watch（7 則）：全部保留。']);
    expect(secs(bs)[0].body[0]).toEqual({ kind: 'list', ordered: false, items: ['部分已做完，剩下的要你拍板：\n・料編單匯出剩四項（application-export-leftovers）\n・Select 字被垂直裁掉（select-vertical-clip）', '內容已經過時，要改寫：'] });
  });

  it('keeps the number an ordered list resumes at after an indented continuation', () => {
    const bs = reportBlocks('1. 一\n2. 二\n   接著說\n3. 三');
    expect(bs[0]).toEqual({ kind: 'list', ordered: true, items: ['一', '二'] });
    expect(bs[2]).toEqual({ kind: 'list', ordered: true, items: ['三'], start: 3 });
  });
});

describe('foldable and the helpers', () => {
  it('folds over 900 characters with 3 or more sections that fold, and not otherwise', () => {
    const pad = '\n\n' + '這一段補到夠長。'.repeat(120);
    expect(foldable(DECK + pad)).toBe(true);
    expect(foldable(DECK)).toBe(false);
    expect(foldable(G9 + pad)).toBe(false);
    // 3 段裡只有 1 段會摺：「**標題：** 內文」兩段排成一行，不算
    expect(foldable(pad.trim() + '\n\n**甲**\n- 一\n- 二\n\n**乙：** 短短一句。\n\n**丙：** 也是一句。')).toBe(false);
  });

  it('collects every ⚠ that says something, with the heading it sits under, and counts items', () => {
    expect(warnsOf(reportBlocks(DECK))).toEqual([
      { where: 'p04 專案健康總覽（6 步）', text: '頁首卻寫「每份合約一列」，兩句要統一' },
      { where: 'p04 專案健康總覽（6 步）', text: '聊天室裡寫純水機「已核定 10 張、兩張草稿」，跟其他頁的已核定 4、草稿 3 對不上。' },
      { where: 'p09 BOM 編輯台（2 步）', text: '只有兩步，偏少' },
    ]);
    expect(itemsIn(reportBlocks(G9))).toBe(5);
    expect(itemsIn(reportBlocks(DECK))).toBe(4);
  });

  it('drops the report lines the plain block already shows, and knows a path-only report', () => {
    const md = withoutPlain(G9, ['做了什麼：我把 17 項寫成 9 組設計。', '結果：11 項實作。']);
    expect(md).not.toContain('做了什麼：');
    expect(md).not.toContain('結果：11 項 11/20');
    expect(md).toContain('**還沒驗：**');
    expect(withoutPlain(G9, [])).toBe(G9);
    expect(pathOnly('F:/ymlab/SBIR/ProjectWorkspace/.fankeel/build/task-20261123T050413/survey.md')).toBe(true);
    expect(pathOnly(DECK)).toBe(false);
  });
});
