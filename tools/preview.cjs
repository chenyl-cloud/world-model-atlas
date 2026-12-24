'use strict';

// A static preview for the Atlas, bound to this computer. Never serve Git metadata.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { execFile } = require('node:child_process');
const { pages } = require('../atlas-data.js');

const root = path.resolve(__dirname, '..');
const files = new Set([
  'index.html', 'atlas.svg', 'index.css', 'index.js', 'atlas-data.js', 'reading.css', 'reading.js',
  'boundless-flow.css', 'boundless-flow.js', 'model-comparison.css', 'model-comparison.js',
  ...pages.map(page => page.href)
]);
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };

function preview() {
  return http.createServer((request, response) => {
    const { port } = request.socket.address();
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if (request.headers.host !== '127.0.0.1:' + port) return response.writeHead(403).end();
    if (!['GET', 'HEAD'].includes(request.method)) {
      return response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    }
    const raw = request.url.split('?')[0];
    const file = raw === '/' ? 'index.html' : raw.slice(1);
    if (!raw.startsWith('/') || !files.has(file)) return response.writeHead(404).end();
    fs.readFile(path.join(root, file), (error, content) => {
      if (error) return response.writeHead(404).end();
      response.writeHead(200, {
        'Content-Type': mime[path.extname(file)] + '; charset=utf-8',
        'Content-Length': content.length
      });
      response.end(request.method === 'HEAD' ? undefined : content);
    });
  });
}

if (require.main === module) {
  const checking = process.argv.includes('--check');
  const port = checking ? 0 : Number(process.env.ATLAS_PORT || 4173);
  const host = '127.0.0.1';
  const server = preview();
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE'
      ? `Port ${port} is busy. Close the other preview or choose another ATLAS_PORT.`
      : error.message);
    process.exitCode = 1;
  });
  server.listen(port, host, async () => {
    const url = `http://${host}:${server.address().port}/`;
    if (checking) {
      try {
        for (const name of files) {
          const result = await fetch(url + name);
          if (!result.ok || !(await result.arrayBuffer()).byteLength) throw new Error(name);
        }
        console.log(`PASS · ${files.size} local files`);
      } catch (error) {
        process.exitCode = 1;
        console.error('Preview check failed:', error.message);
      } finally {
        server.close();
      }
      return;
    }
    console.log(`World Model Atlas · ${url}\nPress Ctrl+C to stop.`);
    if (process.platform === 'win32' && process.argv.includes('--open')) {
      execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url], error => {
        if (error) console.log('Open the address above in your browser.');
      });
    }
  });
}

module.exports = { preview, files };
