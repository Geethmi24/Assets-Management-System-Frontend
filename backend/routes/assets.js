const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/roles');
const upload = require('../middleware/upload');
const {
  getAssets,
  getAssetById,
  addAsset,
  updateAsset,
  deleteAsset,
  getStats,
  getAssetHistory,
  getNextMpitNumber,
  searchAssetsAndExcel,
} = require('../controllers/assetController');
const { assignAsset, getAssetAssignments } = require('../controllers/assetAssignmentController');

router.get('/', auth, getAssets);
router.get('/stats', auth, getStats);
router.get('/search-combined', auth, searchAssetsAndExcel);
router.get('/history/:id', auth, getAssetHistory);
router.get('/assignments', auth, getAssetAssignments);
router.get('/next-mpit', auth, getNextMpitNumber);
router.get('/:id', auth, getAssetById);
router.post('/assign', auth, authorize(['Admin', 'Super Admin']), assignAsset);
router.post('/', auth, authorize(['Admin', 'Super Admin']), upload.single('image'), addAsset);
router.put('/:id', auth, authorize(['Admin', 'Super Admin']), upload.single('image'), updateAsset);
router.delete('/:id', auth, authorize(['Admin', 'Super Admin']), deleteAsset);

module.exports = router;
