import compression from 'compression';
import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import { rateLimiter } from './middleware/security.js';
import { aiRouter } from './routes/aiRoutes.js';
import { telegramRouter } from './routes/telegramRoutes.js';
import { vaultRouter } from './routes/vaultRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 8080;

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  })
);
app.use(compression());
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN || true,
    methods: ['GET', 'POST']
  })
);
app.use(express.json({ limit: '10mb' }));

app.use('/api/ai', rateLimiter(30), aiRouter);
app.use('/', telegramRouter);
app.use('/', vaultRouter);

const distPath = path.resolve(__dirname, '../dist');
app.use(express.static(distPath));

app.get('*', (_req, res, next) => {
  if (_req.path.startsWith('/api/') || _req.path.startsWith('/go/')) {
    return next();
  }
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[CREATORFORGE STUDIO v3.0] Server aktif di http://0.0.0.0:${PORT}`);
});
