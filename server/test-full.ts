import express from 'express';
import cors from 'cors';
import { initDb } from './db';
import usersRouter, { initAdminPassword } from './routes/users';
import recordsRouter from './routes/records';

const app = express();
app.use(cors());
app.use(express.json());

initDb();
initAdminPassword();

app.use('/api/users', usersRouter);
app.use('/api/records', recordsRouter);

app.use((err: any, _req: any, res: any, _next: any) => {
  console.error('Error:', err);
  res.status(500).json({ error: err.message });
});

app.listen(3003, () => console.log('Full API test server on 3003'));
