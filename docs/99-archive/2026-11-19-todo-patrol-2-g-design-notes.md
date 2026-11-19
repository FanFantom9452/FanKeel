# G 組 notes

## owns 要加三個檔

G 組計畫寫到三個不在 index `owns` 欄的檔，請把它們加進 G 列的 owns（其他組都沒列它們，不會撞）：

- `docs/01-guide/profile.md` — Task 1。`tests/profile-table.test.js:13` 要這張表等於 `node scripts/profile-table.js` 重生成的結果，新鍵不重生成就紅。
- `docs/90-agent/reference/profile-keys.md` — Task 1、Task 2。`tests/hook-reads-profile.test.js:43-62` 要 `KEYS` 每個鍵恰好一列、引用的 `path:line` 寫著那個鍵。
- `tests/skill-size.test.js` — Task 2、Task 3（Test:）。`fankeel-design` 上限 19400，HEAD 7242569bf 量得 19365；Task 2 後約 20069、Task 3 後約 21003，上限依序調到 20100、21100。`fankeel-audit` 改完約 21960，仍在 22000 內，不動。

## 為什麼拆成三個 task

判決把第 4 條排成一個 task（profile.js、design SKILL、designtraits.js），並說若有「每個 key 都要有文件」的檢查就拆。有兩個（上面兩個測試），加上兩份文件後是五個 Modify，所以：

- Task 1：`lib/profile.js`、`docs/01-guide/profile.md`、`docs/90-agent/reference/profile-keys.md`（列先引 `lib/profile.js:46`，讓 Task 1 自己就綠）。
- Task 2：`lib/designtraits.js`、`skills/fankeel-design/SKILL.md:173-180`、`docs/90-agent/reference/profile-keys.md`（列改引真正的讀者 `lib/designtraits.js:65`、`skills/fankeel-design/SKILL.md:180`）。
- Task 3：判決第 1 條原樣。

三個 task 依序做：1→2 共寫 profile-keys.md，2→3 共寫 design SKILL 與 skill-size 測試。

## 測試檔名

用了你給的兩個：`tests/profile-design-phone.test.js`（Task 1）、`tests/design-traits-phone.test.js`（Task 2，也放 skill 文字與行號斷言）。`tests/survey-miss.test.js`、`tests/survey-module-miss-skills.test.js` 照判決用在 Task 3。

## plan 關卡要使用者知道的一件事

`design.phone` 有 `values`，所以會自動進 `WIZARD_KEYS`，station 精靈會列它；`station-ui/src/lib/profile-setup.ts:66` 的標籤表沒有它的中文名，精靈顯示鍵名。那個檔不在 G 組，本輪不補。
