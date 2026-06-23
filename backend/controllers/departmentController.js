const Department = require('../models/Department');
const AuditLog = require('../models/AuditLog');

exports.getDepartments = async (req, res) => {
  try {
    const departments = await Department.find().sort({ name: 1 });
    res.json(departments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getDepartmentById = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) return res.status(404).json({ message: 'Department not found' });
    res.json(department);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addDepartment = async (req, res) => {
  try {
    const department = new Department(req.body);
    const newDepartment = await department.save();
    await AuditLog.create({ user: req.user.fullName, category: 'Department', action: 'Create', itemId: newDepartment._id, details: `Created department ${newDepartment.name}` });
    res.status(201).json(newDepartment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.updateDepartment = async (req, res) => {
  try {
    const updatedDepartment = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updatedDepartment) return res.status(404).json({ message: 'Department not found' });
    await AuditLog.create({ user: req.user.fullName, category: 'Department', action: 'Update', itemId: updatedDepartment._id, details: `Updated department ${updatedDepartment.name}` });
    res.json(updatedDepartment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.deleteDepartment = async (req, res) => {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) return res.status(404).json({ message: 'Department not found' });
    await department.deleteOne();
    await AuditLog.create({ user: req.user.fullName, category: 'Department', action: 'Delete', itemId: department._id, details: `Deleted department ${department.name}` });
    res.json({ message: 'Department deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
