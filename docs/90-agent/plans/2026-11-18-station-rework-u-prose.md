---
status: design-intent
last_verified: 2026-11-18
---

# Prose side-by-side comparison Implementation Plan

**Goal:** the user can open one page that shows the same survey report and gate written three ways, unlabelled, and pick the one that reads easiest at verify (TODO prose-1, 報告寫法｜白話版待並排比較).
**Architecture:** the default version is this task's own survey report (`.fankeel/build/task-20261118T051205/survey.md:12-27` and its `json gate` block at `:129-163`), which the user read and answered. The plan carries the candidate rewrite (rules from `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md:507`) and a third rewrite under the older English draft in `.fankeel/prose.md`, so the TODO's question "use the old draft as a third version?" is answered by the page instead of a separate ask. `docs/90-agent/reference/plain-language.md` gains a section that records the candidate rules, how the comparison works and what each pick changes. Picking, writing the result into the judgement and `profile set` happen at verify, outside this group.
**Tech Stack:** static HTML5 with inline CSS (no script, no dependency); Markdown reference page checked by `scripts/docs-check.js` (`lib/plain.js` `proseFindings`).
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md) — this group argues from survey item prose-1 (`.fankeel/build/task-20261118T051205/survey.md:36`, "build 做並排頁，你在 verify 挑") and `docs/90-agent/todo/prose-1.md`.
**Planned at:** d33c7abd4

## Global Constraints

- The repo has no `CLAUDE.md`; constraints come from `.fankeel/map.md` (generated at HEAD d33c7abd4), `CONTRIBUTING.md` and `docs/90-agent/reference/plain-language.md`.
- No new dependency, no new exported name, no new file under `hooks/` (`CONTRIBUTING.md:36-41`).
- Text the user reads is Traditional Chinese. Every sentence is at most 160 columns, one CJK character counting two (`plain-language.md:16`). No bare codes: a hex carries `commit` or `session` before it (`plain-language.md:18`). No stock opener such as 「值得注意的是」 (`plain-language.md:24`).
- `docs/90-agent/reference` is filed as `reference` (`.fankeel/map.md` filing table); its pages keep `status` / `last_verified` / `source_of_truth` frontmatter, and an edited page moves `last_verified` to the day of the edit.
- `.fankeel/build/` is git-ignored (`.fankeel/.gitignore`, line `build/`): `prose-compare.html` is never committed; only `plain-language.md` is.
- The comparison page names no style and marks no side as default or candidate in anything a browser renders (`docs/90-agent/todo/prose-1.md:11`, 「不標哪邊是哪種寫法」). The answer key is an HTML comment only.
- Gate option labels (`Go to Plan (Recommended)`, `Stay in Survey`, `加 design 進這輪`, `暫停`) and the question's `Survey -> Plan | fankeel :` prefix are program-shaped, so they stay identical in every column; only descriptions and the four `plain` lines are rewritten.
- Commit messages: conventional prefix (`docs: …`), ending in the Co-Authored-By line the session gives.

## Risks

- The candidate and old-draft columns are written by the planner, who had read the default version, so the rewrites may lean on its wording. A rewrite by an agent that never saw it would be a cleaner test — Task 1 — the step-4 check confirms that every column keeps the same facts (43, 11 件, 558, 565, 641, 762, commit c412a13c8), so the user compares wording only.
- The previous round left `.fankeel/build/task-20261117T232931/prose-compare.html` with 甲 as the rewrite. A user who remembers it could guess by position — Task 1 — this page puts the default under 甲 instead.
- A backticked build path in a reference page could be read by `docs-check` as a dead path on a clone without `.fankeel/build` — Task 2 — the section names the page by its file name only, and step 2 runs `docs-check` on the page.
- Recording the pick in the judgement file and running `task.js profile set prose.style …` belong to no group's `owns`. They are the TODO's completion condition and happen at verify — Task 2 writes the steps into the reference page so verify can follow them.

## Task 1: Three-column comparison page

