const mongoose = require('mongoose');

const networkDeviceSchema = new mongoose.Schema({
  asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', default: null },
  name: { type: String, required: true },
  ipAddress: { type: String, required: true },
  macAddress: { type: String, default: '' },
  type: { type: String, enum: ['Router', 'Switch', 'Firewall', 'Access Point', 'Server', 'Monitor', 'Keyboard', 'Mouse', 'Printer', 'Other'], default: 'Switch' },
  status: { type: String, enum: ['Online', 'Offline', 'Maintenance'], default: 'Online' },
  deviceStatus: { type: String, enum: ['Working', 'Damaged', 'Under Maintenance', 'Retired'], default: 'Working' },
  location: { type: String, default: '' },
  currentUser: { type: String, default: '' },
  previousUsers: [{ 
    name: { type: String, default: '' },
    assignedDate: { type: Date },
    unassignedDate: { type: Date }
  }],
  errorNotes: { type: String, default: '' },
  lastSeen: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('NetworkDevice', networkDeviceSchema);
