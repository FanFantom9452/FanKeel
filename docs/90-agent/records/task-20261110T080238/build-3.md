# Build 第三輪

- lib/registry.js +38/-3 — configDirOf、rootsPath、readRoots 搬進來，rootFor 不再內聯 require profile.js／station.js，profile↔stages 迴圈恢復獨立成行
- lib/station.js、lib/profile.js — 改從 registry 取這些函式，匯出不變
- tests/inject-machine.test.js +3/-1 — isShort 量長度時把 checkout 路徑換成固定字串
- skills/fankeel-build/SKILL.md +1 — 審查範本 Part 2 加一句
- tests/skill-size.test.js — fankeel-build 上限 43300 改 43800

done: 無計畫，檔案表兩列皆完成（提交 335eee1..ff56e42）
docs-check: 2048 個 md 檔有 67 筆「引用無引文」提示，皆非本輪新增，未動

## 成因
- map-reading-order：a6be73ea4 在 rootFor 內聯 require，把兩個匯入迴圈併成大圈。
- inject-machine：短區塊內嵌 PLUGIN_ROOT（checkout 路徑）。主樹長 1577，worktree 路徑多 28 字元成 1605，超過 1600 的上限。實測，非猜測。分支沒有讓區塊變長。

## verify 抓到而 build 審查沒抓到的
build 的審查只跑被改檔案的測試。verify 跑整個套件，才抓到（一）全庫匯入迴圈不變量，（二）只在 worktree 長路徑紅的長度測試。檢查已加進審查範本 Part 2：新增 require 要跑 map-reading-order，被動到的測試要在 worktree 路徑下跑。

## 沒做／沒查
- 本輪沒派獨立審查者，diff 由我自己讀過；實作者回報 77 通過，我另跑 inject-machine 與 map-reading-order 共 10 通過。
- 完整 `node --test tests/*.test.js` 已跑完，約 15 項紅，名單見回覆，未查成因；`suite.js --fast` 因 worktree 內查無本 session 的登錄而沒跑。
- 新增的審查句約 493 位元組，超過原定 450。

reads:
F:/ymlab/fankeel-dist/.fankeel/worktrees/cc362cec/lib/registry.js — rootFor 與搬入的函式
F:/ymlab/fankeel-dist/.fankeel/worktrees/cc362cec/tests/inject-machine.test.js — isShort 新寫法
F:/ymlab/fankeel-dist/.fankeel/worktrees/cc362cec/skills/fankeel-build/SKILL.md — 審查範本新增句

```json gate
{
  "plain": {
    "done": "把 roots.json 讀取搬進 registry.js 拆掉匯入迴圈，並讓短區塊測試不再受 checkout 路徑長度影響。",
    "result": "兩個只在分支紅的測試改為綠，相關測試 10 通過。",
    "decide": "是否進入 verify 重跑完整套件。",
    "risk": "完整套件在 worktree 跑完有約 15 項紅（brief、gatereport、ab-brain-tally、pin 系列等），未查是否本分支造成或主樹也紅；本輪修的兩個測試不在其中。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 兩個分支專屬紅測試已修，進 verify 重跑完整套件？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "由 verify 跑完整套件確認沒有別的紅；本輪兩個測試已單跑通過。"},
        {"label": "Stay in Build", "description": "先在本階段補派獨立審查者並讀完整套件結果，再進 verify。"},
        {"label": "暫停", "description": "先停在這裡，之後再決定。"}
      ]
    }
  ],
  "next": "Verify 重跑完整套件，確認兩個分支專屬紅測試已綠"
}
```
