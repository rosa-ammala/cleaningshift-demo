import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/db/connection.js';
import { seedDatabase } from '../src/db/seed.js';

describe('serving the client app', () => {
  let app: ReturnType<typeof createApp>;

  beforeAll(() => {
    // A fake client build in a temporary folder
    const dir = mkdtempSync(join(tmpdir(), 'client-build-'));
    writeFileSync(join(dir, 'index.html'), '<html><body>demo app</body></html>');
    writeFileSync(join(dir, 'main.js'), 'console.log("app");');

    const db = openDatabase();
    seedDatabase(db, '2026-12-07');
    app = createApp(db, { staticDir: dir });
  });

  it('serves static files from the build folder', async () => {
    const res = await request(app).get('/main.js').expect(200);
    expect(res.text).toContain('console.log');
  });

  it('returns index.html for app routes, so deep links and reloads work', async () => {
    expect((await request(app).get('/?date=2026-12-08').expect(200)).text).toContain('demo app');
    expect((await request(app).get('/some/page').expect(200)).text).toContain('demo app');
  });

  it('still answers unknown API routes with a JSON 404', async () => {
    const res = await request(app).get('/api/does-not-exist').expect(404);
    expect(res.body.error).toBe('Rajapintaa ei löydy');
  });

  it('still serves the API', async () => {
    await request(app).get('/api/health').expect(200);
  });
});