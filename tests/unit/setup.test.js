'use strict';
// The settings check notices each thing that is missing, and never says something is on when it couldn't see it.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { ROOT } = require('./helpers.js'), { checkSetup } = require('../../scripts/check-setup.js');
const RULESET = JSON.parse(fs.readFileSync(path.join(ROOT, '.github/rulesets/protect-main.json'), 'utf8')), FLOW = fs.readFileSync(path.join(ROOT, '.github/workflows/checks.yml'), 'utf8'), REPO = 'someone/garden-notes', R = `repos/${REPO}`;
const on = { status: 'enabled' }, off = { status: 'disabled' };
function answers() {
  return {
    [R]: { default_branch: 'main', security_and_analysis: { secret_scanning: on, secret_scanning_push_protection: on, dependabot_security_updates: on } }, [`${R}/rules/branches/main`]: structuredClone(RULESET.rules),
    [`${R}/contents/.github/workflows?ref=main`]: [{ name: 'checks.yml' }], [`${R}/contents/.github/workflows/checks.yml?ref=main`]: { content: Buffer.from(FLOW).toString('base64') }, [`${R}/code-scanning/default-setup`]: { state: 'configured' }
  };
}
const run = change => { const a = answers(); change?.(a); return checkSetup(REPO, address => (address in a ? a[address] : null)); };

test('a repository with the rule file imported and security on passes', () => { const r = run(); assert.deepEqual([r.problems, r.unseen], [[], []]); assert.equal(r.passed.length, 10); });
const MISSING = {
  'no rules at all': [a => { a[`${R}/rules/branches/main`] = []; }, /need a pull request/], 'a rule without the check': [a => { a[`${R}/rules/branches/main`] = RULESET.rules.filter(r => r.type !== 'required_status_checks'); }, /wait for All checks/],
  'a rule that waits for something else': [a => { a[`${R}/rules/branches/main`].find(r => r.type === 'required_status_checks').parameters.required_status_checks = [{ context: 'Lint' }]; }, /waits for Lint instead/],
  'a rule for a check that never runs, as in the app list': [a => { a[`${R}/contents/.github/workflows?ref=main`] = null; }, /runs a check called All checks/], 'secret scanning off': [a => { a[R].security_and_analysis.secret_scanning = off; }, /Secret scanning/],
  'push protection off': [a => { a[R].security_and_analysis.secret_scanning_push_protection = off; }, /Push protection/], 'Dependabot off': [a => { a[R].security_and_analysis.dependabot_security_updates = off; }, /Dependabot/], 'CodeQL off': [a => { a[`${R}/code-scanning/default-setup`].state = 'not-configured'; }, /CodeQL/],
  'a repository that can’t be opened': [a => { a[R] = null; }, /can’t be opened/]
};
for (const [name, [change, words]] of Object.entries(MISSING)) test(`${name} is noticed`, () => assert.ok(run(change).problems.some(p => words.test(p))));
test('what can’t be seen is said, and never counted as done', () => { const r = run(a => { delete a[R].security_and_analysis; a[`${R}/code-scanning/default-setup`] = undefined; a[`${R}/rules/branches/main`] = undefined; }); assert.equal(r.unseen.length, 8); assert.ok(!r.passed.some(p => /scanning|protection|Dependabot|CodeQL|merge/.test(p))); });
test('the rule file waits for the check that the workflow runs', () => { const c = RULESET.rules.find(r => r.type === 'required_status_checks').parameters.required_status_checks[0].context; assert.match(FLOW, new RegExp(`^ {4}name: ${c}$`, 'm')); assert.deepEqual(RULESET.bypass_actors, []); });

test('the check for a page that isn’t an app notices mistakes', t => {
  if (!fs.existsSync(path.join(ROOT, 'optional/page'))) { t.skip('This app removed optional/page.'); return; }
  const { checkPage } = require('../../optional/page/check-page.js'); // here, because apps may remove it
  const make = (html, extra = {}) => { const to = fs.mkdtempSync(path.join(os.tmpdir(), 'page-')); t.after(() => fs.rmSync(to, { recursive: true, force: true })); for (const [name, text] of Object.entries({ 'index.html': html, 'app.js': 'let a = 1;', ...extra })) fs.writeFileSync(path.join(to, name), text); return checkPage(to); };
  const POLICY = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\'; img-src \'self\'">', good = `${POLICY}<script src="app.js"></script><a href="https://example.com">x</a>`; assert.deepEqual(make(good), []);
  for (const [html, extra] of [['<script src="app.js"></script>'], [good.replace("'self'", "'self' 'unsafe-inline'")], [`${good}<script src="https://example.com/x.js"></script>`], [`${good}<script>1</script>`], [`${good}<img src="gone.png">`], [`${good}<p onclick="x()">`], [good, { 'app.js': 'let = ;' }], [good, { 'notes.md': `key ${'AKIA'}ABCDEFGHIJKLMNOP` }]]) assert.ok(make(html, extra).length, html);
});
