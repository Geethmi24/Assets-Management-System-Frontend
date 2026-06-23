const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/roles');
const upload = require('../middleware/upload');
const { importAssets } = require('../controllers/importController');

router.post('/', auth, authorize(['Super Admin', 'IT Admin', 'Admin']), upload.single('file'), importAssets);

module.exports = router;
