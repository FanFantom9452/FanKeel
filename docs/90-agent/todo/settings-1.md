---
label: settings
title: 收窄 checkout 與 reset 放行
description: Bash(git checkout *)、Bash(git reset *) 讓 checkout -- <path> 與 reset 靜默執行，收窄或證明 hook 的 ask 優先
state: done
link: .claude/settings.local.json
stamp: 2026-11-06
done:
  at: 2026-11-07
  sha: 295d1b3e2
  disposition: done
  session: 5d0f1b0f-5821-4ba3-847f-99bff972d32b
---

來源：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md。.claude/settings.local.json:19 的 Bash(git checkout *) 與 :43 的 Bash(git reset *) 讓 git checkout -- <path>、git reset --hard 在沒有提示下執行，可能繞過 hook 的 ask。這張只立項，不改該檔。

要做：收窄成 git checkout -b *、git checkout --detach *、git reset --soft *、git reset --mixed *；或用測試證明 hook 的 ask 勝過 allow。

涉及檔案：.claude/settings.local.json。

完成條件：放行規則已收窄，或有測試顯示 hook 的 ask 優先於 allow。

## 完成紀錄

settings.local.json is untracked; edit made in place, no commit

- commit 295d1b3e2
