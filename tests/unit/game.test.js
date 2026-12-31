'use strict';
// What this game saves. data.test.js proves how data.js keeps it safe.
const test = require('node:test'), assert = require('node:assert/strict'), { FakeStorage, load, plain } = require('./helpers.js'), samples = require('./samples.js');
const { Data, Model } = load('version.js', 'data.js', 'model.js'), KEY = `${Model.id}.data`, make = storage => Data.create(Model, { storage, appVersion: '1.0.0' });
const change = edit => { const s = structuredClone(samples.GAME); edit(s); return s; };

test('a new phone starts with nothing saved', () => { const storage = new FakeStorage(), { status, state } = make(storage).load(); assert.equal(status, 'new'); assert.deepEqual(plain(Model.tidy(state)), plain(state)); assert.equal(storage.writes, 0); });
test('a saved game comes back exactly as it was', () => { const storage = new FakeStorage({ [KEY]: samples.game }), data = make(storage), { status, state } = data.load(); assert.equal(status, 'ok'); assert.deepEqual(plain(state), samples.GAME); assert.equal(data.save(state), true); assert.deepEqual(JSON.parse(storage.getItem(KEY)), samples.GAME); });
test('a backup brings back the same words, bests and game on another phone', () => { const first = make(new FakeStorage({ [KEY]: samples.game })), file = first.backup(first.load().state), second = make(new FakeStorage()); second.load(); second.replace(second.readBackup(file).state); assert.deepEqual(plain(second.load().state), samples.GAME); });

const DAMAGE = {
  'an unknown level': s => { s.level = 'expert'; }, 'an unknown mode': s => { s.mode = 'x'; }, 'an odd hint time': s => { s.wait = 7; }, 'words that aren’t a list': s => { s.words = []; }, 'a word with code in it': s => { s.words['<b>x'] = s.words.crest; },
  'a negative count': s => { s.words.lemon.times = -1; }, 'a used word that isn’t one': s => { s.used.push(5); }, 'a best over 100': s => { s.best.easy.score = 101; }, 'a grid that is cut short': s => { s.game.grid = 'abc'; }, 'a line that isn’t there': s => { s.game.line = 12; }, 'six hints': s => { s.game.letters = 6; }, 'a finished word that is damaged': s => { delete s.game.done[0].ms; }, 'no game at all': s => { delete s.game; }
};
for (const [name, edit] of Object.entries(DAMAGE)) test(`${name} is noticed, and the original is left alone`, () => { const text = JSON.stringify(change(edit)), storage = new FakeStorage({ [KEY]: text }), data = make(storage), { status, state } = data.load(); assert.equal(status, 'damaged'); assert.equal(state, null); assert.equal(data.save(Model.fresh()), false); assert.equal(storage.getItem(KEY), text); });

test('only known parts are kept', () => { const clean = plain(Model.tidy(change(s => { s.extra = 1; s.words.crest.admin = true; s.game.extra = 'x'; }))); assert.deepEqual(clean, samples.GAME); });
test('a word that leaves the list later does no harm', () => assert.ok(Model.tidy(change(s => { s.words.zzzzz = { times: 1, last: 1, learn: false, miss: 0 }; })).words.zzzzz));
