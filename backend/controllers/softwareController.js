const Software = require('../models/Software');

// Get all software
const getAllSoftware = async (req, res) => {
  try {
    const software = await Software.find().populate('installedOn');
    res.json(software);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get software by ID
const getSoftwareById = async (req, res) => {
  try {
    const software = await Software.findById(req.params.id).populate('installedOn');
    if (!software) return res.status(404).json({ message: 'Software not found' });
    res.json(software);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create new software
const createSoftware = async (req, res) => {
  try {
    const software = new Software(req.body);
    const savedSoftware = await software.save();
    res.status(201).json(savedSoftware);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Update software
const updateSoftware = async (req, res) => {
  try {
    const software = await Software.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!software) return res.status(404).json({ message: 'Software not found' });
    res.json(software);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete software
const deleteSoftware = async (req, res) => {
  try {
    const software = await Software.findByIdAndDelete(req.params.id);
    if (!software) return res.status(404).json({ message: 'Software not found' });
    res.json({ message: 'Software deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAllSoftware,
  getSoftwareById,
  createSoftware,
  updateSoftware,
  deleteSoftware,
};
