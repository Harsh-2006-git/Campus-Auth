import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3031;

app.set('trust proxy', 1);

// Security & Parsing Middleware
app.use(helmet());

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:3030,http://localhost:3032,http://localhost:3033,http://localhost:5173,http://localhost:5174')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      return callback(null, true);
    }
    return callback(new Error('CORS origin not allowed'), false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));

import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import formConfigRoutes from './routes/formConfigRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import apiRoutes from './routes/apiRoutes.js';
import wifiRoutes from './routes/wifiRoutes.js';
import portalRoutes from './routes/portalRoutes.js';
import adminWifiRoutes from './routes/adminWifiRoutes.js';
import gatewayRoutes from './routes/gatewayRoutes.js';

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/config', formConfigRoutes);
app.use('/api/apps', applicationRoutes);
app.use('/api/v1', apiRoutes);
app.use('/api/wifi', wifiRoutes);
app.use('/api/portal', portalRoutes);
app.use('/api/admin', adminWifiRoutes);
app.use('/api/gateway', gatewayRoutes);

app.get('/', (req, res) => {
  res.send('CampusAuth + Institute Wi-Fi Backend is running');
});

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    mongoConnected: mongoose.connection.readyState === 1,
    timestamp: new Date().toISOString(),
  });
});

if (process.env.NODE_ENV !== 'test') {
  mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB connection established successfully'))
    .catch((err) => console.error('MongoDB connection error:', err));

  app.listen(PORT, () => {
    console.log(`Server is running on port: ${PORT}`);
  });
}

export default app;
