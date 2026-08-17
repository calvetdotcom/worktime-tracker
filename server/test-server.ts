import express from 'express';

const app = express();
app.use(express.json());

app.post('/test', (req, res) => {
  console.log('Body:', req.body);
  res.json({ ok: true, body: req.body });
});

app.use((err: any, _req: any, res: any, _next: any) => {
  console.error('Error:', err);
  res.status(500).json({ error: err.message });
});

app.listen(3001, () => console.log('Test server on 3001'));
