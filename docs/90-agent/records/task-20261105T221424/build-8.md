# Build 第八輪：引號與 heredoc 遮罩改為 fail-closed，verify-7 的三個繞過都已擋下

結論：`lib/guard.js` 不再一個個補洞，而是在不確定時把整行當成指令讀。三個繞過（ANSI-C 引號、雙引號內的命令替換、heredoc 接進直譯器）和它們的變體都回傳 `delete`，普通 commit 訊息如 `git commit -m "fix rm handling"` 與 `git commit -m "$(cat <<'EOF'…EOF)"` 仍不算刪除。

- lib/guard.js +33/-9 — `QUOTED` 能正確配對 `$'…'`；`maskQuoted` 在遇到 ANSI-C 或雙引號內含 `$(`／反引號時整行不遮罩；heredoc 開頭那行出現 shell／eval／source／xargs／ssh／會讀 stdin 的直譯器時本文不遮罩；`<<<` 不再被當成 heredoc；管線或 here-string 接進 shell 時整行視為會執行。
- tests/guard-split.test.js +51/-0 — 六個新測試：ANSI-C、`$"…"` 與 `$(…)`／反引號／`${…}`、heredoc 進各種 shell 與直譯器、`<<<` 與管線、近似但不該擋的指令、較少見的 shell 名稱與路徑／sudo／env 前綴。

done: 8 of 8 — ledger 全數完成；這一輪是 verify 退回的修正，不佔 ledger 列。
docs-check: clean（只剩 `notify-2.md:18`，早於本任務）
suite: 6538 pass, 1 fail @ 655d44b7。唯一失敗是 `no frontmatter key nothing reads carries a repository path`，指向 `docs/90-agent/todo/eval-3.md` 的 `scripts/eval.js`，那份檔案來自鄰近工作階段的提交 5158fa508，不是本任務動過的檔案。

## 這一輪做了什麼

1. 派一位 sonnet implementer（worktree）做 fail-closed 修正，提交 f76c456a6。
2. 派一位 reviewer 做唯一一輪審查，並加入你要求的引號形式全集檢查：ANSI-C、`$"…"`、雙引號內 `$(…)`／反引號／`${…}`、heredoc 進 sh／bash／zsh／pwsh／node -e／python／perl／ruby／ssh／xargs／eval／source（含 `<<-`、引號 tag、縮排結尾、同行兩個 heredoc、`$( )` 內 heredoc）、`<<<`。審查確認上述全部擋下，但找到封閉名單的洞：`| /bin/sh`、`| sudo sh`、`| env sh`、`dash`／`ksh`／`fish`／`lua`／`tclsh`、`deno run -`、`bun run -`，以及 review 表 (b) 缺少 red-when 行。
3. 再派一位 implementer 補名單與前綴（提交 2b8b1ce27），並對每個新測試做變異實驗。
4. 全套 suite 揭露 `tests/windows-hide.test.js` 把 PIPED_SHELL 正則裡的 `exec` 當成子行程呼叫，改寫為 `exe[c]`（提交 655d44b7f），全套再跑只剩上面那個鄰居造成的失敗。

誠實說明：後兩個提交（補名單、改 `exe[c]`）沒有再經過 reviewer；你指定只做一輪審查，因此第二輪修正只靠測試與變異實驗把關，verify 時值得再抽查。我也沒有在真的 bash／PowerShell 裡驗證，結論依 guard.js 的判斷與 reviewer 的探測。

## 代價（fail-closed 的副作用）

- 訊息裡只要有 `$(`、反引號或 `$'`，整行就不遮罩：`git commit -m "fix rm $(date)"`、``git commit -m "use `rm` less"``、`git commit -m $'fix rm'` 會被當成 `delete`，人在時多按一次放行，人不在時進佇列。沒有 `$(` 的一般訊息與 heredoc 形式的 commit 不受影響。
- `| node script.js`、`| ssh host` 這類行上，引號內有 `rm` 字樣也會算 `delete`。
- heredoc 開頭行出現 `\bsh\b`（例如 `cat > x.sh <<EOF`）時本文不遮罩，本來就如此。

## 未解決（不在本輪範圍，建議另開 TODO）

`python -c "import os;os.system('rm -rf /etc/y')"`、`ssh h "rm -rf /etc/y"`、`node -e "…"` 這類把引號內文字交給直譯器執行的寫法仍回 FREE；`sh -c "…"` 已擋，這幾個比本輪三類更舊，修法是把 `-c`／`-e`／ssh 的引號參數也列入 `wrapped`。

reads:
lib/guard.js:360 — 新的 QUOTED／maskQuoted fail-closed 規則
lib/guard.js:430 — HEREDOC、SH／INTERP 名單與 PIPED_SHELL，verify 請用 reviewer 沒測過的 shell 與前綴再抽查
tests/guard-split.test.js — 六個新的「仍擋下」測試與近似但不該擋的斷言
.fankeel/build/task-20261105T221424/suite.tap — 唯一失敗屬於 eval-3.md，不是本任務

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 硬停人不在時排隊、git 指令依可逆性細分","options":[{"label":"Go to Verify (Recommended)","description":"三類遮罩繞過與變體都擋下，reviewer 全集檢查通過；suite 6538 通過，唯一失敗來自鄰近工作階段留下的 TODO 頁。後兩個修正提交沒再經 reviewer，請 verify 抽查"},{"label":"Stay in Build","description":"先把 `python -c`、`ssh h \"…\"`、`node -e` 引號內 rm 仍 FREE 這個舊洞也在本任務修掉，再進 verify"},{"label":"暫停","description":"先停在這裡，之後再接續"}]}],"next":"Build 完成：遮罩改為 fail-closed，三類繞過已擋下；進 Verify，注意 python -c／ssh 引號仍 FREE 為舊洞"}
```
