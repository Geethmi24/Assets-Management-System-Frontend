const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const { getChanges } = require('../controllers/changeHistoryController');

// GET /api/change-history?entityType=Asset&entityId=...
router.get('/', auth, getChanges);

module.exports = router;
