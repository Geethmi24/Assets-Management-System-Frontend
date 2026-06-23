require('dotenv').config();
const mongoose = require('mongoose');
const ExcelImport = require('../models/ExcelImport');

const dbUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/AssestDB';

async function inspectExcelData() {
  await mongoose.connect(dbUri, { useNewUrlParser: true, useUnifiedTopology: true });
  try {
    const count = await ExcelImport.countDocuments();
    console.log('Total records in excelimports:', count);

    if (count > 0) {
      const sample = await ExcelImport.findOne();
      console.log('\nSample record structure:');
      console.log(JSON.stringify(sample, null, 2));

      // Show first 3 rows to see data
      const rows = await ExcelImport.find().limit(3);
      console.log('\nFirst 3 rows:');
      console.log(JSON.stringify(rows, null, 2));
    }
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

inspectExcelData();
