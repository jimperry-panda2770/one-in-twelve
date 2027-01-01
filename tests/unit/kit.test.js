'use strict';
// The shared kit has to be the same in every app. These tests change a copy, and expect to be caught.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { ROOT } = require('./helpers.js'), { checkKit, seal, FILES } = require('../../scripts/check-kit.js');

const LIST = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/kit-versions.json'), 'utf8')), VERSION = /const VERSION = '([\d.]+)'/.exec(fs.readFileSync(path.join(ROOT, 'kit.js'), 'utf8'))[1];
function app(t) { const to = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-')); t.after(() => fs.rmSync(to, { recursive: true, force: true })); fs.mkdirSync(path.join(to, 'scripts')); for (const f of FILES) fs.copyFileSync(path.join(ROOT, f), path.join(to, f)); fs.copyFileSync(path.join(ROOT, 'scripts/kit-versions.json'), path.join(to, 'scripts/kit-versions.json')); return to; }
const problems = (root, more = {}) => checkKit(root, { list: LIST, ...more }).problems.join('\n');

test('this copy of the kit is the shared one', () => assert.equal(problems(ROOT), ''));
for (const name of FILES) test(`a change to ${name} is caught`, t => { const root = app(t); fs.appendFileSync(path.join(root, name), '\n'); assert.match(problems(root), new RegExp(`${name.replace('.', '\\.')} is the shared one`)); });
test('line endings changed by Windows are not a change', t => { const root = app(t), file = path.join(root, 'kit.js'); fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/\n/g, '\r\n')); assert.equal(problems(root), ''); });
test('the optional files can be left out, but the other parts go together', t => { const root = app(t); for (const f of ['saves.js', 'beta.js', 'back.js', 'back.css', 'vote.js', 'vote.css', 'snapshot.js']) fs.rmSync(path.join(root, f)); assert.equal(problems(root), ''); fs.rmSync(path.join(root, 'kit.css')); assert.match(problems(root), /kit\.css is missing/); });
test('back.js and vote.js are checked in an app without the kit too', t => {
  const root = app(t); for (const f of ['kit.js', 'kit.css', 'working.js', 'working.css', 'saves.js', 'beta.js', 'snapshot.js']) fs.rmSync(path.join(root, f)); assert.equal(problems(root), '');
  fs.appendFileSync(path.join(root, 'vote.js'), '\n'); assert.match(problems(root), /vote\.js is the shared one/); fs.rmSync(path.join(root, 'back.css')); assert.match(problems(root), /back\.js and back\.css go together/);
});
test('an app on an older kit can already have the newer single files', t => { const root = app(t), list = structuredClone(LIST), old = { ...list[VERSION] }; for (const f of ['back.js', 'back.css', 'vote.js', 'vote.css', 'snapshot.js']) delete old[f]; list['2.0.9'] = old; list[VERSION]['kit.js'] = 'another'; const file = path.join(root, 'kit.js'); fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(`VERSION = '${VERSION}'`, "VERSION = '2.0.9'")); old['kit.js'] = require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'); assert.equal(checkKit(root, { list }).problems.join(), ''); });
test('an app without the kit is fine, and an older kit is named', t => { const root = app(t); fs.writeFileSync(path.join(root, 'kit.js'), '// An older kit'); assert.match(problems(root), /older kit/); fs.rmSync(path.join(root, 'kit.js')); assert.equal(problems(root), ''); });
test('a version made up inside an app is caught', t => { const root = app(t), file = path.join(root, 'kit.js'); fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(`VERSION = '${VERSION}'`, "VERSION = '99.0.0'")); assert.match(problems(root), /a version the template made/); });
test('changing the list inside an app is caught by asking the template', t => { const root = app(t), list = structuredClone(LIST); list[VERSION]['kit.js'] = 'made up'; assert.match(checkKit(root, { list, official: LIST }).problems.join('\n'), /list of kit versions is the real one/); assert.match(problems(root, { official: {} }), /on GitHub has kit/); });
test('a newer kit is mentioned, without failing', t => { const { warnings, problems: bad } = checkKit(app(t), { list: LIST, official: { ...LIST, '99.0.0': {} } }); assert.deepEqual(bad, []); assert.match(warnings.join('\n'), /newer shared kit is ready: 99\.0\.0/); });
test('a released version can’t be changed later', t => { const before = structuredClone(LIST); before[VERSION]['kit.js'] = 'as released'; assert.match(problems(app(t), { before }), /was not changed/); });
test('only the template can record a kit version', t => { const root = app(t); assert.throws(() => seal(root, { repo: 'fun-roulette' }), /Only PWA-Template/); assert.equal(seal(root, { repo: 'PWA-Template' }), VERSION); });
