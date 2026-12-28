import { build } from 'esbuild'
export function bundle(entry, outfile, define = {}) {
  return build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    minify: true,
    format: 'iife',
    platform: 'browser',
    target: 'es2022',
    inject: entry.includes('worker') ? ['src/shim.mjs'] : [],
    define: { ...define, 'process.env.NODE_ENV': '"production"' },
    legalComments: 'eof',
  })
}
