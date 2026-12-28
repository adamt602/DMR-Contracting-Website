/**
 * Serves `dist/` with the same URL rules as GitHub Pages, so local tests match production:
 * exact file, then `<path>.html`, then a directory's `index.html`, then `404.html`.
 */
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.PORT ?? 4321);
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
};

const isFile = (file) =>
  stat(file).then(
    (info) => info.isFile(),
    () => false,
  );

async function resolveFile(pathname) {
  const file = path.join(root, path.normalize(decodeURIComponent(pathname)));
  if (!file.startsWith(root)) return undefined;
  const candidates = pathname.endsWith('/')
    ? [path.join(file, 'index.html')]
    : [file, `${file}.html`];
  for (const candidate of candidates) if (await isFile(candidate)) return candidate;
  return undefined;
}

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const file = await resolveFile(pathname).catch(() => undefined);
  const served = file ?? path.join(root, '404.html');
  const type = contentTypes[path.extname(served)] ?? 'application/octet-stream';
  response.writeHead(file ? 200 : 404, { 'Content-Type': type });
  createReadStream(served).pipe(response);
}).listen(port, () => console.log(`Serving dist/ at http://localhost:${port}`));
