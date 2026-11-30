---
label: record
title: migrate.js 跨機搬移專案
description: 換機器時 registry 條目、build 目錄、shelf 與 transcript 沒有可搬的路徑；本機 527 筆條目已有 296 筆指向不存在的 configDir
state: done
link: scripts/task.js
done:
  at: 2026-11-10
  sha: 93e36a682
  disposition: done
  session: 84f2054f-63d1-4b41-a366-693c783a6db2
---

來源：docs/90-agent/judgements/2026-11-08-whole-project-migrate.md §三。缺口證據：527 筆 registry 條目中 296 筆 configDir 是 C:\Users\Owner\.claude，本機找不到任何 transcript（scripts/task.js:1439）；條目、build、transcript 都不在 git（.fankeel/.gitignore）。使用者已確認所有專案都有 git remote，所以不做 --with-repo。設計：scripts/migrate.js plan | pack | unpack，建在 lib/zip.js、record.js export 的 manifest／sha256 慣例、lib/bundle.js filesOf、lib/shelf.js、task.js adopt 上；pack 去掉 configDir／host／version／worktree，unpack 重算 slug 並寫成 active:false、ended.reason=migrated。第一刀：(1) 新增 lib/slug.js 的 projectSlug(abs)，scripts/memory-check.js:93 改用它；(2) scripts/migrate.js plan --root <r> [--config-dir <c>] 只讀清單，不寫檔；tests/migrate-plan.test.js 依判決 §三「第一刀與測試」段（臨時 root、假 configDir、斷言 configDir: rewrite、別的 slug 下仍找到 transcript、station/ 與 tmp/ 不出現、projectSlug('F:\ymlab\fankeel')==='F--ymlab-fankeel'、projectSlug('/home/u/a.b_c')==='-home-u-a-b-c'）。成功準則共八條：(1) unpack 回 0、數量與 sha256 相符；(2) B 機 task.js show 列為待接手；(3) adopt 在 gitHead 印 no claim changed since handoff，gitHead 不在歷史時明確失敗「先 pull」；(4) conversation.js 在 B 的 configDir 找到 transcript；(5) claude --resume <id> 能開（人工，No conversation found 即失敗）；(6) liveness 列出 0 個來自搬入條目的活鄰居；(7) ZIP 不含 remote.json、peers.json、.credentials.json、serve.json、station/、tmp/、worktrees/；(8) plan 估的大小與實際 ZIP 差距小於 10%。未驗：複製 transcript 後 claude --resume 是否成功官方未寫。

2026-11-09 第一刀已做：lib/slug.js 與 migrate.js plan。剩 Synology 判決修訂的部分：預設打包 bundles/imports/cards/exports、pack --to 以 .zip.tmp 原子改名、unpack --from、plan 時的 Synology preflight、成功標準 9 與 10。條目不關。

2026-11-10 pack 與 unpack 已做：scripts/migrate.js pack --to／unpack --from 與 plan 的 Synology 即時同步警告，通過 tests/migrate-pack.test.js 與 tests/migrate-cli.test.js（成功標準 1、7、8、9 的一部分）。標準 2 至 6 與 10 需要 B 機，仍未驗；落檔以專案資料夾的 basename 命名，因為 B 機的 slug 不同。狀態維持 ready，條目不關。

## 驗收證據

2026-11-30 實跑輸出（record-3.txt，143 行，末 40 行）：

```text
  ...
# Subtest: pack under a synced folder lands in _fankeel-migrate/<name>/, atomically, and unpack reads it back
ok 2 - pack under a synced folder lands in _fankeel-migrate/<name>/, atomically, and unpack reads it back
  ---
  duration_ms: 190.7985
  type: 'test'
  ...
# Subtest: unpack of a ZIP with a changed byte exits 1 and writes nothing
ok 3 - unpack of a ZIP with a changed byte exits 1 and writes nothing
  ---
  duration_ms: 185.5
  type: 'test'
  ...
# Subtest: plan warns when Synology syncs .fankeel live, and stays quiet once the blacklist names it
ok 4 - plan warns when Synology syncs .fankeel live, and stays quiet once the blacklist names it
  ---
  duration_ms: 180.3335
  type: 'test'
  ...
# Subtest: plan notes an unreadable Synology config instead of staying silent, and still exits 0
ok 5 - plan notes an unreadable Synology config instead of staying silent, and still exits 0
  ---
  duration_ms: 176.5525
  type: 'test'
  ...
# Subtest: plan notes a blacklist.filter it cannot read instead of crashing
ok 6 - plan notes a blacklist.filter it cannot read instead of crashing
  ---
  duration_ms: 88.9241
  type: 'test'
  ...
1..6
# tests 6
# suites 0
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 1002.7002
```

## 完成紀錄

migrate.js 新增 pack、unpack 與 Synology 預檢，手冊在 migrate.md. 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-09-84f2054f)

- commit 93e36a682
- commit 30b4f2949
- commit 4062366ec
- commit f183b2777
- commit 8f4f8e2ba
