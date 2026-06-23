const mongoose = require('mongoose');
const ExcelImport = require('../models/ExcelImport');

(async () => {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/AssestDB');
    const count = await ExcelImport.countDocuments();
    const samples = await ExcelImport.find().limit(5).lean();
    
    console.log('Total imported rows:', count);
    console.log('\nSample rows Working Status values:');
    
    samples.forEach((row, idx) => {
      console.log(`Row ${idx + 1}:`, {
        'USER NAME': row['USER NAME'],
        'Working Status': row['Working Status'],
        'LAP/PC': row['LAP/PC'],
      });
    });

    // Count unique status values
    const allRows = await ExcelImport.find().lean();
    const statusCounts = {};
    allRows.forEach(row => {
      const status = (row['Working Status'] || 'Unknown').toString().trim();
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });
    
    console.log('\nStatus distribution:');
    Object.entries(statusCounts).forEach(([status, count]) => {
      console.log(`  "${status}": ${count} devices`);
    });

    mongoose.connection.close();
  } catch (error) {
    console.error('Error:', error.message);
    mongoose.connection.close();
  }
})();
