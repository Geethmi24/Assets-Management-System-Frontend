const mongoose = require('mongoose');
const Asset = require('../models/Asset');
const AuditLog = require('../models/AuditLog');
const QRCode = require('qrcode');
const { createChange } = require('./changeHistoryController');

const generateNextMpitNumber = async () => {
  // Examine existing mpitNumber values and find the globally highest MPIT number,
  // then return the next one in the most common prefix's format.
  const assets = await Asset.find({ mpitNumber: { $exists: true, $ne: '' } }, { mpitNumber: 1 }).lean();
  const simpleRegex = /^(.+)-(\d+)$/;

  const parsedList = [];
  const prefixStats = Object.create(null);

  assets.forEach((a) => {
    const s = String(a.mpitNumber || '').trim();
    const m = s.match(simpleRegex);
    if (!m) return;
    const prefix = m[1];
    const numStr = m[2];
    const num = parseInt(numStr, 10);
    if (Number.isNaN(num)) return;

    parsedList.push({ prefix, number: num, width: numStr.length });

    if (!prefixStats[prefix]) prefixStats[prefix] = { count: 0, width: numStr.length };
    prefixStats[prefix].count += 1;
  });

  // If no valid MPIT numbers found, return the legacy format
  if (!parsedList.length) {
    let maxIndex = 0;
    assets.forEach((asset) => {
      const match = String(asset.mpitNumber || '').match(/^MPIT-(\d+)$/i);
      if (match) {
        const index = parseInt(match[1], 10);
        if (!Number.isNaN(index) && index > maxIndex) maxIndex = index;
      }
    });
    return `MPIT-${maxIndex + 1}`;
  }

  // Find the globally highest MPIT number
  const highestEntry = parsedList.reduce((max, current) => {
    return current.number > max.number ? current : max;
  });

  // Find the most common prefix for formatting the result
  const mostCommonPrefix = Object.entries(prefixStats).sort((a, b) => b[1].count - a[1].count)[0];
  const targetPrefix = mostCommonPrefix[0];
  const targetStats = mostCommonPrefix[1];

  // Calculate next number
  let nextNum = highestEntry.number + 1;
  const width = targetStats.width || String(nextNum).length;
  let candidate = `${targetPrefix}-${String(nextNum).padStart(width, '0')}`;

  // Ensure uniqueness (in case of race or existing records)
  while (await Asset.exists({ mpitNumber: candidate })) {
    nextNum += 1;
    candidate = `${targetPrefix}-${String(nextNum).padStart(width, '0')}`;
  }

  return candidate;
};

const validateUniqueAssetFields = async (assetData, excludeId = null) => {
  const errors = [];

  if (assetData.tagId) {
    const tagQuery = { tagId: assetData.tagId };
    if (excludeId) tagQuery._id = { $ne: excludeId };
    if (await Asset.exists(tagQuery)) {
      errors.push('Tag ID already exists. Choose a unique Tag ID.');
    }
  }

  if (assetData.serialNumber) {
    const serialQuery = { serialNumber: assetData.serialNumber };
    if (excludeId) serialQuery._id = { $ne: excludeId };
    if (await Asset.exists(serialQuery)) {
      errors.push('Serial Number already exists. Provide a unique Serial Number.');
    }
  }

  if (assetData.mpitNumber) {
    const mpitQuery = { mpitNumber: assetData.mpitNumber };
    if (excludeId) mpitQuery._id = { $ne: excludeId };
    if (await Asset.exists(mpitQuery)) {
      errors.push('Asset ID already exists. A new Asset ID will be generated.');
    }
  }

  return errors;
};

