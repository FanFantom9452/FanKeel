# Verify 第七輪：build-7 的四類修正成立，但引號遮罩仍有三個繞過，送回 build

結論：build-7 要修的四類（cd 類、scratch 根目錄、git 選項、跳脫引號）全部成立；但我自己以對抗方式跑了約 65 條變體，找到三個仍然放行的刪除，都出在 `maskQuoted` 把「shell 其實會執行」的文字遮掉。這不是 build-7 新造的洞（`$(...)` 與反引號在雙引號內、heredoc 接管線是舊的），但 ANSI-C 引號是跳脫處理後才出現的新形狀，所以送回 build。我沒有派 adversary 或第二位 reviewer，探測全由本階段直接呼叫 `preanswerHit` 完成；未在真 bash／PowerShell 驗證，結論只依 guard.js 的判斷。

```
$ node scripts/suite.js --session f5b464d1-… --fast
suite: 6532 pass, 1 fail @ 0153c87a
$ node --test tests/guard-split.test.js
ℹ pass 17  ℹ fail 0
$ node scripts/docs-check.js
bare-code: docs/90-agent/todo/notify-2.md:18  "a233443d" stands where its name should be
```

- 免費刪除白名單（`rm -rf /tmp/x`、`$TMP/x`、`.fankeel/tmp/x`、`.fankeel/build/…/a.txt`、`cd <worktree 內絕對路徑> &&`）— held；重跑 verify-6 探針，FREE 欄只剩預期項目，`rm -rf /tmp/`、`/tmp/.`、`$TMP/` 已轉為 hit。
- cd／pushd／popd／Set-Location／sl／chdir：只有 worktree 內單一前導 `cd <絕對路徑> &&` 放行；主樹、`cd /etc`、`cd &&`、雙 cd、`(cd …)`、`{ cd …; }`、`..` 逃出皆 hit — held。
- scratch 根目錄單獨（`/tmp/`、`/tmp/.`、`$TMP/`）— held。worktree 內相對的 `.fankeel/tmp/`、`.fankeel/build/` 仍放行，build-7 已說明與 `git clean` 一致，我認為可接受。
- git 長選項：`git --no-pager|-C x|-c a=b|--git-dir x` 加 push／merge／branch -D／stash drop／clean 皆 hit，`git --no-pager log`、`git -C x status` 仍放行 — held。worktree 內 `git -c … clean`、`git -C x reset --hard` 仍 FREE，與無選項的 `git clean` 一致；`-C` 指向絕對路徑、`..`、`--work-tree` 皆 hit。
- 跳脫引號：`echo "a \" ; rm …"`、`"x\\\" …"`、`\"`、`'\'`、PowerShell 反引號跳脫皆符合 shell 實際配對 — held。
- docs: none（docs-check 只剩 notify-2.md:18，早於本任務）
- fixed here: none
- adversary（我自己執行，三項仍放行 → build）：
  1. ANSI-C 引號：`echo $'a\'b' ; rm -rf /etc/y ; echo $'c'` 回 FREE。bash 的 `$'…'` 內 `\'` 是跳脫，但 `QUOTED` 把 `'a\'` 當一對，之後 `' ; rm … $'` 被當作引號遮掉，rm 實際會執行。
  2. 雙引號內的命令替換：`echo "$(rm -rf /etc/y)"`、`echo "a `rm -rf /etc/y` b"`、`echo "${x:-$(rm -rf /etc/y)}"` 皆 FREE（`maskQuoted` 只在反引號緊鄰引號時才停用）。舊 bug，建議一併修：雙引號內有 `$(`、`` ` `` 時不遮罩。
  3. heredoc 接管線：`cat <<EOF | sh` 換行 `rm -rf /etc/y` 換行 `EOF` 回 FREE，因 `HEREDOC_SHELL` 只看 `<<` 之前的文字。

reads:
lib/guard.js:360 — QUOTED 與 maskQuoted，三個繞過都在這裡
lib/guard.js:376 — maskHeredocs／HEREDOC_SHELL 只看 `<<` 前的文字
tests/guard-split.test.js — 補上三類的「仍擋下」斷言
C:/Users/user/AppData/Local/Temp/cmds7.txt — 本輪探測用的 65 條指令

```json gate
{"questions":[{"header":"Verify→Build","question":"Verify -> Build | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Back to Build (Recommended)","description":"上一輪 build 四類修正都成立，但 ANSI-C 引號、雙引號內的 $(…) 與反引號、`cat <<EOF | sh` 三種寫法仍讓 rm 被當作引號文字而放行，需補遮罩規則與測試"},{"label":"Stay in Verify","description":"先請 reviewer 對三個繞過再獨立複審一輪，再決定是否送回 build"},{"label":"Go to Land","description":"接受三個繞過為已知風險直接 land；它們需要刻意構造的指令，但會讓刪除在人不在時照跑"},{"label":"暫停","description":"先停在這裡，之後再接續"}]}],"next":"Verify 發現遮罩三個繞過（ANSI-C 引號、雙引號內命令替換、heredoc 接管線），建議回 Build 修"}
```
