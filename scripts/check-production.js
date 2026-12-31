'use strict';
/* Checks that this app is ready for people to use: no leftovers, no secrets, nothing unfinished.
   Run with: npm run check:production */
const path = require('node:path'), crypto = require('node:crypto'), fs = require('node:fs');
const { allFiles, read, exists, readApp, repoName, offlineFiles, report } = require('./project.js');

const TEMPLATE = 'PWA-Template';
const OTHERS = new Set(['qrcode.js']); // code from other people, kept exactly as it came
const BIGGEST = 5 * 1024 * 1024; // the most an app should download the first time

// The template's own icons. A new app needs its own.
const STARTER_ICONS = new Set([
  '6448240dee658ee4ce57786756cdd9c74a46c4ebb923b960609cd7fa21b11dcb', // icon-180.png
  '8c74bcf79e90ad386da97112d51555f99a9be81a11a4d2d06e5385787a3980d2', // icon-192.png
  '62e70041aa7488ec0c6c8da210b7fb9287e5c23f5b81d6bbc523128186993f16', // icon-512.png
  '53f401e6e42c73f8ff58569021006e43c3a12e4bc3a038875ac1b9c072eba28f' // icon-maskable-512.png
]);

// Patterns for common secrets. This catches mistakes. It can't catch everything, so read your changes too.
const SECRETS = [
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/], ['a GitHub token', /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})/],
  ['a Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/], ['a Google client secret', /\bGOCSPX-[0-9A-Za-z_-]{20,}/], ['a Google access token', /\bya29\.[0-9A-Za-z_-]{20,}/],
  ['an Anthropic or OpenAI key', /\bsk-[A-Za-z0-9_-]{20,}/], ['an Amazon key', /\bAKIA[0-9A-Z]{16}\b/], ['a Slack token', /\bxox[abprs]-[0-9A-Za-z-]{10,}/],
  ['a password in code', /\b(password|passwd|secret|api_?key|access_?token)\s*[:=]\s*['"][^'"\s]{8,}['"]/i]
];

function checkProduction(root, { repo = repoName(root) } = {}) {
  const passed = [], problems = [];
  const check = (good, text, why) => { if (good) passed.push(text); else problems.push(why ? `${text}: ${why}` : text); };
  const files = allFiles(root), app = readApp(root), offline = offlineFiles(read(root, 'sw.js')) || [];
  const shipped = offline.filter(f => f !== './' && exists(root, f)), code = shipped.filter(f => f.endsWith('.js') && !OTHERS.has(f));

  /* Secrets, in every file */
  const found = [];
  for (const name of files) {
    if (/\.(png|jpg|jpeg|webp|gif|ico|woff2?|mp3|wasm|gz)$/.test(name) || name === 'package-lock.json') continue;
    const text = read(root, name);
    for (const [what, pattern] of SECRETS) if (pattern.test(text)) found.push(`${name} may hold ${what}`);
  }
  check(!found.length, 'No passwords, keys or tokens were found', found.join('; '));
  const risky = files.filter(f => /(^|\/)(\.env(\..*)?|client_secret.*\.json|credentials.*\.json|service-account.*\.json|.*\.(pem|p12|key))$/.test(f) || /-backup-[\d-]+\.json$/.test(f));
  check(!risky.length, 'No private files are here', risky.join(', '));

  /* Leftovers and unsafe code, in files people download */
  const look = (pattern, text) => { const hits = code.filter(f => pattern.test(read(root, f))); check(!hits.length, text, hits.join(', ')); };
  look(/\bdebugger\b/, 'No "debugger" was left in the app');
  look(/console\.(log|debug|dir|table)\(/, 'No console.log was left in the app');
  look(/\b(TODO|FIXME|XXX)\b/, 'Nothing is marked as unfinished');
  look(/\beval\(|new Function\(|document\.write\(/, 'The app never runs text as code');
  look(/localStorage\.clear\(|indexedDB\.deleteDatabase\(/, 'The app never clears all storage, which other apps share');
  look(/(googletagmanager|google-analytics|facebook\.net|hotjar|segment\.(io|com)|mixpanel|sentry\.io)/i, 'No tracking services are used');
  const html = read(root, 'index.html');
  check(!/<script(?![^>]*\ssrc=)[^>]*>\s*\S/i.test(html) && !/<style\b/i.test(html) && !/\s(on\w+|style)\s*=\s*["']/i.test(html), 'The page has no code or styles written inside it');

  /* Finished and complete */
  const size = shipped.reduce((sum, f) => sum + fs.statSync(path.join(root, f)).size, 0);
  check(size <= BIGGEST, `The app is ${Math.round(size / 1024)} KB, under the ${BIGGEST / 1024 / 1024} MB limit`);
  if (app.testing) {
    const lists = readApp(root, ['checks.js']).tests || {}, missing = app.notes.filter(n => !lists[n.version]?.length).map(n => n.version);
    check(!missing.length, 'Every version has a tester list in checks.js', missing.join(', '));
  }
  check(typeof app.inbox === 'string' && (app.inbox === '' || app.inbox.startsWith('https://')), 'The feedback address is blank or secure');
  for (const name of ['README.md', 'CLAUDE.md', 'CHANGELOG.md', '.gitignore']) check(exists(root, name), `${name} exists`);

  /* A new app must stop looking like the template */
  if (repo !== TEMPLATE) {
    check(app.id !== 'pwa-template', 'The app has its own id in version.js');
    check(app.name !== 'PWA Starter', 'The app has its own name in version.js');
    const same = files.filter(f => /^icon-.*\.png$/.test(f) && STARTER_ICONS.has(crypto.createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex')));
    check(!same.length, 'The app has its own icons', same.join(', '));
    const left = ['index.html', 'manifest.webmanifest', 'version.js', 'README.md'].filter(f => read(root, f).includes('PWA Starter') || read(root, f).includes('/PWA-Template/"') || read(root, f).startsWith('# PWA Template'));
    check(!left.length, 'No template names are left', left.join(', '));
  } else check(app.template === app.version, 'The template and its starter app have the same version');
  return { passed, problems };
}

module.exports = { checkProduction };

if (require.main === module) {
  const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
  report('Ready for people to use', checkProduction(root));
}
