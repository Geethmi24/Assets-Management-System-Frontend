const mongoose = require('mongoose');

const deviceHistorySchema = new mongoose.Schema({
  asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true },
  networkDevice: { type: mongoose.Schema.Types.ObjectId, ref: 'NetworkDevice', required: true },
  previousUser: { type: String, default: '' },
  currentUser: { type: String, default: '' },
  assignedDate: { type: Date, default: Date.now },
  unassignedDate: { type: Date },
  errorNotes: { type: String, default: '' },
  deviceStatus: { type: String, enum: ['Working', 'Damaged', 'Under Maintenance', 'Retired'], default: 'Working' },
  notes: { type: String, default: '' },
  recordedBy: { type: String, default: 'System' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('DeviceHistory', deviceHistorySchema);
