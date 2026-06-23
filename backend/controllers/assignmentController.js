const Assignment = require('../models/Assignment');
const Asset = require('../models/Asset');
const Employee = require('../models/Employee');
const AuditLog = require('../models/AuditLog');

exports.getAssignments = async (req, res) => {
  try {
    const assignments = await Assignment.find().populate('asset').populate('employee').sort({ assignedDate: -1 });
    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAssignmentHistory = async (req, res) => {
  try {
    const assignments = await Assignment.find({ asset: req.params.assetId }).populate('asset').populate('employee').sort({ assignedDate: -1 });
    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAssignmentById = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id).populate('asset').populate('employee');
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    res.json(assignment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.assignAsset = async (req, res) => {
  try {
    const { asset: assetId, employee: employeeId, assignedDate, returnDate, notes } = req.body;
    const asset = await Asset.findById(assetId);
    const employee = await Employee.findById(employeeId);
    if (!asset || !employee) return res.status(404).json({ message: 'Asset or employee not found' });

    const assignment = new Assignment({ asset: asset._id, employee: employee._id, assignedDate, returnDate, assignedBy: req.user.fullName, notes, status: 'Assigned' });
    if (asset.currentUser && asset.currentUser !== employee.fullName) {
      asset.previousUsers = [...new Set([...(asset.previousUsers || []), asset.currentUser])];
    }
    asset.assignedEmployee = employee._id;
    asset.currentUser = employee.fullName;
    asset.status = 'Working';
    asset.history.push({ action: 'Assigned', user: req.user.fullName, details: `Assigned to ${employee.fullName}` });
    await asset.save();
    const newAssignment = await assignment.save();
    await AuditLog.create({ user: req.user.fullName, category: 'Assignment', action: 'Create', itemId: newAssignment._id, details: `Assigned ${asset.name} to ${employee.fullName}` });
    res.status(201).json(newAssignment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.updateAssignment = async (req, res) => {
  try {
    const updatedAssignment = await Assignment.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updatedAssignment) return res.status(404).json({ message: 'Assignment not found' });
    await AuditLog.create({ user: req.user.fullName, category: 'Assignment', action: 'Update', itemId: updatedAssignment._id, details: 'Updated assignment details' });
    res.json(updatedAssignment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.unassignAsset = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id).populate('asset').populate('employee');
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (assignment.status === 'Returned') return res.status(400).json({ message: 'Already returned' });

    assignment.status = 'Returned';
    assignment.returnDate = new Date();
    await assignment.save();

    if (assignment.asset) {
      const asset = await Asset.findById(assignment.asset._id);
      if (asset) {
        asset.assignedEmployee = undefined;
        asset.currentUser = '';
        asset.status = 'In Stock';
        asset.history.push({ action: 'Returned', user: req.user.fullName, details: `Returned from ${assignment.employee.fullName}` });
        await asset.save();
      }
    }

    await AuditLog.create({ user: req.user.fullName, category: 'Assignment', action: 'Return', itemId: assignment._id, details: `Returned assignment ${assignment._id}` });
    res.json(assignment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
