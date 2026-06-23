const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/roles');
const upload = require('../middleware/upload');
const {
  getEmployees,
  getEmployeeById,
  addEmployee,
  updateEmployee,
  deleteEmployee,
} = require('../controllers/employeeController');

router.get('/', auth, authorize(['Super Admin', 'HR Admin', 'IT Admin', 'Admin']), getEmployees);
router.get('/:id', auth, authorize(['Super Admin', 'HR Admin', 'IT Admin', 'Admin']), getEmployeeById);
router.post('/', auth, authorize(['Super Admin', 'HR Admin', 'IT Admin', 'Admin']), upload.single('photo'), addEmployee);
router.put('/:id', auth, authorize(['Super Admin', 'HR Admin', 'IT Admin', 'Admin']), upload.single('photo'), updateEmployee);
router.delete('/:id', auth, authorize(['Super Admin', 'Admin']), deleteEmployee);

module.exports = router;
