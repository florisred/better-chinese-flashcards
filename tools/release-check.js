// Release gate: run BEFORE any build, tag, or GitHub release.
//
// A release is not a build script. First, read ALL the code below and look
// for bugs. Then record that review in .agents/release-review.md
// (generate a template with `npm run release:template`), tick every file,
// fill in reviewer/date/commit, and commit it. Only then run
// `npm run release:check`. This script fails on a dirty tree, a missing or
// stale attestation, any syntax error, any failing test, forbidden patterns
// (alert/debugger/TODO/console.log in shipped code), duplicate or dangling
// element ids, a wrong script load order, or a version/lockfile mismatch.
//
// No dependencies. Node only.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const failures = [];
const passes = [];
function fail(msg) { failures.push(msg); }
function pass(msg) { passes.push(msg); }
function read(rel) { return fs.readFileSync(path.join(root, rel), 'utf8'); }
function exists(rel) { return fs.existsSync(path.join(root, rel)); }
function git(args) {
  const r = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
}

// --- Inventory: every file a release must review -----------------------------
function expandPatterns(patterns) {
  const files = new Set();
  for (const p of patterns || []) {
    if (p.endsWith('/**/*')) {
      const dir = path.join(root, p.slice(0, -5)); // strip '/**/*'
      const walk = (d) => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          const full = path.join(d, e.name);
          if (e.isDirectory()) walk(full);
          else if (/\.(js|css|html|png)$/.test(e.name)) files.add(path.relative(root, full).replace(/\\/g, '/'));
        }
      };
      if (exists(p.slice(0, -5))) walk(dir);
    } else if (exists(p)) files.add(p);
  }
  return [...files].sort();
}
let pkg = {};
try { pkg = JSON.parse(read('package.json')); } catch (e) { fail('package.json is not valid JSON'); }
const inventory = [...new Set([
  ...expandPatterns(pkg.build?.files),
  'tools/adhoc-sign.js', 'tools/release-check.js', 'tests/run.js',
  'package.json', '.github/workflows/build.yml'
])].sort();

console.log('Release inventory — read every file below before releasing:');
for (const f of inventory) console.log('  ' + f);
console.log('');

// --- Git / version ---------------------------------------------------------
const head = git(['rev-parse', 'HEAD']);
if (!head) fail('not a git repository (or no commits)');
const dirty = git(['status', '--porcelain']);
if (dirty) fail('working tree is not clean — commit everything first:\n' + dirty);
else pass('working tree clean');
const version = pkg.version || '';
if (!/^\d+\.\d+\.\d+$/.test(version)) fail(`package.json version "${version}" is not a semver X.Y.Z`);
else pass(`package.json version ${version}`);
try {
  const lock = JSON.parse(read('package-lock.json'));
  if (lock.version !== version || lock.packages?.['']?.version !== version)
    fail(`package-lock.json version does not match package.json (${lock.version} / ${lock.packages?.['']?.version} vs ${version})`);
  else pass('package-lock.json version matches');
} catch (e) { fail('package-lock.json is not valid JSON'); }
if (process.env.GITHUB_REF_NAME && process.env.GITHUB_REF_NAME.startsWith('v') && process.env.GITHUB_REF_NAME !== 'v' + version)
  fail(`tag ${process.env.GITHUB_REF_NAME} does not match package.json version ${version}`);
if (!exists('assets/icon.png')) fail('assets/icon.png missing');

if (process.argv.includes('--template')) {
  const att = '.agents/release-review.md';
  if (exists(att)) { console.error(`${att} already exists — delete it first, then regenerate.`); process.exit(1); }
  const body = [
    `# Release review — v${version}`,
    '',
    `Version: v${version}`,
    `Commit: ${head || '(unknown)'}`,
    'Reviewer: ',
    'Date: ',
    '',
    'Read every file below and look for bugs. Tick each file only after',
    'reading it. Fix bugs found before signing; record them under',
    '"Bugs found". Then commit this file and run `npm run release:check`.',
    '',
    '## Files reviewed',
    ...inventory.map(f => `- [ ] ${f}`),
    '',
    '## Bugs found',
    '- (none, or list each bug and the fix applied)',
    '',
    '## Checks',
    '- [ ] npm test passes',
    '- [ ] UI exercised in a real browser',
    '- [ ] Saved-data changes are backward-compatible (old-format test in tests/run.js)',
    ''
  ].join('\n');
  fs.mkdirSync(path.join(root, '.agents'), { recursive: true });
  fs.writeFileSync(path.join(root, att), body);
  console.log(`Wrote ${att} (unchecked). Read every file, tick the boxes, fill in reviewer/date/commit, commit, then run npm run release:check.`);
  process.exit(0);
}

// --- Syntax ---------------------------------------------------------------
for (const f of inventory.filter(f => f.endsWith('.js'))) {
  const r = spawnSync(process.execPath, ['--check', path.join(root, f)], { encoding: 'utf8' });
  if (r.status !== 0) fail(`node --check failed for ${f}: ${r.stderr.trim()}`);
  else pass(`node --check ${f}`);
}

