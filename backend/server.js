const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const assetRoutes = require('./routes/assets');
const employeeRoutes = require('./routes/employees');
const assignmentRoutes = require('./routes/assignments');
const maintenanceRoutes = require('./routes/maintenance');
const notificationRoutes = require('./routes/notifications');
const importRoutes = require('./routes/imports');
const exportRoutes = require('./routes/exports');
const reportRoutes = require('./routes/reports');
const auditRoutes = require('./routes/audits');
const departmentRoutes = require('./routes/departments');
const ticketRoutes = require('./routes/ticketRoutes');
const softwareRoutes = require('./routes/softwareRoutes');
const networkRoutes = require('./routes/networkRoutes');
const excelUploadRoutes = require('./routes/excelUpload');
const deviceHistoryRoutes = require('./routes/deviceHistory');
const changeHistoryRoutes = require('./routes/changeHistory');
const categoryRoutes = require('./routes/categories');

const app = express();
const isProd = process.env.NODE_ENV === 'production';
const initialPort = parseInt(process.env.PORT, 10) || 5000;

app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (isProd) {
      return callback(null, origin === process.env.FRONTEND_URL);
    }
    if (origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')) {
      return callback(null, true);
    }
    return callback(new Error(`CORS policy blocked request from ${origin}`));
  },
  credentials: true,
}));
app.use(express.json({ limit: '12mb' }));
app.use(express.urlencoded({ extended: true, limit: '12mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isProd ? 120 : 10000,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => !isProd,
});
app.use(limiter);

const dbUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/AssestDB';

mongoose.connect(dbUri)
  .then(() => console.log(`MongoDB connected: ${dbUri}`))
  .catch(err => {
    console.error('MongoDB connection error:', err.message);
    console.error('Make sure MongoDB is installed and running, or set a valid MONGO_URI in backend/.env');
    process.exit(1);
  });

app.use('/api/auth', authRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/import', importRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/software', softwareRoutes);
app.use('/api/network', networkRoutes);
app.use('/api/excel', excelUploadRoutes);
app.use('/api/device-history', deviceHistoryRoutes);
app.use('/api/change-history', changeHistoryRoutes);
app.use('/api/categories', categoryRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.use((err, req, res, next) => {
  console.error(err.stack);

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ success: false, message: 'File size exceeds the 12MB limit.' });
  }

  if (err.message && err.message.toLowerCase().includes('invalid file type')) {
    return res.status(400).json({ success: false, message: err.message });
  }

  res.status(500).json({ message: 'Internal server error', details: err.message });
});

// Start server with port conflict handling (attempt up to 5 ports)
const startServer = (port, attempt = 0) => {
  const server = app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });

  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use.`);
      if (attempt < 5) {
        const nextPort = port + 1;
        console.log(`Attempting to start on port ${nextPort} (attempt ${attempt + 1})...`);
        // small delay before retrying to avoid immediate collisions
        setTimeout(() => startServer(nextPort, attempt + 1), 200);
      } else {
        console.error('Unable to start server: no available ports after multiple attempts.');
        process.exit(1);
      }
    } else {
      console.error('Server error:', err);
      process.exit(1);
    }
  });
};

startServer(initialPort);
