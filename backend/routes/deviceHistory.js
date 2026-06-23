const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/roles');
const {
  getAssetDevices,
  recordDeviceUsage,
  getDeviceHistory,
  getAssetDeviceHistory,
  linkDeviceToAsset,
  unlinkDeviceFromAsset
} = require('../controllers/deviceHistoryController');

// Get devices for an asset
router.get('/asset/:assetId', auth, getAssetDevices);

// Get device history with filters
router.get('/', auth, getDeviceHistory);

// Get device history for specific asset
router.get('/asset/:assetId/history', auth, getAssetDeviceHistory);

// Record device usage
router.post('/record', auth, authorize(['Admin']), recordDeviceUsage);

// Link device to asset
router.post('/asset/:assetId/link', auth, authorize(['Admin']), linkDeviceToAsset);

// Unlink device from asset
router.delete('/asset/:assetId/device/:deviceId', auth, authorize(['Admin']), unlinkDeviceFromAsset);

module.exports = router;
