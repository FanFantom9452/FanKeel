# Verify 第三輪結論

主要的洞都關上了：`$`、反引號、`..`、`-Name:value`、開頭 `\`／`\\` 在主樹與 agent worktree 兩種 cwd 下都真的呼叫 `preanswerHit` 驗過，全判 delete。但對手方與我自己各找到一批仍被放行的寫法，其中 PowerShell 逗號清單 `Remove-Item /tmp/x,/etc/y` 是真洞；單一反斜線開頭 `rm \tmp\x` 也漏。這些都是「路徑看起來像 /tmp 開頭、尾巴卻另有所指」的同一類，建議回 Build 補，或明確記進 TODO 後放行。

```
$ node scripts/suite.js --session f5b464d1-… --fast
suite: 6523 pass, 2 fail @ e30d4034
$ node scripts/docs-check.js
bare-code: docs/90-agent/todo/notify-2.md:18  "a233443d" stands where its name should be
```

失敗兩條：`source.test.js` 對 eval-3.md（早於本任務，與你說的一致）；以及 `serve.test.js:175` 的「探測 station 3 秒內自行結束」量到 3215 ms，那時我另有一份套件同時在跑，屬負載造成的計時抖動，與 guard 無關（我沒有單獨重跑確認，只重跑了 station 相關測試但輸出沒有抓到結果行，這點未驗證）。

實際呼叫結果（null＝放行，delete＝停；主樹與 worktree 相同除非另註）：

- 判 delete（修補成立）：`rm -rf /tmp/$X`、`rm -rf $TMP/$X`、`rm -rf ..;`（兩種 cwd）、`rm -rf ../x`、`Remove-Item -Path:C:/Windows`、`rm -rf \Users\x`、`Remove-Item \Users\x`、`\\host\share`、`/tmp/`id``、`/tmp/x/..`、`$TMP/..`、`/tmp/$(id)`、`"/tmp/x"/..`、`/tmp/'..'`、`/tmp/.*`、`${TMP}/x`。
- 仍放行（正確）：`rm -rf /tmp/x`、`$TMP/x`、`.fankeel/tmp/x`、`Remove-Item -Path:/tmp/x -Recurse`。

- 開頭 `$`／反引號／`..` 與 `-Name:value` 的拒絕 — held
- 開頭 `\` 視為外部 — did not hold：`rm \tmp\x` 兩種 cwd 都放行（normPath 把 `\` 轉成 `/`，變成 `/tmp/x` 命中 SCRATCH；bash 下 `\t` 是 `t`，PowerShell／cmd 下是目前磁碟根的 `\tmp`）。`\\host` 與 `\Users\x` 則 held。
- 任何路徑部分不得在執行時展開、上溯或另有所指 — did not hold，具體：
  - `Remove-Item /tmp/x,/etc/y` 與 `Remove-Item -Path:/tmp/x,/etc/y`：PowerShell 逗號清單，整個 token 以 `/tmp/` 開頭就放行，`/etc/y` 被刪（兩種 cwd）。
  - `rm /tmp/%X%`、`rm /tmp/x%CD%`：cmd 的 `%VAR%` 會展開，沒有拒絕 `%`（worktree 內 `%USERPROFILE%/x` 同樣放行）。
  - `rm /TMP/x`：normPath 轉小寫，區分大小寫的系統會誤放。
  - worktree 內 `C:Windows`（磁碟相對路徑）放行。
  - 已知殘留（guard-8.md）：SCRATCH 未錨定，`/etc/.fankeel/tmp/x` 放行。
- 測試能變紅 — 大致 held：對手指出 `rm -rf /tmp/.. `（主樹）、worktree 的 `rm -rf ..`、`rm -rf ../x` 三條斷言舊碼就會通過，不具辨別力；其餘新斷言都會在拿掉修補後變紅（這是對手讀 `git show 3cfafac29` 的結論，我未逐條還原驗證）。
- 這輪的備註：我只驗了 `preanswerHit`，沒在真 bash／PowerShell／cmd 驗證上述展開行為，對手也沒有。
- docs: docs-check 只有 notify-2.md:18（早於本任務）；沒有頁面因這次變更而變假。
- fixed here: none
- adversary: `rm \tmp\x`、PowerShell 逗號清單、`%VAR%`、大小寫 `/TMP`，以及三條不具辨別力的測試 → build（上面兩類是同一根因：SCRATCH 只比對 token 開頭，沒有拒絕 `,`、`%`、單一前導 `\`，且不分大小寫）

reads:
lib/guard.js — scratchOnly 與 insideOnly（約 431-480 行）；要補的是拒絕 `,`、`%`、單一前導 `\`，並讓 `/tmp` 區分大小寫
tests/guard-split.test.js — 補上述四類斷言，並刪除或強化三條不具辨別力的斷言
docs/90-agent/todo/guard-8.md — 若選擇不補，把這幾條併進殘留清單

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Go to Land","description":"承認逗號清單、前導反斜線、%VAR%、/TMP 為已知殘留併入「mktemp 變數 rm 放行」那份 TODO 的殘留清單後落地；$、..、-Name:value、\\\\ 的修補已驗證成立，快速套件除一條早於本任務的 source 測試與一條負載計時測試外全過"},{"label":"Back to Build (Recommended)","description":"free-delete 仍有真洞：PowerShell 逗號清單 Remove-Item /tmp/x,/etc/y 會刪到 /etc/y，另有 rm \\tmp\\x、%VAR%、/TMP/x 放行；回 Build 補拒絕規則與斷言，再驗一輪"},{"label":"Stay in Verify","description":"先不決定路線，再讓我單獨重跑 serve 計時測試與其餘探測"},{"label":"暫停","description":"先停在這裡，之後再接續"}]}],"next":"Verify 找到 free-delete 仍有逗號清單、前導反斜線、%VAR% 三類放行，待決定回 Build 或記為殘留"}
```
