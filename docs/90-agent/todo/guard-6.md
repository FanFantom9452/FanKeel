---
label: guard
title: git 指令依可逆性細分硬停
description: HARD_STOPS 對 git 一刀切，可逆的（git rm、branch -d、推 fk/*）也停；改依可逆性分類，並補上漏掉的破壞性指令
state: ready
link: lib/guard.js
stamp: 2026-11-06
---

來源：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md。lib/guard.js:399-403 的 HARD_STOPS 把可逆與不可逆的 git／rm 一視同仁，人不在時造成不必要的停等，同時 git clean、checkout -- 等真正破壞性的指令沒被分類。

要做：放行 tracked 檔的 git rm、worktree 內 .fankeel/build 或 tmp 底下的 rm、git branch -d、推 fk/* 或新分支；維持硬停 git branch -D、push --force 或 +ref、推 main；新增分類 git clean、git checkout -- <path>、git restore、git stash drop、git worktree remove --force、git reset -q --hard。

涉及檔案：lib/guard.js（HARD_STOPS）與其測試。

完成條件：上列放行與硬停各有一條測試且全過；變異（拿掉任一規則）測試會紅。
