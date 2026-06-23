const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const uploadMemory = require('../middleware/uploadMemory');
const {
  uploadExcel,
  listSavedExcelFiles,
  getSavedExcelFile,
  getSavedExcelRows,
  getExcelStats,
  getImportedDevices,
  updateImportedDevice,
  deleteImportedDevice,
} = require('../controllers/excelUploadController');

// POST /api/excel/upload
router.post('/upload', auth, uploadMemory.single('file'), uploadExcel);

// GET /api/excel/files
router.get('/files', auth, listSavedExcelFiles);

// GET /api/excel/files/:id
router.get('/files/:id', auth, getSavedExcelFile);

// GET /api/excel/files/:id/rows
router.get('/files/:id/rows', auth, getSavedExcelRows);

// GET /api/excel/stats (no auth - for dashboard display)
router.get('/stats', getExcelStats);

// GET /api/excel/devices - Get imported assets/devices from Excel
router.get('/devices', auth, getImportedDevices);

// GET /api/excel/search?username=...
router.get('/search', auth, require('../controllers/excelUploadController').searchByUsername);

// DELETE /api/excel/rows/:id
router.delete('/rows/:id', auth, require('../controllers/excelUploadController').deleteExcelRow);

// PATCH /api/excel/devices/:id - Update an imported device and sync to assets
router.patch('/devices/:id', auth, updateImportedDevice);

// DELETE /api/excel/devices/:id - Delete an imported device
router.delete('/devices/:id', auth, deleteImportedDevice);

module.exports = router;
