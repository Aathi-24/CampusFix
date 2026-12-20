import { onRequest } from 'firebase-functions/v2/https';
import { createApp } from './app';
import { connectDatabase } from './config/database';

const app = createApp();

/**
 * Firebase Cloud Functions v2 HTTP entrypoint.
 * Serves the Express REST API behind Firebase Hosting rewrites (/api/** and /uploads/**).
 */
export const api = onRequest(
  {
    region: 'us-central1',
    memory: '512MiB',
    timeoutSeconds: 60,
    cors: false,
  },
  async (req, res) => {
    await connectDatabase();
    return app(req, res);
  }
);
