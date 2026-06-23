const mongoose = require('mongoose');

const changeHistorySchema = new mongoose.Schema({
  entityType: { type: String, required: true }, // 'Asset' | 'Employee' | 'NetworkDevice'
  entityId: { type: mongoose.Schema.Types.Mixed, required: true },
  previousData: { type: Object, default: {} },
  newData: { type: Object, default: {} },
  changeType: { type: String, default: 'update' },
  changedBy: { type: String, default: 'System' },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('ChangeHistory', changeHistorySchema);
