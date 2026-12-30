import cors from 'cors';
import express from 'express';
import { errorHandler } from './middleware/errorHandler';
import { router } from './routes';

const app = express();
const port = Number(process.env.PORT) || 4000;

app.use(
  cors({
    origin: 'http://localhost:5173',
  }),
);
app.use(express.json());
app.use('/api', router);
app.use(errorHandler);

app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
