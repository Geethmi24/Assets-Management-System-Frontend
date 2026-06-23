require('dotenv').config();
const mongoose = require('mongoose');
const Company = require('../models/Company');
const Division = require('../models/Division');
const Brand = require('../models/Brand');

const dbUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/AssestDB';

async function seed() {
  await mongoose.connect(dbUri, { useNewUrlParser: true, useUnifiedTopology: true });
  try {
    console.log('Seeding companies, divisions, brands...');

    // Do not drop collections; insert sample unique records if missing
    const companies = [
      { companyName: 'Acme Corp', description: 'Acme Corporation sample' },
      { companyName: 'Globex', description: 'Globex Corporation sample' },
    ];

    for (const c of companies) {
      const exists = await Company.findOne({ companyName: { $regex: `^${c.companyName}$`, $options: 'i' } });
      if (!exists) {
        await Company.create(c);
      }
    }

    const savedCompanies = await Company.find();

    const sampleCompany = savedCompanies[0] || null;

    const divisions = [
      { divisionName: 'Engineering', description: 'Engineering division', company: sampleCompany?._id || null, companyName: sampleCompany?companyName || '' },
      { divisionName: 'Sales', description: 'Sales division', company: sampleCompany?._id || null, companyName: sampleCompany?companyName || '' },
    ];

    for (const d of divisions) {
      const exists = await Division.findOne({ divisionName: { $regex: `^${d.divisionName}$`, $options: 'i' } });
      if (!exists) {
        await Division.create(d);
      }
    }

    const brands = [
      { brandName: 'Dell', description: 'Dell brand' },
      { brandName: 'HP', description: 'HP brand' },
    ];

    for (const b of brands) {
      const exists = await Brand.findOne({ brandName: { $regex: `^${b.brandName}$`, $options: 'i' } });
      if (!exists) {
        await Brand.create(b);
      }
    }

    console.log('Seeding complete.');
  } catch (err) {
    console.error('Seed error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

seed();
