require('dotenv').config();
const mongoose = require('mongoose');
const Asset = require('../models/Asset');
const Employee = require('../models/Employee');

const dbUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/AssestDB';

async function seed() {
  await mongoose.connect(dbUri, { useNewUrlParser: true, useUnifiedTopology: true });
  try {
    // Clear sample data (only for demo) - do not run in production
    await Asset.deleteMany({ 'name': /Sample Asset/ });
    await Employee.deleteMany({ 'fullName': /Sample Employee/ });

    const employees = await Employee.insertMany([
      { employeeId: 'E100', fullName: 'Sample Employee A', email: 'a@example.com', username: 'a', password: 'pass' },
      { employeeId: 'E101', fullName: 'Sample Employee B', email: 'b@example.com', username: 'b', password: 'pass' },
      { employeeId: 'E102', fullName: 'Sample Employee C', email: 'c@example.com', username: 'c', password: 'pass' },
    ]);

    const [a, b, c] = employees;

    const assets = [
      { mpitNumber: 'MPIT-001', name: 'Sample Asset 1', tagId: 'TAG-001', serialNumber: 'SN-001', status: 'Working', category: 'Laptop', assignedEmployee: a._id, currentUser: a.fullName },
      { mpitNumber: 'MPIT-002', name: 'Sample Asset 2', tagId: 'TAG-002', serialNumber: 'SN-002', status: 'Damaged', category: 'PC', assignedEmployee: b._id, currentUser: b.fullName },
      { mpitNumber: 'MPIT-003', name: 'Sample Asset 3', tagId: 'TAG-003', serialNumber: 'SN-003', status: 'Repairing', category: 'Printer', assignedEmployee: b._id, currentUser: b.fullName },
      { mpitNumber: 'MPIT-004', name: 'Sample Asset 4', tagId: 'TAG-004', serialNumber: 'SN-004', status: 'In Stock', category: 'Router' },
      { mpitNumber: 'MPIT-005', name: 'Sample Asset 5', tagId: 'TAG-005', serialNumber: 'SN-005', status: 'Working', category: 'Tablet', assignedEmployee: c._id, currentUser: c.fullName },
    ];

    await Asset.insertMany(assets);

    console.log('Seeded sample employees and assets.');
  } catch (err) {
    console.error('Seed error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

seed();
