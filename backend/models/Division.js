const mongoose = require('mongoose');

const divisionSchema = new mongoose.Schema({
  divisionName: { type: String, required: true, unique: true, trim: true },
  company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null },
  companyName: { type: String, default: '', trim: true },
  description: { type: String, default: '', trim: true },
  createdBy: { type: String, default: 'System' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

divisionSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Division', divisionSchema);
