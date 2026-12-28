// Bundles src/ into one self-contained index.html that any static HTTPS host can serve.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
writeFileSync('index.html', readFileSync('src/page.html', 'utf8').replace('/*GAME*/', () => js));
console.log('index.html', (js.length / 1024 | 0) + ' KB');
