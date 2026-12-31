'use strict';
// Proves that data.js keeps people's saved information through upgrades, failures, damage and backups.
// It uses a pretend app with two older shapes. game.test.js checks what this game saves.
const test = require('node:test'), assert = require('node:assert/strict');
const { FakeStorage, load, plain } = require('./helpers.js'), samples = require('./samples.js');

const { Data, Model } = load('version.js', 'data.js', 'tests/unit/example-model.js'), KEY = `${Model.id}.data`;
const make = (storage, model = Model) => { let clock = 1767000000000; return Data.create(model, { storage, now: () => clock++, appVersion: '1.0.0' }); };
const texts = state => plain(state.items.map(i => i.text));
const dones = state => plain(state.items.map(i => i.done));
const code = expected => error => { assert.equal(error.code, expected, `${error.code}: ${error.message}`); return true; };

test('a new phone starts with an empty list, and nothing is written until something is saved', () => {
  const storage = new FakeStorage(), result = make(storage).load();
  assert.equal(result.status, 'new'); assert.deepEqual(plain(result.state), { schema: 3, items: [] }); assert.equal(storage.writes, 0);
});

test('saved information comes back exactly as it was', () => {
  const storage = new FakeStorage({ [KEY]: samples[3] }), data = make(storage), { status, state } = data.load();
  assert.equal(status, 'ok'); assert.deepEqual(plain(state), JSON.parse(samples[3])); assert.equal(storage.writes, 0, 'opening the app changes nothing');
  assert.equal(data.save(state), true); assert.deepEqual(plain(make(storage).load().state), JSON.parse(samples[3]));
});

for (const old of [1, 2]) test(`upgrading from shape ${old} keeps every item, in order, and keeps the original`, () => {
  const storage = new FakeStorage({ [KEY]: samples[old], 'another-app.data': 'not ours' }), data = make(storage), result = data.load();
  assert.equal(result.status, 'upgraded'); assert.equal(result.from, old);
  assert.deepEqual(texts(result.state), samples.TRICKY);
  assert.deepEqual(dones(result.state), samples.TRICKY.map((_, i) => old === 2 && i % 2 === 1));
  assert.equal(new Set(result.state.items.map(i => i.id)).size, samples.TRICKY.length, 'every item has its own id');
  const [copy] = data.copies(); assert.equal(copy.why, 'upgrade'); assert.equal(storage.getItem(copy.key), samples[old], 'the copy is exactly the original');
  assert.equal(storage.getItem('another-app.data'), 'not ours');
  const again = make(storage).load(); assert.equal(again.status, 'ok'); assert.deepEqual(plain(again.state), plain(result.state), 'it upgrades only once');
});

test('an upgrade interrupted at any write loses nothing, and works the next time', () => {
  for (let stopAt = 1; stopAt <= 2; stopAt++) {
    const storage = new FakeStorage({ [KEY]: samples[1] }); storage.failOn = (_k, _v, count) => count >= stopAt;
    const data = make(storage), result = data.load();
    assert.equal(result.status, 'failed', `stopped at write ${stopAt}`); assert.equal(storage.getItem(KEY), samples[1], 'the original is untouched');
    assert.equal(data.save(Model.fresh()), false, 'an empty list can’t be saved over it'); assert.equal(storage.getItem(KEY), samples[1]);
    storage.failOn = null; const next = make(storage).load();
    assert.equal(next.status, 'upgraded'); assert.deepEqual(texts(next.state), samples.TRICKY);
  }
});

test('a phone that quietly drops what it is told to save is noticed', () => {
  const storage = new FakeStorage({ [KEY]: samples[2] }); storage.dropWrites = true;
  assert.equal(make(storage).load().status, 'failed'); assert.equal(storage.getItem(KEY), samples[2]);
  const empty = new FakeStorage(); empty.dropWrites = true; const data = make(empty); assert.equal(data.save(data.load().state), false);
});

test('an upgrade step that fails, loses an item, or is missing changes nothing', () => {
  const steps = {
    throws: { ...Model.migrations, 3: () => { throw new Error('A mistake in the code'); } },
    'forgets its number': { ...Model.migrations, 3: old => old },
    'makes a wrong shape': { ...Model.migrations, 3: () => ({ schema: 3, items: [{ words: 'x' }] }) },
    'changes the original, then throws': { ...Model.migrations, 3: old => { old.items.length = 0; throw new Error('Too late'); } },
    'is missing': { 2: Model.migrations[2] }
  };
  for (const [name, migrations] of Object.entries(steps)) {
    const storage = new FakeStorage({ [KEY]: samples[2] }), before = storage.snapshot(), result = make(storage, { ...Model, migrations }).load();
    assert.ok(['failed', 'damaged'].includes(result.status), name); assert.equal(result.state, null); assert.deepEqual(storage.snapshot(), before, name);
  }
});

