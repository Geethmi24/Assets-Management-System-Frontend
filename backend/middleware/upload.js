const fs = require('fs');
const multer = require('multer');
const path = require('path');

const uploadFolder = path.join(__dirname, '..', 'uploads');

// Create uploads folder automatically if it does not exist.
if (!fs.existsSync(uploadFolder)) {
  fs.mkdirSync(uploadFolder, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadFolder);
  },
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const fileFilter = (req, file, cb) => {
  const fileExt = path.extname(file.originalname).toLowerCase();
  const isValidExt = fileExt === '.xlsx';
  const allowedMimes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/octet-stream',
    'application/zip',
    'application/x-zip-compressed',
  ];
  const isValidMime = allowedMimes.includes(file.mimetype);

  if (isValidExt && isValidMime) {
    cb(null, true);
  } else if (isValidExt) {
    return cb(null, true); // Accept valid .xlsx extension even if MIME is unknown.
  }

  cb(new Error('Invalid file type. Only .xlsx files are allowed.'));
};

const upload = multer({
  storage,
  limits: {
    fileSize: 12 * 1024 * 1024, // 12MB limit
  },
  fileFilter,
});

module.exports = upload;
