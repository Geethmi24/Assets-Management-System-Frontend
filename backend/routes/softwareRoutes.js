const express = require('express');
const router = express.Router();
const {
  getAllSoftware,
  getSoftwareById,
  createSoftware,
  updateSoftware,
  deleteSoftware,
} = require('../controllers/softwareController');
const authenticateToken = require('../middleware/auth');

router.get('/', authenticateToken, getAllSoftware);
router.get('/:id', authenticateToken, getSoftwareById);
router.post('/', authenticateToken, createSoftware);
router.put('/:id', authenticateToken, updateSoftware);
router.delete('/:id', authenticateToken, deleteSoftware);

module.exports = router;
