---
label: guard
title: git 指令依可逆性細分硬停
description: HARD_STOPS 對 git 一刀切，可逆的（git rm、branch -d、推 fk/*）也停；改依可逆性分類，並補上漏掉的破壞性指令
state: done
link: lib/guard.js
stamp: 2026-11-06
done:
  at: 2026-11-06
  sha: 655d44b7f
  disposition: done
  session: f5b464d1-4188-432e-9392-cac31bd6b991
---

來源：docs/90-agent/judgements/2026-11-05-slim-quality-away-stops-review.md。lib/guard.js:399-403 的 HARD_STOPS 把可逆與不可逆的 git／rm 一視同仁，人不在時造成不必要的停等，同時 git clean、checkout -- 等真正破壞性的指令沒被分類。

要做：放行 tracked 檔的 git rm、worktree 內 .fankeel/build 或 tmp 底下的 rm、git branch -d、推 fk/* 或新分支；維持硬停 git branch -D、push --force 或 +ref、推 main；新增分類 git clean、git checkout -- <path>、git restore、git stash drop、git worktree remove --force、git reset -q --hard。

涉及檔案：lib/guard.js（HARD_STOPS）與其測試。

完成條件：上列放行與硬停各有一條測試且全過；變異（拿掉任一規則）測試會紅。

## 完成紀錄

git 與刪除指令依可逆性細分：scratch 路徑與 agent worktree 內的刪除以白名單放行，破壞性 git 指令補上分類；git rm、branch -d、推 fk/* 依使用者決定仍排隊。詳見 [任務紀錄](../records/2026-11.md#r-2026-11-06-f5b464d1)

- commit edcfbd15f
- commit 01495b833
- commit 7ca57e402
- commit e25932d4b
- commit 16fca0cdb
- commit f27ff7ef3
- commit b1c4a4597
- commit b17838b54
- commit f0d08e310
- commit b6f7ddaa8
- commit c206a6abb
- commit 4d903183d
- commit 7b2ba7a8a
- commit c2983cf63
- commit dd0c4c593
- commit 864c64248
- commit a92420254
- commit 748605ea9
- commit 3cfafac29
- commit 2bf860440
- commit 17cbf97ea
- commit 40100cbb3
- commit f76c456a6
- commit 2b8b1ce27
- commit 655d44b7f