exports.getAssets = async (req, res) => {
  try {
    const { search, status, category, department } = req.query;
    const filter = {};

    if (search) {
      filter.$or = [
        { mpitNumber: new RegExp(search, 'i') },
        { name: new RegExp(search, 'i') },
        { serialNumber: new RegExp(search, 'i') },
        { tagId: new RegExp(search, 'i') },
        { brand: new RegExp(search, 'i') },
        { model: new RegExp(search, 'i') },
        { currentUser: new RegExp(search, 'i') },
      ];
    }

    if (status) filter.status = status;
    if (category) filter.category = category;
    if (department) filter.department = department;

    const assets = await Asset.find(filter).populate('assignedEmployee').sort({ createdAt: -1 });
    res.json(assets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

  exports.searchAssetsAndExcel = async (req, res) => {
    try {
      const { search } = req.query;
      if (!search || !search.trim()) {
        return res.json({ assets: [], excelDevices: [] });
      }

      const searchRegex = new RegExp(search.trim(), 'i');
      const ExcelImport = require('../models/ExcelImport');
      const { mapExcelRow } = require('../utils/columnMapper');

      // Search assets collection
      const assetFilter = {
        $or: [
          { mpitNumber: searchRegex },
          { name: searchRegex },
          { serialNumber: searchRegex },
          { tagId: searchRegex },
          { brand: searchRegex },
          { model: searchRegex },
          { currentUser: searchRegex },
        ],
      };
      const assets = await Asset.find(assetFilter).populate('assignedEmployee').sort({ createdAt: -1 }).lean();

      // Search Excel imports collection
      let excelRows = await ExcelImport.find().lean();
      const excelDevices = excelRows
        .filter((row) => {
          return Object.values(row).some((val) => val && searchRegex.test(String(val)));
        })
        .map((row) => {
          const mapped = mapExcelRow(row);
          return {
            _id: row._id,
            mpitNumber: mapped.mpitNumber || row['Asset ID'] || row['MPIT'] || '',
            tagId: mapped.tagId || row['Tag ID'] || '',
            serialNumber: mapped.serialNumber || row['Serial Number'] || '',
            brand: mapped.brand || row['Brand'] || '',
            model: mapped.model || row['Model'] || '',
            category: mapped.category || row['Category'] || row['Item Info'] || '',
            currentUser: mapped.currentUser || row['User Name'] || row['username'] || '',
            department: mapped.department || row['Department'] || '',
            status: mapped.status || row['Working Status'] || '',
            sourceFile: row.sourceFile,
            sourceFileId: row.sourceFileId,
            uploadedAt: row.uploadedAt,
            source: 'excel',
          };
        })
        .sort((a, b) => (b.uploadedAt ? new Date(b.uploadedAt) : 0) - (a.uploadedAt ? new Date(a.uploadedAt) : 0));

      return res.status(200).json({
        success: true,
        assets: assets.map((a) => ({ ...a, source: 'assets' })),
        excelDevices: excelDevices.slice(0, 50),
      });
    } catch (error) {
      console.error('Combined search error:', error.message || error);
      res.status(500).json({ success: false, message: error.message });
    }
  };
exports.getAssetById = async (req, res) => {
  try {
    let asset = null;
    if (mongoose.Types.ObjectId.isValid(req.params.id)) {
      asset = await Asset.findById(req.params.id).populate('assignedEmployee');
    }
    if (!asset) {
      asset = await Asset.findOne({ mpitNumber: req.params.id }).populate('assignedEmployee');
    }
    if (!asset) return res.status(404).json({ message: 'Asset not found' });
    res.json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getNextMpitNumber = async (req, res) => {
  try {
    const nextMpitNumber = await generateNextMpitNumber();
    res.json({ nextMpitNumber });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addAsset = async (req, res) => {
  try {
    const assetData = req.body;
    if (!assetData.mpitNumber || await Asset.exists({ mpitNumber: assetData.mpitNumber })) {
      assetData.mpitNumber = await generateNextMpitNumber();
    }

    const uniqueErrors = await validateUniqueAssetFields(assetData);
    if (uniqueErrors.length) {
      return res.status(400).json({ message: uniqueErrors.join(' ') });
    }

    if (req.file) assetData.image = req.file.path;

    const asset = new Asset(assetData);
    asset.history.push({ action: 'Created', user: req.user.fullName, details: 'Asset created in system' });
    const qrCodeData = await QRCode.toDataURL(asset.serialNumber);
    asset.qrCode = qrCodeData;
    await asset.save();

    await AuditLog.create({ user: req.user.fullName, category: 'Asset', action: 'Create', itemId: asset._id, details: `Created asset ${asset.name}` });
    res.status(201).json(asset);
  } catch (error) {
    const isDuplicateKey = error.code === 11000;
    const duplicateMessage = isDuplicateKey
      ? 'Duplicate asset field detected. Ensure Tag ID, Serial Number, and MPIT Number are unique.'
      : error.message;
    res.status(400).json({ message: duplicateMessage });
  }
};

exports.updateAsset = async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });

    const previousData = asset.toObject();

    const uniqueErrors = await validateUniqueAssetFields(req.body, asset._id);
    if (uniqueErrors.length) {
      return res.status(400).json({ message: uniqueErrors.join(' ') });
    }

    const oldUser = asset.currentUser || '';
    const newUser = req.body.currentUser !== undefined ? String(req.body.currentUser).trim() : oldUser;
    const userChanged = req.body.currentUser !== undefined && newUser !== oldUser;

    Object.assign(asset, req.body);
    if (req.file) asset.image = req.file.path;

    if (userChanged) {
      asset.history.push({
        action: 'User Changed',
        user: req.user.fullName,
        details: `Current user changed from "${oldUser || 'Unassigned'}" to "${newUser || 'Unassigned'}"`,
      });
      if (oldUser) {
        asset.previousUsers = Array.from(new Set([oldUser, ...(asset.previousUsers || [])]));
      }
    } else {
      asset.history.push({ action: 'Updated', user: req.user.fullName, details: 'Asset details updated' });
    }

    await asset.save();

    // record change history (previous vs new snapshot)
    try {
      await createChange({
        entityType: 'Asset',
        entityId: asset._id,
        previousData,
        newData: asset.toObject(),
        changeType: 'update',
        changedBy: req.user?.fullName || 'System'
      });
    } catch (err) {
      console.warn('Failed to create change history for asset:', err.message || err);
    }

    await AuditLog.create({ user: req.user.fullName, category: 'Asset', action: 'Update', itemId: asset._id, details: `Updated asset ${asset.name}` });
    res.json(asset);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

exports.getAssetHistory = async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });

    const history = [...asset.history].sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json({ history });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteAsset = async (req, res) => {
  try {
    const asset = await Asset.findById(req.params.id);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });

    await Asset.deleteOne({ _id: asset._id });
    await AuditLog.create({ user: req.user.fullName, category: 'Asset', action: 'Delete', itemId: asset._id, details: `Deleted asset ${asset.name}` });
    res.json({ message: 'Asset deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getStats = async (req, res) => {
  try {
    const totalAssets = await Asset.countDocuments();
    const activeDevices = await Asset.countDocuments({ status: 'Working' });
    const damagedDevices = await Asset.countDocuments({ status: 'Damaged' });
    const underRepair = await Asset.countDocuments({ status: 'Repairing' });
    const warrantyExpiring = await Asset.countDocuments({ warrantyExpireDate: { $lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } });
    const newAssetsThisMonth = await Asset.countDocuments({ createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) } });

    const departmentAssets = await Asset.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const assignedDevices = await Asset.countDocuments({ currentUser: { $ne: '' } });

    res.json({ totalAssets, activeDevices, damagedDevices, underRepair, warrantyExpiring, newAssetsThisMonth, departmentAssets, assignedDevices });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
