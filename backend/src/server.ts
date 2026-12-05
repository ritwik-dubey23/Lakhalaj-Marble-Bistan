import dotenv from 'dotenv';
import createApp from './app.js';
import connectDB from './config/database.js';
import DataService from './services/dataService.js';

dotenv.config();

const PORT = process.env.PORT || 3000;

export const startBackend = async () => {
  await connectDB();
  await DataService.seedInitialData();

  const app = createApp();

  const server = app.listen(PORT, () => {
    console.log(`🚀 Lakhalaj Marble Backend running on http://localhost:${PORT}`);
  });

  return server;
};

if (process.argv[1] && process.argv[1].endsWith('server.ts')) {
  startBackend();
}

export default startBackend;
