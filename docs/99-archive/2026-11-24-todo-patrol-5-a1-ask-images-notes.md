# A1 ask-images — notes for the plan-stage session

## 1. Two docs outside every row's owns go red when `judge.images` lands (Task 1)

- `tests/profile-table.test.js:13-18` needs `docs/01-guide/profile.md` to match `node scripts/profile-table.js`. A new KEYS entry makes it stale.
- `tests/hook-reads-profile.test.js:43-48` needs one row per KEYS key in `docs/90-agent/reference/profile-keys.md`. The cited file has to name `'judge.images'` in quotes (`needle`, :36-41).

Neither path is in any row's owns. My suggestion: add both to A1's owns, and add them to Task 1's `Modify:` with these steps:
- run `node scripts/profile-table.js` to regenerate `docs/01-guide/profile.md`;
- add this row under the `judge.model` row (`profile-keys.md:27`): `` | `judge.images` | `lib/profile.js:47` | /fankeel-ask 抽圖印的 `images:` 行，以及 record 複製哪幾張圖進 git | 一致：`scripts/judge.js` 的 images 與 record 讀 profile，主對話不自己判斷 | ``. Task 1 should cite the real line where it lands. Task 2 could switch the cite to the `imagesMode` line in `scripts/judge.js`.

Until then the plan has Task 1 run both tests and report what is red, without editing either doc.

## 2. A format A2 has to write that is not in 共用介面

`record` takes each image's description from the brief. It uses the first brief line that starts with `圖 k：` or `圖 k:`; a leading `- `, `# ` or `**` is allowed (`askimages.descriptionsOf`, Task 3). If no such line exists, it writes `（brief 沒有寫這張圖的描述）`. A2's SKILL.md brief rule needs each image's paragraph to open with that line, and not as the brief's first line. If you agree, add this to `## 共用介面`.

## 3. Things the shared interface leaves implicit, which this plan pins down

- `--out .fankeel/build/ask/<n>-<slug>` is a path prefix, not a folder. Images go to `.fankeel/build/ask/<n>-<slug>-img-<k>.<ext>`, flat beside `<n>-<slug>-brief.md` (107:61). The skill has to pass the same `<n>-<slug>` to `--out` and to the brief name. `record` finds the images through `<n>-<slug>-images.json`, a manifest written beside the brief, so a brief not named `*-brief.md` gets no `## Images`.
- `url:` lines (the coordinator's change): `url: <stationUrl(root, session, configDir, file)>`. With no `serve.json` this is the route alone, and `url: none` when the file is outside the registry root.
- With profile `local`, `record --git-images` copies nothing. It prints `images: local — --git-images ignored; judge.js images --record <judgement.md> --git <k,...> adds them later` (108:163, read literally).
- `## Images` opens with one lead sentence before the image lines. It says `![圖 k]` images went to git and `[圖 k]` images are only on this machine (it stands in for ask-4 A10's 「只存這台電腦」 mark). The image lines keep the exact shape given in 共用介面.
- Scope of extraction: only the last user message the user actually sent (not isMeta, no tool_result). An image pasted one message before `/fankeel-ask` is not picked up. The judgements leave this open.
