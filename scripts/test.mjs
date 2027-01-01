import { build } from 'esbuild';

const compiled = await build({
  entryPoints: ['tests/learning.test.ts', 'tests/content.test.ts'],
  outdir: 'out',
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
});
for (const file of compiled.outputFiles) await import(`data:text/javascript;base64,${Buffer.from(file.text).toString('base64')}`);
