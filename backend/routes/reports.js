const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/roles');
const { getReports } = require('../controllers/reportController');

router.get('/', auth, authorize(['Super Admin', 'IT Admin', 'HR Admin', 'Admin']), getReports);

module.exports = router;
