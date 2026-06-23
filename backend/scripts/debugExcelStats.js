const mongoose = require('mongoose');
const ExcelImport = require('../models/ExcelImport');

(async () => {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/AssestDB');
    
    const rows = await ExcelImport.find().lean();
    
    let workingCount = 0;
    let nonWorkingCount = 0;
    let unknownCount = 0;
    
    const statusBreakdown = {};
    
    rows.forEach((row, idx) => {
      const statusText = (row['Working Status'] || '').toString().trim().toLowerCase();
      
      if (!statusText) {
        unknownCount++;
        statusBreakdown['[empty]'] = (statusBreakdown['[empty]'] || 0) + 1;
        return;
      }
      
      const isNonWorking = ['not working', 'inactive', 'damaged', 'repair', 'broken', 'faulty', 'fail', 'failure'].some(keyword => statusText.includes(keyword));
      const isWorking = ['working', 'active', 'good', 'running'].some(keyword => statusText.includes(keyword));
      
      if (isNonWorking) {
        nonWorkingCount++;
      } else if (isWorking) {
        workingCount++;
      } else {
        unknownCount++;
      }
      
      statusBreakdown[row['Working Status']] = (statusBreakdown[row['Working Status']] || 0) + 1;
    });
    
    console.log('Excel Data Analysis:');
    console.log('Total rows:', rows.length);
    console.log('Working devices:', workingCount);
    console.log('Non-working devices:', nonWorkingCount);
    console.log('Unknown/Empty status:', unknownCount);
    console.log('\nStatus breakdown:');
    Object.entries(statusBreakdown).sort((a, b) => b[1] - a[1]).forEach(([status, count]) => {
      console.log(`  "${status || '[empty]'}": ${count}`);
    });
    
    mongoose.connection.close();
  } catch (error) {
    console.error('Error:', error.message);
    mongoose.connection.close();
  }
})();
