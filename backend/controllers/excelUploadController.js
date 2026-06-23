const path = require('path');
const ExcelImport = require('../models/ExcelImport');
const ExcelFile = require('../models/ExcelFile');
const { parseExcelFile, validateExcelData } = require('../services/excelService');
const { mapExcelRow } = require('../utils/columnMapper');
const Asset = require('../models/Asset');

const normalizeExcelValue = (value) => {
  if (value === null || value === undefined) return '';
  return String(value).trim();
};

const normalizeHeaderKey = (header) => {
  if (header === null || header === undefined) return '';
  return String(header)
    .trim()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .toLowerCase();
};

const normalizeUserName = (value) => {
  const name = normalizeExcelValue(value);
  return name.replace(/\s+/g, ' ').toLowerCase();
};

const getExcelRowUserName = (row) => {
  if (!row || typeof row !== 'object') return '';

  const headerPatterns = [
    /^(user\s*name|username)$/i,
    /^user$/i,
    /^name$/i,
  ];

  const keys = Object.keys(row);
  for (const pattern of headerPatterns) {
    for (const key of keys) {
      if (pattern.test(normalizeHeaderKey(key))) {
        const value = normalizeUserName(row[key]);
        if (value) return value;
      }
    }
  }

  return '';
};

const getExcelRowStatusText = (row) => {
  // ONLY check the "Working Status" column - it's the authoritative source
  // Do NOT use fallback regex as it matches unrelated columns like "samsung repair center"
  const value = normalizeExcelValue(row['Working Status']);
  return value ? value.toLowerCase() : '';
};

const isNonWorkingStatus = (statusValue) => {
  const nonWorkingKeywords = ['not working', 'inactive', 'damaged', 'repair', 'broken', 'faulty', 'fail', 'failure'];
  return nonWorkingKeywords.some((keyword) => statusValue.includes(keyword));
};

const isWorkingStatus = (statusValue) => {
  const workingKeywords = ['working', 'active', 'good', 'running'];
  return workingKeywords.some((keyword) => statusValue.includes(keyword));
};

