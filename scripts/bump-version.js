const fs = require('fs');
const path = require('path');

const part = process.argv[2] || 'patch';
if (!['patch', 'minor', 'major'].includes(part)) {
  console.error('Usage: node scripts/bump-version.js [patch|minor|major]');
  process.exit(1);
}

const rootDir = path.resolve(__dirname, '..');
const pkgPath = path.join(rootDir, 'package.json');
const appJsonPath = path.join(rootDir, 'app.json');

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));

const currentVersion = appJson.expo?.version || pkg.version || '1.0.0';
const segments = currentVersion.split('.').map((n) => parseInt(n, 10));

if (segments.length !== 3 || segments.some((n) => Number.isNaN(n))) {
  console.error(`Invalid semver version: "${currentVersion}"`);
  process.exit(1);
}

let [major, minor, patch] = segments;
if (part === 'major') {
  major += 1;
  minor = 0;
  patch = 0;
} else if (part === 'minor') {
  minor += 1;
  patch = 0;
} else {
  patch += 1;
}

const nextVersion = `${major}.${minor}.${patch}`;

pkg.version = nextVersion;
if (appJson.expo) {
  appJson.expo.version = nextVersion;
}

fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
fs.writeFileSync(appJsonPath, `${JSON.stringify(appJson, null, 2)}\n`, 'utf8');

console.log(`Version bumped: ${currentVersion} -> ${nextVersion} (updated package.json and app.json)`);
