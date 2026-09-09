import { cp, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root,'dist');
const files = ['index.html','about.html','faq.html','events.html','archives.html','styles.css','pages.css','script.js','pages.js','data.js','carmy.js'];
if (path.dirname(out) !== root || path.basename(out) !== 'dist') throw new Error('Refusing to clean an unexpected build directory.');
await rm(out,{recursive:true,force:true});
await mkdir(out,{recursive:true});
for (const file of files) await cp(path.join(root,file),path.join(out,file));
await mkdir(path.join(out,'assets'),{recursive:true});
for (const file of await readdir(path.join(root,'assets'))) {
  if (file === 'arms-home-highlight.mp4' || file === 'carmy.png' || /^core-hero-hero-\d{2}\.jpg$/i.test(file)) continue;
  if (/\.(png|jpe?g|svg|mp4|webm|woff2|ttf|txt)$/i.test(file)) await cp(path.join(root,'assets',file),path.join(out,'assets',file));
}
for (const page of ['index.html','about.html','faq.html','events.html','archives.html']) {
  const html = await readFile(path.join(out,page),'utf8');
  if (!html.includes('<title>ARMS') || html.includes('TODO')) throw new Error(`${page} is incomplete.`);
}
console.log('Static website built successfully in dist/.');
