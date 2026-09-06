import { cp, mkdir, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root,'dist');
const files = ['index.html','styles.css','script.js','data.js'];
await mkdir(out,{recursive:true});
for (const file of files) await cp(path.join(root,file),path.join(out,file));
await mkdir(path.join(out,'assets'),{recursive:true});
for (const file of await readdir(path.join(root,'assets'))) {
  if (/\.(png|jpe?g|svg|woff2|ttf|txt)$/i.test(file)) await cp(path.join(root,'assets',file),path.join(out,'assets',file));
}
const html = await readFile(path.join(out,'index.html'),'utf8');
if (!html.includes('<title>ARMS') || html.includes('TODO')) throw new Error('Website content is incomplete.');
console.log('Static website built successfully in dist/.');
