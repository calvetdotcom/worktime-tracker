import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db';
import { generateToken, authMiddleware, adminMiddleware, type AuthRequest } from '../auth';

const router = Router();
const SALT_ROUNDS = 10;

export function initAdminPassword() {
  const adminRow = db.prepare('SELECT password_hash FROM users WHERE name = ?').get('Admin') as { password_hash: string | null } | undefined;
  if (adminRow && !adminRow.password_hash) {
    const hash = bcrypt.hashSync('3128', SALT_ROUNDS);
    db.prepare('UPDATE users SET password_hash = ? WHERE name = ?').run(hash, 'Admin');
  }
}

// Login
router.post('/login', (req, res) => {
  const { name, password } = req.body;
  if (!name || !password) {
    res.status(400).json({ error: 'Name and password required' });
    return;
  }

  const user = db.prepare('SELECT * FROM users WHERE name = ?').get(name) as
    | { name: string; password_hash: string | null; is_admin: number }
    | undefined;

  if (!user) {
    res.status(401).json({ error: 'User not found' });
    return;
  }

  if (!user.password_hash) {
    res.status(401).json({ error: 'First login', firstLogin: true });
    return;
  }

  if (!bcrypt.compareSync(password, user.password_hash)) {
    res.status(401).json({ error: 'Incorrect password' });
    return;
  }

  const token = generateToken(user.name, user.is_admin === 1);
  res.json({ token, name: user.name, isAdmin: user.is_admin === 1 });
});

// Set password (first login)
router.post('/set-password', (req, res) => {
  const { name, password } = req.body;
  if (!name || !password || !/^\d{4}$/.test(password)) {
    res.status(400).json({ error: '4-digit password required' });
    return;
  }

  const user = db.prepare('SELECT * FROM users WHERE name = ?').get(name) as
    | { name: string; password_hash: string | null }
    | undefined;

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const hash = bcrypt.hashSync(password, SALT_ROUNDS);
  db.prepare('UPDATE users SET password_hash = ? WHERE name = ?').run(hash, name);

  const updated = db.prepare('SELECT * FROM users WHERE name = ?').get(name) as
    { name: string; is_admin: number };
  const token = generateToken(updated.name, updated.is_admin === 1);
  res.json({ token, name: updated.name, isAdmin: updated.is_admin === 1 });
});

// Get all users (admin only)
router.get('/', authMiddleware, adminMiddleware, (_req, res) => {
  const users = db.prepare('SELECT name, password_hash, is_admin, created_at FROM users ORDER BY is_admin DESC, name').all();
  res.json(users);
});

// Reset password (admin only)
router.post('/:name/reset-password', authMiddleware, adminMiddleware, (req, res) => {
  const { name } = req.params;
  db.prepare('UPDATE users SET password_hash = NULL WHERE name = ? AND is_admin = 0').run(name);
  res.json({ success: true });
});

// Get current user info
router.get('/me', authMiddleware, (req: AuthRequest, res) => {
  res.json({ name: req.user!.name, isAdmin: req.user!.isAdmin });
});

export default router;
