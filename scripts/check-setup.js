'use strict';
/* Reads a repository's settings on GitHub, and lists what is missing. It only reads. It never changes a setting.
   Run with: npm run check:setup                       this repository
             npm run check:setup -- owner/repository   another one
   It needs GitHub's own tool, gh, signed in as someone who can manage the repository. */
const path = require('node:path'), { execFileSync } = require('node:child_process');
const { report } = require('./project.js');

const CHECK = 'All checks';
const RULES = [['pull_request', 'Changes to main need a pull request'], ['non_fast_forward', 'Force pushes to main are blocked'], ['deletion', 'Main can’t be deleted']];
const IMPORT = 'open Settings, Rules, Rulesets, New ruleset, Import a ruleset, and choose .github/rulesets/protect-main.json from PWA-Template';
const SECURITY = 'open Settings, then Advanced Security';

/* ask(address) gives back what GitHub answers, null for "not found", or undefined when it can't be seen.
   What can't be seen is never counted as done. */
function checkSetup(repo, ask) {
  const passed = [], problems = [], unseen = [], about = ask(`repos/${repo}`);
  if (!about) return { passed, problems: [`${repo} can’t be opened. Check the name, and that gh is signed in.`], unseen };
  const check = (state, text, why) => { if (state === undefined) unseen.push(`${text}. Look for yourself: ${why}`); else if (state) passed.push(text); else problems.push(`${text}: ${why}`); };
  const main = about.default_branch || 'main', rules = ask(`repos/${repo}/rules/branches/${main}`), has = type => rules && rules.find(r => r.type === type);
  check(main === 'main', 'The main branch is called main', `it is called ${main}`);

  /* The rules on main */
  for (const [type, text] of RULES) check(rules && !!has(type), text, IMPORT);
  const wanted = has('required_status_checks')?.parameters?.required_status_checks?.map(c => c.context) || [];
  check(rules && wanted.includes(CHECK), `A merge has to wait for ${CHECK}`, wanted.length ? `the rule waits for ${wanted.join(', ')} instead` : IMPORT);

  /* A rule that waits for a check that never runs would block every merge */
  const list = ask(`repos/${repo}/contents/.github/workflows?ref=${main}`), names = list === null ? [] : list?.filter(f => /\.ya?ml$/.test(f.name)).flatMap(f => {
    const file = ask(`repos/${repo}/contents/.github/workflows/${f.name}?ref=${main}`), text = file?.content ? Buffer.from(file.content, 'base64').toString('utf8') : '';
    return [...text.matchAll(/^\s+name:\s*["']?(.+?)["']?\s*$/gm)].map(m => m[1]);
  });
  for (const name of new Set([CHECK, ...wanted])) if (name === CHECK || !/^(CodeQL|Analyze)/.test(name)) check(names && names.includes(name), `GitHub runs a check called ${name}`, 'add .github/workflows/checks.yml from PWA-Template, or from optional/page for a page that isn’t an app');

  /* Security */
  const sec = about.security_and_analysis, on = name => (sec?.[name] ? sec[name].status === 'enabled' : undefined), scan = ask(`repos/${repo}/code-scanning/default-setup`);
  check(on('secret_scanning'), 'Secret scanning is on', SECURITY);
  check(on('secret_scanning_push_protection'), 'Push protection is on', SECURITY);
  check(on('dependabot_security_updates'), 'Dependabot alerts and security updates are on', SECURITY);
  check(scan === undefined ? undefined : scan?.state === 'configured', 'CodeQL is on, with its default setup', SECURITY);
  return { passed, problems, unseen };
}

function askGitHub(address) {
  try { return JSON.parse(execFileSync('gh', ['api', '--method', 'GET', address], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })); } catch (error) { return /HTTP 404/.test(`${error.stderr}`) ? null : undefined; }
}
function thisRepository(root) {
  const address = execFileSync('git', ['-C', root, 'remote', 'get-url', 'origin'], { encoding: 'utf8' }).trim();
  return address.replace(/\.git$/, '').split(/[/:]/).slice(-2).join('/');
}

module.exports = { checkSetup };

if (require.main === module) {
  const repo = process.argv[2] || thisRepository(path.join(__dirname, '..')), result = checkSetup(repo, askGitHub);
  report(`GitHub settings for ${repo}`, result);
  if (result.unseen.length) { console.log('\nThese couldn’t be seen from here:'); for (const text of result.unseen) console.log(`  ?     ${text}`); process.exitCode = 1; }
}
