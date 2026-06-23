const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/roles');
const {
  getDepartments,
  getDepartmentById,
  addDepartment,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/departmentController');

router.get('/', auth, authorize(['Super Admin', 'HR Admin', 'IT Admin', 'Admin']), getDepartments);
router.get('/:id', auth, authorize(['Super Admin', 'HR Admin', 'IT Admin', 'Admin']), getDepartmentById);
router.post('/', auth, authorize(['Super Admin', 'HR Admin', 'Admin']), addDepartment);
router.put('/:id', auth, authorize(['Super Admin', 'HR Admin', 'Admin']), updateDepartment);
router.delete('/:id', auth, authorize(['Super Admin', 'Admin']), deleteDepartment);

module.exports = router;
