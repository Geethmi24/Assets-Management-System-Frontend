const mongoose = require('mongoose');

const assetAssignmentSchema = new mongoose.Schema({
  employee: {
    employeeId: { type: String, required: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    company: { type: String, default: '', trim: true },
    division: { type: String, default: '', trim: true },
    department: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    contactNumber: { type: String, required: true, trim: true },
  },
  asset: {
    assetId: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    serialNumber: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    brand: { type: String, required: true, trim: true },
  },
  assignment: {
    assignedDate: { type: Date, required: true },
    returnDate: { type: Date },
    assignedBy: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Assigned', 'Returned', 'Damaged'],
      default: 'Assigned',
      required: true,
    },
  },
  condition: {
    condition: {
      type: String,
      enum: ['New', 'Good', 'Fair', 'Damaged'],
      default: 'Good',
      required: true,
    },
    notes: { type: String, default: '', trim: true },
  },
  location: {
    branchName: { type: String, default: '', trim: true },
    room: { type: String, default: '', trim: true },
    floor: { type: String, default: '', trim: true },
  },
  createdAt: { type: Date, default: Date.now },
}, { collection: 'assetassignments' });

module.exports = mongoose.model('AssetAssignment', assetAssignmentSchema);