**Files:**
- Modify: `.fankeel/build/task-20261118T051205/prose-compare.html` — new file, the whole page
- Read: `.fankeel/build/task-20261118T051205/survey.md` — lines 12-27 and the `json gate` block, the default text copied into 甲
- Read: `.fankeel/build/task-20261117T232931/prose-compare.html` — the previous round's page, whose layout this one reuses
- Read: `.fankeel/prose.md` — the older English draft that 丙 follows
- Read: `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` — line 507, the candidate rules that 乙 follows

**Interfaces:**
- Consumes: none
- Produces: the page's last line is `<!-- key: 甲 = writer …; 乙 = candidate …; 丙 = custom draft … -->`; verify reads it to map the user's pick to a `prose.style` value. Not in `## 共用介面`: no other group reads it.

**Flows:** none — a build-artifact page for one verify question, not a station screen.

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the whole page; transcription plus a check.

1. Write the page. In `.fankeel/build/task-20261118T051205/prose-compare.html`, the whole file:

In `.fankeel/build/task-20261118T051205/prose-compare.html`:

```html
<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>同一份報告的三種寫法</title>
<style>
  :root { color-scheme: light dark; --line: #8884; }
  body { margin: 0; padding: 24px; font: 16px/1.75 "Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif; }
  header { max-width: 1500px; margin: 0 auto 20px; }
  header p { margin: 4px 0; }
  .pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 24px; max-width: 1500px; margin: 0 auto; }
  .col { border: 1px solid var(--line); border-radius: 8px; padding: 16px 20px; }
  .col h2 { margin: 0 0 12px; font-size: 22px; }
  .col h3 { margin: 20px 0 6px; font-size: 15px; opacity: .7; }
  .col p { margin: 0 0 12px; }
  .col ul { padding-left: 20px; margin: 0 0 12px; }
  .gate dl { margin: 0; }
  .gate dt { font-weight: 600; }
  .gate dd { margin: 0 0 8px; }
  .gate ol { padding-left: 20px; margin: 6px 0 0; }
  .gate li { margin-bottom: 6px; }
  code { font-size: 14px; }
</style>
</head>
<body>
<header>
  <h1>同一份報告的三種寫法</h1>
  <p>這是這個任務 survey 階段最後一次給你的報告開頭和關卡問題，你讀過也回答過。三欄講的是同一批事實，只有寫法不同。</p>
  <p>請挑讀起來最輕鬆的一欄。甲和乙是主要的比較。丙照一份較早的草稿寫，想一起比就看，不想比就跳過。</p>
  <p>你挑的寫法會用在之後的階段報告、關卡文字和 fankeel 寫的說明頁。我們在主對話裡的聊天不受影響。</p>
</header>
<main class="pair">
<section class="col" id="a">
  <h2>甲</h2>
  <h3>報告</h3>
  <ul><li>do now：閒置 agent｜子代理回來仍重寫；guard｜<code>--resume</code> 判斷過寬；Pane｜Desktop 實機沒點過；<code>pane-svg.ts</code>｜43 個型別診斷；報告寫法｜白話版待並排比較；suite｜鄰座的改動擋下整套；limits login 欄位｜沒人讀；進行中帳號｜與花費頁不同；前後對照｜只報一池平均</li></ul>
  <p>你在上一題選了 Stay in Survey，並且加了兩件新的事，我已對照程式查過，一起放進這輪的 do now：</p>
  <ul>
    <li>hooks/pane-svg.ts:565 — 圓盤動畫重播： <code>DN_CSS</code>（圓弧掃開的動畫）由 :602 的 <code>dnDoc</code> 在每次重畫時都加進 SVG，所以每次資料更新動畫就從頭播一次。做法是在 hooks/pane.ts 的 state 記住哪些圓盤已經播過，之後重畫就不帶 <code>DN_CSS</code>。</li>
    <li>hooks/pane-svg.ts:762 — 遠端改成可點： <code>footSvg</code> 畫的「遠端」那格沒有 hit（可點的區域），hooks/pane.ts:641 的 <code>pressed</code> 也沒有對應的動作。做法是加一個 <code>press: 'remote'</code>，在沒連上時用引擎的 <code>$.command.run</code> 開遠端。</li>
  </ul>
  <p>你在上一題問 station：週報不符合現在的設計風格、LOGO 被換掉，並希望大幅調整每一頁的內容。我查到的情況如下，三點都證實：</p>
  <ul>
    <li>station-ui/src/components/Shell.tsx:130 — 頁首的 LOGO 現在是 lucide 套件的通用 <code>Hexagon</code> 圖示，在 c412a13c8（2026-11-12，React 版 station 的殼）換上；舊版在 assets/station/index.html:23（a76361f4f 刪除前）是六段蜂巢環的自製 SVG，旁邊寫「測站」。</li>
    <li>station-ui/src/components/Weekly.tsx:2 — 週報頁把週報 HTML 放進 iframe（內嵌框），那份 HTML 用自己的 assets/weekly/report.css（558 行），不讀 station 的顏色與字型 token，所以風格和其他頁不同。</li>
    <li>station-ui/src/App.tsx:33-45 — React 版共有首頁加 11 頁（live、session、gate、sessions、list、spend、projects、project、docs、weekly、settings），每頁內容要怎麼調，你還沒逐頁指出。</li>
  </ul>
  <p>每一頁大改內容需要先畫 mockup（畫面草稿）給你挑，而這輪盤點的路線是 survey、plan、build、verify、land，沒有 design 這一段，所以不能在這裡直接核可逐頁重做。這正是 Blocked 裡「station｜等版面重新設計任務」在等的任務。</p>
  <p>entries: 43 listed, 43 in TODO</p>
  <h3>關卡</h3>
  <div class="gate">
    <dl>
      <dt>做了什麼</dt><dd>我逐條看了 TODO 的 43 條，並且查了 station 的 LOGO、週報頁與 11 頁的現況。</dd>
      <dt>結果</dt><dd>這輪 do now 有九條加圓盤與遠端兩件；station 的三個難用點都證實了，但逐頁重做要先畫 mockup，所以這輪路線放不下。</dd>
      <dt>要你決定</dt><dd>你要選 station 重做另開任務，還是把 design 加進這輪路線。</dd>
      <dt>風險</dt><dd>遠端用 $.command.run 開不開得了沒有實測，pane-svg 的 43 個診斷也沒重量，因為本機沒有 tsc。</dd>
    </dl>
    <p><strong>Survey -&gt; Plan | fankeel : TODO 全表盤點，station 重做要另開任務還是併進這輪？</strong></p>
    <ol>
      <li><strong>Go to Plan (Recommended)</strong>：這輪照做十一件；station 重做另開一個有 design 的任務，條目照你這次說的三點改寫後解除擋住。</li>
      <li><strong>Stay in Survey</strong>：你想先逐頁說哪裡難用、或改某條處置，就留在 survey 補完再問一次。</li>
      <li><strong>加 design 進這輪</strong>：路線升成七段，這輪先畫 station 各頁 mockup 給你挑，再一起 plan；這輪會拖長很多。</li>
      <li><strong>暫停</strong>：盤點報告留在檔案裡，之後從這一步接著做，不會丟失。</li>
    </ol>
  </div>
</section>
<section class="col" id="b">
  <h2>乙</h2>
  <h3>報告</h3>
  <p>這輪要動手做 11 件事。station 每一頁重做這件事，這輪的路線裝不下，要你選怎麼排。</p>
  <p>11 件裡有 9 件來自 TODO，TODO 是專案裡記「之後要做的事」的清單。這 9 件是：</p>
  <ul>
    <li>閒置 agent｜子代理回來仍重寫</li>
    <li>guard｜<code>--resume</code> 判斷過寬</li>
    <li>Pane｜Desktop 實機沒點過</li>
    <li><code>pane-svg.ts</code>｜43 個型別診斷</li>
    <li>報告寫法｜白話版待並排比較</li>
    <li>suite｜鄰座的改動擋下整套</li>
    <li>limits login 欄位｜沒人讀</li>
    <li>進行中帳號｜與花費頁不同</li>
    <li>前後對照｜只報一池平均</li>
  </ul>
  <p>另外 2 件是你上一題新提的，都在 Pane 上。Pane 是 Desktop 裡顯示 fankeel 狀態的面板。我對照程式查過，兩件都屬實：</p>
  <ul>
    <li>圓盤的動畫每次資料更新都從頭播一次。畫圓盤的程式每次重畫都把動畫加回去（hooks/pane-svg.ts 第 565 行）。我會讓 Pane 記住哪些圓盤播過，播過的就不再播。</li>
    <li>底部「遠端」那格點了沒反應。那一格沒有可以點的區域，按下去也沒有對應的動作（hooks/pane-svg.ts 第 762 行、hooks/pane.ts 第 641 行）。我會讓它可以點：還沒連上時，用 <code>$.command.run</code> 開遠端。<code>$.command.run</code> 是叫 Desktop 執行一個指令的功能。</li>
  </ul>
  <p>你上一題提到 station 的三個問題。station 是看所有任務的監控網頁。我查過，三個都屬實：</p>
  <ul>
    <li>頁首的標誌被換掉了。現在是 lucide 圖示套件裡的通用六角形。commit c412a13c8 在 2026-11-12 把 station 改成 React 版時換上它。舊版的標誌是自己畫的六段蜂巢環，旁邊寫「測站」。</li>
    <li>週報頁跟其他頁長得不一樣。週報頁把另一份網頁嵌在框裡顯示。那份網頁用自己的樣式檔 assets/weekly/report.css，共 558 行。它不讀 station 的顏色和字型設定。</li>
    <li>每一頁要怎麼改還沒定。React 版有首頁加 11 頁，你還沒逐頁說要改什麼。</li>
  </ul>
  <p>每一頁大改之前，要先畫 mockup 給你挑。mockup 是畫面草稿。這輪的路線是 survey、plan、build、verify、land，中間沒有畫畫面的 design 階段。所以這輪不能直接核可重做。TODO 裡「station｜等版面重新設計任務」這條被擋住，等的就是這件事。</p>
  <p>TODO 清單共 43 條，我全部看過。</p>
  <h3>關卡</h3>
  <div class="gate">
    <dl>
      <dt>做了什麼</dt><dd>我逐條看完 TODO 清單的 43 條，也查了 station 的標誌、週報頁和 11 頁的現況。</dd>
      <dt>結果</dt><dd>這輪要動手做 11 件事。station 的三個問題都屬實，但每頁重做要先畫畫面草稿，這輪的路線裝不下。</dd>
      <dt>要你決定</dt><dd>請你選：station 重做另開一個任務，或把畫畫面的 design 階段加進這輪。</dd>
      <dt>風險</dt><dd>遠端那格用 Desktop 指令開不開得了，我沒有實際試。pane-svg.ts 的 43 個型別錯誤沒有核實，因為這台電腦沒有裝型別檢查工具 tsc。</dd>
    </dl>
    <p><strong>Survey -&gt; Plan | fankeel : TODO 全表盤點，station 重做要另開任務，還是併進這輪？</strong></p>
    <ol>
      <li><strong>Go to Plan (Recommended)</strong>：這輪做完 11 件事。station 重做另開一個有 design 的任務。那條 TODO 照你說的三點改寫，不再標成擋住。</li>
      <li><strong>Stay in Survey</strong>：留在 survey。你可以先逐頁說哪裡難用，或改某一條的處理方式。我補完再問你一次。</li>
      <li><strong>加 design 進這輪</strong>：這輪改走七段路線。我先畫 station 各頁的畫面草稿給你挑，再一起排計畫。這輪會拖長很多。</li>
      <li><strong>暫停</strong>：盤點報告存在檔案裡。之後從這一步接著做，內容不會不見。</li>
    </ol>
  </div>
</section>
<section class="col" id="c">
  <h2>丙</h2>
  <h3>報告</h3>
  <p>這輪照做十一件事，station 每頁重做則要你決定怎麼排，因為這輪的路線沒有畫畫面的階段。十一件裡有九件來自 TODO 清單，也就是專案記「之後要做的事」的地方；另外兩件是你上一題新提的。</p>
  <ul>
    <li>閒置 agent｜子代理回來仍重寫</li>
    <li>guard｜<code>--resume</code> 判斷過寬</li>
    <li>Pane｜Desktop 實機沒點過</li>
    <li><code>pane-svg.ts</code>｜43 個型別診斷</li>
    <li>報告寫法｜白話版待並排比較</li>
    <li>suite｜鄰座的改動擋下整套</li>
    <li>limits login 欄位｜沒人讀</li>
    <li>進行中帳號｜與花費頁不同</li>
    <li>前後對照｜只報一池平均</li>
  </ul>
  <p>你新提的兩件都在 Pane 上，Pane 是 Desktop 裡顯示 fankeel 狀態的面板。第一件是圓盤動畫在每次資料更新時重播（hooks/pane-svg.ts 第 565 行）：hooks/pane-svg.ts 第 602 行的 <code>dnDoc</code> 每次重畫都把動畫樣式 <code>DN_CSS</code> 加回圓盤，動畫因此從頭再播。做法是讓 hooks/pane.ts 記住哪些圓盤播過，播過的圓盤重畫時不再帶 <code>DN_CSS</code>。</p>
  <p>第二件是「遠端」那格點了沒反應：hooks/pane-svg.ts 第 762 行的 <code>footSvg</code> 畫這一格時沒有畫可點的區域，hooks/pane.ts 第 641 行的 <code>pressed</code> 也沒有對應的動作。做法是加上 <code>press: 'remote'</code>，沒連上時用引擎的 <code>$.command.run</code> 開遠端；<code>$.command.run</code> 是讓 Desktop 執行一個指令的功能。</p>
  <p>你問的 station 三點，我查過都屬實。頁首的 LOGO 現在是 lucide 套件的通用 <code>Hexagon</code> 圖示，是 2026-11-12 的 commit c412a13c8 把 station 改成 React 版時換上的；舊版是自製的六段蜂巢環 SVG，旁邊寫「測站」。週報頁跟其他頁不同，是因為它把週報 HTML 放進 iframe（內嵌框），而那份 HTML 只讀自己的 assets/weekly/report.css（558 行），不讀 station 的顏色與字型 token。React 版共有首頁加 11 頁，每頁要怎麼調，你還沒逐頁指出。</p>
  <p>每頁大改要先畫 mockup（畫面草稿）給你挑。這輪盤點走 survey、plan、build、verify、land，沒有 design 這一段，所以這輪不能直接核可逐頁重做。TODO 裡「station｜等版面重新設計任務」被擋住，等的正是這樣一個有 design 的任務。</p>
  <p>TODO 清單的 43 條我全部看過。</p>
  <h3>關卡</h3>
  <div class="gate">
    <dl>
      <dt>做了什麼</dt><dd>我逐條看了 TODO 清單的 43 條，也查了 station 的 LOGO、週報頁和 11 頁的現況。</dd>
      <dt>結果</dt><dd>這輪照做十一件事；station 的三個問題都屬實，但逐頁重做要先畫 mockup，這輪的路線放不下。</dd>
      <dt>要你決定</dt><dd>你要選 station 重做另開任務，還是把 design 階段加進這輪路線。</dd>
      <dt>風險</dt><dd>遠端用 $.command.run 開不開得了，我沒有實測；pane-svg.ts 的 43 個型別診斷也沒核實，因為本機沒有 tsc 這個型別檢查工具。</dd>
    </dl>
    <p><strong>Survey -&gt; Plan | fankeel : TODO 全表盤點，station 重做要另開任務，還是併進這輪？</strong></p>
    <ol>
      <li><strong>Go to Plan (Recommended)</strong>：這輪照做十一件事。station 重做另開一個有 design 的任務，TODO 裡那條照你說的三點改寫後不再擋住。</li>
      <li><strong>Stay in Survey</strong>：你想先逐頁說哪裡難用，或改某條的處置，就留在 survey，補完我再問一次。</li>
      <li><strong>加 design 進這輪</strong>：路線改成七段，這輪先畫 station 各頁的 mockup 給你挑，再一起排 plan。這輪會因此拖長很多。</li>
      <li><strong>暫停</strong>：盤點報告留在檔案裡。之後從這一步接著做，內容不會遺失。</li>
    </ol>
  </div>
</section>
</main>
</body>
</html>
<!-- key: 甲 = writer (survey.md:12-27 and its json gate, as written); 乙 = candidate (docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md:507, pick -> .fankeel/prose.md + prose.style custom); 丙 = custom draft already in .fankeel/prose.md (pick -> prose.style custom, file unchanged) -->
```

