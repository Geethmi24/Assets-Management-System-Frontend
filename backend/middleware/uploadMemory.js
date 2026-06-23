const multer = require('multer');
const path = require('path');

// Memory storage keeps the uploaded file in `req.file.buffer` as a Buffer
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const fileExt = path.extname(file.originalname).toLowerCase();
  const isValidExt = fileExt === '.xlsx';
  const allowedMimes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/octet-stream',
    'application/zip',
    'application/x-zip-compressed',
  ];

  if (isValidExt && allowedMimes.includes(file.mimetype)) {
    return cb(null, true);
  }

  if (isValidExt) {
    // Accept based on extension even if mimetype is not recognized
    return cb(null, true);
  }

  cb(new Error('Invalid file type. Only .xlsx files are allowed.'));
};

const uploadMemory = multer({ storage, fileFilter, limits: { fileSize: 12 * 1024 * 1024 } });

module.exports = uploadMemory;
