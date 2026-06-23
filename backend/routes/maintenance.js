const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/roles');
const {
  getMaintenanceRecords,
  getMaintenanceById,
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
} = require('../controllers/maintenanceController');

// List all maintenance records
router.get('/', auth, authorize(['Super Admin', 'IT Admin', 'HR Admin', 'Admin']), getMaintenanceRecords);

// Get single maintenance record
router.get('/:id', auth, authorize(['Super Admin', 'IT Admin', 'HR Admin', 'Admin']), getMaintenanceById);

// Create maintenance record (keep /create for backward compatibility)
router.post('/create', auth, authorize(['Super Admin', 'IT Admin', 'Admin']), createMaintenance);
router.post('/', auth, authorize(['Super Admin', 'IT Admin', 'Admin']), createMaintenance);

// Update / Delete
router.put('/:id', auth, authorize(['Super Admin', 'IT Admin', 'Admin']), updateMaintenance);
router.delete('/:id', auth, authorize(['Super Admin', 'Admin']), deleteMaintenance);

module.exports = router;
