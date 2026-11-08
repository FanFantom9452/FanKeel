在 fk/bc723f14 改三個 SKILL.md 的文字，同一個改動把三個 byte 上限調到實測值進位到百，並加一支釘住三段文字的小測試；不動 lib/stages.js。

frontend: 否，純 skill 文字，沒有畫面，不做 mockup。

| file | change | dispatch |
|---|---|---|
| skills/fankeel-survey/SKILL.md | 第 5 步 `Classify, out loud` 的分類表之前加約 6 行：步驟式 ask 先問一層「然後呢」改寫成結果；`class:` 對著結果判，改寫那行寫進理由並 `context.js add`；已是結果就照抄 | implementer, sonnet |
| skills/fankeel-design/SKILL.md | Ask→Criterion 表最後加一列：沒說目的的步驟 → 先寫它服務的結果，再寫測試（這次的 repro，加一個涵蓋同類的檢查） | implementer, sonnet |
| skills/fankeel-ask/SKILL.md | 第 1 步內加一段，只限開放式問題：名詞換動詞、從別的領域補一兩個候選並標明借的做法；不是角色扮演；仍只收斂成一個 `pick:`；封閉問題不適用 | implementer, sonnet |
| tests/skill-size.test.js | `fankeel-survey`、`fankeel-design`、`fankeel-ask` 三個 CAPS 調到實測值進位到百，行尾註明原因 | implementer, sonnet |
| tests/skill-altitude-text.test.js（新） | 釘住上面三段各自的關鍵句 | implementer, sonnet |

proves it done: 新測試現在紅（三段文字不存在），改完綠；`tests/skills.test.js`、`tests/skill-size.test.js` 全綠。
against the map: .fankeel/map.md:91 `skills/` 列，no conflict（不新增 skill）。
unverified: 這幾行是否真的改變分類、準則或 pick，由追蹤 TODO 在 10 個任務或 10 個開放式 ask 內判定，沒有作用就連測試一起刪。
spec: in chat

```json gate
{"questions":[{"header":"Design→Build","question":"Design -> Build | fankeel : 三段 skill 文字、調高三個上限、加文字測試，進入 build？","options":[{"label":"Go to Build (Recommended)","description":"接受此做法：改 survey 第 5 步、design 準則表、ask 第 1 步，三個 CAPS 調到實測值進位到百，加 tests/skill-altitude-text.test.js。"},{"label":"Stay in Design","description":"沒有未決的決定；要改寫法或不要新測試，請在回覆指明。"},{"label":"暫停","description":"先停在 design，next 設為進 build 改三段文字與上限。"}],"multiSelect":false}],"next":"進 build：改三段 skill 文字、三個 CAPS、加文字測試"}
```