2. Copy check: open `.fankeel/build/task-20261118T051205/survey.md` lines 12-27 and 129-163 and confirm 甲 matches them word for word, apart from Markdown backticks turned into `<code>`. Fix 甲 if survey.md differs; do not touch 乙 or 丙.

3. Run the structure check:

```
node -e "const t=require('fs').readFileSync('F:/ymlab/fankeel/.fankeel/build/task-20261118T051205/prose-compare.html','utf8');const body=t.replace(/<!--[\s\S]*?-->/g,'');const cols=(t.match(/<section class=\"col\"/g)||[]).length;const leak=/writer|candidate|候選|預設寫法|custom/i.test(body);const key=/<!-- key: 甲 = writer/.test(t);console.log({cols,leak,key});process.exit(cols===3&&!leak&&key?0:1)"
```

Expected: `{ cols: 3, leak: false, key: true }`, exit 0.

4. Run the facts check — every column must carry the same numbers:

```
node -e "const t=require('fs').readFileSync('F:/ymlab/fankeel/.fankeel/build/task-20261118T051205/prose-compare.html','utf8');const cols=t.split('<section class=\"col\"').slice(1);const facts=['43','558','565','641','762','c412a13c8','11 頁'];const miss=cols.map((c,i)=>['甲','乙','丙'][i]+':'+facts.filter(f=>!c.includes(f)).join(','));console.log(miss.join(' '))"
```

