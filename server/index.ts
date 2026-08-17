import express from 'express';
import cors from 'cors';
import path from 'path';
import { initDb } from './db';
import usersRouter, { initAdminPassword } from './routes/users';
import recordsRouter from './routes/records';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize database
initDb();
initAdminPassword();

// API routes
app.use('/api/users', usersRouter);
app.use('/api/records', recordsRouter);

// Serve static frontend in production
const distPath = path.join(process.cwd(), 'dist');
app.use(express.static(distPath));

// SPA fallback
app.use((_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// Error handler
app.use((err: any, _req: any, res: any, _next: any) => {
  console.error('Server error:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
