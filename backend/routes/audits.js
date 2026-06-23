const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/roles');
const { getAuditLogs } = require('../controllers/auditController');

router.get('/', auth, authorize(['Super Admin', 'IT Admin', 'Admin']), getAuditLogs);

module.exports = router;
