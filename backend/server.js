import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { env } from './src/config/env.js';
import { pingDb } from './src/config/db.js';
import routes from './src/modules/index.js';
import { errorHandler, notFoundHandler } from './src/middlewares/errorHandler.js';
import { ok, fail } from './src/utils/response.js';
import { startCronScheduler } from './src/jobs/scheduler.js';

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: env.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  })
);
app.use(express.urlencoded({ extended: true }));

app.get('/api/v1/health', async (_req, res) => {
  try {
    await pingDb();
    return ok(res, { status: 'up', db: 'connected', env: env.nodeEnv, time: new Date().toISOString() }, 'Healthy');
  } catch (err) {
    return fail(res, `Database connection failed: ${err.code || err.message}`, 503);
  }
});

app.use('/api/v1', routes);
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`ZBE API running on http://localhost:${env.port}/api/v1  (${env.nodeEnv})`);
  if (env.nodeEnv !== 'test' && process.env.ENABLE_JOBS !== 'false') {
    startCronScheduler();
  }
});

export default app;
