const mongoose = require('mongoose');

const warrantyLogSchema = new mongoose.Schema({
  asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true },
  warrantyCompany: { type: String, default: '' },
  billCompany: { type: String, default: '' },
  invoiceDate: { type: Date },
  expireDate: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('WarrantyLog', warrantyLogSchema);
