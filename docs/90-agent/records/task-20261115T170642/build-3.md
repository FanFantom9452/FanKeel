- tests/branchgap.test.js +3/-0 — `over()` 在剛好等於上限（3 天、100 筆）時要觸發，少一單位不觸發
- docs/01-guide/profile.md、documents.md、registry.md、pipeline.md、subagents.md（9 處）— 引用行號改到新位置；pipeline.md 的 render.test.js 引文改成 :581 與現行的 `2670` 三段式
- skills/fankeel-land、skills/fankeel-survey — 行號與已改字的引文（`one paragraph.`、`counts listed`）、task.js:596

done: 補測試與引用修正各完成；兩個 `>=` 變異（`>`）各讓測試紅 1 個，已證實被抓到
docs-check: 這條分支造成的 moved 全清；剩 guard.js:995、plugin.json:148、inject.js:413 等非本分支，未動
fast suite: 8762 過、6 敗，與 verify 時同一組（tiktok-sources.md 鄰座檔案與別 session 行程），未動

reads:
.fankeel/build/task-20261115T170642/build-3.md — 本輪做了什麼
lib/branchgap.js — 邊界 `>=`
tests/branchgap.test.js — 新增的邊界斷言

```json gate
{
  "plain": {
    "done": "我補了距離上限剛好等於上限的測試，並把這條分支造成失準的文件與 skill 引用改到新行號。",
    "result": "兩個 `>=` 改成 `>` 的變異各讓測試紅一個；docs-check 裡本分支造成的 moved 已清，快速套件仍是同樣六個鄰座造成的紅燈。",
    "decide": "是否進 Verify 重驗。",
    "risk": "skills 兩頁的引文是改成現行措辭而非行號移動；沒在乾淨樹上重跑套件。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 邊界測試與引用行號已補修，進 verify 重驗嗎？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "進 verify：重驗兩個邊界變異與引用行號；快速套件 8762 過、6 敗，同 verify 時那六個鄰座造成的。"},
        {"label": "Stay in Build", "description": "留在 build：再檢查 docs-check 剩下的 moved 是否真的與本分支無關。"},
        {"label": "暫停", "description": "先停在這裡；改動在工作樹未提交，commit 檔已備好。"}
      ]
    }
  ],
  "next": "進 verify 重驗邊界變異與引用行號。"
}
```
