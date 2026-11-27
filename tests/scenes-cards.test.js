'use strict';
// design-24: the first four scene cards. tests/design-scenes.test.js already
// holds every card under scenes/ to 12 Draw and 8 Review lines with a tag at
// the end; this file pins which cards exist, that each tag is a known
// source, that Review lines are questions, and that no line carries the new
// side of a rule the census left pending (:365-373) — those follow the
// existing rule until each is settled.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DIR = path.join(__dirname, '..', 'skills', 'fankeel-design', 'scenes');
const TAGS = new Set(['designmotionhq', 'ux-snacks', 'ux-dose', 'uxerflow']);
const lines = (text, heading) => {
  const m = new RegExp('^## ' + heading + '\\s*$([\\s\\S]*?)(?=^## |(?![\\s\\S]))', 'm').exec(text);
  return (m ? m[1] : '').split('\n').filter((l) => l.startsWith('- '));
};
// Optimistic updates (:372), a busy-but-pressable button (:365), a loading
// threshold other than universal.md:23's 1s and 10s (:367), long notification
// motion (:373), and the Doherty 400ms claim set against universal.md:23.
const PENDING = [
  /optimistic/i,
  /Doherty/i,
  /\bbusy\b/i,
  /500\s*[–-]\s*800/,
  /(skeleton|spinner|loading)[^\n]*\d+\s*(ms|seconds?)\b/i,
  /\d+\s*(ms|seconds?)\b[^\n]*(skeleton|spinner|loading)/i,
];

function checkCard(word) {
  const file = path.join(DIR, word + '.md');
  assert.ok(fs.existsSync(file), word + '.md is missing');
  const text = fs.readFileSync(file, 'utf8');
  const draw = lines(text, 'Draw');
  const review = lines(text, 'Review');
  assert.ok(draw.length >= 6 && draw.length <= 12, word + ': ' + draw.length + ' Draw lines, want 6 to 12');
  assert.ok(review.length >= 4 && review.length <= 8, word + ': ' + review.length + ' Review lines, want 4 to 8');
  for (const l of [...draw, ...review]) {
    const tag = l.match(/\[([a-z0-9-]+)\]$/);
    assert.ok(tag && TAGS.has(tag[1]), word + ': unknown or missing tag: ' + l);
    for (const re of PENDING) assert.doesNotMatch(l, re, word + ': carries a pending rule: ' + l);
  }
  for (const l of review) assert.match(l, /\? \[[a-z0-9-]+\]$/, word + ': a Review line is not a question: ' + l);
}

test('search-filter.md: 6 to 12 Draw lines, 4 to 8 Review questions, each tagged, none pending', () => checkCard('search-filter'));

test('edit-save.md: 6 to 12 Draw lines, 4 to 8 Review questions, each tagged, none pending', () => checkCard('edit-save'));

test('the README names the four cards and no longer calls them out of scope', () => {
  const readme = fs.readFileSync(path.join(DIR, 'README.md'), 'utf8');
  assert.doesNotMatch(readme, /不在這次範圍/);
  for (const w of ['search-filter', 'edit-save', 'wait-feedback', 'destructive']) assert.match(readme, new RegExp('`' + w + '\\.md`'));
});

test('wait-feedback.md: 6 to 12 Draw lines, 4 to 8 Review questions, each tagged, none pending', () => checkCard('wait-feedback'));

test('destructive.md: 6 to 12 Draw lines, 4 to 8 Review questions, each tagged, none pending', () => checkCard('destructive'));

test('where a new source disagrees, the cards keep the existing rule', () => {
  const wait = fs.readFileSync(path.join(DIR, 'wait-feedback.md'), 'utf8');
  // data-extremes.md:31 disables a submit while its request is pending; the
  // busy-but-pressable side (census :365) stays out until it is settled.
  assert.match(wait, /blocks a second press/);
  const del = fs.readFileSync(path.join(DIR, 'destructive.md'), 'utf8');
  // universal.md:24: a reversible action offers Undo instead of a confirm.
  assert.match(del, /does not ask for confirmation/);
});
