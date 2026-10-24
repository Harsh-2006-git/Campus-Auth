import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from backend/.env
dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/hms';

async function main() {
  console.log('Connecting to database: ' + MONGO_URI);
  await mongoose.connect(MONGO_URI);
  console.log('Connected. Dropping all database tables...');
  await mongoose.connection.db.dropDatabase();
  console.log('Database reset successfully.');
  await mongoose.connection.close();
  console.log('Connection closed.');
  process.exit(0);
}

main().catch(err => {
  console.error('Error resetting database:', err);
  process.exit(1);
});
