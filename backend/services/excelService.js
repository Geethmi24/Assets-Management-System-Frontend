const xlsx = require('xlsx');

// Parse Excel file from buffer (not UTF-8 text)
// This prevents "encoded data was not valid for encoding utf-8" errors
exports.parseExcelFile = async (buffer) => {
  try {
    if (!buffer || buffer.length === 0) {
      throw new Error('File buffer is empty');
    }

    // Read Excel file from buffer as binary data, NOT as UTF-8 text
    const workbook = xlsx.read(buffer, { type: 'buffer' });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('Excel file contains no sheets');
    }

    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];

    // Convert sheet to JSON with empty cells set to empty string
    const rows = xlsx.utils.sheet_to_json(worksheet, { defval: '' });

    // Extract dynamic column names from first row
    const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

    return {
      rows,
      columns,
      totalRows: rows.length,
      sheetName,
    };
  } catch (error) {
    throw new Error(`Failed to parse Excel file: ${error.message}`);
  }
};

// Validate and clean Excel data
exports.validateExcelData = (rows) => {
  const validatedRows = [];
  const errors = [];

  rows.forEach((row, index) => {
    try {
      // Remove empty rows - check if any cell has data
      const hasData = Object.values(row).some((value) => value !== null && value !== undefined && String(value).trim() !== '');
      if (hasData) {
        // Clean each cell value (trim whitespace)
        const cleanedRow = {};
        Object.entries(row).forEach(([key, value]) => {
          cleanedRow[key] = value === null || value === undefined ? '' : String(value).trim();
        });
        validatedRows.push(cleanedRow);
      }
    } catch (error) {
      errors.push({
        rowNumber: index + 1,
        rowData: row,
        error: error.message,
      });
    }
  });

  return {
    validatedRows,
    errors,
    successCount: validatedRows.length,
    errorCount: errors.length,
  };
};
