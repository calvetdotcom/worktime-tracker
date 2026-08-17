import express from 'express';
import cors from 'cors';
import { initDb } from './db';
import usersRouter, { initAdminPassword } from './routes/users';

const app = express();
app.use(cors());
app.use(express.json());

initDb();
initAdminPassword();

app.use('/api/users', usersRouter);

app.use((err: any, _req: any, res: any, _next: any) => {
  console.error('Error:', err);
  res.status(500).json({ error: err.message });
});

app.listen(3002, () => console.log('Users test server on 3002'));
