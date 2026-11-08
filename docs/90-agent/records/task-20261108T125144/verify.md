# Verify：三段 skill 文字、三個上限、文字測試

結論：改動符合 design，全套 fast 綠、三支指定測試綠；唯一沒做到的是「真的移除一段看測試變紅」，因為三個 mutator 都被 Edit 工具擋下（見下），我改以靜態證據代替，並明說這比真正的 red-green 弱。

```
$ node scripts/suite.js --session bc723f14-f9d4-4d03-8bad-a25eee09931b --fast --root F:/ymlab/fankeel
suite: 7136 pass, 0 fail @ b1787aa6

$ node --test tests/skills.test.js tests/skill-size.test.js tests/skill-altitude-text.test.js
ℹ pass 127
ℹ fail 0

$ git diff --stat e38c77598..b1787aa61 -- lib/stages.js
（無輸出）
```

- survey 第 5 步（skills/fankeel-survey/SKILL.md:305-310）：在分類表之前，先問「and then what?」、改寫成結果、`class:` 對結果判、理由寫改寫那行並 `context.js add`、已是結果就原樣照抄 — held
- design 準則表一列（skills/fankeel-design/SKILL.md:200）：沒說目的的步驟，先寫服務的結果再寫測試（這次的 repro 加一個同類檢查） — held
- ask 第 1 步三段（skills/fankeel-ask/SKILL.md:64-68）：只限開放式問題、名詞換動詞、從別領域補一兩個候選並標明借的做法、不是角色扮演、仍只收斂成一個 `pick:`、封閉問題不適用 — held（design 要求的各點都在，沒有多出的內容）
- lib/stages.js 未動 — held（該範圍 diff 為空）
- 三個 CAPS 調到實測值進位到百（25200→25600、16750→16900、8300→8700），行尾註明原因 — held，`tests/skill-size.test.js` 綠
- 新測試對移除任一段會變紅 — 只部分成立：三個 mutator（sonnet）都被 Edit 工具以「此 session 隔離在另一個 worktree」為由拒絕，沒有任何一次變異實際執行，也沒有檔案被改動（git status 乾淨）。我沒有繞過這個限制。替代證據：測試斷言的每個關鍵句在對應 SKILL.md 中各恰好出現一次、且只在新增段落內，所以移除該段必然使對應 `assert.match` 失敗；survey 另有「在分類表之前」的順序斷言。這是靜態推論，不是實際看到紅。
- docs: none（docs-check 只印出事實統計，沒有新的失效引用；本次未發現被改動而變假的頁面）
- fixed here: 無
- adversary: 未派出。這次只有三段 skill 文字加一支正則測試，唯一可被挑戰的主張（變紅）已在上面明說只有靜態證據；若要真正的 red-green，需要在能編輯該 worktree 的 session 補做。

minor 升版與追蹤 TODO 依指示排在 land。

reads:
skills/fankeel-survey/SKILL.md:305 — survey 新增段落
tests/skill-altitude-text.test.js — 三段釘住的關鍵句
tests/skill-size.test.js:17 — 三個調高的上限

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 全套綠、三段文字符合 design，但變異紅燈只有靜態證據，進入 land？","options":[{"label":"Go to Land (Recommended)","description":"合併這三段 skill 文字；全套 7136 pass、0 fail，變異紅燈僅有靜態證據（見報告）。"},{"label":"Back to Build","description":"回 build 補做真正的變異：在可編輯該 worktree 的 session 逐段移除並確認測試變紅。"},{"label":"暫停","description":"先停在 verify，不進 land，之後再決定要不要補變異。"}],"multiSelect":false}],"next":"進 land：合併三段 skill 文字，minor 升版與追蹤 TODO 在 land 處理"}
```
