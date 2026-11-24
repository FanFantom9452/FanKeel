'use strict';

// ask-4（docs/90-agent/todo/ask-4.md）與判決 108
// （docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md 第二節）：
// /fankeel-ask 帶截圖時，圖只以 base64 存在 transcript 的使用者訊息裡（107:100），
// 判官與 reader 看不到。這裡把最後一則使用者親手送出的訊息裡的圖寫成檔案，
// 旁邊寫一份 manifest，讓 judge.js record 寫出 `## Images` 並複製要進 git 的圖。

const fs = require('node:fs');
const path = require('node:path');

const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };

// 使用者親手送出的訊息：type user、不是 isMeta（skill 內文、系統注入），
// content 裡沒有 tool_result（工具回傳的截圖）。判決 107:137。
function isPrompt(entry) {
    if (!entry || entry.type !== 'user' || entry.isMeta === true || !entry.message) return false;
    const c = entry.message.content;
    if (typeof c === 'string') return true;
    return Array.isArray(c) && !c.some((b) => b && b.type === 'tool_result');
}

// 最後一則使用者親手送出的訊息，與它在 jsonl 裡從 1 算的行號；沒有就是 null。
function lastPrompt(text) {
    const lines = String(text).split('\n');
    let found = null;
    for (let i = 0; i < lines.length; i++) {
        let entry;
        try { entry = JSON.parse(lines[i]); } catch { continue; }
        if (isPrompt(entry)) found = { entry, line: i + 1 };
    }
    return found;
}

// 那則訊息頂層的 base64 圖，依出現順序 k = 1, 2, …；認不得的型別跳過，不佔號。
function imagesOf(prompt) {
    const c = prompt && prompt.entry.message.content;
    if (!Array.isArray(c)) return [];
    const out = [];
    for (const b of c) {
        const src = b && b.type === 'image' && b.source;
        if (!src || src.type !== 'base64' || typeof src.data !== 'string') continue;
        const ext = EXT[String(src.media_type).toLowerCase()];
        if (!ext) continue;
        out.push({ k: out.length + 1, ext, data: src.data });
    }
    return out;
}

// `out` 是路徑前綴 `<dir>/<n>-<slug>`：圖寫成 `<dir>/<n>-<slug>-img-<k>.<ext>`，和 brief
// `<n>-<slug>-brief.md` 平鋪在 `.fankeel/build/ask/`（107:61）。manifest 是
// `<dir>/<n>-<slug>-images.json`。沒有圖時什麼都不寫，回 []。
function extract(transcriptFile, out, session) {
    const prompt = lastPrompt(fs.readFileSync(transcriptFile, 'utf8'));
    const images = imagesOf(prompt);
    if (!images.length) return [];
    const dir = path.dirname(path.resolve(out));
    const base = path.basename(out);
    fs.mkdirSync(dir, { recursive: true });
    const written = images.map((img) => {
        const file = path.join(dir, base + '-img-' + img.k + '.' + img.ext);
        fs.writeFileSync(file, Buffer.from(img.data, 'base64'));
        return { k: img.k, file, line: prompt.line };
    });
    const manifest = { session, transcript: path.resolve(transcriptFile), images: written };
    fs.writeFileSync(path.join(dir, base + '-images.json'), JSON.stringify(manifest, null, 2) + '\n');
    return written;
}

// ---- record 與 `images --record` 共用（ask-4 A8-A10、A13）----

const NO_DESC = '（brief 沒有寫這張圖的描述）';
const LEAD = '`![圖 k]` 那幾張跟判決一起進 git；`[圖 k]` 那幾張只存這台電腦，換一台電腦只剩描述。';
const DESC = /^\s*(?:[-*]\s+|#+\s*)?(?:\*\*)?圖\s*(\d+)(?:\*\*)?\s*[：:]\s*(.+?)\s*$/;
const LOCAL = /^\[圖 (\d+)\]\(([^)\s]+)\)(.*)$/;
const TRACKED = /^!\[圖 (\d+)\]\(([^)\s]+)\)/;

// brief 是 `<dir>/<n>-<slug>-brief.md`（skills/fankeel-ask/SKILL.md:49）時，旁邊
// `<n>-<slug>-images.json` 就是 extract 寫的 manifest；只留檔案還在的圖。
function manifestFor(briefFile) {
    const m = /^(.*)-brief\.md$/.exec(path.resolve(briefFile));
    if (!m) return null;
    let data;
    try { data = JSON.parse(fs.readFileSync(m[1] + '-images.json', 'utf8')); } catch { return null; }
    const images = Array.isArray(data && data.images)
        ? data.images.filter((i) => i && Number.isInteger(i.k) && typeof i.file === 'string' && fs.existsSync(i.file))
        : [];
    return images.length ? { session: String(data.session || ''), images } : null;
}

