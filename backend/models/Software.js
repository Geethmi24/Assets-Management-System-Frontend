const mongoose = require('mongoose');

const softwareSchema = new mongoose.Schema({
  name: { type: String, required: true },
  version: { type: String, default: '' },
  licenseExpiry: { type: Date },
  installedOn: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Asset' }],
  authorized: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Software', softwareSchema);
