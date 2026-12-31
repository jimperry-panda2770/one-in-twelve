'use strict';
// The word list: the promises made about every word and its meaning.
const test = require('node:test'), assert = require('node:assert/strict'), { load } = require('./helpers.js');
const { Known, Words, Engine } = load('version.js', 'known.js', 'words.js', 'engine.js');

test('there are 500 words, each in one group', () => {
  assert.deepEqual(['easy', 'medium', 'hard'].map(g => Words.groups[g].length), [200, 150, 150]); assert.equal(Words.count, 500, 'no word is there twice');
});
test('every word has five plain letters, and the grid maker knows it', () => { for (const w of Words.all) { assert.match(w, /^[a-z]{5}$/); assert.ok(Known.has(w), w); } });
test('no word is another word when it is read backwards', () => { for (const w of Words.all) assert.ok(!Known.has(Engine.backwards(w)), `${w} and ${Engine.backwards(w)}`); });
test('every meaning is short enough for a phone, and doesn’t give the word away', () => {
  for (const w of Words.all) { const m = Words.meaning(w); assert.ok(m.length >= 4 && m.length <= 66, `${w}: ${m.length}`); assert.ok(!new RegExp(`\\b${w}`, 'i').test(m), `${w}: ${m}`); assert.match(m, /^[A-Z“"]/, w); assert.doesNotMatch(m, /[.<>&]$|[<>&]/, w); }
});
test('no two words have the same meaning', () => assert.equal(new Set(Words.all.map(Words.meaning)).size, 500));
test('words with a second way to say them are left out', () => { for (const w of ['wound', 'tears', 'bowed', 'close', 'house', 'lower', 'sewer', 'polish']) assert.ok(!Words.has(w), w); });
test('British spellings are not used', () => { for (const w of ['odour', 'fibre', 'metre', 'litre', 'mould', 'tyres', 'grey']) assert.ok(!Words.has(w), w); for (const w of ['honor', 'humor', 'vapor', 'savor', 'ardor']) assert.ok(Words.has(w), w); });
test('the word checker knows other real words, and not made-up ones', () => { for (const w of ['fibre', 'boxes', 'zesty', 'stony']) assert.ok(Known.has(w), w); for (const w of ['plont', 'crang', 'xqzjk']) assert.ok(!Known.has(w), w); });
