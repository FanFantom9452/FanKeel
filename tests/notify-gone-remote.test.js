'use strict';
// notify-1: the stylesheet keeps no rule for the ntfy trigger row or the topic.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (name) => fs.readFileSync(path.join(__dirname, '..', 'assets', 'station', name), 'utf8');

test('station.css has no rule for the trigger row or the topic', () => {
    assert.doesNotMatch(read('station.css'), /\.rm-(?:trg|topic)\b/);
});
