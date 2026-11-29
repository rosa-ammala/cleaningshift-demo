import express, { type NextFunction, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import type { Db } from './db/connection.js';
import { HttpError } from './errors.js';
import { createApiRouter } from './routes/api.js';

export function createApp(db: Db) {
  const app = express();
  app.use(express.json());

  app.use('/api', createApiRouter(db));

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Rajapintaa ei löydy' });
  });

  // Express 5 forwards errors thrown in route handlers here.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      res.status(400).json({
        error: 'Virheellinen pyyntö',
        details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      });
    } else if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message, details: err.details });
    } else if (err instanceof SyntaxError) {
      res.status(400).json({ error: 'Virheellinen JSON' });
    } else {
      console.error(err);
      res.status(500).json({ error: 'Palvelinvirhe' });
    }
  });

  return app;
}