Expected: `甲: 乙: 丙:` — no fact missing from any column. 甲 also names a76361f4f and `:602`, which 乙 leaves out on purpose (the rule says 正式名稱 only when needed); the check above lists only the facts all three share.

5. Open the page in a browser once (`start` it on Windows, or `node F:/ymlab/fankeel/scripts/render.js` if the session uses it) and confirm three columns at 1500 px and one column under 700 px. No commit: `.fankeel/build/` is git-ignored.

## Task 2: Reference page records the candidate and the comparison

**Files:**
- Modify: `docs/90-agent/reference/plain-language.md` — new section `## 候選寫法的並排比較` before `## 完成紀錄`; `last_verified` to 2026-11-18
- Read: `docs/90-agent/todo/prose-1.md` — the procedure and the two facts to know first
- Read: `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md` — the 145-character draft at line 507
- Read: `lib/prose.js` — `styleFor` at line 41: `custom` reads `.fankeel/prose.md`, falls back to `writer` when empty or over `MAX`

**Interfaces:**
- Consumes: none
- Produces: none

**Flows:** none — a reference page, no screen.

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the section text; transcription plus docs-check.

1. In `docs/90-agent/reference/plain-language.md`, change the frontmatter line `last_verified: 2026-11-13` to `last_verified: 2026-11-18`.

