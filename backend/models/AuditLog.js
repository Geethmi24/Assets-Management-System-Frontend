const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  user: { type: String, default: 'System' },
  category: { type: String, required: true },
  action: { type: String, required: true },
  itemId: { type: mongoose.Schema.Types.ObjectId },
  details: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('AuditLog', auditLogSchema);
