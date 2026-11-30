import { existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { openDatabase } from './db/connection.js';
import { ensureFreshDemoData } from './services/demo.js';

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = process.env.DB_PATH ?? 'data/demo.db';

// The built Angular app. The relative path works both from src/ (dev) and dist/ (production).
const STATIC_DIR =
  process.env.STATIC_DIR ?? fileURLToPath(new URL('../../client/dist/client/browser', import.meta.url));

if (DB_PATH !== ':memory:') mkdirSync(dirname(DB_PATH), { recursive: true });

const db = openDatabase(DB_PATH);
const demoDate = ensureFreshDemoData(db);

const staticDir = existsSync(STATIC_DIR) ? STATIC_DIR : undefined;
if (!staticDir) {
  console.log(`Client build not found at ${STATIC_DIR}: serving the API only.`);
}

const app = createApp(db, { staticDir });

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT} (demo date ${demoDate})`);
});