2. In `docs/90-agent/reference/plain-language.md`, directly above the line `## 完成紀錄`, insert:

In `docs/90-agent/reference/plain-language.md`, above `## 完成紀錄`:

```md
## 候選寫法的並排比較

2026-11-15 的判決比了 20 種讓 AI 說人話的寫法，挑出「白話文加第一句講結論」。使用者當時決定先保留預設的 `writer`，之後再比。判決檔是 `docs/90-agent/judgements/2026-11-15-plain-output-rules-compare.md`，候選規則在它的第六節。

候選規則全文如下，共 145 字：

> 先講結論：第一句就是結果或要讀者做的事，原因放後面。用讀者平常說的詞；檔名、設定名、指令這類正式名稱第一次出現時，用一句日常話說它是什麼。一句只講一件事，主詞寫出是誰做的。要讀者照做的步驟用編號，一步一個動作。比喻最多一個，後面要接原本的名稱，不拿比喻取代事實。不寫客套開頭，不在結尾重述。

比較照下面四步做：

1. 挑一份使用者讀過的階段報告和它的關卡。原文就是預設寫法的那一版。
2. 用同一批事實，照候選規則重寫一次。
3. 兩版放進同一頁並排。頁面不標哪一欄是哪種寫法。
4. 使用者挑讀起來比較輕鬆的一欄。

2026-11-18 的比較頁取材自 TODO 全表盤點任務的 survey 報告，檔名是 `prose-compare.html`，放在那個任務的 build 目錄。頁上有第三欄，照 `.fankeel/prose.md` 裡較早的英文草稿重寫。這樣不必另外問要不要比那份草稿。

使用者挑完以後，照挑的那一欄做：

- 挑候選規則：把規則存進 `.fankeel/prose.md`，再跑 `task.js profile set prose.style custom`。跑完兩個任務後，再問一次要不要留。
- 挑較早的草稿：`.fankeel/prose.md` 不動，只跑 `task.js profile set prose.style custom`。
- 挑預設寫法：設定不動，`prose.style` 維持 `writer`。

三種結果都補在判決檔的末尾。`task.js profile show` 印出的 `prose.style` 要和挑的一致。

這個設定只管三種文字：代跑階段的報告、關卡文字，以及 fankeel-writer 寫的頁面。主對話裡的聊天回覆不受它影響。
```