// POST /api/excel/upload
exports.uploadExcel = async (req, res) => {
  const uploadedFilePath = req.file?.path;
  let fileBuffer = req.file?.buffer; // mutable so we can fill from disk fallback
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No Excel file uploaded. Please provide a .xlsx file.',
      });
    }

    const fileExt = path.extname(req.file.originalname).toLowerCase();
    if (fileExt !== '.xlsx') {
      return res.status(400).json({
        success: false,
        message: 'Invalid file type. Only .xlsx files are allowed.',
      });
    }

    console.log('Uploaded filename:', req.file.originalname);

    // Prefer in-memory buffer (multer.memoryStorage). Fallback to disk path if present.
    let parsed;
    if (fileBuffer && fileBuffer.length > 0) {
      parsed = await parseExcelFile(fileBuffer);
    } else if (uploadedFilePath) {
      // fallback for disk storage uploads: read disk into buffer and use it
      const fs = require('fs').promises;
      const diskBuffer = await fs.readFile(uploadedFilePath);
      // set fileBuffer so file metadata save includes the binary
      fileBuffer = diskBuffer;
      parsed = await parseExcelFile(diskBuffer);
    } else {
      return res.status(400).json({ success: false, message: 'No file buffer available.' });
    }
    if (!parsed || !parsed.rows || parsed.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Excel file contains no data rows.',
      });
    }

    const savedFile = await ExcelFile.create({
      filename: req.file.originalname,
      storedFilename: req.file.filename || req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user?.id || 'System',
      sheetName: parsed.sheetName,
      columns: parsed.columns,
      rowCount: parsed.totalRows,
      fileBuffer: fileBuffer || undefined,
    });

    // Persist ALL parsed rows into the excelimports collection in one operation.
    // We clean values (trim and convert null/undefined to empty string) but do not drop rows,
    // to ensure the exact data from the uploaded Excel is preserved.
    const allRows = parsed.rows.map((row) => {
      const cleaned = {};
      Object.entries(row).forEach(([key, value]) => {
        cleaned[key] = value === null || value === undefined ? '' : String(value).trim();
      });
      return {
        ...cleaned,
        uploadedBy: req.user?.id || 'System',
        sourceFile: req.file.originalname,
        sourceFileId: savedFile._id,
        uploadedAt: new Date(),
      };
    });

    // Insert all rows in a single bulk operation. Use ordered:false so a bad row won't block others,
    // but the operation still performs in one call to the DB.
    let insertedDocs = [];
    let insertErrors = [];
    try {
      insertedDocs = await ExcelImport.insertMany(allRows, { ordered: false });
    } catch (insertErr) {
      // insertMany with ordered:false throws an AggregateError-like object; capture results where possible
      console.error('Partial insert error:', insertErr);
      insertErrors = insertErr && insertErr.writeErrors ? insertErr.writeErrors : [insertErr];
      // attempt to recover count from insertedDocs if available
      if (insertErr && insertErr.result && insertErr.result.nInserted) {
        // eslint-disable-next-line prefer-destructuring
        insertedDocs = new Array(insertErr.result.nInserted);
      }
    }

    console.log('Imported records (attempt):', parsed.totalRows, 'inserted:', insertedDocs.length);

    // Attempt to synchronize imported rows into the main `assets` collection so dashboard counts stay accurate.
    // For each parsed row, map fields to the Asset schema and upsert by `serialNumber` (preferred) or `tagId`.
    let assetsCreated = 0;
    let assetsUpdated = 0;
    let assetsSkipped = 0;
    const assetSyncErrors = [];

    for (const row of parsed.rows) {
      try {
        const mapped = mapExcelRow(row);

        // Determine an identifier to upsert by
        const identifier = mapped.serialNumber || mapped.tagId || mapped.mpitNumber;
        if (!identifier) {
          assetsSkipped += 1;
          continue;
        }

        // Build update object matching Asset schema fields where possible
        const update = {};
        if (mapped.mpitNumber) update.mpitNumber = mapped.mpitNumber;
        if (mapped.tagId) update.tagId = mapped.tagId;
        if (mapped.brand) update.brand = mapped.brand;
        if (mapped.model) update.model = mapped.model;
        if (mapped.category) update.category = mapped.category;
        if (mapped.serialNumber) update.serialNumber = mapped.serialNumber;
        if (mapped.purchaseDate) update.purchaseDate = mapped.purchaseDate;
        if (mapped.warrantyExpireDate) update.warrantyExpireDate = mapped.warrantyExpireDate;
        if (mapped.warrantyCompany) update.warrantyCompany = mapped.warrantyCompany;
        if (mapped.billCompany) update.billCompany = mapped.billCompany;
        if (mapped.price) update.price = mapped.price;
        if (mapped.department) update.department = mapped.department;
        if (mapped.location) update.location = mapped.location;
        if (mapped.currentUser) update.currentUser = mapped.currentUser;
        if (mapped.previousUsers) update.previousUsers = mapped.previousUsers;
        if (mapped.status) update.status = mapped.status;
        if (mapped.condition) update.condition = mapped.condition;
        if (mapped.itemInfo) update.itemInfo = mapped.itemInfo;

        // Use serialNumber if present, otherwise tagId/mpitNumber
        const query = mapped.serialNumber ? { serialNumber: mapped.serialNumber } : (mapped.tagId ? { tagId: mapped.tagId } : { mpitNumber: mapped.mpitNumber });

        // Ensure required fields for upsert: set a sensible default name and mpit/tag/serial if missing
        if (!update.mpitNumber && !query.mpitNumber) update.mpitNumber = mapped.mpitNumber || `MPIT-${Date.now()}`;
        if (!update.tagId && !query.tagId) update.tagId = mapped.tagId || `TAG-${Date.now()}`;
        if (!update.serialNumber && !query.serialNumber) update.serialNumber = mapped.serialNumber || `SN-${Date.now()}`;
        if (!update.name) update.name = mapped.itemInfo || mapped.category || 'Imported Asset';

        const existing = await Asset.findOne(query).lean();
        if (existing) {
          await Asset.updateOne({ _id: existing._id }, { $set: update });
          assetsUpdated += 1;
        } else {
          const toCreate = { ...update };
          // ensure required fields
          toCreate.createdAt = new Date();
          await Asset.create(toCreate);
          assetsCreated += 1;
        }
      } catch (err) {
        assetSyncErrors.push({ row, error: err.message || err });
      }
    }

    console.log('Asset sync summary - created/updated/skipped:', assetsCreated, assetsUpdated, assetsSkipped);

    return res.status(201).json({
      success: true,
      message: 'Excel file saved and imported (all parsed rows persisted). Assets sync attempted.',
      fileId: savedFile._id,
      insertedCount: insertedDocs.length,
      rowCount: parsed.totalRows,
      assetsCreated,
      assetsUpdated,
      assetsSkipped,
      errorCount: insertErrors.length + assetSyncErrors.length,
      insertErrors,
      assetSyncErrors,
    });
  } catch (error) {
    console.error('Excel upload error:', error.message || error);

    let statusCode = 500;
    let errorMessage = 'Failed to process Excel file. Please upload a valid .xlsx file.';

    if (error.message && error.message.toLowerCase().includes('invalid file type')) {
      statusCode = 400;
      errorMessage = error.message;
    } else if (error.message && error.message.toLowerCase().includes('no sheets')) {
      statusCode = 400;
      errorMessage = 'Excel file contains no sheets.';
    } else if (error.message && error.message.toLowerCase().includes('utf')) {
      statusCode = 400;
      errorMessage = 'File encoding error. Please upload a valid .xlsx file.';
    }

    return res.status(statusCode).json({
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  } finally {
    // If the upload used disk storage, try to remove the temp file
    if (uploadedFilePath) {
      try {
        const fs = require('fs').promises;
        await fs.unlink(uploadedFilePath);
      } catch (unlinkError) {
        console.warn('Could not delete uploaded file:', unlinkError.message || unlinkError);
      }
    }
  }
};

exports.listSavedExcelFiles = async (req, res) => {
  try {
    const files = await ExcelFile.find()
      .select('filename uploadedBy sheetName columns rowCount createdAt updatedAt')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      files,
    });
  } catch (error) {
    console.error('List saved Excel files error:', error.message || error);
    return res.status(500).json({ success: false, message: 'Failed to list saved Excel files.' });
  }
};

