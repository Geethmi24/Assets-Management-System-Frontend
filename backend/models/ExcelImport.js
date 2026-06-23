const mongoose = require('mongoose');

// Generic row schema for imported Excel data.
// Each Excel row becomes one document in the "excelimports" collection.
const excelImportSchema = new mongoose.Schema({}, { strict: false, collection: 'excelimports', timestamps: true });

module.exports = mongoose.model('ExcelImport', excelImportSchema);