3. Run the page checks and confirm nothing names this page:

```
node scripts/docs-check.js 2>&1 | grep -n "plain-language" ; echo "exit of grep: $?"
```

Expected: no line printed and `exit of grep: 1`. Any `long-sentence`, `bare-code` or `stock-opener` line naming `plain-language.md` is fixed by splitting or rewording that sentence, then the command is run again.

4. Commit:

```
git add docs/90-agent/reference/plain-language.md
git commit -m "docs: plain-language records the prose candidate and the side-by-side comparison"
```

## Coverage

| promise | task |
|---|---|
| prose-1 報告寫法｜白話版待並排比較 — 上一輪已列 do now 但沒做（git log 自 11-17 沒有 prose 的提交）；build 做並排頁，你在 verify 挑 | Task 1 (the page), Task 2 (the reference section); the pick itself is verify's |
| 拿同一份真的報告，用兩種寫法各寫一次，並排給使用者挑 (`docs/90-agent/todo/prose-1.md:4`) | Task 1 — 甲 and 乙 |
| 不標哪邊是哪種寫法 (`prose-1.md:11`) | Task 1 — step 3 `leak: false` |
| `.fankeel/prose.md` 已經有一份較早的英文草稿……覆蓋前先問使用者要不要把它當第三版一起比 (`prose-1.md:11`) | Task 1 — 丙 is that third version; Task 2 — the 挑較早的草稿 bullet |
| 這個設定只管代跑階段的報告、關卡文字和 fankeel-writer 寫的頁面，主對話的聊天回覆不在內 (`prose-1.md:11`) | Task 1 header line 3; Task 2 last paragraph |
| 完成條件：使用者在並排頁上挑了一邊，挑選結果寫進判決檔；profile show 印出的 prose.style 和他挑的一致 (`prose-1.md:13`) | struck — verify runs it; the judgement file and `task.js profile set` are in no group's `owns`. Task 2 writes the steps verify follows |
