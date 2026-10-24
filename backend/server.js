import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const PORT = process.env.PORT;

// Middleware
app.use(cors());
app.use(express.json());

import authRoutes from './routes/authRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import formConfigRoutes from './routes/formConfigRoutes.js';
import applicationRoutes from './routes/applicationRoutes.js';
import apiRoutes from './routes/apiRoutes.js';

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/config', formConfigRoutes);
app.use('/api/apps', applicationRoutes);
app.use('/api/v1', apiRoutes);
app.get('/', (req, res) => {
    res.send('MERN Backend is running');
});

// Database Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB connection established successfully'))
    .catch((err) => console.error('MongoDB connection error:', err));

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on port: ${PORT}`);
});
