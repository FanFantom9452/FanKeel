fankeel map — 1512 markdown files, 7 planned, not built, 430 retired, 171 undeclared
fankeel survey — 3763 files, matching: 並行, parallel（來源 git；skipped: 1 over the size cap、1845 無對應副檔名的 pattern，皆為 .fankeel/tmp 下的瀏覽器 profile，無需開啟）

- docs/90-agent/todo/test-19.md:1 — 新條目「整套：拆最長檔，再量並行數」，state ready，已在 735a253b 提交，來源指向判官檔 docs/90-agent/judgements/2026-11-03-suite-parallel.md。
- docs/90-agent/todo/test-8.md:1 — 相近但不重複：它是 Watch，記的是兩組整套同時跑撞 Windows 認可上限；test-19 記的是單套內被最長檔卡住牆鐘，兩者事件與動作都不同。
- docs/README.md:832 — 未提交的 diff 有兩列：cache-read-quota（鄰居 session 的）與 suite-parallel（本任務的）。

結論：test-19 與任何開著的條目都不重複。唯一語意相鄰的是 test-8，但它是 Watch，且談的是兩套同時跑的記憶體上限，不是單套的牆鐘。

提交的限制：commit.js 以整個檔案路徑為單位，沒有只提交某幾行的辦法。docs/README.md 同時帶著鄰居未提交的 cache-read-quota 列，一旦提交就會把它帶進去，而這是不允許的。所以我沒有寫 commit 檔，suite-parallel 那一列留給 land 處理（鄰居那列提交後，或由 land 以 git 手動只暫存那一個 hunk）。

planned, not built: 無與本任務相關者
not found: 無（兩個詞都有命中）
unknown: 無
skipped: .fankeel/tmp 的 Chrome profile 檔案，是測試殘留，與本問題無關，不開啟
users: none — no front end involved; nothing is built
class: spike — 只記錄一個判官結論與一筆 TODO，不建任何東西
route: unchanged（survey → land）

reads:
docs/90-agent/todo/test-19.md — 已提交的 TODO 條目，land 時核對內容
docs/README.md — 只有 suite-parallel 那一列屬於本任務，另一列不要碰

```json gate
{"questions":[{"header":"Survey→Land","question":"Survey -> Land | fankeel : 整套：拆最長檔，再量並行數","options":[{"label":"Go to Land (Recommended)","description":"接受「整套：拆最長檔，再量並行數」不與任何開著的條目重複、不建任何東西；land 時只處理 docs/README.md 裡 suite-parallel 那一列，不帶走鄰居的 cache-read-quota 列。"},{"label":"Stay in Survey","description":"再讀一輪，例如重新核對 「並行測試撞 Windows 認可上限」與這筆是否該合併。"},{"label":"暫停","description":"先停在這裡，什麼都不再動，之後再決定。"}]}],"next":"收工：只提交 docs/README.md 中 suite-parallel 那一列，不帶走鄰居的列"}
```
