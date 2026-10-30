// Lists the app's and core's functions React Compiler skips, and why
// (app.json `experiments.reactCompiler`; docs/dev-setup.md). Run from the
// repo's root, with its packages installed: node apps/mobile/scripts/check-react-compiler.cjs
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '../../..');
const babel = require(require.resolve('@babel/core', { paths: [root] }));
const compiler = require(require.resolve('babel-plugin-react-compiler', { paths: [root] }));
const typescript = require.resolve('@babel/preset-typescript', { paths: [root] });

const files = [];
const walk = dir => {
  for (const name of fs.readdirSync(dir)) {
    const file = path.join(dir, name);
    if (fs.statSync(file).isDirectory()) walk(file);
    else if (/\.tsx?$/.test(name) && !/\.d\.ts$|\.generated\./.test(name)) files.push(file);
  }
};
for (const dir of ['apps/mobile/src', 'packages/core/src']) walk(path.join(root, dir));

let compiled = 0;
const skipped = [];
for (const file of files) {
  babel.transformSync(fs.readFileSync(file, 'utf8'), {
    filename: file,
    babelrc: false,
    configFile: false,
    presets: [[typescript, { isTSX: true, allExtensions: true }]],
    plugins: [[compiler, {
      target: '19',
      panicThreshold: 'none',
      logger: {
        logEvent(filename, event) {
          if (event.kind === 'CompileSuccess') compiled++;
          if (event.kind !== 'CompileError' && event.kind !== 'CompileSkip' && event.kind !== 'PipelineError') return;
          const detail = event.detail || {};
          const reason = String(detail.reason || detail.options?.reason || detail.message || event.reason || event.kind).split('\n')[0];
          const line = detail.loc?.start?.line ?? detail.options?.loc?.start?.line ?? event.fnLoc?.start?.line ?? '?';
          skipped.push(`${path.relative(root, filename)}:${line}  ${reason}`);
        },
      },
    }]],
  });
}
console.log(`compiled: ${compiled}, skipped: ${skipped.length}`);
console.log([...new Set(skipped)].join('\n'));