test('damaged information is left alone, and saving is off', () => {
  for (const bad of ['', '{"schema":3,"items":[{"id":"a","te', 'null', '42', '{}', '{"schema":3}', '{"schema":"3","items":[]}', '{"schema":3,"items":[{"id":"a","text":"Milk"}]}', '{"schema":2,"items":"Milk"}']) {
    const storage = new FakeStorage({ [KEY]: bad }), data = make(storage), result = data.load();
    assert.equal(result.state, null, bad); assert.ok(['damaged', 'failed'].includes(result.status), `${bad} gave ${result.status}`);
    assert.equal(data.save(Model.fresh()), false); assert.deepEqual(storage.snapshot(), { [KEY]: bad });
  }
});

test('starting again after damage keeps the damaged original as a copy', () => {
  const storage = new FakeStorage({ [KEY]: '{"schema":3,"items":[{"id"' }), data = make(storage); data.load(); data.replace(Model.fresh(), 'set-aside');
  assert.equal(storage.getItem(data.copies()[0].key), '{"schema":3,"items":[{"id"'); assert.equal(data.save(Model.fresh()), true, 'saving is on again');
});

test('an older version of the app never touches information from a newer one', () => {
  const newer = JSON.stringify({ schema: 9, items: [], somethingNew: true }), storage = new FakeStorage({ [KEY]: newer }), data = make(storage);
  assert.equal(data.load().status, 'newer'); assert.equal(data.save(Model.fresh()), false);
  assert.throws(() => data.replace(Model.fresh()), code('newer')); assert.deepEqual(storage.snapshot(), { [KEY]: newer });
});

test('a window left open during an upgrade can’t save over the new shape', () => {
  const storage = new FakeStorage({ [KEY]: samples[3] }), old = make(storage), { state } = old.load();
  const newer = JSON.stringify({ schema: 4, items: [] }); storage.setItem(KEY, newer);
  assert.equal(old.save(state), false); assert.equal(old.locked, 'newer'); assert.equal(storage.getItem(KEY), newer);
});

test('storage that is switched off is reported, not mistaken for an empty list', () => {
  const storage = new FakeStorage(); storage.getItem = () => { throw new Error('Blocked'); };
  const data = make(storage), result = data.load(); assert.equal(result.status, 'unavailable'); assert.equal(result.state, null); assert.equal(data.save(Model.fresh()), false);
});

test('a full phone keeps the last good save', () => {
  const storage = new FakeStorage({ [KEY]: samples[3] }), data = make(storage), { state } = data.load();
  storage.failOn = () => true; state.items.push(Model.newItem('One more')); assert.equal(data.save(state), false); assert.equal(storage.getItem(KEY), samples[3]);
});

test('a backup brings back exactly the same information on another phone', () => {
  const first = make(new FakeStorage({ [KEY]: samples[3] })), file = first.backup(first.load().state), parsed = JSON.parse(file);
  assert.equal(parsed.app, Model.id); assert.equal(parsed.appVersion, '1.0.0'); assert.equal(parsed.schema, 3); assert.ok(Date.parse(parsed.made));
  const storage = new FakeStorage(), second = make(storage); second.load(); second.replace(second.readBackup(file).state);
  assert.deepEqual(plain(make(storage).load().state), JSON.parse(samples[3]));
});

test('backups from older versions are upgraded as they are brought back', () => {
  for (const old of [1, 2]) {
    const data = JSON.parse(samples[old]), storage = new FakeStorage(), store = make(storage); store.load();
    // Shape 1 was a bare list. A backup's data is always an object, so only shape 2 could have been in a file.
    const file = JSON.stringify({ kind: 'pwa-backup', format: 1, app: Model.id, appVersion: '0.9.0', schema: old, made: '2026-01-01T00:00:00.000Z', checksum: Data.checksum(JSON.stringify(data)), data });
    if (old === 1) { assert.throws(() => store.readBackup(file), code('incomplete')); continue; }
    const found = store.readBackup(file); assert.equal(found.from, 2); assert.deepEqual(texts(found.state), samples.TRICKY); assert.deepEqual(dones(found.state), samples.TRICKY.map((_, i) => i % 2 === 1));
  }
});

