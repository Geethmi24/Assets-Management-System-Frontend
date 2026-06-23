const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  message: { type: String, required: true, trim: true },
  type: { type: String, enum: ['Warranty', 'Damaged', 'Assignment', 'Maintenance', 'General'], default: 'General' },
  asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset' },
  user: { type: String, default: '' },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Notification', notificationSchema);
