# Group J0a notes — for the session holding the index

1. `## 共用介面` has no row for what J0a exposes, and the index lint prints `group J0b: tests/design-skill-text.js from group J0a is not in 共用介面` and `group J0b: designSkillText from group J0a is not in 共用介面`. The row to add:

   | `designSkillText` | J0a | J0b | `designSkillText(root: string) → string` in `tests/design-skill-text.js`, `module.exports = { designSkillText }`. With no `<root>/skills/fankeel-design/mockup.md` it returns SKILL.md's bytes unchanged. Otherwise it returns SKILL.md (CRLF→LF) with mockup.md's body (frontmatter, `# ` title and one scope line removed, CRLF→LF, trailing blank lines cut to one `\n`) plus one `\n` inserted just before `### 4. The success criterion`. It throws when the marker is gone. |

2. J0a's Task 1 used to list `skills/fankeel-design/SKILL.md` (owned by J) under `Read:`, and the index lint flagged it as a crossing not in 共用介面. I took the `Read:` line out. The helper reads that file at run time, but no step edits it, and J waits for J0a. If the session would rather keep the `Read:`, it needs a 共用介面 row for `skills/fankeel-design/SKILL.md` (J → J0a, J0b: "the `### 4. The success criterion` marker line").

3. Not checked: the spliced branch on the real move. No mockup.md exists before J lands. Task 1's unit test covers it on a temp root, and J's Task 1 step 3 probe covers it on a `git archive` copy.