exports.getSavedExcelFile = async (req, res) => {
  try {
    const file = await ExcelFile.findById(req.params.id).select('-fileBuffer');
    if (!file) {
      return res.status(404).json({ success: false, message: 'Excel file not found.' });
    }

    return res.status(200).json({ success: true, file });
  } catch (error) {
    console.error('Get saved Excel file error:', error.message || error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve saved Excel file.' });
  }
};

exports.getSavedExcelRows = async (req, res) => {
  try {
    const file = await ExcelFile.findById(req.params.id).select('fileBuffer filename');
    if (!file) {
      return res.status(404).json({ success: false, message: 'Excel file not found.' });
    }

    const parsed = await parseExcelFile(file.fileBuffer);

    return res.status(200).json({
      success: true,
      file: {
        id: file._id,
        filename: file.filename,
        sheetName: parsed.sheetName,
        totalRows: parsed.totalRows,
        columns: parsed.columns,
      },
      rows: parsed.rows,
    });
  } catch (error) {
    console.error('Get saved Excel rows error:', error.message || error);
    return res.status(500).json({ success: false, message: 'Failed to read saved Excel file.' });
  }
};

// GET /api/excel/search?username=...
exports.searchByUsername = async (req, res) => {
  try {
    const username = (req.query.username || req.query.user || req.query.q || '').trim();
    if (!username) return res.status(400).json({ success: false, message: 'username query is required' });

    // Escape regex and use case-insensitive contains match (allows partial matches)
    const esc = username.replace(/[.*+?^${}()|[\\]\\]/g, '\\$&');
    const regex = new RegExp(`${esc}`, 'i');

    // Common header variations to search for
    const keys = [
      'Full Name',
      'FULL NAME',
      'fullName',
      'USER NAME',
      'USER',
      'USERNAME',
      'User Name',
      'user name',
      'User',
      'user',
      'NAME',
      'Name',
    ];
    const searchConditions = keys.map((k) => ({ [k]: regex }));

    const results = await ExcelImport.find({ $or: searchConditions }).sort({ uploadedAt: -1 }).limit(2000).lean();

    return res.status(200).json({ success: true, count: results.length, rows: results });
  } catch (error) {
    console.error('Excel search error:', error.message || error);
    return res.status(500).json({ success: false, message: 'Failed to search Excel imports.' });
  }
};

// PATCH /api/excel/devices/:id - Update an Excel device and sync to assets
exports.updateImportedDevice = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Find and update the Excel import record
    const excelDevice = await ExcelImport.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true }
    );

    if (!excelDevice) {
      return res.status(404).json({ success: false, message: 'Imported device not found.' });
    }

    // Sync the updated data to the assets collection
    try {
      const mapped = mapExcelRow(excelDevice);
      const identifier = mapped.serialNumber || mapped.tagId || mapped.mpitNumber;

      if (identifier) {
        const query = mapped.serialNumber
          ? { serialNumber: mapped.serialNumber }
          : mapped.tagId
          ? { tagId: mapped.tagId }
          : { mpitNumber: mapped.mpitNumber };

        const update = {};
        if (updateData.mpitNumber || mapped.mpitNumber) update.mpitNumber = updateData.mpitNumber || mapped.mpitNumber;
        if (updateData.tagId || mapped.tagId) update.tagId = updateData.tagId || mapped.tagId;
        if (updateData.brand || mapped.brand) update.brand = updateData.brand || mapped.brand;
        if (updateData.model || mapped.model) update.model = updateData.model || mapped.model;
        if (updateData.category || mapped.category) update.category = updateData.category || mapped.category;
        if (updateData.serialNumber || mapped.serialNumber) update.serialNumber = updateData.serialNumber || mapped.serialNumber;
        if (updateData.purchaseDate || mapped.purchaseDate) update.purchaseDate = updateData.purchaseDate || mapped.purchaseDate;
        if (updateData.warrantyExpireDate || mapped.warrantyExpireDate) update.warrantyExpireDate = updateData.warrantyExpireDate || mapped.warrantyExpireDate;
        if (updateData.warrantyCompany || mapped.warrantyCompany) update.warrantyCompany = updateData.warrantyCompany || mapped.warrantyCompany;
        if (updateData.billCompany || mapped.billCompany) update.billCompany = updateData.billCompany || mapped.billCompany;
        if (updateData.price || mapped.price) update.price = updateData.price || mapped.price;
        if (updateData.department || mapped.department) update.department = updateData.department || mapped.department;
        if (updateData.location || mapped.location) update.location = updateData.location || mapped.location;
        if (updateData.currentUser || mapped.currentUser) update.currentUser = updateData.currentUser || mapped.currentUser;
        if (updateData.previousUsers || mapped.previousUsers) update.previousUsers = updateData.previousUsers || mapped.previousUsers;
        if (updateData.status || mapped.status) update.status = updateData.status || mapped.status;
        if (updateData.condition || mapped.condition) update.condition = updateData.condition || mapped.condition;
        if (updateData.itemInfo || mapped.itemInfo) update.itemInfo = updateData.itemInfo || mapped.itemInfo;

        const existing = await Asset.findOne(query);
        if (existing) {
          await Asset.updateOne({ _id: existing._id }, { $set: update });
        } else {
          const toCreate = { ...update, createdAt: new Date() };
          if (!toCreate.mpitNumber) toCreate.mpitNumber = mapped.mpitNumber || `MPIT-${Date.now()}`;
          if (!toCreate.tagId) toCreate.tagId = mapped.tagId || `TAG-${Date.now()}`;
          if (!toCreate.serialNumber) toCreate.serialNumber = mapped.serialNumber || `SN-${Date.now()}`;
          if (!toCreate.name) toCreate.name = mapped.itemInfo || mapped.category || 'Imported Asset';
          await Asset.create(toCreate);
        }
      }
    } catch (syncErr) {
      console.warn('Failed to sync updated device to assets collection:', syncErr.message || syncErr);
    }

    const mapped = mapExcelRow(excelDevice);
    return res.status(200).json({
      success: true,
      message: 'Device updated successfully and synced to assets collection.',
      device: {
        _id: excelDevice._id,
        mpitNumber: mapped.mpitNumber || excelDevice['Asset ID'] || excelDevice['MPIT'] || '',
        tagId: mapped.tagId || excelDevice['Tag ID'] || '',
        serialNumber: mapped.serialNumber || excelDevice['Serial Number'] || '',
        brand: mapped.brand || excelDevice['Brand'] || '',
        model: mapped.model || excelDevice['Model'] || '',
        category: mapped.category || excelDevice['Category'] || excelDevice['Item Info'] || '',
        currentUser: mapped.currentUser || excelDevice['User Name'] || excelDevice['username'] || '',
        department: mapped.department || excelDevice['Department'] || '',
        status: mapped.status || excelDevice['Working Status'] || '',
      },
    });
  } catch (error) {
    console.error('Update imported device error:', error.message || error);
    return res.status(500).json({ success: false, message: 'Failed to update imported device.' });
  }
};

