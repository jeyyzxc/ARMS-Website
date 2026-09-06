import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 4173);
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.ttf':'font/ttf', '.txt':'text/plain; charset=utf-8', '.ico':'image/x-icon' };
const allowed = new Set(['index.html', 'styles.css', 'script.js', 'data.js']);

const server = http.createServer(async (req,res) => {
  if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405,{'Allow':'GET, HEAD'}).end('Method not allowed'); return; }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end('Invalid URL'); return; }
  const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
  const requested = path.resolve(root,relative);
  if (!requested.startsWith(root + path.sep) || relative.includes('\\') || !(allowed.has(relative) || relative.startsWith('assets/')) || !types[path.extname(requested)]) {
    res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'}).end('Not found'); return;
  }
  try {
    const info = await stat(requested);
    if (!info.isFile()) throw new Error('Not a file');
    const content = await readFile(requested);
    res.writeHead(200,{'Content-Type':types[path.extname(requested)],'Content-Length':content.length,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch { res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'}).end('Not found'); }
});
server.on('error',(error)=>{ console.error(`Unable to start preview: ${error.message}`); process.exitCode=1; });
server.listen(port,'127.0.0.1',()=>console.log(`ARMS website ready\nLocal: http://127.0.0.1:${port}`));
