const Company = require('../models/Company');
const Division = require('../models/Division');
const Brand = require('../models/Brand');
const WarrantyCompany = require('../models/WarrantyCompany');
const BillCompany = require('../models/BillCompany');

// COMPANY FUNCTIONS
exports.getCompanies = async (req, res) => {
  try {
    const companies = await Company.find().sort({ createdAt: -1 });
    res.json(companies);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addCompany = async (req, res) => {
  try {
    const { companyName, description } = req.body;

    if (!companyName || companyName.trim() === '') {
      return res.status(400).json({ message: 'Company name is required' });
    }

    const existingCompany = await Company.findOne({ companyName: { $regex: `^${companyName.trim()}$`, $options: 'i' } });
    if (existingCompany) {
      return res.status(400).json({ message: 'Company name already exists' });
    }

    const company = new Company({
      companyName: companyName.trim(),
      description: description || '',
    });

    const savedCompany = await company.save();
    res.status(201).json(savedCompany);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCompany = async (req, res) => {
  try {
    const { id } = req.params;
    const { companyName, description } = req.body;

    if (!companyName || companyName.trim() === '') {
      return res.status(400).json({ message: 'Company name is required' });
    }

    const existingCompany = await Company.findOne({
      companyName: { $regex: `^${companyName.trim()}$`, $options: 'i' },
      _id: { $ne: id },
    });
    if (existingCompany) {
      return res.status(400).json({ message: 'Company name already exists' });
    }

    const company = await Company.findByIdAndUpdate(
      id,
      { companyName: companyName.trim(), description: description || '' },
      { new: true }
    );

    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    res.json(company);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteCompany = async (req, res) => {
  try {
    const { id } = req.params;

    const company = await Company.findByIdAndDelete(id);

    if (!company) {
      return res.status(404).json({ message: 'Company not found' });
    }

    res.json({ message: 'Company deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DIVISION FUNCTIONS
exports.getDivisions = async (req, res) => {
  try {
    const { companyId } = req.query;
    const filter = {};
    if (companyId) {
      filter.company = companyId;
    }
    const divisions = await Division.find(filter).sort({ createdAt: -1 });
    res.json(divisions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addDivision = async (req, res) => {
  try {
    const { divisionName, description, companyId } = req.body;

    if (!divisionName || divisionName.trim() === '') {
      return res.status(400).json({ message: 'Division name is required' });
    }

    if (!companyId || companyId.trim() === '') {
      return res.status(400).json({ message: 'Company is required for division' });
    }

    const company = await Company.findById(companyId);
    if (!company) {
      return res.status(400).json({ message: 'Invalid company selected' });
    }

    const existingDivision = await Division.findOne({ divisionName: { $regex: `^${divisionName.trim()}$`, $options: 'i' } });
    if (existingDivision) {
      return res.status(400).json({ message: 'Division name already exists' });
    }

    const division = new Division({
      divisionName: divisionName.trim(),
      company: company._id,
      companyName: company.companyName,
      description: description || '',
    });

    const savedDivision = await division.save();
    res.status(201).json(savedDivision);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateDivision = async (req, res) => {
  try {
    const { id } = req.params;
    const { divisionName, description, companyId } = req.body;

    if (!divisionName || divisionName.trim() === '') {
      return res.status(400).json({ message: 'Division name is required' });
    }

    if (!companyId || companyId.trim() === '') {
      return res.status(400).json({ message: 'Company is required for division' });
    }

    const company = await Company.findById(companyId);
    if (!company) {
      return res.status(400).json({ message: 'Invalid company selected' });
    }

    const existingDivision = await Division.findOne({
      divisionName: { $regex: `^${divisionName.trim()}$`, $options: 'i' },
      _id: { $ne: id },
    });
    if (existingDivision) {
      return res.status(400).json({ message: 'Division name already exists' });
    }

    const division = await Division.findByIdAndUpdate(
      id,
      {
        divisionName: divisionName.trim(),
        company: company._id,
        companyName: company.companyName,
        description: description || '',
      },
      { new: true }
    );

    if (!division) {
      return res.status(404).json({ message: 'Division not found' });
    }

    res.json(division);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteDivision = async (req, res) => {
  try {
    const { id } = req.params;

    const division = await Division.findByIdAndDelete(id);

    if (!division) {
      return res.status(404).json({ message: 'Division not found' });
    }

    res.json({ message: 'Division deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// BRAND FUNCTIONS
exports.getBrands = async (req, res) => {
  try {
    const brands = await Brand.find().sort({ createdAt: -1 });
    res.json(brands);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addBrand = async (req, res) => {
  try {
    const { brandName, description } = req.body;

    if (!brandName || brandName.trim() === '') {
      return res.status(400).json({ message: 'Brand name is required' });
    }

    const existingBrand = await Brand.findOne({ brandName: { $regex: `^${brandName.trim()}$`, $options: 'i' } });
    if (existingBrand) {
      return res.status(400).json({ message: 'Brand name already exists' });
    }

    const brand = new Brand({
      brandName: brandName.trim(),
      description: description || '',
    });

    const savedBrand = await brand.save();
    res.status(201).json(savedBrand);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateBrand = async (req, res) => {
  try {
    const { id } = req.params;
    const { brandName, description } = req.body;

    if (!brandName || brandName.trim() === '') {
      return res.status(400).json({ message: 'Brand name is required' });
    }

    const existingBrand = await Brand.findOne({
      brandName: { $regex: `^${brandName.trim()}$`, $options: 'i' },
      _id: { $ne: id },
    });
    if (existingBrand) {
      return res.status(400).json({ message: 'Brand name already exists' });
    }

    const brand = await Brand.findByIdAndUpdate(
      id,
      { brandName: brandName.trim(), description: description || '' },
      { new: true }
    );

    if (!brand) {
      return res.status(404).json({ message: 'Brand not found' });
    }

    res.json(brand);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteBrand = async (req, res) => {
  try {
    const { id } = req.params;

    const brand = await Brand.findByIdAndDelete(id);

    if (!brand) {
      return res.status(404).json({ message: 'Brand not found' });
    }

    res.json({ message: 'Brand deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// WARRANTY COMPANY FUNCTIONS
exports.getWarrantyCompanies = async (req, res) => {
  try {
    const warrantyCompanies = await WarrantyCompany.find().sort({ createdAt: -1 });
    res.json(warrantyCompanies);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addWarrantyCompany = async (req, res) => {
  try {
    const { warrantyCompanyName, description } = req.body;

    if (!warrantyCompanyName || warrantyCompanyName.trim() === '') {
      return res.status(400).json({ message: 'Warranty company name is required' });
    }

    const existingCompany = await WarrantyCompany.findOne({ warrantyCompanyName: { $regex: `^${warrantyCompanyName.trim()}$`, $options: 'i' } });
    if (existingCompany) {
      return res.status(400).json({ message: 'Warranty company name already exists' });
    }

    const company = new WarrantyCompany({
      warrantyCompanyName: warrantyCompanyName.trim(),
      description: description || '',
    });

    const savedCompany = await company.save();
    res.status(201).json(savedCompany);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateWarrantyCompany = async (req, res) => {
  try {
    const { id } = req.params;
    const { warrantyCompanyName, description } = req.body;

    if (!warrantyCompanyName || warrantyCompanyName.trim() === '') {
      return res.status(400).json({ message: 'Warranty company name is required' });
    }

    const existingCompany = await WarrantyCompany.findOne({
      warrantyCompanyName: { $regex: `^${warrantyCompanyName.trim()}$`, $options: 'i' },
      _id: { $ne: id },
    });
    if (existingCompany) {
      return res.status(400).json({ message: 'Warranty company name already exists' });
    }

    const company = await WarrantyCompany.findByIdAndUpdate(
      id,
      { warrantyCompanyName: warrantyCompanyName.trim(), description: description || '' },
      { new: true }
    );

    if (!company) {
      return res.status(404).json({ message: 'Warranty company not found' });
    }

    res.json(company);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteWarrantyCompany = async (req, res) => {
  try {
    const { id } = req.params;

    const company = await WarrantyCompany.findByIdAndDelete(id);

    if (!company) {
      return res.status(404).json({ message: 'Warranty company not found' });
    }

    res.json({ message: 'Warranty company deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// BILL COMPANY FUNCTIONS
exports.getBillCompanies = async (req, res) => {
  try {
    const billCompanies = await BillCompany.find().sort({ createdAt: -1 });
    res.json(billCompanies);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.addBillCompany = async (req, res) => {
  try {
    const { billCompanyName, description } = req.body;

    if (!billCompanyName || billCompanyName.trim() === '') {
      return res.status(400).json({ message: 'Bill company name is required' });
    }

    const existingCompany = await BillCompany.findOne({ billCompanyName: { $regex: `^${billCompanyName.trim()}$`, $options: 'i' } });
    if (existingCompany) {
      return res.status(400).json({ message: 'Bill company name already exists' });
    }

    const company = new BillCompany({
      billCompanyName: billCompanyName.trim(),
      description: description || '',
    });

    const savedCompany = await company.save();
    res.status(201).json(savedCompany);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateBillCompany = async (req, res) => {
  try {
    const { id } = req.params;
    const { billCompanyName, description } = req.body;

    if (!billCompanyName || billCompanyName.trim() === '') {
      return res.status(400).json({ message: 'Bill company name is required' });
    }

    const existingCompany = await BillCompany.findOne({
      billCompanyName: { $regex: `^${billCompanyName.trim()}$`, $options: 'i' },
      _id: { $ne: id },
    });
    if (existingCompany) {
      return res.status(400).json({ message: 'Bill company name already exists' });
    }

    const company = await BillCompany.findByIdAndUpdate(
      id,
      { billCompanyName: billCompanyName.trim(), description: description || '' },
      { new: true }
    );

    if (!company) {
      return res.status(404).json({ message: 'Bill company not found' });
    }

    res.json(company);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteBillCompany = async (req, res) => {
  try {
    const { id } = req.params;

    const company = await BillCompany.findByIdAndDelete(id);

    if (!company) {
      return res.status(404).json({ message: 'Bill company not found' });
    }

    res.json({ message: 'Bill company deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
