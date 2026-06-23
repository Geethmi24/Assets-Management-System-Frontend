const mongoose = require('mongoose');

const importLogSchema = new mongoose.Schema({
  filename: { type: String, required: true },
  uploadedBy: { type: String, required: true },
  rowCount: { type: Number, default: 0 },
  importedCount: { type: Number, default: 0 },
  updatedCount: { type: Number, default: 0 },
  importErrors: [{ row: Number, message: String }],
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('ImportLog', importLogSchema);
