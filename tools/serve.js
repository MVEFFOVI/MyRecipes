// Jednoduchý server pro vyzkoušení na vlastním počítači: npm start
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const types = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css',
    '.png': 'image/png', '.webmanifest': 'application/manifest+json',
};
// Vydávají se jen soubory aplikace, ne .git a ostatní obsah repozitáře.
const allowed = new Set(['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'icons', 'js']);
const port = Number(process.env.PORT) || 8080;

createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = join(root, path.endsWith('/') ? `${path}index.html` : path);
    if (!allowed.has(relative(root, file).split(sep)[0]) || !existsSync(file) || !statSync(file).isFile()) {
        response.writeHead(404).end('Nenalezeno');
        return;
    }
    response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
    createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
