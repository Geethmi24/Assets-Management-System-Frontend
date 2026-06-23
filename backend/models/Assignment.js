 const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  asset: { type: mongoose.Schema.Types.ObjectId, ref: 'Asset', required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  assignedDate: { type: Date, default: Date.now },
  returnDate: { type: Date },
  assignedBy: { type: String, default: '' },
  notes: { type: String, default: '' },
  status: { type: String, enum: ['Assigned', 'Returned'], default: 'Assigned' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Assignment', assignmentSchema);
