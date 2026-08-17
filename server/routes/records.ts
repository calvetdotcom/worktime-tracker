import { Router } from 'express';
import { db } from '../db';
import { authMiddleware, adminMiddleware, type AuthRequest } from '../auth';
import { isHoliday } from '../../src/data/holidays';

const router = Router();

// Helper: check if user can access record
function canAccess(req: AuthRequest, engineer: string): boolean {
  return req.user!.isAdmin || req.user!.name === engineer;
}

// Create record
router.post('/', authMiddleware, (req: AuthRequest, res) => {
  const { date, startTime, endTime, durationMinutes, engineer, level1, level2, level3, note } = req.body;

  if (!date || !startTime || !endTime || !level1 || !level2) {
    res.status(400).json({ error: 'Missing required fields' });
    return;
  }

  // level3 is optional for Leave type
  if (level1 !== 'Leave' && !level3) {
    res.status(400).json({ error: 'Level 3 is required for non-leave records' });
    return;
  }

  const targetEngineer = req.user!.isAdmin ? (engineer || req.user!.name) : req.user!.name;
  const isOvertime = isHoliday(date) ? 1 : 0;
  const id = crypto.randomUUID();

  db.prepare(`
    INSERT INTO work_records (id, engineer, date, start_time, end_time, duration_minutes, level1, level2, level3, note, is_overtime)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, targetEngineer, date, startTime, endTime, durationMinutes, level1, level2, level3 || '', note || '', isOvertime);

  res.status(201).json({ id, success: true });
});
router.post('/', authMiddleware, (req: AuthRequest, res) => {
  const { date, startTime, endTime, durationMinutes, engineer, level1, level2, level3, note } = req.body;

  if (!date || !startTime || !endTime || !level1 || !level2 || !level3) {
    res.status(400).json({ error: 'Missing required fields' });
    return;
  }

  const targetEngineer = req.user!.isAdmin ? (engineer || req.user!.name) : req.user!.name;
  const isOvertime = isHoliday(date) ? 1 : 0;
  const id = crypto.randomUUID();

  db.prepare(`
    INSERT INTO work_records (id, engineer, date, start_time, end_time, duration_minutes, level1, level2, level3, note, is_overtime)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, targetEngineer, date, startTime, endTime, durationMinutes, level1, level2, level3, note || '', isOvertime);

  res.status(201).json({ id, success: true });
});

// List records
router.get('/', authMiddleware, (req: AuthRequest, res) => {
  const { date, engineer, start, end } = req.query;

  let sql = 'SELECT * FROM work_records WHERE 1=1';
  const params: (string | number)[] = [];

  if (!req.user!.isAdmin) {
    sql += ' AND engineer = ?';
    params.push(req.user!.name);
  } else if (engineer) {
    sql += ' AND engineer = ?';
    params.push(engineer as string);
  }

  if (date) {
    sql += ' AND date = ?';
    params.push(date as string);
  }

  if (start) {
    sql += ' AND date >= ?';
    params.push(start as string);
  }

  if (end) {
    sql += ' AND date <= ?';
    params.push(end as string);
  }

  sql += ' ORDER BY date DESC, start_time DESC';

  const rows = db.prepare(sql).all(...params) as Array<{
    id: string; engineer: string; date: string; start_time: string; end_time: string;
    duration_minutes: number; level1: string; level2: string; level3: string;
    note: string; is_overtime: number; created_at: number;
  }>;

  const records = rows.map((r) => ({
    id: r.id,
    engineer: r.engineer,
    date: r.date,
    startTime: r.start_time,
    endTime: r.end_time,
    durationMinutes: r.duration_minutes,
    level1: r.level1,
    level2: r.level2,
    level3: r.level3,
    note: r.note,
    isOvertime: r.is_overtime === 1,
    createdAt: r.created_at,
  }));

  res.json(records);
});

// Delete record
router.delete('/:id', authMiddleware, (req: AuthRequest, res) => {
  const { id } = req.params;

  const record = db.prepare('SELECT engineer FROM work_records WHERE id = ?').get(id) as
    | { engineer: string }
    | undefined;

  if (!record) {
    res.status(404).json({ error: 'Record not found' });
    return;
  }

  if (!canAccess(req, record.engineer)) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  db.prepare('DELETE FROM work_records WHERE id = ?').run(id);
  res.json({ success: true });
});

export default router;
