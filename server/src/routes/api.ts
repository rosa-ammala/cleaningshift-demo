import { Router } from 'express';
import { z } from 'zod';
import type { Db } from '../db/connection.js';
import { getDemoDate } from '../db/repository.js';
import { resetDemo } from '../services/demo.js';
import {
  assignCleaner,
  getDay,
  getRescheduleOptions,
  getSuggestions,
  getUnassignedVisits,
  markAbsent,
  rescheduleVisit,
} from '../services/dispatch.js';

// --- Input validation ---
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Päivämäärän muoto on YYYY-MM-DD');
const idParam = z.coerce.number().int().positive();
const cleanerId = z.number().int().positive();

const absenceBody = z.object({
  cleanerId,
  startDate: isoDate,
  endDate: isoDate.optional(),
  reason: z.string().trim().min(1).max(100).default('Sairaus'),
});
const assignBody = z.object({ cleanerId });
const rescheduleBody = z.object({ date: isoDate, cleanerId });

export function createApiRouter(db: Db): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Demo
  router.get('/demo', (_req, res) => {
    res.json({ demoDate: getDemoDate(db) });
  });

  router.post('/demo/reset', (_req, res) => {
    res.json({ demoDate: resetDemo(db) });
  });

  // Day view
  router.get('/days/:date', (req, res) => {
    res.json(getDay(db, isoDate.parse(req.params.date)));
  });

  // Absences
  router.post('/absences', (req, res) => {
    res.status(201).json(markAbsent(db, absenceBody.parse(req.body)));
  });

  // Visits
  router.get('/visits/unassigned', (req, res) => {
    res.json(getUnassignedVisits(db, isoDate.parse(req.query.date)));
  });

  router.get('/visits/:id/suggestions', (req, res) => {
    res.json(getSuggestions(db, idParam.parse(req.params.id)));
  });

  router.post('/visits/:id/assign', (req, res) => {
    const { cleanerId } = assignBody.parse(req.body);
    res.json(assignCleaner(db, idParam.parse(req.params.id), cleanerId));
  });

  router.get('/visits/:id/reschedule-options', (req, res) => {
    res.json(getRescheduleOptions(db, idParam.parse(req.params.id)));
  });

  router.post('/visits/:id/reschedule', (req, res) => {
    const { date, cleanerId } = rescheduleBody.parse(req.body);
    res.json(rescheduleVisit(db, idParam.parse(req.params.id), date, cleanerId));
  });

  return router;
}