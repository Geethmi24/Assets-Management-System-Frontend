require('dotenv').config();
const mongoose = require('mongoose');
const ExcelImport = require('../models/ExcelImport');
const Employee = require('../models/Employee');
const dbUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/AssestDB';

async function syncEmployeesFromExcel() {
  await mongoose.connect(dbUri, { useNewUrlParser: true, useUnifiedTopology: true });
  try {
    // Get all unique usernames from excelimports
    const usernames = await ExcelImport.distinct('USER NAME');
    console.log(`Found ${usernames.length} unique usernames in excelimports`);

    let created = 0;
    let updated = 0;
    let skipped = 0;
    const errors = [];

    for (const username of usernames) {
      try {
        if (!username || username.trim() === '') {
          skipped++;
          continue;
        }

        const cleanUsername = username.trim();
        const fullName = cleanUsername; // Use username as full name (can be overridden)

        // Check if employee already exists by username
        const existing = await Employee.findOne({ username: cleanUsername });

        if (existing) {
          updated++;
          continue;
        }

        // Create new employee with default values
        const newEmployee = await Employee.create({
          employeeId: `EMP-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          fullName: fullName,
          username: cleanUsername,
          email: `${cleanUsername.toLowerCase()}@company.com`,
          password: 'ChangeMe@123', // Default password - should be changed on first login
          phone: '',
          address: '',
          gender: 'Other',
          department: '',
          position: '',
          branchLocation: '',
          company: '',
          division: '',
          active: true,
          role: 'Employee',
        });

        created++;
        console.log(`Created employee: ${cleanUsername}`);
      } catch (err) {
        errors.push({ username, error: err.message });
        console.error(`Error processing ${username}:`, err.message);
      }
    }

    console.log(`\n=== Sync Summary ===`);
    console.log(`Created: ${created}`);
    console.log(`Updated: ${updated}`);
    console.log(`Skipped: ${skipped}`);
    console.log(`Errors: ${errors.length}`);

    if (errors.length > 0) {
      console.log('\nErrors:');
      errors.forEach(e => console.log(`  ${e.username}: ${e.error}`));
    }

    // Show total employees now
    const totalEmployees = await Employee.countDocuments();
    console.log(`\nTotal employees in database: ${totalEmployees}`);
  } catch (err) {
    console.error('Sync error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

syncEmployeesFromExcel();
