const mongoose = require('mongoose');

const billCompanySchema = new mongoose.Schema({
  billCompanyName: { type: String, required: true, unique: true, trim: true },
  description: { type: String, default: '', trim: true },
  createdBy: { type: String, default: 'System' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

billCompanySchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('BillCompany', billCompanySchema);
