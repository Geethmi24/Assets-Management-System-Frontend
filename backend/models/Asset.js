const mongoose = require('mongoose');

const historySchema = new mongoose.Schema({
  date: { type: Date, default: Date.now },
  action: { type: String, required: true },
  user: { type: String, default: 'System' },
  details: { type: String, default: '' },
}, { _id: false });

const assetSchema = new mongoose.Schema({
  mpitNumber: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  tagId: { type: String, required: true, unique: true, trim: true },
  brand: { type: String, default: '' },
  model: { type: String, default: '' },
  category: { type: String, enum: ['Laptop', 'PC', 'Printer', 'Router', 'Switch', 'Tablet', 'Phone', 'Other'], default: 'Other' },
  serialNumber: { type: String, required: true, unique: true, trim: true },
  purchaseDate: { type: Date },
  warrantyExpireDate: { type: Date },
  warrantyCompany: { type: String, default: '' },
  billCompany: { type: String, default: '' },
  price: { type: Number, default: 0 },
  department: { type: String, default: '' },
  location: { type: String, default: '' },
  assignedEmployee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  currentUser: { type: String, default: '' },
  previousUsers: [{ type: String }],
  status: { type: String, enum: ['Working', 'Damaged', 'Repairing', 'Retired', 'In Stock'], default: 'Working' },
  condition: { type: String, enum: ['Excellent', 'Good', 'Fair', 'Poor'], default: 'Good' },
  image: { type: String, default: '' },
  qrCode: { type: String, default: '' },
  notes: { type: String, default: '' },
  itemInfo: { type: String, default: '' },
  processor: { type: String, default: '' },
  ram: { type: String, default: '' },
  hdd: { type: String, default: '' },
  ssd: { type: String, default: '' },
  monitor: { type: String, default: '' },
  keyboard: { type: String, default: '' },
  mouse: { type: String, default: '' },
  os: { type: String, default: '' },
  ups: { type: String, default: '' },
  associatedNetworkDevices: [{ type: mongoose.Schema.Types.ObjectId, ref: 'NetworkDevice' }],
  history: [historySchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

assetSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Asset', assetSchema);
