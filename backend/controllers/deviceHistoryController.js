const DeviceHistory = require('../models/DeviceHistory');
const NetworkDevice = require('../models/NetworkDevice');
const Asset = require('../models/Asset');
const AuditLog = require('../models/AuditLog');

// Get devices associated with an asset
exports.getAssetDevices = async (req, res) => {
  try {
    const { assetId } = req.params;
    const devices = await NetworkDevice.find({ asset: assetId });
    res.json(devices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Record device usage and create history
exports.recordDeviceUsage = async (req, res) => {
  try {
    const { assetId, networkDeviceId, currentUser, previousUser, errorNotes, deviceStatus, notes } = req.body;

    // Validate inputs
    if (!assetId || !networkDeviceId) {
      return res.status(400).json({ message: 'Asset ID and Network Device ID are required' });
    }

    // Get the network device
    const networkDevice = await NetworkDevice.findById(networkDeviceId);
    if (!networkDevice) return res.status(404).json({ message: 'Network device not found' });

    // Update network device with current user
    const oldUser = networkDevice.currentUser || '';
    
    if (currentUser && currentUser !== oldUser) {
      // Add old user to previous users if changing
      if (oldUser) {
        networkDevice.previousUsers.push({
          name: oldUser,
          assignedDate: networkDevice.updatedAt || new Date(),
          unassignedDate: new Date()
        });
      }
      networkDevice.currentUser = currentUser;
    }

    if (errorNotes) {
      networkDevice.errorNotes = errorNotes;
    }

    if (deviceStatus) {
      networkDevice.deviceStatus = deviceStatus;
    }

    networkDevice.updatedAt = new Date();
    await networkDevice.save();

    // Create device history record
    const deviceHistory = new DeviceHistory({
      asset: assetId,
      networkDevice: networkDeviceId,
      previousUser: oldUser,
      currentUser: currentUser || oldUser,
      errorNotes: errorNotes || '',
      deviceStatus: deviceStatus || 'Working',
      notes: notes || '',
      recordedBy: req.user?.fullName || 'System'
    });

    await deviceHistory.save();

    // Add to asset history
    const asset = await Asset.findById(assetId);
    if (asset) {
      asset.history.push({
        action: 'Device Usage Recorded',
        user: req.user?.fullName || 'System',
        details: `Device ${networkDevice.name} usage recorded. User: ${currentUser || oldUser}${errorNotes ? '. Error: ' + errorNotes : ''}`
      });
      await asset.save();
    }

    // Log audit
    if (req.user) {
      await AuditLog.create({
        user: req.user.fullName,
        category: 'Device',
        action: 'Record Usage',
        itemId: networkDeviceId,
        details: `Recorded usage for device ${networkDevice.name} on asset ${assetId}`
      });
    }

    res.status(201).json({
      message: 'Device usage recorded successfully',
      deviceHistory,
      networkDevice
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Get device history
exports.getDeviceHistory = async (req, res) => {
  try {
    const { deviceId, assetId } = req.query;
    const filter = {};

    if (deviceId) filter.networkDevice = deviceId;
    if (assetId) filter.asset = assetId;

    const history = await DeviceHistory.find(filter)
      .populate('asset', 'name mpitNumber')
      .populate('networkDevice', 'name ipAddress')
      .sort({ createdAt: -1 });

    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get device history for asset
exports.getAssetDeviceHistory = async (req, res) => {
  try {
    const { assetId } = req.params;
    const history = await DeviceHistory.find({ asset: assetId })
      .populate('networkDevice', 'name ipAddress type')
      .sort({ createdAt: -1 });

    res.json(history);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Link device to asset
exports.linkDeviceToAsset = async (req, res) => {
  try {
    const { assetId } = req.params;
    const { networkDeviceId } = req.body;

    const asset = await Asset.findById(assetId);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });

    const networkDevice = await NetworkDevice.findById(networkDeviceId);
    if (!networkDevice) return res.status(404).json({ message: 'Network device not found' });

    // Add device to asset if not already linked
    if (!asset.associatedNetworkDevices.includes(networkDeviceId)) {
      asset.associatedNetworkDevices.push(networkDeviceId);
      await asset.save();
    }

    // Set asset reference in device
    networkDevice.asset = assetId;
    await networkDevice.save();

    res.json({ message: 'Device linked to asset successfully', asset, networkDevice });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Unlink device from asset
exports.unlinkDeviceFromAsset = async (req, res) => {
  try {
    const { assetId, deviceId } = req.params;

    const asset = await Asset.findById(assetId);
    if (!asset) return res.status(404).json({ message: 'Asset not found' });

    asset.associatedNetworkDevices = asset.associatedNetworkDevices.filter(
      id => !id.equals(deviceId)
    );
    await asset.save();

    const networkDevice = await NetworkDevice.findById(deviceId);
    if (networkDevice) {
      networkDevice.asset = null;
      await networkDevice.save();
    }

    res.json({ message: 'Device unlinked from asset successfully' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};
