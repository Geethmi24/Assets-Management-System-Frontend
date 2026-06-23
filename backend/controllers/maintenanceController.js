const mongoose = require('mongoose');
const Maintenance = require('../models/Maintenance');
const Asset = require('../models/Asset');
const AuditLog = require('../models/AuditLog');
const Employee = require('../models/Employee');
const ExcelImport = require('../models/ExcelImport');
const { mapExcelRow } = require('../utils/columnMapper');

exports.getMaintenanceRecords = async (req, res) => {
  try {
    const maintenance = await Maintenance.find().populate('asset').sort({ repairDate: -1 });
    res.json(maintenance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMaintenanceById = async (req, res) => {
  try {
    const maintenance = await Maintenance.findById(req.params.id).populate('asset');
    if (!maintenance) return res.status(404).json({ message: 'Maintenance record not found' });
    res.json(maintenance);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createMaintenance = async (req, res) => {
  try {
    const rawAssetInput = req.body.asset || req.body.assetId || req.body.deviceDetails?.assetId;
    let assetIdentifier = rawAssetInput;
    if (typeof assetIdentifier === 'object' && assetIdentifier !== null) {
      assetIdentifier = assetIdentifier.assetId || assetIdentifier.tagId || assetIdentifier.mpitNumber || '';
    }

    const deviceDetails = req.body.deviceDetails || {};
    const employeeDetails = req.body.employeeDetails || {};
    const problemDescription = req.body.problemDescription || req.body.maintenanceDetails?.problemDescription || '';
    const repairStatus = req.body.repairStatus || req.body.maintenanceDetails?.maintenanceStatus || 'Pending';
    const technicianName = req.body.technicianName || req.body.vendorDetails?.technicianName || '';
    const repairCost = req.body.repairCost || 0;
    const serviceCenter = req.body.serviceCenter || req.body.vendorDetails?.companyName || '';
    const notes = req.body.notes || req.body.vendorDetails?.remarks || '';
    const partsReplaced = req.body.partsReplaced || [];
    const repairDate = req.body.repairDate || req.body.dates?.reportedDate || new Date();

    if (!assetIdentifier) {
      return res.status(400).json({ message: 'Asset identifier is required' });
    }

    let asset = null;
    if (mongoose.Types.ObjectId.isValid(assetIdentifier)) {
      asset = await Asset.findById(assetIdentifier);
    }
    if (!asset) {
      asset = await Asset.findOne({
        $or: [
          { mpitNumber: assetIdentifier },
          { tagId: assetIdentifier },
          { serialNumber: assetIdentifier },
        ],
      });
    }

    if (!asset) {
      return res.status(404).json({ message: 'Asset not found for maintenance record' });
    }

    // Update asset fields from deviceDetails if provided
    try {
      const { assetName, brand, model, serialNumber, deviceType } = deviceDetails;
      let assetModified = false;
      if (assetName && String(assetName).trim() && asset.name !== String(assetName).trim()) {
        asset.name = String(assetName).trim();
        assetModified = true;
      }
      if (brand && String(brand).trim() && asset.brand !== String(brand).trim()) {
        asset.brand = String(brand).trim();
        assetModified = true;
      }
      if (model && String(model).trim() && asset.model !== String(model).trim()) {
        asset.model = String(model).trim();
        assetModified = true;
      }
      if (serialNumber && String(serialNumber).trim() && asset.serialNumber !== String(serialNumber).trim()) {
        asset.serialNumber = String(serialNumber).trim();
        assetModified = true;
      }
      if (deviceType && String(deviceType).trim() && asset.category !== String(deviceType).trim()) {
        asset.category = String(deviceType).trim();
        assetModified = true;
      }
      if (assetModified) await asset.save();
    } catch (errUpdate) {
      console.error('Failed to update asset fields from maintenance payload:', errUpdate);
    }

    // Update or attach employee if employeeDetails provided
    let linkedEmployee = null;
    try {
      const { employeeId, employeeName, department } = employeeDetails;
      if (employeeId || employeeName) {
        // Try find by employeeId first
        if (employeeId) linkedEmployee = await Employee.findOne({ employeeId: employeeId });
        // Fallback by full name or email
        if (!linkedEmployee && employeeName) linkedEmployee = await Employee.findOne({ fullName: employeeName });
        if (linkedEmployee) {
          let modified = false;
          if (employeeName && linkedEmployee.fullName !== employeeName) { linkedEmployee.fullName = employeeName; modified = true; }
          if (department && linkedEmployee.department !== department) { linkedEmployee.department = department; modified = true; }
          if (modified) await linkedEmployee.save();
          // Attach to asset
          asset.assignedEmployee = linkedEmployee._id;
          asset.currentUser = linkedEmployee.fullName;
          await asset.save();
        }
      }
    } catch (errEmp) {
      console.error('Failed to update/find linked employee from maintenance payload:', errEmp);
    }

    // If this asset corresponds to any imported Excel rows, update those rows to reflect saved changes
    try {
      const mpit = String(asset.mpitNumber || '').trim();
      const tag = String(asset.tagId || '').trim();
      const sn = String(asset.serialNumber || '').trim();
      const excelQuery = {
        $or: [
          { 'MPIT-NO': mpit },
          { MPIT: mpit },
          { 'Asset ID': mpit },
          { 'MPIT': mpit },
          { 'Tag': tag },
          { 'Tag ID': tag },
          { 'Serial Number': sn },
          { serialNumber: sn },
        ],
      };

      const updateFields = {};
      if (asset.mpitNumber) updateFields['MPIT-NO'] = asset.mpitNumber;
      if (asset.name) updateFields['Item Info'] = asset.name;
      if (asset.brand) updateFields['Brand'] = asset.brand;
      if (asset.model) updateFields['Model'] = asset.model;
      if (asset.serialNumber) updateFields['Serial Number'] = asset.serialNumber;
      if (linkedEmployee) {
        if (linkedEmployee.fullName) updateFields['USER NAME'] = linkedEmployee.fullName;
        if (linkedEmployee.employeeId) updateFields['EMPLOYEE ID'] = linkedEmployee.employeeId;
        if (linkedEmployee.email) updateFields['Email'] = linkedEmployee.email;
        if (linkedEmployee.department) updateFields['Department'] = linkedEmployee.department;
      } else if (employeeDetails && employeeDetails.employeeName) {
        updateFields['USER NAME'] = employeeDetails.employeeName;
        if (employeeDetails.employeeId) updateFields['EMPLOYEE ID'] = employeeDetails.employeeId;
        if (employeeDetails.department) updateFields['Department'] = employeeDetails.department;
      }

      // Only run update if there are fields to update
      if (Object.keys(updateFields).length > 0) {
        await ExcelImport.updateMany(excelQuery, { $set: updateFields }).exec();
      }
    } catch (errExcel) {
      console.error('Failed to update excel import rows:', errExcel);
    }

    const maintenance = new Maintenance({
      asset: asset._id,
      problemDescription,
      technicianName,
      repairCost,
      repairDate,
      repairStatus,
      serviceCenter,
      notes,
      partsReplaced,
    });

    const newMaintenance = await maintenance.save();
    asset.status = repairStatus === 'Completed' ? 'Working' : 'Repairing';
    asset.history.push({ action: 'Maintenance Requested', user: req.user.fullName, details: problemDescription });
    await asset.save();

    await AuditLog.create({ user: req.user.fullName, category: 'Maintenance', action: 'Create', itemId: newMaintenance._id, details: `Logged maintenance for ${asset?.name || 'asset'}` });
    res.status(201).json(newMaintenance);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.updateMaintenance = async (req, res) => {
  try {
    const updated = await Maintenance.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ message: 'Maintenance record not found' });
    if (req.body.repairStatus === 'Completed') {
      const asset = await Asset.findById(updated.asset);
      if (asset) {
        asset.status = 'Working';
        asset.history.push({ action: 'Maintenance Completed', user: req.user.fullName, details: `Repair completed by ${req.body.technicianName || 'technician'}` });
        await asset.save();
      }
    }
    await AuditLog.create({ user: req.user.fullName, category: 'Maintenance', action: 'Update', itemId: updated._id, details: 'Updated maintenance record' });
    res.json(updated);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.deleteMaintenance = async (req, res) => {
  try {
    const maintenance = await Maintenance.findById(req.params.id);
    if (!maintenance) return res.status(404).json({ message: 'Maintenance record not found' });
    await maintenance.deleteOne();
    await AuditLog.create({ user: req.user.fullName, category: 'Maintenance', action: 'Delete', itemId: maintenance._id, details: 'Deleted maintenance record' });
    res.json({ message: 'Maintenance record deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
