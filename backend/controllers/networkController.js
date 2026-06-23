const NetworkDevice = require('../models/NetworkDevice');

// Get all network devices
const getAllNetworkDevices = async (req, res) => {
  try {
    const devices = await NetworkDevice.find();
    res.json(devices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get network device by ID
const getNetworkDeviceById = async (req, res) => {
  try {
    const device = await NetworkDevice.findById(req.params.id);
    if (!device) return res.status(404).json({ message: 'Network device not found' });
    res.json(device);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create new network device
const createNetworkDevice = async (req, res) => {
  try {
    const device = new NetworkDevice(req.body);
    const savedDevice = await device.save();
    res.status(201).json(savedDevice);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Update network device
const updateNetworkDevice = async (req, res) => {
  try {
    const device = await NetworkDevice.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!device) return res.status(404).json({ message: 'Network device not found' });
    res.json(device);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Delete network device
const deleteNetworkDevice = async (req, res) => {
  try {
    const device = await NetworkDevice.findByIdAndDelete(req.params.id);
    if (!device) return res.status(404).json({ message: 'Network device not found' });
    res.json({ message: 'Network device deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getAllNetworkDevices,
  getNetworkDeviceById,
  createNetworkDevice,
  updateNetworkDevice,
  deleteNetworkDevice,
};
