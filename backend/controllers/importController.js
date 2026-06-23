const xlsx = require('xlsx');
const fs = require('fs');
const path = require('path');
const Asset = require('../models/Asset');
const ImportLog = require('../models/ImportLog');
const AuditLog = require('../models/AuditLog');
const { mapExcelRow } = require('../utils/columnMapper');

exports.importAssets = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    // Support both memory buffer (multer.memoryStorage) and disk file
    let fileBuffer;
    if (req.file?.buffer && req.file.buffer.length > 0) {
      fileBuffer = req.file.buffer;
    } else if (req.file?.path) {
      fileBuffer = fs.readFileSync(req.file.path);
    } else {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames?.[0];
    if (!sheetName) {
      throw new Error('Excel file contains no sheets.');
    }
    const worksheet = workbook.Sheets[sheetName];
    const rows = xlsx.utils.sheet_to_json(worksheet, { defval: '' });

    let importedCount = 0;
    let updatedCount = 0;
    const importErrors = [];

    for (let index = 0; index < rows.length; index++) {
      try {
        const row = rows[index];
        const assetData = mapExcelRow(row);
        if (!assetData.serialNumber) {
          importErrors.push({ row: index + 2, message: 'Missing serial number' });
          continue;
        }

        assetData.name = assetData.name || `${assetData.brand || 'Asset'} ${assetData.model || ''}`.trim();
        assetData.mpitNumber = assetData.mpitNumber || `MPIT-${Date.now()}-${index}`;
        assetData.tagId = assetData.tagId || `TAG-${Date.now()}-${index}`;

        const existing = await Asset.findOne({ serialNumber: assetData.serialNumber });
        if (existing) {
          Object.assign(existing, assetData);
          existing.history.push({ action: 'Updated via Excel', user: req.user.fullName, details: 'Imported and merged asset data' });
          await existing.save();
          updatedCount += 1;
        } else {
          const asset = new Asset(assetData);
          asset.history.push({ action: 'Imported', user: req.user.fullName, details: 'Imported asset via Excel' });
          await asset.save();
          importedCount += 1;
        }
      } catch (error) {
        importErrors.push({ row: index + 2, message: error.message });
      }
    }

    const log = new ImportLog({
      filename: req.file.originalname,
      uploadedBy: req.user.fullName,
      rowCount: rows.length,
      importedCount,
      updatedCount,
      importErrors,
    });
    await log.save();

    await AuditLog.create({
      user: req.user.fullName,
      category: 'Import',
      action: 'Excel Import',
      details: `Imported ${importedCount} and updated ${updatedCount} assets`,
    });

    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.json({ message: 'Import completed', importedCount, updatedCount, importErrors });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: error.message });
  }
};
