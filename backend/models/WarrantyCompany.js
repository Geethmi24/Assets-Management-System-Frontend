const mongoose = require('mongoose');

const warrantyCompanySchema = new mongoose.Schema({
  warrantyCompanyName: { type: String, required: true, unique: true, trim: true },
  description: { type: String, default: '', trim: true },
  createdBy: { type: String, default: 'System' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

warrantyCompanySchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('WarrantyCompany', warrantyCompanySchema);
