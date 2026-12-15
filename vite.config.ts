import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function serveDocsGuideInDev(): Plugin {
  return {
    name: 'serve-docs-guide-in-dev',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        if (!urlPath.startsWith('/guide')) return next();

        const rel = urlPath === '/guide' || urlPath === '/guide/' ? 'index.html' : urlPath.replace(/^\/guide\//, '');
        const filePath = path.resolve(__dirname, 'docs/guide', rel);
        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          const ext = path.extname(filePath).toLowerCase();
          res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
          fs.createReadStream(filePath).pipe(res);
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), serveDocsGuideInDev()],
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    sourcemap: false,
  },
  worker: {
    format: 'es',
  },
});
