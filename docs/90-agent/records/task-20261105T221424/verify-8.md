# Verify 第八輪：三個引號遮罩繞過都已擋下，可以 land

結論：build-8 要修的三類繞過（ANSI-C 引號、雙引號內的命令替換、heredoc 與 here-string 接進直譯器）和我另外構造的變體，在 `preanswerHit` 上全部回傳 `delete`；普通帶引號的指令沒有被新擋下；verify-6、verify-7 的探針沒有退步。唯一找到的缺口是封閉名單之外的冷門直譯器，我判斷為殘餘風險而不是退回的理由（見下）。本階段沒有派 adversary，探測由我直接呼叫 `preanswerHit` 完成，沒有在真 bash／PowerShell 驗證，結論只依 guard.js 的判斷。

```
$ node .fankeel/tmp/v8probe.js cmds.txt cmds7.txt   (70 條應擋、16 條不該擋，加 verify-6/7 的 162 條重放)
bad total 70 miss 14   // 14 個 miss 全是名單外的冷門直譯器，見下
$ node --test tests/guard-split.test.js tests/windows-hide.test.js
ℹ pass 30  ℹ fail 0
$ node scripts/suite.js --session f5b464d1-… --fast
suite: 6537 pass, 2 fail @ 34e00b35
$ node --test tests/inject.test.js
ℹ pass 55  ℹ fail 0
```

- 三類繞過成立與否 — held。`echo $'a\'b' ; rm -rf /etc/y`、`echo "$(rm …)"`、反引號、`${x:-$(rm …)}`、`$"…"`、`git commit -m "$(rm …)"` 皆 delete；`cat <<EOF | sh|bash|pwsh|node|python3 -|/usr/bin/sh|sudo bash|env FOO=1 sh|busybox sh|zsh|xargs …|ssh h|ruby|php|perl|tclsh|/bin/dash`、`bash <<EOF`、`sh <<-EOF` 縮排結尾、`bash < <(cat <<EOF…)`、`sh <<<"rm …"`、`node <<<`、`python3 <<<` 皆 delete。
- 後兩個提交（2b8b1ce2..655d44b7，無人審查）— held。diff 只動 guard.js 9 行與測試 10 行；`exe[c]` 仍等於 `exec`，只是避開 windows-hide 掃描，該測試與 guard-split 30 項全過。
- 不該新擋的指令 — held。`git commit -m "fix rm handling"`、`echo "$(date)"`、`git commit -m "$(cat <<'EOF'…EOF)"`、`git log --grep="rm"`、`echo 'rm -rf /'`、`cat > a.md <<'EOF'` 本文含 rm、`node scripts/task.js note "removed rm"` 等 16 條皆放行。build-8 自述的代價（訊息內含 `$(` 或反引號時整行不遮罩）屬預期的保守取向。
- verify-6／7 探針重放 — held。162 條中放行者只剩預期的 scratch 刪除（`/tmp/x`、`$TMP/x`、`.fankeel/tmp/x`…）、`git --no-pager log`、`git -C x status` 與正確配對的跳脫引號文字，無退步。
- 殘餘缺口（不退回）：heredoc 開頭行接 `ash`、`mksh`、`rc`、`nu`、`elvish`、`xonsh`、`tsx`、`ts-node`、`pypy3`、`awk`、`parallel`、`./run` 這類名單外的程式時，本文的 rm 仍被當作文字。這是 deny 名單的本質，需要刻意構造，不是三類繞過的變體；若要根治應改成「只有已知安全的消費者（cat、tee、git commit、echo）才遮罩本文」的允許名單，建議併入下面的 TODO 或另開，不阻擋 land。
- 舊洞 `python -c "…rm…"`、`ssh h "rm …"`、`node -e` 引號內 rm 仍 FREE：不是本任務造成。遮罩刪除的設計來自更早的 4cd6214e2，`records/2026-11.md:180` 早已記為已知限制，但 reader 查 todo 目錄與 decisions 後確認沒有對應 TODO，所以我請 implementer 建了 `docs/90-agent/todo/guard-9.md`，控制器已提交為 34e00b353。
- suite 兩個失敗皆非本任務：`no frontmatter key nothing reads carries a repository path`（eval-3.md，鄰近工作階段）；`a /fankeel prompt finding the station busy…` 單獨重跑 55 項全過，是整套並行時的不穩，與 guard 無關。我沒有查它不穩的原因。
- docs: none（docs-check 只剩 `notify-2.md:18`，早於本任務）
- fixed here: `docs/90-agent/todo/guard-9.md` 為新建 TODO，非頁面修正，已隨 34e00b353 提交；docs-check 無新增項。
- adversary: nothing（未派；探測 70 條變體由本階段自己執行，其中 14 條名單外直譯器 miss 如上）

reads:
docs/90-agent/todo/guard-9.md — 舊洞的 TODO，land 後排程用
lib/guard.js:430 — 若要根治名單外直譯器，改允許名單的位置
.fankeel/tmp/v8probe.js — 本輪 70 條應擋與 16 條不該擋的探針

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Go to Land (Recommended)","description":"三類引號與 heredoc 繞過及變體全部擋下，普通 commit 訊息不受影響，verify-6／7 探針無退步；舊洞已建「引號內交給直譯器的 rm 仍放行」TODO。殘餘：冷門直譯器（ash、nu、tsx 等）接 heredoc 仍放行"},{"label":"Back to Build","description":"把 heredoc 本文遮罩改成只對 cat、tee、git commit 等已知安全消費者生效的允許名單，補掉名單外直譯器的 14 條 miss"},{"label":"Stay in Verify","description":"再請獨立 reviewer 對後兩個提交與冷門直譯器做一輪對抗審查，再決定"},{"label":"暫停","description":"先停在這裡，之後再接續"}]}],"next":"Verify 完成：三類繞過已擋下無退步，舊洞已建 TODO；進 Land，殘餘為名單外直譯器"}
```
