- skills/fankeel-survey/SKILL.md +7/-0 — 第 5 步分類表前加「然後呢」改寫成結果的段落
- skills/fankeel-design/SKILL.md +1/-0 — Ask→Criterion 表加「沒說目的的步驟」一列
- skills/fankeel-ask/SKILL.md +6/-0 — 第 1 步加只限開放式問題的跨領域候選段
- tests/skill-size.test.js +3/-3 — 三個 CAPS 調高以容納新段落
- tests/skill-altitude-text.test.js (new) — 釘住三段文字的關鍵句

done: 5 of 5 — 無 plan，以 design 檔案表為準；commit e38c77598..b1787aa61，審查 clean
docs-check: 未動到本次三個 skill 頁；其餘為本次之前就有的 station.md 行號偏移與長句，未處理（不屬本任務）
套件：fast suite 7136 pass、0 fail @ b1787aa6（FANKEEL_BROWSER 已設為 chrome.exe 完整路徑）

reads:
skills/fankeel-survey/SKILL.md — 新段落所在
skills/fankeel-ask/SKILL.md — 開放式問題的跨領域候選段
tests/skill-altitude-text.test.js — 釘住的關鍵句

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : survey/design/ask 技能改寫完成，進入 verify？","options":[{"label":"Go to Verify (Recommended)","description":"五個檔案已 commit，審查 clean，fast suite 7136 通過、0 失敗；進入 verify 逐項驗證。"},{"label":"Stay in Build","description":"留在 build 再調整措辭；目前沒有未決的項目。"},{"label":"暫停","description":"先停在這裡，之後再回來接 verify。"}]}],"next":"build 完成，等待進入 verify"}
```
