const fs = require('node:fs');
const path = require('node:path');
const release = require('../sudoku-release.json');

function stageSudoku(dist, siteRoot = path.join(__dirname, '..')) {
  const source = path.resolve(dist);
  const root = path.resolve(siteRoot);
  const destination = path.resolve(root, '.' + release.basePath);
  if (!destination.startsWith(root + path.sep) || source === destination) {
    throw new Error('Invalid Sudoku staging location.');
  }

  const required = ['index.html', 'ocr/opencv.js', 'ocr/notices/opencv-LICENSE', 'recognition-notices.txt'];
  for (const file of required) {
    if (!fs.existsSync(path.join(source, file))) {
      throw new Error('Missing Sudoku build file: ' + file);
    }
  }

  const html = fs.readFileSync(path.join(source, 'index.html'), 'utf8');
  const references = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(match => match[1]);
  if (!references.some(ref => ref.endsWith('.js')) || !references.some(ref => ref.endsWith('.css'))) {
    throw new Error('Sudoku HTML is missing its script or stylesheet.');
  }
  for (const reference of references) {
    if (!reference.startsWith(release.basePath + 'assets/')) {
      throw new Error('Unexpected asset base path: ' + reference);
    }
    const asset = path.resolve(source, reference.slice(release.basePath.length));
    if (!asset.startsWith(source + path.sep) || !fs.existsSync(asset)) {
      throw new Error('Missing or invalid Sudoku asset: ' + reference);
    }
  }

  const mainScript = references.find(ref => ref.endsWith('.js'));
  const mainCode = fs.readFileSync(path.join(source, mainScript.slice(release.basePath.length)), 'utf8');
  if (!mainCode.includes(release.apiBaseUrl) || !mainCode.includes(release.basePath)) {
    throw new Error('Sudoku build uses the wrong API URL or camera asset base.');
  }
  if (!fs.readdirSync(path.join(source, 'assets')).some(name => /^digit-model-.+\.js$/.test(name))) {
    throw new Error('Missing Sudoku digit recognition model.');
  }

  fs.mkdirSync(destination, { recursive: true });
  fs.cpSync(source, destination, { recursive: true });
  return destination;
}

if (require.main === module) {
  if (process.argv.length !== 3) {
    console.error('Usage: npm run stage:sudoku -- path/to/sudoku/web/dist');
    process.exitCode = 1;
  } else {
    console.log('Staged Sudoku at ' + stageSudoku(process.argv[2]));
  }
}

module.exports = { stageSudoku };