// DELETE /api/excel/devices/:id - Delete an Excel device and optionally from assets
exports.deleteImportedDevice = async (req, res) => {
  try {
    const { id } = req.params;
    const { deleteFromAssets } = req.body;

    // Find the Excel device before deleting
    const excelDevice = await ExcelImport.findById(id);
    if (!excelDevice) {
      return res.status(404).json({ success: false, message: 'Imported device not found.' });
    }

    // Delete from ExcelImport
    await ExcelImport.deleteOne({ _id: id });

    // Optionally delete from Assets collection
    if (deleteFromAssets) {
      try {
        const mapped = mapExcelRow(excelDevice);
        const query = mapped.serialNumber
          ? { serialNumber: mapped.serialNumber }
          : mapped.tagId
          ? { tagId: mapped.tagId }
          : { mpitNumber: mapped.mpitNumber };

        await Asset.deleteOne(query);
      } catch (deleteAssetErr) {
        console.warn('Failed to delete corresponding asset:', deleteAssetErr.message || deleteAssetErr);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Device deleted successfully.',
    });
  } catch (error) {
    console.error('Delete imported device error:', error.message || error);
    return res.status(500).json({ success: false, message: 'Failed to delete imported device.' });
  }
};

exports.deleteExcelRow = async (req, res) => {

  try {
    const row = await ExcelImport.findById(req.params.id);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Excel record not found.' });
    }

    await row.deleteOne();
    return res.status(200).json({ success: true, message: 'Excel record deleted successfully.' });
  } catch (error) {
    console.error('Delete Excel row error:', error.message || error);
    return res.status(500).json({ success: false, message: 'Failed to delete Excel row.' });
  }
};

