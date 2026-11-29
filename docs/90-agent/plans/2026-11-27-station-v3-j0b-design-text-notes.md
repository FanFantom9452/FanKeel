# Group J0b notes — names the index does not list

`ledger.js --plan docs/90-agent/plans/2026-11-27-station-v3-index.md lint` prints two lines for this group:

- `group J0b: tests/design-skill-text.js from group J0a is not in 共用介面`
- `group J0b: designSkillText from group J0a is not in 共用介面`

The groups table names `designSkillText(root)` as J0a's interface, but `## 共用介面` has no row for it. Proposed row (the session decides; I did not change the index):

| 名字 | 產出組 | 使用組 | 精確形狀 |
|---|---|---|---|
| `designSkillText` | J0a | J0b | `designSkillText(root: string) → string`, exported from `tests/design-skill-text.js`. It returns the raw text, not flattened. When `skills/fankeel-design/mockup.md` exists, it returns `SKILL.md` with mockup.md's body (frontmatter, title and scope line removed) spliced in just before `### 4. The success criterion`. Otherwise it returns `SKILL.md` alone. |

The J0a plan file was not on disk when this plan was written, so the shape above comes from the J notes file (2026-11-27-station-v3-j-staged-notes.md:34). The J0b plan relies on the return being raw (unflattened) text, because design-user-map's order check uses `indexOf` on it. If J0a flattens, Task 1 step 4 of J0b has to change.