test('bad and incomplete backup files are refused with a reason, and nothing changes', () => {
  const storage = new FakeStorage({ [KEY]: samples[3] }), data = make(storage), good = data.backup(data.load().state), before = storage.snapshot();
  const edit = change => { const f = JSON.parse(good); change(f); return JSON.stringify(f); };
  const files = {
    empty: ['', '   '],
    incomplete: [good.slice(0, good.length / 2), good.slice(0, -2), 'hello', edit(f => { delete f.data; }), edit(f => { delete f.checksum; }), edit(f => { delete f.schema; }), edit(f => { f.data.items.pop(); }), edit(f => { f.data.items[0].text = 'Changed'; }), edit(f => { f.schema = 2; })],
    other: ['[]', 'null', '{}', edit(f => { f.app = 'another-app'; }), edit(f => { f.kind = 'photo'; })],
    newer: [edit(f => { f.schema = 99; }), edit(f => { f.format = 2; })],
    large: ['x'.repeat(10 * 1024 * 1024 + 1)]
  };
  for (const [why, list] of Object.entries(files)) for (const file of list) assert.throws(() => data.readBackup(file), code(why), file.slice(0, 80));
  assert.deepEqual(storage.snapshot(), before);
});

test('a backup whose checksum is right but whose items are wrong is still refused', () => {
  const data = make(new FakeStorage()), bad = { schema: 3, items: [{ id: 'a', text: 'Milk', done: 'yes', made: null }] };
  assert.throws(() => data.readBackup(JSON.stringify({ kind: 'pwa-backup', format: 1, app: Model.id, schema: 3, made: '', checksum: Data.checksum(JSON.stringify(bad)), data: bad })), code('damaged'));
});

test('bringing back a backup keeps what was there, and can be undone', () => {
  const storage = new FakeStorage({ [KEY]: samples[3] }), data = make(storage); data.load();
  data.replace({ schema: 3, items: [Model.newItem('From the backup')] }); assert.deepEqual(texts(make(storage).load().state), ['From the backup']);
  const [copy] = data.copies(); assert.equal(copy.why, 'restore'); data.replace(data.readCopy(copy.key)); assert.deepEqual(plain(make(storage).load().state), JSON.parse(samples[3]));
});

test('bringing back a backup on a full phone changes nothing, whichever write fails', () => {
  for (let stopAt = 1; stopAt <= 2; stopAt++) {
    const storage = new FakeStorage({ [KEY]: samples[3] }), data = make(storage); data.load(); storage.failOn = (_k, _v, count) => count >= stopAt;
    assert.throws(() => data.replace(Model.fresh()), code('full')); assert.equal(storage.getItem(KEY), samples[3]);
  }
});

test('only the three newest copies are kept, and other apps are never touched', () => {
  const others = { [`${Model.id}-two.data`]: 'A', [`${Model.id}-two.data.copy.1.restore`]: 'B', 'chore-jar.look': 'C' };
  const storage = new FakeStorage({ [KEY]: samples[3], ...others }), data = make(storage); data.load();
  for (let i = 0; i < 6; i++) data.replace({ schema: 3, items: [Model.newItem(`Round ${i}`)] });
  assert.equal(data.copies().length, 3); assert.deepEqual(texts(data.readCopy(data.copies()[0].key)), ['Round 4']);
  data.eraseEverything(); assert.deepEqual(storage.snapshot(), others);
});

test('the clean-up step keeps only known parts, and a file can’t sneak anything in', () => {
  const sneaky = JSON.parse('{"schema":3,"extra":1,"items":[{"id":"a","text":"<img src=x onerror=alert(1)>","done":false,"made":null,"__proto__":{"admin":true}}]}');
  const clean = Model.tidy(sneaky); assert.deepEqual(Object.keys(clean), ['schema', 'items']); assert.equal(clean.items[0].admin, undefined); assert.equal(clean.items[0].text, '<img src=x onerror=alert(1)>', 'words are kept as words');
  assert.throws(() => Model.tidy({ schema: 3, items: [{ id: '"><script>', text: 'x', done: false, made: null }] })); assert.throws(() => Model.tidy({ schema: 3, items: [1, 2].map(() => ({ id: 'same', text: 'x', done: false, made: null })) }));
});

test('typed words are tidied and limited', () => {
  assert.equal(Model.clean('  two   words\n'), 'two words'); assert.equal(Model.clean('x'.repeat(500)).length, Model.LONGEST); assert.equal(Model.clean(null), '');
});