exports.getExcelStats = async (req, res) => {
  try {
    const rows = await ExcelImport.find().lean();
    const uniqueUsers = new Set();
    let workingDevices = 0;
    let nonWorkingDevices = 0;
    let unknownStatusDevices = 0;

    rows.forEach((row) => {
      const username = getExcelRowUserName(row);
      if (username) {
        uniqueUsers.add(username.toLowerCase());
      }

      const statusText = getExcelRowStatusText(row);
      
      if (!statusText) {
        // Count as working if status is unknown/empty (conservative approach)
        unknownStatusDevices += 1;
      } else if (isNonWorkingStatus(statusText)) {
        nonWorkingDevices += 1;
      } else if (isWorkingStatus(statusText)) {
        workingDevices += 1;
      } else {
        // Unknown status value
        unknownStatusDevices += 1;
      }
    });

    return res.status(200).json({
      success: true,
      totalImportedRows: rows.length,
      totalEmployees: uniqueUsers.size,
      workingDevices,
      nonWorkingDevices,
      unknownStatusDevices,
    });
  } catch (error) {
    console.error('Excel stats error:', error.message || error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve Excel import stats.' });
  }
};

// GET /api/excel/devices - Get all imported assets/devices from Excel
exports.getImportedDevices = async (req, res) => {
  try {
    const { fileId, search } = req.query;
    const filter = {};

    if (fileId) {
      filter.sourceFileId = require('mongoose').Types.ObjectId(fileId);
    }

    let rows = await ExcelImport.find(filter).lean().sort({ uploadedAt: -1 });

    if (search) {
      const searchLower = search.toLowerCase();
      rows = rows.filter((row) => {
        return Object.values(row).some(
          (val) => val && String(val).toLowerCase().includes(searchLower)
        );
      });
    }

    // Map rows to device/asset format for display
    const devices = rows.map((row) => {
      const mapped = mapExcelRow(row);
      return {
        _id: row._id,
        mpitNumber: mapped.mpitNumber || row['Asset ID'] || row['MPIT'] || '',
        tagId: mapped.tagId || row['Tag ID'] || '',
        serialNumber: mapped.serialNumber || row['Serial Number'] || '',
        brand: mapped.brand || row['Brand'] || '',
        model: mapped.model || row['Model'] || '',
        category: mapped.category || row['Category'] || row['Item Info'] || '',
        itemInfo: mapped.itemInfo || row['Item Info'] || '',
        currentUser: mapped.currentUser || row['User Name'] || row['username'] || '',
        department: mapped.department || row['Department'] || '',
        status: mapped.status || row['Working Status'] || '',
        condition: mapped.condition || row['Condition'] || '',
        sourceFile: row.sourceFile,
        sourceFileId: row.sourceFileId,
        uploadedAt: row.uploadedAt,
        uploadedBy: row.uploadedBy,
      };
    });

    return res.status(200).json({
      success: true,
      total: devices.length,
      devices,
    });
  } catch (error) {
    console.error('Get imported devices error:', error.message || error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve imported devices.' });
  }
};