// brief 為每張圖寫的描述：以 `圖 k：` 開頭的那一行（107:141）。同一張圖只取第一行。
function descriptionsOf(brief) {
    const out = new Map();
    for (const line of String(brief).split(/\r?\n/)) {
        const m = DESC.exec(line);
        if (!m || out.has(Number(m[1]))) continue;
        out.set(Number(m[1]), m[2].length > 200 ? m[2].slice(0, 199) + '…' : m[2]);
    }
    return out;
}

// `--git-images 1,3` 與 `--git 1,3`：正整數的逗號清單，排序去重；其他寫法回 null。
function parseList(spec) {
    const parts = String(spec === undefined || spec === null ? '' : spec).split(',').map((s) => s.trim()).filter(Boolean);
    if (!parts.length || parts.some((p) => !/^[1-9]\d*$/.test(p))) return null;
    return [...new Set(parts.map(Number))].sort((a, b) => a - b);
}

// 進 git 的圖平鋪在判決旁，名字跟著 freePath 實際寫出的判決檔名，可能帶 -2（108:163）。
function trackedName(recordFile, k, ext) {
    return path.basename(recordFile).replace(/\.md$/, '') + '-img-' + k + '.' + ext;
}

// record 與 `images --record --git` 共用的複製函式（108:161）。
function copyImage(src, recordFile, k) {
    const dest = path.join(path.dirname(recordFile), trackedName(recordFile, k, path.extname(src).slice(1).toLowerCase()));
    fs.copyFileSync(src, dest);
    return dest;
}

// 判決 md 的一行：進 git 的 `![圖 k](<判決檔名>-img-<k>.<ext>)`，只存本機的
// `[圖 k](<相對於判決資料夾的路徑>)`，後面接描述與來源位置（108:174、107:126）。
function imageLine({ k, src, tracked, recordFile, desc, session, line }) {
    const target = tracked
        ? trackedName(recordFile, k, path.extname(src).slice(1).toLowerCase())
        : path.relative(path.dirname(recordFile), src).split(path.sep).join('/');
    return (tracked ? '!' : '') + '[圖 ' + k + '](' + target + ') — ' + desc + ' — ' + session + ':' + line;
}

// `## Question` 之後、`## Answer` 之前那一段；沒有圖就沒有這一段。
function section(lines) {
    return lines.length ? ['## Images', '', LEAD, '', ...lines, ''] : [];
}

function repoRootOf(file) {
    for (let dir = path.dirname(path.resolve(file)); ; dir = path.dirname(dir)) {
        if (fs.existsSync(path.join(dir, '.git'))) return dir;
        if (path.dirname(dir) === dir) return null;
    }
}

const numberOf = (l) => {
    const m = LOCAL.exec(l) || TRACKED.exec(l);
    return m ? Number(m[1]) : null;
};

// `images --record <判決.md> --git <k,...>`：把只存本機的圖補進 git。先全部檢查，
// 有一張找不到就一張都不複製；已經進 git 的列在 already，不重複複製。
function backfill(recordFile, ks) {
    const text = fs.readFileSync(recordFile, 'utf8');
    const eol = text.includes('\r\n') ? '\r\n' : '\n';
    const lines = text.split(/\r?\n/);
    const start = lines.indexOf('## Images');
    if (start < 0) return { error: 'no ## Images section in ' + recordFile + '.' };
    const after = lines.slice(start + 1).findIndex((l) => /^## /.test(l));
    const end = after < 0 ? lines.length : start + 1 + after;
    const todo = [];
    const already = [];
    const problems = [];
    for (const k of ks) {
        let at = -1;
        for (let i = start + 1; i < end; i++) if (numberOf(lines[i]) === k) { at = i; break; }
        if (at < 0) { problems.push('圖 ' + k + ' is not in ## Images'); continue; }
        if (TRACKED.test(lines[at])) { already.push(k); continue; }
        const m = LOCAL.exec(lines[at]);
        const src = path.resolve(path.dirname(recordFile), m[2]);
        if (!fs.existsSync(src)) { problems.push('圖 ' + k + ' is gone from ' + src); continue; }
        todo.push({ at, k, src, rest: m[3] });
    }
    if (problems.length) return { error: problems.join('; ') + '.' };
    const tracked = todo.map((t) => {
        const dest = copyImage(t.src, recordFile, t.k);
        lines[t.at] = '![圖 ' + t.k + '](' + path.basename(dest) + ')' + t.rest;
        return dest;
    });
    if (tracked.length) fs.writeFileSync(recordFile, lines.join(eol));
    return { tracked, already };
}

module.exports = {
    EXT, NO_DESC, lastPrompt, imagesOf, extract,
    manifestFor, descriptionsOf, parseList, trackedName, copyImage, imageLine, section, repoRootOf, backfill,
};
