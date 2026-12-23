const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const release = require('../sudoku-release.json');
const { stageSudoku } = require('./stage-sudoku');

function createFixture(t, { base = release.basePath, api = release.apiBaseUrl, omit = '' } = {}) {
  const tempRoot = path.resolve(os.tmpdir());
  const temp = fs.mkdtempSync(path.join(tempRoot, 'sudoku-pages-test-'));
  t.after(() => {
    if (path.dirname(path.resolve(temp)) === tempRoot && path.basename(temp).startsWith('sudoku-pages-test-')) {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  });
  const dist = path.join(temp, 'dist');
  const site = path.join(temp, 'site');
  const files = {
    'index.html': '<script src="' + base + 'assets/index-12345678.js"></script><link rel="stylesheet" href="' + base + 'assets/index-12345678.css">',
    'assets/index-12345678.js': JSON.stringify(api) + ';' + JSON.stringify(base),
    'assets/index-12345678.css': 'body {}',
    'assets/digit-model-12345678.js': 'export default {}',
    'ocr/opencv.js': 'opencv',
    'ocr/notices/opencv-LICENSE': 'license',
    'recognition-notices.txt': 'notice'
  };
  for (const [file, content] of Object.entries(files)) {
    if (file === omit) continue;
    const target = path.join(dist, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
  fs.mkdirSync(site, { recursive: true });
  fs.writeFileSync(path.join(site, 'index.html'), 'personal website');
  return { dist, site, files };
}

test('build assets are copied into the app directory and the personal homepage is untouched', t => {
  const { dist, site, files } = createFixture(t);
  const destination = stageSudoku(dist, site);
  assert.equal(destination, path.join(site, 'apps', 'sudoku'));
  for (const [file, content] of Object.entries(files)) {
    assert.equal(fs.readFileSync(path.join(destination, file), 'utf8'), content);
  }
  assert.equal(fs.readFileSync(path.join(site, 'index.html'), 'utf8'), 'personal website');
});

test('a root-based build is rejected before publishing anything', t => {
  const { dist, site } = createFixture(t, { base: '/' });
  assert.throws(() => stageSudoku(dist, site), /Unexpected asset base path/);
  assert.equal(fs.existsSync(path.join(site, 'apps', 'sudoku')), false);
});

test('missing recognition engine or model fails before publishing', t => {
  const missingEngine = createFixture(t, { omit: 'ocr/opencv.js' });
  assert.throws(() => stageSudoku(missingEngine.dist, missingEngine.site), /Missing Sudoku build file/);
  const missingModel = createFixture(t, { omit: 'assets/digit-model-12345678.js' });
  assert.throws(() => stageSudoku(missingModel.dist, missingModel.site), /Missing Sudoku digit recognition model/);
});

test('a build with the wrong API endpoint is rejected', t => {
  const { dist, site } = createFixture(t, { api: '/api' });
  assert.throws(() => stageSudoku(dist, site), /wrong API URL/);
});

test('release configuration pins a full source commit and the projects index links to its app', () => {
  assert.match(release.ref, /^[a-f0-9]{40}$/);
  assert.equal(new URL(release.apiBaseUrl).protocol, 'https:');
  const projects = require('../projects.json');
  const sudoku = projects.find(project => project.slug === 'sudoku-solver');
  assert.ok(sudoku);
  assert.equal(sudoku.demo, release.basePath);
  assert.equal(sudoku.repo, 'https://github.com/trh178/sudoku-solver');
  assert.ok(projects.some(project => project.slug === 'personal-site'));
});
