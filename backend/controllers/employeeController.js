const bcrypt = require('bcryptjs');
const Employee = require('../models/Employee');
const AuditLog = require('../models/AuditLog');

exports.getEmployees = async (req, res) => {
  try {
    const { search, department } = req.query;
    const filter = {};

    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [
        { fullName: regex },
        { employeeId: regex },
        { username: regex },
        { email: regex },
      ];
    }

    if (department && department !== 'All') {
      filter.department = department;
    }

    const employees = await Employee.find(filter).sort({ fullName: 1 });
    res.json(employees);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getEmployeeById = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    res.json(employee);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addEmployee = async (req, res) => {
  try {
    const payload = { ...req.body };

    if (!payload.password) {
      return res.status(400).json({ message: 'Password is required' });
    }

    payload.password = await bcrypt.hash(payload.password, 10);

    if (req.file) {
      payload.photoUrl = `/uploads/${req.file.filename}`;
    }

    const employee = new Employee(payload);
    const newEmployee = await employee.save();

    await AuditLog.create({
      user: req.user.fullName,
      category: 'Employee',
      action: 'Create',
      itemId: newEmployee._id,
      details: `Created employee ${newEmployee.fullName}`,
    });

    res.status(201).json(newEmployee);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const { createChange } = require('./changeHistoryController');

exports.updateEmployee = async (req, res) => {
  try {
    const payload = { ...req.body };

    if (payload.password) {
      payload.password = await bcrypt.hash(payload.password, 10);
    } else {
      delete payload.password;
    }

    if (req.file) {
      payload.photoUrl = `/uploads/${req.file.filename}`;
    }

    // fetch existing employee for snapshot
    const existing = await Employee.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Employee not found' });

    const previousData = existing.toObject();

    // apply changes
    Object.assign(existing, payload);
    const updatedEmployee = await existing.save();

    // create change snapshot
    try {
      await createChange({
        entityType: 'Employee',
        entityId: updatedEmployee._id,
        previousData,
        newData: updatedEmployee.toObject(),
        changeType: 'update',
        changedBy: req.user?.fullName || 'System'
      });
    } catch (err) {
      console.warn('Failed to create change history for employee:', err.message || err);
    }

    await AuditLog.create({
      user: req.user.fullName,
      category: 'Employee',
      action: 'Update',
      itemId: updatedEmployee._id,
      details: `Updated employee ${updatedEmployee.fullName}`,
    });

    res.json(updatedEmployee);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);
    if (!employee) return res.status(404).json({ message: 'Employee not found' });
    await employee.deleteOne();
    await AuditLog.create({
      user: req.user.fullName,
      category: 'Employee',
      action: 'Delete',
      itemId: employee._id,
      details: `Deleted employee ${employee.fullName}`,
    });
    res.json({ message: 'Employee deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
