# Audit：worktree gc

```
node <plugin>/scripts/docs-check.js
fankeel docs-check — 3318 markdown files, tree: audience
179 cited with no quote — the line number is not checked
76 references that no longer resolve:
  （多為舊 plan／decision 頁的 gone 與 decision-shape，非本分支）
  gone: docs/90-agent/plans/2026-11-24-worktree-gc-design.md:7  links to ../judgements/2026-11-24-worktree-gc-open-points.md  [plan]
```
（design.md:7 的判決檔在 main 上存在，blob 40c3f6498f4c，合併後就解得開。）

```
node <plugin>/scripts/residue.js
1 path nobody has decided about — not committed, not ignored:
  ===true
3 ignored paths carry weight: .fankeel/build/ 21.4K, .fankeel/map.md 13.7K, .impeccable/ 8.7K
1 directory holds no files at any depth: .fankeel/build/2026-10-09-build-verify-ab
```

```
knip --dependencies · deptry
knip not installed · deptry not installed
```

```
node <plugin>/scripts/docs-audit.js --record
34 reference pages fallen behind · 12 plans look landed · 948 missing from the index · 149 pairs
```
memory-check：clean，4 條 stale 引用（只列，不算失敗）。input-check：fine。survey-miss: 0

發現（壞的排前面）：

- skills/fankeel-land/SKILL.md:489 — claude/* 確認步驟叫 land agent 直接跑 `git worktree remove`，含 junction 的樹會留空殼；沒有 CLI 能走 `removeWorktree`。本分支造成。→ TODO land-19
- docs/90-agent/reference/profile-keys.md:62 — `worktree.limit` 列引用 `lib/profile.js:365` 並比對 `worktrees:`，兩者都不對。本分支造成。→ 已修（:364、`worktreeLimit`）
- docs/02-architecture/pipeline.md:1286 — `residue.js:351` 已移到 :357。本分支造成。→ 已修；:1284 的 :311→:321 原本就差一行，一起修
- skills/fankeel-land/SKILL.md:462-463 — 沒交代 `land.js clean` 印出 `unregistered … still on disk` 時該怎麼辦（scripts/land.js:359）。漏寫。→ TODO land-20
- docs/90-agent/reference/registry.md:966 — `## What orient reports` 沒寫 orient 新印的 `worktrees:` 行。漏寫。→ 已修
- docs/02-architecture/pipeline.md:1290 — 「nothing is ever deleted by it」，但 `--sweep` 在本分支之前就會刪。舊錯。→ 已修
- docs/90-agent/reference/rationale-audit.md:57 — 「It never deletes.」說的是整支 scanner。舊錯。→ 已修
- skills/fankeel-audit/SKILL.md:88-92 — residue 一節沒提 `--sweep`、`--dry-run`。舊的漏寫。→ TODO audit-14

修正已提交：32efe9058（四頁＋三條 TODO＋.fankeel/audit.json）；docs-check 對這四頁不再報 moved。

adversary: 推翻 3 條為「本分支之前就錯」（pipeline.md:1290、rationale-audit.md:57、pipeline.md:1284）；其餘 5 條成立
prompt lens: none
routed: land — land-19（claude/* 改走 removeWorktree）、land-20（clean 的 unregistered 行）；audit — audit-14（audit skill 的 residue 一節）
clean: docs/01-guide/scanners.md、docs/03-decisions/2026-11-11-land-close-residue.md、docs/90-agent/records/2026-11.md、docs/90-agent/reference/rationale-build.md、agents/fankeel-brain.md、development.md、away-stops.md、getting-started.md、tailscale-setup.md、statusline.md、sources.md、subagents.md（worktree 相關處）

未查：subagents.md:645 等過長行只讀了片段；registry.md 974 行之後沒讀完；land.js 印 unregistered 時的結束碼只讀程式（land-20 照 0 寫）；land skill 兩處因 33400 byte 上限沒在這裡修。

```json gate
{
  "plain": {
    "done": "做了什麼：四個 reader 讀了 worktree gc 動到的文件，一個對抗審查逐條推翻；修了四頁、開了三條 TODO，都已提交到這個任務的分支。",
    "result": "結果：8 條發現裡 5 條是本分支造成或漏寫，3 條是之前就錯的；四頁已修好，land skill 兩處和 audit skill 一處記成 TODO land-19、land-20、audit-14。",
    "decide": "要你決定：要不要進 land（跑完整 suite、升版、合併進 main）。",
    "risk": "還沒驗過或有風險：land skill 的 claude/* 步驟照舊會在 junction 樹留空殼，因為檔案已到 33400 byte 上限，所以改成 TODO；修正後只跑了 docs-check，完整 suite 留給 land。"
  },
  "questions": [
    {
      "header": "Audit→Land",
      "question": "Audit -> Land | fankeel : worktree gc，收下審查結果、進 land 嗎？",
      "options": [
        {
          "label": "Go to Land (Recommended)",
          "description": "收下 8 條發現：四頁已修（32efe9058），land-19、land-20、audit-14 留待之後；land 跑完整 suite、升版、合併 fk/c0702a43。"
        },
        {
          "label": "Stay in Audit",
          "description": "現在就修 land skill 兩處（land-19、land-20），要在同一份 SKILL.md 刪掉等長的字，並替 residue.js 加刪除單一樹的旗標。"
        },
        {
          "label": "暫停",
          "description": "停在 audit；next 設成「進 land」，修正都已提交，只剩未追蹤的 ===true。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "Audit 完成，四頁已修、三條 TODO；等你決定進 land。"
}
```
