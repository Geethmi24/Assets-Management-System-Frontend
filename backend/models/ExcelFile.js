const mongoose = require('mongoose');

const excelFileSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    storedFilename: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedBy: { type: String, default: 'System' },
    sheetName: { type: String },
    columns: [{ type: String }],
    rowCount: { type: Number, default: 0 },
    fileBuffer: { type: Buffer, required: true },
  },
  {
    collection: 'excelfiles',
    timestamps: true,
  }
);

module.exports = mongoose.model('ExcelFile', excelFileSchema);
