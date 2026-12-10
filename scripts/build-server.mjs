import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';
import path from 'node:path';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
};
const assets = {};
async function collect(dir) {
  for (const file of await readdir(dir, { withFileTypes: true })) {
    if (file.name === 'server' || file.name.startsWith('.')) continue;
    const p = path.join(dir, file.name);
    if (file.isDirectory()) await collect(p);
    else
      assets['/' + path.relative('dist', p)] = {
        type: types[path.extname(p)] || 'application/octet-stream',
        data: (await readFile(p)).toString('base64'),
      };
  }
}
await collect('dist');
await mkdir('dist/server', { recursive: true });
await build({
  entryPoints: ['server/worker.ts'],
  outfile: 'dist/server/index.js',
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  plugins: [
    {
      name: 'embedded-static-assets',
      setup(b) {
        b.onResolve({ filter: /^virtual:awaywell-assets$/ }, () => ({
          path: 'awaywell-assets',
          namespace: 'assets',
        }));
        b.onLoad({ filter: /.*/, namespace: 'assets' }, () => ({
          contents: `export default ${JSON.stringify(assets)}`,
          loader: 'js',
        }));
      },
    },
  ],
});
await mkdir('dist/.openai', { recursive: true });
await writeFile('dist/.openai/hosting.json', await readFile('.openai/hosting.json'));
console.log(
  'Worker built with',
  Object.keys(assets).length,
  'static assets. Runtime secrets are not included.',
);
