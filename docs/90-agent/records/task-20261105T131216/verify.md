# Verify 結論

結論：三項改動都成立，沒有需要退回 build 的項目。input-check 現在實際印出各 stage 注入區塊大小、orient.js 與 `task.js start` 的輸出大小；map.md 帶 `generated at HEAD <hash>`。

```
$ node scripts/input-check.js
  injected on every prompt (hook block, sample entry; cap 2,400 chars):
    audit    2,384 chars   (最大，仍在上限內)
  orient.js output, once per session: 3,149 chars  ~1,087 tok
  task.js start output, once per task: 3,840 chars  ~978 tok
```

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session a92db0b1-6c41-430e-9ae7-34a881189e3b --check
suite: suite ran the fast set at 6ea039d2 — land runs everything
```

```
$ node --test tests/input-check.test.js tests/map.test.js   (adversary 執行)
51 pass, 0 fail
```

- input-check 印出三項量測，量不到時印 `not measured` — held（實跑輸出如上）
- map.md 帶 HEAD hash，scripts/map.js 不再說 `cannot be stale` — held（lib/map.js:395、scripts/map.js:54）
- 新測試會因行為移除而變紅 — held（adversary 依方法讀過：區塊大小行、兩個 `not measured`、真實 spawn、git 內外的 HEAD 行都各有斷言；我沒有自己做 mutation）
- docs: none（docs-check 殘留項目都不在本次改動的頁面）
- fixed here: none，docs-check 未因本次新增缺漏
- adversary: nothing（reviewer 一個 dispatch；安全面向：`execFileSync` 皆固定參數、無 shell、暫存目錄在 finally 清除）

未能確認：我只看到 `--fast` 的紀錄（6ea039d2），整套留給 land；`tests/map.test.js:472` 在系統暫存目錄位於 git repo 內時是否仍通過，沒有檢查；`.claude/worktrees` 內的副本沒查。`.fankeel/map.md` 目前尚未含 HEAD 行，要等 land 重新產生。

reads:
scripts/input-check.js — 量測與 `not measured` 分支（約 188-205、265-270 行）
lib/map.js — headHash 與表頭

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 三項量測與 HEAD hash 都驗證成立，進收尾嗎？","options":[{"label":"Go to Land (Recommended)","description":"快速套件有紀錄、adversary 回 nothing、docs-check 無新缺漏；land 會跑完整套件並重產 map.md。"},{"label":"Stay in Verify","description":"還想多驗一項，例如自行做 mutation 或檢查 worktrees 副本，請說明是哪一項。"},{"label":"暫停","description":"先停在這裡，之後再回來收尾。"}]}],"next":"Land：跑完整套件、重產 map.md 並收工。"}
```
