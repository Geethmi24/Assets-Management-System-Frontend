require('dotenv').config();
const mongoose = require('mongoose');

const Asset = require('../models/Asset');
const Maintenance = require('../models/Maintenance');
const Employee = require('../models/Employee');

const dbUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/AssestDB';

async function run() {
  await mongoose.connect(dbUri, { useNewUrlParser: true, useUnifiedTopology: true });
  try {
    const totalAssets = await Asset.countDocuments();
    const activeDevices = await Asset.countDocuments({ status: 'Working' });
    const damagedDevices = await Asset.countDocuments({ status: 'Damaged' });
    const repairing = await Asset.countDocuments({ status: 'Repairing' });
    const warrantyExpiringSoon = await Asset.countDocuments({ warrantyExpireDate: { $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } });

    const categoryStats = await Asset.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const departmentStats = await Asset.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const monthlyPurchases = await Asset.aggregate([
      { $match: { purchaseDate: { $exists: true, $ne: null } } },
      { $group: { _id: { year: { $year: '$purchaseDate' }, month: { $month: '$purchaseDate' } }, count: { $sum: 1 } } },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 },
    ]);

    const repairStats = await Maintenance.aggregate([
      { $group: { _id: '$repairStatus', count: { $sum: 1 } } },
    ]);

    const totalRepairCost = await Maintenance.aggregate([
      { $match: { repairCost: { $exists: true, $ne: null } } },
      { $group: { _id: null, total: { $sum: '$repairCost' } } },
    ]);

    const totalEmployees = await Employee.countDocuments();

    const nonWorkingEmployeesAgg = await Asset.aggregate([
      { $match: { assignedEmployee: { $exists: true, $ne: null }, status: { $ne: 'Working' } } },
      { $group: { _id: '$assignedEmployee' } },
      { $count: 'num' },
    ]);
    const employeesWithNonWorkingDevices = nonWorkingEmployeesAgg[0]?.num || 0;

    const workingEmployeesAgg = await Asset.aggregate([
      { $match: { assignedEmployee: { $exists: true, $ne: null }, status: 'Working' } },
      { $group: { _id: '$assignedEmployee' } },
      { $count: 'num' },
    ]);
    const employeesWithWorkingDevices = workingEmployeesAgg[0]?.num || 0;

    const out = {
      totalAssets,
      totalEmployees,
      activeDevices,
      damagedDevices,
      repairing,
      employeesWithWorkingDevices,
      employeesWithNonWorkingDevices,
      warrantyExpiringSoon,
      categoryStats,
      departmentStats,
      monthlyPurchases,
      repairStats,
      totalRepairCost: totalRepairCost[0]?.total || 0,
    };

    console.log(JSON.stringify(out, null, 2));
  } catch (err) {
    console.error('Error fetching reports:', err);
  } finally {
    await mongoose.disconnect();
  }
}

run();
