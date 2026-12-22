// Packs everything into play.html, one file that runs with a double click (no server needed).
import { build } from 'esbuild'; import { readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url)), r=await build({entryPoints:[root+'src/main.js'],bundle:true,minify:true,format:'iife',write:false,legalComments:'eof',alias:{three:root+'vendor/three.module.js'}});
const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'), font=readFileSync(root+'assets/pixelify-sans-latin-400-normal.woff2').toString('base64');
const css=readFileSync(root+'style.css','utf8').replace(/url\([^)]*woff2\)/,()=>`url(data:font/woff2;base64,${font})`);
writeFileSync(root+'play.html',`<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hollowroot</title><style>${css}</style></head><body><canvas id="view"></canvas><div id="ui"></div><script>${js}</script></body></html>\n`);
console.log('play.html written');
