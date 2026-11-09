結論：build-4 的三處設計規則矛盾修正成立，四個新測試各經變異證明會轉紅；與 `rules/` 下兄弟模組對讀後，沒有新的數字或結構矛盾。快速套件的 13 項失敗全在他人 session 的檔案裡，沒有一項屬於本任務。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session c472c2a7-f73e-46e4-a800-2b6d353dfb42 --fast
suite: 7198 pass, 13 fail @ 2947ac7d
```
失敗項為 quota（3198）、sources-doc（4007）、station-live-head/maybe/waiting（5212–5217、6140–6143）與 TODO.md index（6753），tap 檔中沒有任何 design-rules 開頭的失敗。

```
$ node --test tests/design-rules-mobile-web.test.js / design-rules-saas.test.js（各在 2947ac7de 的 worktree 內，一次一個變異）
還原「5 to 7」 → pass 2 fail 1（基準 3 pass）
拿掉 mobile-web 檢查題的 More → pass 2 fail 1
saas 寬度檢查題改回不限定寬度 → pass 4 fail 1（基準 5 pass）
拿掉 saas 檢查題 compact 的 More → pass 4 fail 1
```
四個變異各殺死一個測試，還原後 git diff --stat 皆為空。第一輪變異器的 worktree 從舊 commit 切出而拒絕執行，第二輪先 `git checkout --detach 2947ac7de` 才跑成；這一點是環境問題，不是結果問題。

- 三處規則矛盾已修，且新測試能失敗 — held（上列四項變異，4 of 4 killed）。
- 與兄弟模組無新矛盾 — held：「四項加 More」總數仍為五，符合 mobile-web.md:33 的「兩到五項」與 :35 的「底部列四或五項」；More 是底部列內的標籤項，不是只藏在 hamburger 後，故不違反 hamburger 禁令；a11y.md:28「帶動作的 toast 不逾時」與 mobile-web.md:56、:95 一致；saas.md:116–120、:226、:230 的寬度 600/840/1200/1600 與高度 480/900 互相一致。未檢查：motion.md 之外其餘模組只以 grep 關鍵字掃過，未逐行通讀。
- docs: none — docs-check 通過（無 docs 頁受影響；輸出末行為固定的說明文字，未見錯誤行）。
- fixed here: none。
- adversary: nothing — 未另派 adversary；證據是變異與套件輸出本身，且本輪只動規則文字與測試，我自行對讀兄弟模組。這一省略請留意。

reads:
skills/fankeel-design/rules/mobile-web.md — 第 33、56、75、95 行
skills/fankeel-design/rules/saas.md — 第 117、192、226 行
tests/design-rules-saas.test.js — 新增兩測試

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 三處規則修正已驗證，進入 Land？","options":[{"label":"Go to Land (Recommended)","description":"四個新測試各經變異殺死，兄弟模組無新矛盾；快速套件 13 項失敗全屬他人 session 的檔案。"},{"label":"Stay in Verify","description":"再補派 adversary 或逐行通讀其餘兄弟模組，本輪未做這兩件事。"},{"label":"暫停","description":"先停在這裡，之後再決定是否進入 Land。"}]}],"next":"verify 完成，四個變異皆殺死，等待進入 land"}
```
