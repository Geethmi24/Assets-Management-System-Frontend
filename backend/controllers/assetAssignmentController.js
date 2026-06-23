const AssetAssignment = require('../models/AssetAssignment');

exports.assignAsset = async (req, res) => {
  try {
    console.log('AssignAsset request body:', req.body);

    const {
      employeeId,
      employeeName,
      company,
      division,
      department,
      email,
      contactNumber,
      assetId,
      assetName,
      assetCategory,
      serialNumber,
      model,
      brand,
      assignedDate,
      returnDate,
      assignedBy,
      status,
      condition,
      notes,
      branchName,
      room,
      floor,
    } = req.body;

    const missingFields = [];
    if (!employeeId) missingFields.push('Employee ID');
    if (!employeeName) missingFields.push('Employee Name');
    if (!department) missingFields.push('Department');
    if (!email) missingFields.push('Email');
    if (!contactNumber) missingFields.push('Contact Number');
    if (!assetId) missingFields.push('Asset ID');
    if (!assetName) missingFields.push('Asset Name');
    if (!assetCategory) missingFields.push('Asset Category');
    if (!serialNumber) missingFields.push('Serial Number');
    if (!model) missingFields.push('Model');
    if (!brand) missingFields.push('Brand');
    if (!assignedDate) missingFields.push('Assigned Date');
    if (!assignedBy) missingFields.push('Assigned By');
    if (!status) missingFields.push('Status');
    if (!condition) missingFields.push('Condition');

    if (missingFields.length > 0) {
      return res.status(400).json({
        message: 'Missing required fields',
        missingFields,
      });
    }

    const assignment = new AssetAssignment({
      employee: {
        employeeId,
        fullName: employeeName,
        company: company || '',
        division: division || '',
        department,
        email,
        contactNumber,
      },
      asset: {
        assetId,
        name: assetName,
        category: assetCategory,
        serialNumber,
        model,
        brand,
      },
      assignment: {
        assignedDate: new Date(assignedDate),
        returnDate: returnDate ? new Date(returnDate) : undefined,
        assignedBy,
        status,
      },
      condition: {
        condition,
        notes: notes || '',
      },
      location: {
        branchName: branchName || '',
        room: room || '',
        floor: floor || '',
      },
    });

    const savedAssignment = await assignment.save();
    console.log('Saved AssetAssignment:', savedAssignment);

    return res.status(201).json({
      message: 'Asset assignment created successfully',
      data: savedAssignment,
    });
  } catch (error) {
    console.error('assignAsset error:', error);
    return res.status(500).json({ message: 'Failed to create asset assignment', details: error.message });
  }
};

exports.getAssetAssignments = async (req, res) => {
  try {
    const assignments = await AssetAssignment.find().sort({ 'assignment.assignedDate': -1 });
    res.json(assignments);
  } catch (error) {
    console.error('getAssetAssignments error:', error);
    res.status(500).json({ message: error.message });
  }
};
