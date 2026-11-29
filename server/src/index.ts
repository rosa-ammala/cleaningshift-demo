import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createApp } from './app.js';
import { openDatabase } from './db/connection.js';
import { ensureFreshDemoData } from './services/demo.js';

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = process.env.DB_PATH ?? 'data/demo.db';

if (DB_PATH !== ':memory:') mkdirSync(dirname(DB_PATH), { recursive: true });

const db = openDatabase(DB_PATH);
const demoDate = ensureFreshDemoData(db);
const app = createApp(db);

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT} (demo date ${demoDate})`);
});