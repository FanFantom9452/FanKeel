'use strict';
// The design skill's text as the tests that assert it read it. Group J of
// docs/90-agent/plans/2026-11-27-station-v3-design.md §8 moves step 3, the
// mockup, from skills/fankeel-design/SKILL.md into mockup.md beside it; this
// puts mockup.md's body back where step 3 stood, just before step 4, so a
// test's sentences and their order hold on either side of the move.
const fs = require('node:fs');
const path = require('node:path');

const MARK = '### 4. The success criterion';

// mockup.md opens with frontmatter, a `# ` title and one scope line saying
// when to read it (J plan Task 1 step 4). None of that was in SKILL.md.
function stepBody(text) {
    const lines = text.replace(/\r\n/g, '\n').split('\n');
    let i = 0;
    if (lines[0] === '---') {
        const end = lines.indexOf('---', 1);
        if (end < 0) throw new Error('mockup.md: frontmatter never closes');
        i = end + 1;
    }
    const skipBlank = () => { while (i < lines.length && lines[i].trim() === '') i++; };
    skipBlank();
    if (i < lines.length && lines[i].startsWith('# ')) {
        i++;
        skipBlank();
        i++;
        skipBlank();
    }
    return lines.slice(i).join('\n').replace(/\n+$/, '\n');
}

function designSkillText(root) {
    const dir = path.join(root, 'skills', 'fankeel-design');
    const skill = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8');
    const step = path.join(dir, 'mockup.md');
    if (!fs.existsSync(step)) return skill;
    const text = skill.replace(/\r\n/g, '\n');
    const at = text.indexOf(MARK);
    if (at < 0) throw new Error('SKILL.md has no "' + MARK + '" to splice mockup.md before');
    return text.slice(0, at) + stepBody(fs.readFileSync(step, 'utf8')) + '\n' + text.slice(at);
}

module.exports = { designSkillText };
