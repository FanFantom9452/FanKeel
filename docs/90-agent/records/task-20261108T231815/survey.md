## Survey：academic-humanizer 三條規則與 docs-check 套語檢查

結論：這個改動是 `bounded`，範圍小，但有兩個地方會讓「幾行規則加一個檢查」比預期貴，設計階段要先決定。第一，`STYLES.writer` 現在是 387 字元（判官量的是 402，含包裝），三條規則約加 230 字會到 600 上下，而 `SUGGESTED = 450` 是「內建最長者進位」，`tests/prose.test.js:58-62` 會直接失敗，所以要提高 `SUGGESTED` 或精簡文字。第二，套語檢查掛在 `proseFindings`，只查 audience 為 human 的 reference 頁，判官點名的 `improvement-brief.md:400` 在 `docs/90-agent/` 底下，屬 agent 頁，檢查不會抓到它，要手修。

map：1892 份 markdown，6 份 planned, not built。survey.js 掃 writer、docs-check、prose.style，source: git，skipped: 1 個超過大小上限、1553 個副檔名無宣告樣式（皆為非程式檔，不影響這題）。

- lib/prose.js:17 — `STYLES.writer` 現為 387 字元；:28 `SUGGESTED = 450`，註解說它是最長內建進位，`MAX = 1200`
- tests/prose.test.js:58-62 — 每個內建風格長度必須 ≤ `SUGGESTED`，是唯一擋住加字的測試；tests/prose-brief.test.js:54-90 只比對注入的字串，不受長度影響
- lib/plain.js:151 — `proseFindings(rel, text, role, audience)` 已把 frontmatter 與 fence 留白、依行回報；新增 `opening-phrase` 這類 tag 加在 :183 的 concat 鏈，不動 `proseProblem`（gate 不查，照使用者只指定 docs-check）
- scripts/docs-check.js:467 — 已呼叫 `proseFindings`，所以檢查不用改 docs-check 本身，測試加在 tests/plain.test.js:42 一帶
- agents/fankeel-writer.md:41-43、:57 — 第 2 條要改的現有句子；:57 把「破折號 ──」列為正體中文標點，新規則寫成「一句最多一個」，不禁用
- docs/90-agent/reference/plain-language.md:19-31 — 「哪裡會擋」列出 docs-check 檢查項，新檢查要補一行
- docs/01-guide/profile.md:91 — 提到 450 字建議值，若改 `SUGGESTED` 這句要同步
- 三處 doc 命中：docs/90-agent/reference/improvement-brief.md:400（套語加破折號，agent 頁）、docs/01-guide/scanners.md:54 與 docs/01-guide/station.md:44（成對破折號，guide 頁）；用 grep 掃全 docs，目前套語真正命中只有 improvement-brief.md:400 一處，所以檢查上線後 docs-check 新增的 finding 數是 0 或 1，不會爆量

planned, not built: 6 份 design-intent 頁，與本題無關
not found: 無
unknown: 檢查的套語詞表範圍（「值得注意的是」「值得一提」「需要注意的是」「Notably」「It is worth noting」「Importantly,」是否都收）；`SUGGESTED` 要提到多少，或是否把三條精簡到 450 內；第 3 條「動詞配證據」要不要也有程式檢查（現在不做）
skipped: 1553 個無宣告樣式的檔案，皆為文件與資料，已知不含 writer 風格程式；1 個超過上限，未開
users: none — no front end
considerations: stops=none; away=n; neighbours=none
class: bounded — 結果是「站 agent 與 writer 的文字不再以套語開頭、不濫用破折號、確認與否與驗證相符，且 docs-check 能抓套語開頭」，流程已在 repo 內
route: survey,design,build,verify,land（已用 task.js route 設定，plan 與 audit 略過，理由是只有幾行規則與一個檢查）

reads:
lib/prose.js — STYLES.writer 與 SUGGESTED 的定義，先決定長度
lib/plain.js — proseFindings 加 opening-phrase 檢查的位置
tests/prose.test.js — 長度上限測試
tests/plain.test.js — 新檢查的測試範本
agents/fankeel-writer.md — 第 2 條與 :57 的破折號句子
docs/90-agent/reference/plain-language.md — 補檢查說明
docs/01-guide/profile.md — 450 字建議值的說明

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : academic-humanizer 三條規則，分類 bounded，進 design 嗎？","options":[{"label":"Go to Design (Recommended)","description":"接受 bounded 分類，進 design 決定 SUGGESTED 提高或精簡文字、套語詞表範圍，並手修 agent 頁的命中。"},{"label":"Stay in Survey","description":"classification 或範圍有疑問時留在這裡；目前沒有待決的讀取工作。"},{"label":"暫停","description":"先停在 survey，之後從 design 接續。"}]}],"next":"design：定 SUGGESTED 長度、套語詞表，再 build 三條規則與 opening-phrase 檢查"}
```
