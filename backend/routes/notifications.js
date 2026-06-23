const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/roles');
const {
  getNotifications,
  markAsRead,
  createNotification,
} = require('../controllers/notificationController');

router.get('/', auth, getNotifications);
router.put('/:id/read', auth, markAsRead);
router.post('/', auth, authorize(['Super Admin', 'IT Admin', 'Admin']), createNotification);

module.exports = router;
