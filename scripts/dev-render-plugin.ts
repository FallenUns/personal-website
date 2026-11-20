// Development only: answers page requests with the same render() the build uses.
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

export function injectPage(template: string, page: { head: string; html: string }, themeScript: string) {
  return template
    .replace('<!--app-head-->', () => `${page.head}<script>${themeScript}</script>`)
    .replace('<!--app-html-->', () => page.html);
}

export function devRender(): Plugin {
  return {
    name: 'dev-render',
    apply: 'serve',
    configureServer(server) {
      // Capture mode (/?capture=dark|light) posts the drawn desk here; see README, 'The desk'.
      server.middlewares.use('/__capture', (req, res) => {
        const theme = new URL(req.url ?? '', 'http://x').searchParams.get('theme');
        if (req.method !== 'POST' || (theme !== 'dark' && theme !== 'light')) {
          res.statusCode = 400;
          return res.end();
        }
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer) => chunks.push(c));
        req.on('end', () => {
          const dir = path.join(server.config.root, 'media/desk-stills');
          fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, `desk-${theme}.png`), Buffer.concat(chunks));
          // Hotspot positions and the renderer's counters, for objects.ts and the limits.
          const report = decodeURIComponent(String(req.headers['x-desk-report'] ?? ''));
          if (report) fs.writeFileSync(path.join(server.config.root, '.cache/desk-report.json'), report);
          res.end('saved');
        });
      });

      server.middlewares.use(async (req, res, next) => {
        const url = (req.url ?? '/').split('?')[0];
        const wantsPage = req.method === 'GET' && (req.headers.accept ?? '').includes('text/html');
        if (!wantsPage || path.extname(url) || url.startsWith('/@') || url.startsWith('/api')) return next();
        try {
          const root = server.config.root;
          const { render } = await server.ssrLoadModule('/src/entry-server.tsx');
          const page = render(url.length > 1 ? url.replace(/\/$/, '') : '/');
          const template = await server.transformIndexHtml(url, fs.readFileSync(path.join(root, 'index.html'), 'utf8'));
          const theme = fs.readFileSync(path.join(root, 'src/theme-inline.js'), 'utf8');
          res.statusCode = page.status;
          res.setHeader('Content-Type', 'text/html');
          res.end(injectPage(template, page, theme));
        } catch (error) {
          server.ssrFixStacktrace(error as Error);
          next(error);
        }
      });
    },
  };
}
