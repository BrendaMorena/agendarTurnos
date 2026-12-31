import cors from 'cors';
import express from 'express';
import { z } from 'zod';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './middleware/logger';
import { notFound } from './middleware/notFound';
import { router } from './routes';

z.config(z.locales.es());

const app = express();
const port = Number(process.env.PORT) || 4000;

app.use(logger);
app.use(
  cors({
    origin: 'http://localhost:5173',
  }),
);
app.use(express.json());
app.use('/api', router);
app.use(notFound);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
