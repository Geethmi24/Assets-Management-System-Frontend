const mongoose = require('mongoose');

const maintenanceSchema = new mongoose.Schema({
  asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true },
  problemDescription: { type: String, required: true },
  technicianName: { type: String, default: '' },
  repairCost: { type: Number, default: 0 },
  repairDate: { type: Date, default: Date.now },
  repairStatus: { type: String, enum: ['Pending', 'In Progress', 'Completed', 'Canceled'], default: 'Pending' },
  serviceCenter: { type: String, default: '' },
  notes: { type: String, default: '' },
  partsReplaced: [{ type: String }],
  createdAt: { type: Date, default: Date.now },
}, { collection: 'maintenance' });

module.exports = mongoose.model('Maintenance', maintenanceSchema);