// --- Tests ----------------------------------------------------------------
// Run the test file directly with node: spawning bare 'npm' fails on
// Windows (npm is npm.cmd there).
const testRun = spawnSync(process.execPath, ['tests/run.js'], { cwd: root, encoding: 'utf8' });
if (testRun.status !== 0) fail('npm test failed:\n' + String(testRun.stdout || '') + String(testRun.stderr || ''));
else pass('npm test passed');

// --- Forbidden patterns in shipped code -----------------------------------
// App code only: the gate itself and tests/run.js legitimately mention the
// forbidden words and use console.log for reporting.
const shippedText = [...new Set([
  ...inventory.filter(f => f.startsWith('js/') || f === 'main.js' || f === 'preload.js' || f === 'tools/adhoc-sign.js'),
  'index.html'
])];
for (const f of shippedText) {
  const text = read(f);
  if (/\balert\s*\(/.test(text)) fail(`${f} uses alert() — use inline message divs instead`);
  if (/\bdebugger\b/.test(text)) fail(`${f} contains a debugger statement`);
  if (/\bTODO\b|\bFIXME\b/.test(text)) fail(`${f} contains TODO/FIXME — resolve before release`);
  if (!f.endsWith('.html') && /\bconsole\.log\s*\(/.test(text)) fail(`${f} contains console.log — remove before release`);
}

// --- HTML: ids, script order ---------------------------------------------
let html = '';
try { html = read('index.html'); } catch (e) { fail('index.html missing'); }
const ids = [...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]);
const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
if (dupIds.length) fail(`duplicate id(s) in index.html: ${[...new Set(dupIds)].join(', ')}`);
else pass('no duplicate element ids');
// Some ids only exist in JS templates (rendered via innerHTML), so accept
// id="..." anywhere in the HTML or in a JS file, not only in index.html.
const idSet = new Set(ids);
const jsFiles = inventory.filter(f => f.startsWith('js/') || f === 'main.js' || f === 'preload.js');
for (const f of jsFiles) for (const m of read(f).matchAll(/id="([^"]+)"/g)) idSet.add(m[1]);
for (const f of jsFiles) {
  for (const m of read(f).matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)) {
    if (!idSet.has(m[1])) fail(`${f} references missing element id "${m[1]}"`);
  }
}
pass('all getElementById targets exist in index.html');
const scriptSrcs = [...html.matchAll(/<script src="([^"]+)">/g)].map(m => m[1]);
const expectedOrder = ['js/core.js', 'js/study.js', 'js/browse.js', 'js/add.js', 'js/decks.js', 'js/stats.js', 'js/io.js', 'js/xlsx.js', 'js/docs-init.js'];
if (JSON.stringify(scriptSrcs) !== JSON.stringify(expectedOrder))
  fail(`script load order is ${scriptSrcs.join(', ')} — expected ${expectedOrder.join(', ')} (shared global scope, order matters)`);
else pass('script load order matches the documented order');
for (const s of scriptSrcs) if (!exists(s)) fail(`index.html references missing script ${s}`);

// --- Attestation: the human review ---------------------------------------
const attPath = '.agents/release-review.md';
if (!exists(attPath)) fail(`${attPath} missing — generate it with \`npm run release:template\`, review every file, tick every box, and commit it`);
else {
  const att = read(attPath);
  if (att.includes('- [ ]')) fail(`${attPath} still has unchecked boxes`);
  if (!att.includes(`Version: v${version}`)) fail(`${attPath} does not state Version: v${version}`);
  // Commit is the code commit under review (HEAD at template time). After
  // committing this file, that commit is an ancestor of HEAD, not HEAD
  // itself — accept any ancestor, so extra commits (e.g. workflow fixes)
  // do not invalidate the attestation. CI must fetch full history
  // (fetch-depth: 0) for this check to work there.
  const m = att.match(/^Commit: ([0-9a-f]{40})\s*$/m);
  if (!m) fail(`${attPath} has no Commit: <40-hex> line`);
  else {
    const r = spawnSync('git', ['merge-base', '--is-ancestor', m[1], 'HEAD'], { cwd: root });
    if (r.status !== 0) fail(`${attPath} Commit: ${m[1]} is not an ancestor of HEAD`);
  }
  if (!/^Reviewer: \S/m.test(att)) fail(`${attPath} has no reviewer`);
  if (!/^Date: \S/m.test(att)) fail(`${attPath} has no date`);
  const missing = inventory.filter(f => !att.includes(`- [x] ${f}`));
  if (missing.length) fail(`${attPath} does not tick every inventory file. Missing:\n  ` + missing.join('\n  '));
  if (!failures.some(f => f.includes(attPath))) pass(`${attPath} attests a full review of v${version} at ${head?.slice(0, 7)}`);
}

if (failures.length) {
  console.log('\nRELEASE BLOCKED:');
  for (const f of failures) console.log('  FAIL ' + f);
  console.log(`(${passes.length} checks passed)`);
  process.exit(1);
}
console.log('\nRELEASE CHECK PASSED');
for (const p of passes) console.log('  ok ' + p);
