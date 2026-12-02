import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const DATA_DIR = path.resolve(process.cwd(), 'server-data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

function readStore() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
    }
  } catch {
    // Fall through to empty store
  }
  return {};
}

function writeStore(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${STORE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
}

function localStoreApiPlugin() {
  const sseClients = new Set();

  function broadcast(slice) {
    const payload = `data: ${JSON.stringify({ slice, ts: Date.now() })}\n\n`;
    for (const res of sseClients) {
      try {
        res.write(payload);
      } catch {
        sseClients.delete(res);
      }
    }
  }

  return {
    name: 'sarkar-local-store-api',
    configureServer(server) {
      server.middlewares.use('/api/events', (req, res) => {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        });
        res.write(`data: ${JSON.stringify({ connected: true })}\n\n`);
        sseClients.add(res);
        req.on('close', () => {
          sseClients.delete(res);
        });
      });

      server.middlewares.use('/api/store', (req, res, next) => {
        const urlPath = (req.url || '/').split('?')[0];
        const slice = urlPath.replace(/^\/+/, '').trim();

        if (req.method === 'GET') {
          const store = readStore();
          res.setHeader('Content-Type', 'application/json');
          res.setHeader('Cache-Control', 'no-store');
          if (slice) {
            res.end(JSON.stringify({ ok: true, value: store[slice] ?? null }));
          } else {
            res.end(JSON.stringify({ ok: true, store }));
          }
          return;
        }

        if (req.method === 'POST' || req.method === 'PUT') {
          if (!slice) {
            res.statusCode = 400;
            res.end(JSON.stringify({ ok: false, error: 'Missing store slice' }));
            return;
          }
          const chunks = [];
          req.on('data', (chunk) => chunks.push(chunk));
          req.on('end', () => {
            try {
              const rawBody = Buffer.concat(chunks).toString('utf8');
              const parsed = JSON.parse(rawBody || '{}');
              const store = readStore();
              store[slice] = parsed.value;
              writeStore(store);
              broadcast(slice);
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: true }));
            } catch (err) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: false, error: err.message }));
            }
          });
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localStoreApiPlugin()],
  server: {
    port: 5173,
    host: true,
  },
});
