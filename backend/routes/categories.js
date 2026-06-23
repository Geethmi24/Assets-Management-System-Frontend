const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const authorize = require('../middleware/roles');
const {
  getCompanies,
  addCompany,
  updateCompany,
  deleteCompany,
  getDivisions,
  addDivision,
  updateDivision,
  deleteDivision,
  getBrands,
  addBrand,
  updateBrand,
  deleteBrand,
  getWarrantyCompanies,
  addWarrantyCompany,
  updateWarrantyCompany,
  deleteWarrantyCompany,
  getBillCompanies,
  addBillCompany,
  updateBillCompany,
  deleteBillCompany,
} = require('../controllers/categoryController');

// Company Routes
router.get('/companies', getCompanies);
router.post('/companies', addCompany);
router.put('/companies/:id', updateCompany);
router.delete('/companies/:id', deleteCompany);

// Division Routes
router.get('/divisions', getDivisions);
router.post('/divisions', addDivision);
router.put('/divisions/:id', updateDivision);
router.delete('/divisions/:id', deleteDivision);

// Brand Routes
router.get('/brands', getBrands);
router.post('/brands', addBrand);
router.put('/brands/:id', updateBrand);
router.delete('/brands/:id', deleteBrand);

// Warranty Company Routes
router.get('/warranty-companies', getWarrantyCompanies);
router.post('/warranty-companies', addWarrantyCompany);
router.put('/warranty-companies/:id', updateWarrantyCompany);
router.delete('/warranty-companies/:id', deleteWarrantyCompany);

// Bill Company Routes
router.get('/bill-companies', getBillCompanies);
router.post('/bill-companies', addBillCompany);
router.put('/bill-companies/:id', updateBillCompany);
router.delete('/bill-companies/:id', deleteBillCompany);

module.exports = router;
