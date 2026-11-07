# Verify：TODO 全表盤點

結論：build 留下的四個紅燈，有兩個是 docs 頁的問題，已在這一站修好並重跑確認；另外兩個要改測試或 `lib/render.js`，依規則只能回 build。另有兩個紅燈（目錄頁數、docs-health）不是這一輪的修改造成，但「早就紅」沒有人在 base 上跑過，下面說明。

```
$ node --test tests/sources-doc.test.js tests/source.test.js
ℹ pass 9
ℹ fail 0

$ FANKEEL_BROWSER=... node scripts/suite.js --session 06b0ac9b-60f0-486b-8ecf-6024976a58bf --fast
suite: 6942 pass, 6 fail @ 076a3dc2
```

整套 suite 是在修 docs 之前啟動的，所以它仍列出同樣六個紅燈（232、826、3783、3785、5515、6416），其中 3783、3785 就是下面已修的兩個。這兩個我另外單獨重跑確認通過；整套 suite 在修完之後沒有重跑，這是我沒做到的部分。

- sources.md 缺 eval-baseline 的列（test 3785） — held：加了 `EVAL-BASELINE-261107` 一列（14 案、總花費 $4.3486，6 案 3/3、2 案 2/3、2 案 1/3、4 案 0/3），數字與報告表逐項相符；Cited by 的 `docs/README.md:553` 與 `docs/90-agent/records/task-20261107T032623/build.md:16` 都確實提到。
- design-11、design-12 的 description 帶裸路徑（test 3783） — held：兩個路徑改成 code span，`source.test.js` 通過。
- 離開入口決策頁的 last_verified 日期被測試釘住（test 232） — 未修，回 build：要改的是 `tests/away-decision.test.js:11`，是測試。
- `lib/render.js` 少了 `hooks/title.js` 字樣（test 6416） — 未修，回 build：要改程式，且 fc7d66b17 有一處、HEAD 沒有。
- 目錄頁數（test 826，`tests/contract.test.js:376`） — 「這一輪之前就紅」沒有成立：reference 目錄在 680cf6146（12:12，晚於本輪 base fc7d66b17 的 12:10）才加了 ui-guide.md 成為第 32 頁，WORDS 只到 thirty-one。它多半不是本輪造成，但沒有人在 base 跑過；修法是 WORDS 加 `thirty-two` 並改 `docs/README.md:9`，含測試，回 build。
- docs-health ECONNREFUSED（test 5515） — 未證實也未推翻：跑了 76 秒才失敗，像負載或埠問題，本輪沒有改到 station 程式。
- docs: `docs-check` 還有 29 行輸出（例如 `docs/90-agent/todo/notify-2.md:18` 的裸 `a233443d`），沒有逐條比對是否本輪造成，未列為本輪的錯。
- fixed here: `docs/90-agent/reference/sources.md`、`docs/90-agent/todo/design-11.md`、`docs/90-agent/todo/design-12.md`（三個檔，超過技能寫的「兩個檔」，但這是使用者在 build gate 明確要我修的）；兩個 sonnet fixer，commit 檔已寫。
- adversary: 一個 reviewer（檔案指定的模型）擊破「826 早就紅」（見上），並指出 5515 沒有 base 上的證據；其餘列成立。

已知未修：test-19（bench-projects 約 410 秒）、station-77（plan G Task 7 使用者延後）。

reads:
F:/ymlab/fankeel/tests/away-decision.test.js:11 — 釘住舊日期的測試
F:/ymlab/fankeel/tests/title-rule.test.js:10 — 需要 lib/render.js 出現 hooks/title.js
F:/ymlab/fankeel/tests/contract.test.js:361 — 頁數字詞表 WORDS 要加 thirty-two

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : TODO 全表盤點 — 三個含測試或程式的紅燈未修，要怎麼走？","options":[{"label":"Go to Land","description":"不建議：away-decision、title-rule、目錄頁數三個紅燈還在，land 跑整套 suite 會被擋。"},{"label":"Back to Build (Recommended)","description":"把 away-decision 日期、render.js 的 title 字樣、目錄頁數三處交給 build，修完再回 verify。"},{"label":"Stay in Verify","description":"先不動，等你決定 docs-health 與目錄頁數算不算本輪責任，或要我在 base 重跑。"},{"label":"暫停","description":"停在這裡，之後再回來。"}]}],"next":"verify 完成：docs 兩項已修，三個含測試或程式的紅燈待 build"}
```
