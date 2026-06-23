const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/roles');
const { exportAssets } = require('../controllers/exportController');

router.get('/', auth, authorize(['Super Admin', 'IT Admin', 'HR Admin', 'Admin']), exportAssets);

module.exports = router;
