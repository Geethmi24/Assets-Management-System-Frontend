const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/roles');
const {
  getAssignments,
  getAssignmentById,
  assignAsset,
  unassignAsset,
  getAssignmentHistory,
} = require('../controllers/assignmentController');

router.get('/', auth, authorize(['Super Admin', 'IT Admin', 'HR Admin', 'Admin']), getAssignments);
router.get('/history/:assetId', auth, authorize(['Super Admin', 'IT Admin', 'HR Admin', 'Admin']), getAssignmentHistory);
router.get('/:id', auth, authorize(['Super Admin', 'IT Admin', 'HR Admin', 'Admin']), getAssignmentById);
router.post('/', auth, authorize(['Super Admin', 'IT Admin', 'Admin']), assignAsset);
router.delete('/:id', auth, authorize(['Super Admin', 'IT Admin', 'Admin']), unassignAsset);

module.exports = router;
