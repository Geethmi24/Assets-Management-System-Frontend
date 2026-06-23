const Asset = require('../models/Asset');
const xlsx = require('xlsx');

exports.exportAssets = async (req, res) => {
  try {
    const assets = await Asset.find().populate('assignedEmployee');
    const data = assets.map((asset) => ({
      mpitNumber: asset.mpitNumber,
      name: asset.name,
      tagId: asset.tagId,
      brand: asset.brand,
      model: asset.model,
      category: asset.category,
      serialNumber: asset.serialNumber,
      purchaseDate: asset.purchaseDate,
      warrantyExpireDate: asset.warrantyExpireDate,
      warrantyCompany: asset.warrantyCompany,
      billCompany: asset.billCompany,
      price: asset.price,
      department: asset.department,
      location: asset.location,
      assignedEmployee: asset.assignedEmployee?.fullName || '',
      currentUser: asset.currentUser,
      status: asset.status,
      condition: asset.condition,
      notes: asset.notes,
      itemInfo: asset.itemInfo,
      processor: asset.processor,
      ram: asset.ram,
      hdd: asset.hdd,
      ssd: asset.ssd,
      monitor: asset.monitor,
      keyboard: asset.keyboard,
      mouse: asset.mouse,
      os: asset.os,
      ups: asset.ups,
    }));

    const worksheet = xlsx.utils.json_to_sheet(data);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Assets');
    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Disposition', 'attachment; filename=assets-export.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buffer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
