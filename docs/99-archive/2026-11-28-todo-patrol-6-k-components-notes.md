# K components — notes for the plan session

## 1. Three index lint lines: K reads files other groups own

`ledger.js --plan <index> lint` prints three lines for K, all of them `Read:` and none `Modify:`:

- `lib/designtraits.js` (E): Task 2's test reads `SCENES` (:16) to check that no component word is a scene word. It also checks that the file does not contain `reference/components`.
- `tests/design-rules.test.js` (D): Task 2's test takes `TAGS` (:13) with a regex.
- `skills/fankeel-design/design-guide.md` (D): Task 2's test checks that it does not contain `reference/components`.

K already waits for E, and E waits for D, so the files are settled before K starts. To clear the lines, add three rows to `## 共用介面`:

- `lib/designtraits.js` `SCENES`, from E to K
- `tests/design-rules.test.js` `TAGS`, from D to K
- `skills/fankeel-design/design-guide.md` (text only), from D to K

## 2. Task 1 has no test file of its own

The row owns one test file, `tests/brief-components.test.js`. If all three tasks wrote it, plan lint would print `written by Tasks 1, 2, 3`. So the card tests sit in Task 2, after all five cards exist, and Task 1 checks itself with a `node -e` count. To give Task 1 a red-first test, add `tests/components-cards.test.js` to K's owns. Then move Task 2's four card tests into it, under Task 1 and Task 2.

## 3. The completion condition 「首批卡片依 census 的 44+7 條分好」 is only partly checked

- ux_snacks: the cards follow E's notes §1 classification against ui-guide.md line numbers. One rule was dropped: text-field's ":246 only mark optional fields". ux_dose itself disagrees there (#3/#78 asterisk against #9/#98 optional), so I left it out of the card.
- ux_dose: the census's 7 single-component rules (census :262) are never listed one by one. The cards take 3 rules from `docs/90-agent/judgements/2026-11-09-ux-dose-extract.md:136-137`: show-password instead of confirm-password, toggle for a binary choice, and modal only for two options or fewer. I did not check these against the census's 7, so the 44+7 still has no reconciliation.
- The judgement's own figures disagree: 44/7 in one place, 49/8 in another (judgement :149). That is still open.

## 4. Outside K's owns

- `docs/README.md` does not link the new `docs/90-agent/reference/components/` pages. If docs-audit flags them as orphans, the row that owns `docs/README.md` has to add the link.
- The judgement put the cards at `skills/fankeel-design/reference/components/`. The index moved them to `docs/90-agent/reference/components/`, and `COMPONENT_DIR` in `lib/plantasks.js` resolves that path. Dist must keep shipping `docs/90-agent/reference/`. E's notes say it does today.
- The implementer's second route, "prefix plus task text at the end of the prompt" (`agents/fankeel-implementer.md:18-20`, judgement :148), carries no cards. Under the design `prefix()` does not change. The Workflow route goes through `writeBrief`, so it does carry them. Whether a session pastes raw task text without `brief <n>` was not checked.
- `skills/fankeel-plan/SKILL.md` does not mention `**Components:**`. Per the design, the field is explained only in `agents/fankeel-planner.md` and in the lint message.
