const headerMap = {
  'MPIT-NO': 'mpitNumber',
  'MPIT NO': 'mpitNumber',
  'MPIT NUMBER': 'mpitNumber',
  'ASSET TAG ID': 'tagId',
  'TAG ID': 'tagId',
  'ASSET TAG': 'tagId',
  'S/R NO': 'serialNumber',
  'S/N OR C/T': 'serialNumber',
  'SERIAL NUMBER': 'serialNumber',
  'DATE': 'purchaseDate',
  'PURCHASE DATE': 'purchaseDate',
  'USER NAME': 'currentUser',
  'ASSIGNED EMPLOYEE': 'currentUser',
  'LAP/PC': 'category',
  'TAB': 'category',
  'PRINTER': 'category',
  'PHOTO COPY MACHINE': 'category',
  'POWER ADAPTER': 'itemInfo',
  'MONITOR': 'monitor',
  'PROCESSOR': 'processor',
  'HDD': 'hdd',
  'SSD/M.2': 'ssd',
  'SSD': 'ssd',
  'RAM': 'ram',
  'KEY BOARD': 'keyboard',
  'KEYBOARD': 'keyboard',
  'MOUSE': 'mouse',
  'OS': 'os',
  'UPS': 'ups',
  'MODEL': 'model',
  'BRAND': 'brand',
  'BILL COMPANY': 'billCompany',
  'WARRANTY COMPANY': 'warrantyCompany',
  'PRICE': 'price',
  'WORKING STATUS': 'status',
  'STATUS': 'status',
  'BRAND NEW': 'condition',
  'ITEM INFO': 'itemInfo',
  'LOCATION': 'location',
  'BILL DATE': 'purchaseDate',
  'EXPIRE DATE': 'warrantyExpireDate',
  'WARRANTY': 'warrantyExpireDate',
  'USER': 'currentUser',
  'CURRENT USER': 'currentUser',
  'PREVIOUS USERS': 'previousUsers',
};

const categoryMap = {
  LAP: 'Laptop',
  LAPTOP: 'Laptop',
  PC: 'Desktop',
  DESKTOP: 'Desktop',
  TABLET: 'Tablet',
  MOBILE: 'Mobile Device',
  PHONE: 'Mobile Device',
  PRINTER: 'Printer',
  ROUTER: 'Router',
  SWITCH: 'Switch',
  UPS: 'UPS',
  MONITOR: 'Monitor',
  CCTV: 'CCTV',
  SERVER: 'Server',
  'MEDICAL DEVICE': 'Medical Device',
  OTHER: 'Other',
};

const normalize = (value) => {
  if (value === null || value === undefined) return '';
  return String(value).trim();
};

const parseDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return value;
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const parseNumber = (value) => {
  const cleaned = String(value).replace(/[^0-9.-]+/g, '');
  const parsed = Number(cleaned);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const normalizeStatus = (value) => {
  const status = normalize(value).toUpperCase();
  if (status.includes('REPAIR')) return 'Repairing';
  if (status.includes('DAMAGED')) return 'Damaged';
  if (status.includes('RETIRE')) return 'Retired';
  if (status.includes('STOCK')) return 'In Stock';
  return 'Working';
};

const normalizeCondition = (value) => {
  const condition = normalize(value).toUpperCase();
  if (condition.includes('NEW') || condition.includes('BRAND')) return 'Excellent';
  if (condition.includes('GOOD')) return 'Good';
  if (condition.includes('FAIR')) return 'Fair';
  if (condition.includes('POOR')) return 'Poor';
  return 'Good';
};

const mapExcelRow = (row) => {
  const asset = {};
  for (const key in row) {
    const normalizedKey = normalize(key).toUpperCase();
    const mappedKey = headerMap[normalizedKey];
    if (!mappedKey) continue;
    let value = row[key];

    if (mappedKey === 'purchaseDate' || mappedKey === 'warrantyExpireDate') {
      value = parseDate(value);
    }

    if (mappedKey === 'price') {
      value = parseNumber(value);
    }

    if (mappedKey === 'category') {
      const normalizedValue = normalize(value).toUpperCase();
      asset.category = categoryMap[normalizedValue] || normalize(value) || 'Other';
      continue;
    }

    if (mappedKey === 'status') {
      asset.status = normalizeStatus(value);
      continue;
    }

    if (mappedKey === 'condition') {
      asset.condition = normalizeCondition(value);
      continue;
    }

    if (mappedKey === 'previousUsers') {
      asset.previousUsers = String(value).split(',').map((item) => item.trim()).filter(Boolean);
      continue;
    }

    asset[mappedKey] = value;
  }

  if (asset.currentUser && !asset.previousUsers) {
    asset.previousUsers = [];
  }

  return asset;
};

module.exports = { mapExcelRow };
