const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  employeeId: { type: String, required: true, unique: true, trim: true },
  fullName: { type: String, required: true, trim: true },
  nicNumber: { type: String, default: '', trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, default: '', trim: true },
  address: { type: String, default: '', trim: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Other' },
  dateOfBirth: { type: Date },
  photoUrl: { type: String, default: '' },
  department: { type: String, default: '', trim: true },
  position: { type: String, default: '', trim: true },
  branchLocation: { type: String, default: '', trim: true },
  company: { type: String, default: '', trim: true },
  division: { type: String, default: '', trim: true },
  joinDate: { type: Date },
  employmentType: { type: String, enum: ['Full-Time', 'Part-Time', 'Contract', 'Intern'], default: 'Full-Time' },
  assignedAsset: { type: String, default: '', trim: true },
  assetCategory: { type: String, default: '', trim: true },
  assetIssueDate: { type: Date },
  assetReturnDate: { type: Date },
  assetCondition: { type: String, default: '', trim: true },
  warrantyDetails: { type: String, default: '', trim: true },
  assetStatus: { type: String, enum: ['Assigned', 'Returned', 'In Repair', 'Pending'], default: 'Assigned' },
  username: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['Admin', 'IT Staff', 'Employee'], default: 'Employee' },
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Employee', employeeSchema);
