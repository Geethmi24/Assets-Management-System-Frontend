const express = require('express');
const router = express.Router();
const {
  getAllNetworkDevices,
  getNetworkDeviceById,
  createNetworkDevice,
  updateNetworkDevice,
  deleteNetworkDevice,
} = require('../controllers/networkController');
const authenticateToken = require('../middleware/auth');

router.get('/', authenticateToken, getAllNetworkDevices);
router.get('/:id', authenticateToken, getNetworkDeviceById);
router.post('/', authenticateToken, createNetworkDevice);
router.put('/:id', authenticateToken, updateNetworkDevice);
router.delete('/:id', authenticateToken, deleteNetworkDevice);

module.exports = router;
