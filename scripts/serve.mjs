import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 4173);
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.svg':'image/svg+xml', '.mp4':'video/mp4', '.webm':'video/webm', '.woff2':'font/woff2', '.ttf':'font/ttf', '.txt':'text/plain; charset=utf-8', '.ico':'image/x-icon' };
const allowed = new Set([
  'index.html', 'about.html', 'faq.html', 'events.html', 'archives.html',
  'styles.css', 'pages.css', 'script.js', 'pages.js', 'data.js', 'carmy.js'
]);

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
    const extension = path.extname(requested);
    const mediaFile = ['.mp4','.webm'].includes(extension);
    const headers = {'Content-Type':types[extension],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'};
    if (mediaFile) headers['Accept-Ranges'] = 'bytes';
    if (mediaFile && req.headers.range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range.trim());
      if (!match || (!match[1] && !match[2])) {
        res.writeHead(416,{...headers,'Content-Range':`bytes */${content.length}`}).end();
        return;
      }
      const suffixLength = match[1] ? null : Number(match[2]);
      const start = suffixLength === null ? Number(match[1]) : Math.max(0,content.length - suffixLength);
      const end = match[2] && suffixLength === null ? Math.min(Number(match[2]),content.length - 1) : content.length - 1;
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start > end || start >= content.length) {
        res.writeHead(416,{...headers,'Content-Range':`bytes */${content.length}`}).end();
        return;
      }
      const body = content.subarray(start,end + 1);
      res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${content.length}`,'Content-Length':body.length});
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }
    res.writeHead(200,{...headers,'Content-Length':content.length});
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch { res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'}).end('Not found'); }
});
server.on('error',(error)=>{ console.error(`Unable to start preview: ${error.message}`); process.exitCode=1; });
server.listen(port,'127.0.0.1',()=>console.log(`ARMS website ready\nLocal: http://127.0.0.1:${port}`));
