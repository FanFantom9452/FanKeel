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

module.exports = { EXT, lastPrompt, imagesOf, extract };
