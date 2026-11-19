const CONFIG = {
  SHEET_NAME: '0.4. Data',
  STATUS_COL: 24, // X
  CLIENT_REQ_ID_COL: 25, // Y
  DATA_END_COL: 11, // K
  NAME_INDEX: 1, // B
  PHONE_INDEX: 3, // D
  ADDRESS_INDEXES: [9, 7, 6], // J, H, G
  PRODUCT_INDEX: 10, // K
  ALLOWED_PRODUCTS: ['VSTEP B1 + B2'],
  HEADER_ROW: 1,
  DATA_START_ROW: 2,
  CUTOFF_PROPERTY_KEY: 'ZNS_PULL_CUTOVER_LAST_ROW',
  READY_STATUS: 'Sẵn sàng',
  SKIP_STATUS: 'Bỏ qua',
  DUPLICATE_STATUS: 'Trùng dòng',
  INVALID_STATUS: 'Lỗi dữ liệu',
  TRIGGER_MINUTES: 1,
};

function startAutomaticZns() {
  const sheet = getSheet_();
  const lastRow = getLastDataRow_(sheet);
  PropertiesService.getScriptProperties().setProperty(
    CONFIG.CUTOFF_PROPERTY_KEY,
    String(lastRow)
  );

  installProcessingTrigger_();
  showToast_(
    'Đã bật chế độ tự động. Mốc dữ liệu cũ đến dòng ' + lastRow + '. Từ giờ trở đi, Apps Script sẽ quét mỗi ' + CONFIG.TRIGGER_MINUTES + ' phút. Lần quét tiếp theo dự kiến lúc ' + formatNextScanTime_() + '.',
    'ZNS Pull'
  );
}

function stopAutomaticZns() {
  const deletedCount = deleteProcessingTriggers_();
  showToast_(
    deletedCount > 0
      ? 'Đã tắt chế độ tự động và xóa ' + deletedCount + ' trigger quét.'
      : 'Hiện không có trigger tự động nào để tắt.',
    'ZNS Pull'
  );
}

function processAutomaticZnsScan() {
  return scanRowsForZns_(false);
}

function processZnsNow() {
  return scanRowsForZns_(false);
}

function processExistingUnmarkedRows() {
  return scanRowsForZns_(true);
}

function inspectCurrentRow() {
  const sheet = getSheet_();
  const rowNumber = sheet.getActiveCell().getRow();
  if (rowNumber < CONFIG.DATA_START_ROW) {
    throw new Error('Hãy chọn một dòng dữ liệu.');
  }

  const row = sheet.getRange(rowNumber, 1, 1, CONFIG.DATA_END_COL).getValues()[0];
  Logger.log({
    rowNumber: rowNumber,
    fullName: readText_(row[CONFIG.NAME_INDEX]),
    to: toZnsPhone_(row[CONFIG.PHONE_INDEX]),
    sdt: toLocalPhone_(row[CONFIG.PHONE_INDEX]),
    dia_chi: buildAddress_(row),
    sanphamua: readText_(row[CONFIG.PRODUCT_INDEX]),
  });

  showToast_('Đã ghi thông tin dòng ' + rowNumber + ' vào Logs.', 'ZNS Pull');
}

function inspectLastDataRows() {
  const sheet = getSheet_();
  const physicalLastRow = sheet.getLastRow();
  const detectedLastRow = getLastDataRow_(sheet);
  const startRow = Math.max(CONFIG.DATA_START_ROW, detectedLastRow - 5);
  const rowCount = Math.max(detectedLastRow - startRow + 1, 1);
  const values = sheet
    .getRange(startRow, 1, rowCount, CONFIG.DATA_END_COL)
    .getValues();

  const summary = values.map((row, index) => {
    const rowNumber = startRow + index;
    const nonEmptyCells = [];

    row.forEach((cell, columnIndex) => {
      const text = readText_(cell);
      if (text) {
        nonEmptyCells.push({
          column: columnNumberToLetter_(columnIndex + 1),
          value: text,
          countsAsBusinessData: isBusinessCellValue_(cell),
        });
      }
    });

    return {
      rowNumber: rowNumber,
      hasBusinessData: row.some((cell) => isBusinessCellValue_(cell)),
      hasRequiredData: hasRequiredBusinessData_(row),
      nonEmptyCells: nonEmptyCells,
    };
  });

  Logger.log({
    physicalLastRow: physicalLastRow,
    detectedLastRow: detectedLastRow,
    inspectedRange: 'A' + startRow + ':' + columnNumberToLetter_(CONFIG.DATA_END_COL) + (startRow + rowCount - 1),
    rows: summary,
  });

  showToast_(
    'Đã ghi debug dòng cuối vào Logs. physicalLastRow=' + physicalLastRow + ', detectedLastRow=' + detectedLastRow,
    'ZNS Pull'
  );
}

function scanRowsForZns_(ignoreCutoff) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);

  try {
    const sheet = getSheet_();
    const lastRow = getLastDataRow_(sheet);
    if (lastRow < CONFIG.DATA_START_ROW) {
      const emptySummary = buildProcessingSummary_(0, 0, 0, 0, 0, 0, ignoreCutoff);
      showToast_('Sheet chưa có dòng dữ liệu nào để xử lý.', 'ZNS Pull');
      return emptySummary;
    }

    const cutoffLastRow = Number(
      PropertiesService.getScriptProperties().getProperty(CONFIG.CUTOFF_PROPERTY_KEY) ||
        String(CONFIG.HEADER_ROW)
    );

    const rowCount = lastRow - CONFIG.HEADER_ROW;
    const values = sheet
      .getRange(CONFIG.DATA_START_ROW, 1, rowCount, CONFIG.CLIENT_REQ_ID_COL)
      .getValues();

    let readyCount = 0;
    let skippedProductCount = 0;
    let duplicateCount = 0;
    let invalidCount = 0;
    let skippedCount = 0;

    for (let index = 0; index < values.length; index++) {
      const rowNumber = CONFIG.DATA_START_ROW + index;
      if (!ignoreCutoff && rowNumber <= cutoffLastRow) {
        skippedCount++;
        continue;
      }

      const row = values[index];
      const currentStatus = readText_(row[CONFIG.STATUS_COL - 1]);
      if (currentStatus) {
        applyStatusStyle_(sheet, rowNumber, currentStatus);
        skippedCount++;
        continue;
      }

      const productName = readText_(row[CONFIG.PRODUCT_INDEX]);
      if (productName && !isAllowedProduct_(productName)) {
        setStatus_(sheet, rowNumber, CONFIG.SKIP_STATUS);
        skippedProductCount++;
        continue;
      }

      const fullName = readText_(row[CONFIG.NAME_INDEX]);
      const rawPhone = readText_(row[CONFIG.PHONE_INDEX]);
      const address = buildAddress_(row);

      if (!fullName || !rawPhone || !productName || !address) {
        setStatus_(sheet, rowNumber, CONFIG.INVALID_STATUS + ': thiếu trường bắt buộc');
        invalidCount++;
        continue;
      }

      if (!toZnsPhone_(rawPhone)) {
        setStatus_(sheet, rowNumber, CONFIG.INVALID_STATUS + ': số điện thoại không hợp lệ');
        invalidCount++;
        continue;
      }

      // Only treat the immediately preceding row as duplicate if it was an eligible product
      const previousRow = index > 0 ? values[index - 1] : null;
      const previousPhone =
        previousRow && isAllowedProduct_(readText_(previousRow[CONFIG.PRODUCT_INDEX]))
          ? readText_(previousRow[CONFIG.PHONE_INDEX])
          : '';
      if (isAdjacentDuplicate_(rawPhone, previousPhone)) {
        setStatus_(sheet, rowNumber, CONFIG.DUPLICATE_STATUS);
        duplicateCount++;
        continue;
      }

      setStatus_(sheet, rowNumber, CONFIG.READY_STATUS);
      sheet
        .getRange(rowNumber, CONFIG.CLIENT_REQ_ID_COL)
        .setValue(buildClientRequestId_(rowNumber));
      readyCount++;
    }

    const summary = buildProcessingSummary_(
      readyCount,
      skippedProductCount,
      duplicateCount,
      invalidCount,
      skippedCount,
      lastRow,
      ignoreCutoff
    );

    showToast_(summary.message, 'ZNS Pull');
    return summary;
  } finally {
    lock.releaseLock();
  }
}

function installProcessingTrigger_() {
  deleteProcessingTriggers_();

  ScriptApp.newTrigger('processAutomaticZnsScan').timeBased().everyMinutes(CONFIG.TRIGGER_MINUTES).create();
}

function deleteProcessingTriggers_() {
  const handlers = ScriptApp.getProjectTriggers().filter((trigger) => {
    return trigger.getHandlerFunction() === 'processAutomaticZnsScan';
  });

  handlers.forEach((trigger) => ScriptApp.deleteTrigger(trigger));
  return handlers.length;
}

function getSheet_() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) {
    throw new Error('Không tìm thấy sheet: ' + CONFIG.SHEET_NAME);
  }

  return sheet;
}

function getLastDataRow_(sheet) {
  const physicalLastRow = sheet.getLastRow();
  if (physicalLastRow < CONFIG.DATA_START_ROW) {
    return CONFIG.HEADER_ROW;
  }

  const rowCount = physicalLastRow - CONFIG.HEADER_ROW;
  const values = sheet
    .getRange(CONFIG.DATA_START_ROW, 1, rowCount, CONFIG.DATA_END_COL)
    .getValues();

  for (let index = values.length - 1; index >= 0; index--) {
    if (hasRequiredBusinessData_(values[index])) {
      return CONFIG.DATA_START_ROW + index;
    }
  }

  return CONFIG.HEADER_ROW;
}

function setStatus_(sheet, rowNumber, status) {
  const statusCell = sheet.getRange(rowNumber, CONFIG.STATUS_COL);
  statusCell.setValue(status);
  applyStatusStyle_(sheet, rowNumber, status);
}

function applyStatusStyle_(sheet, rowNumber, status) {
  const statusCell = sheet.getRange(rowNumber, CONFIG.STATUS_COL);
  const style = getStatusStyle_(status);
  statusCell
    .setBackground(style.background)
    .setFontColor(style.fontColor)
    .setFontWeight(style.fontWeight);
}

function getStatusStyle_(status) {
  const text = readText_(status);

  if (!text) {
    return {
      background: '#ffffff',
      fontColor: '#000000',
      fontWeight: 'normal',
    };
  }

  if (text === CONFIG.READY_STATUS) {
    return {
      background: '#fff2cc',
      fontColor: '#7f6000',
      fontWeight: 'bold',
    };
  }

  if (text === CONFIG.SKIP_STATUS) {
    return {
      background: '#efefef',
      fontColor: '#666666',
      fontWeight: 'normal',
    };
  }

  if (text === CONFIG.DUPLICATE_STATUS) {
    return {
      background: '#fce5cd',
      fontColor: '#783f04',
      fontWeight: 'bold',
    };
  }

  if (text.indexOf(CONFIG.INVALID_STATUS) === 0 || text.indexOf('LOI') === 0) {
    return {
      background: '#f4cccc',
      fontColor: '#990000',
      fontWeight: 'bold',
    };
  }

  if (text === 'Đã gửi') {
    return {
      background: '#d9ead3',
      fontColor: '#274e13',
      fontWeight: 'bold',
    };
  }

  return {
    background: '#d9eaf7',
    fontColor: '#0b5394',
    fontWeight: 'normal',
  };
}

function isAllowedProduct_(productName) {
  const text = readText_(productName).toLowerCase();
  if (!text) {
    return false;
  }
  if (!CONFIG.ALLOWED_PRODUCTS || CONFIG.ALLOWED_PRODUCTS.length === 0) {
    return true;
  }
  return CONFIG.ALLOWED_PRODUCTS.some((keyword) => {
    return text.indexOf(String(keyword).toLowerCase()) !== -1;
  });
}

function isBusinessCellValue_(value) {
  const text = readText_(value);
  if (!text) {
    return false;
  }

  return text !== '-';
}

function hasRequiredBusinessData_(row) {
  const fullName = readText_(row[CONFIG.NAME_INDEX]);
  const rawPhone = readText_(row[CONFIG.PHONE_INDEX]);
  const productName = readText_(row[CONFIG.PRODUCT_INDEX]);
  const address = buildAddress_(row);

  return Boolean(fullName && rawPhone && productName && address);
}

function buildClientRequestId_(rowNumber) {
  return 'edmicro_' + rowNumber + '_' + new Date().getTime();
}

function isAdjacentDuplicate_(currentPhone, previousPhone) {
  const currentLocal = toLocalPhone_(currentPhone);
  const previousLocal = toLocalPhone_(previousPhone);
  return Boolean(currentLocal && previousLocal && currentLocal === previousLocal);
}

function toZnsPhone_(value) {
  const digits = extractDigits_(value);
  if (!digits) {
    return '';
  }

  if (digits.startsWith('84') && digits.length >= 11) {
    return digits;
  }

  if (digits.startsWith('0') && digits.length >= 10) {
    return '84' + digits.substring(1);
  }

  if (digits.length === 9) {
    return '84' + digits;
  }

  return '';
}

function toLocalPhone_(value) {
  const digits = extractDigits_(value);
  if (!digits) {
    return '';
  }

  if (digits.startsWith('0') && digits.length >= 10) {
    return digits;
  }

  if (digits.startsWith('84') && digits.length >= 11) {
    return '0' + digits.substring(2);
  }

  if (digits.length === 9) {
    return '0' + digits;
  }

  return '';
}

function buildAddress_(row) {
  return CONFIG.ADDRESS_INDEXES
    .map((index) => readText_(row[index]))
    .filter(Boolean)
    .join(', ');
}

function extractDigits_(value) {
  return readText_(value).replace(/\D/g, '');
}

function readText_(value) {
  return String(value || '').trim();
}

function columnNumberToLetter_(columnNumber) {
  let dividend = columnNumber;
  let columnName = '';

  while (dividend > 0) {
    const modulo = (dividend - 1) % 26;
    columnName = String.fromCharCode(65 + modulo) + columnName;
    dividend = Math.floor((dividend - modulo) / 26);
  }

  return columnName;
}

function buildProcessingSummary_(
  readyCount,
  skippedProductCount,
  duplicateCount,
  invalidCount,
  skippedCount,
  lastRow,
  ignoreCutoff
) {
  const mode = ignoreCutoff ? 'thủ công cho các dòng chưa đánh dấu' : 'tự động cho dòng mới';
  return {
    mode: mode,
    readyCount: readyCount,
    skippedProductCount: skippedProductCount,
    duplicateCount: duplicateCount,
    invalidCount: invalidCount,
    skippedCount: skippedCount,
    lastRow: lastRow,
    message:
      'Chế độ ' + mode + ': Sẵn sàng=' + readyCount +
      ', Bỏ qua=' + skippedProductCount +
      ', Trùng dòng=' + duplicateCount +
      ', Lỗi dữ liệu=' + invalidCount +
      ', Đã xử lý trước=' + skippedCount +
      '. Lần quét tiếp theo: ' + formatNextScanTime_() + '.',
  };
}

function formatNextScanTime_() {
  const nextScan = new Date(Date.now() + CONFIG.TRIGGER_MINUTES * 60 * 1000);
  const timeZone = SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone();
  return Utilities.formatDate(nextScan, timeZone, 'HH:mm:ss dd/MM/yyyy');
}

function showToast_(message, title) {
  try {
    SpreadsheetApp.getActiveSpreadsheet().toast(message, title || 'Thông báo', 8);
  } catch (error) {
    Logger.log({
      level: 'info',
      title: title || 'Thông báo',
      message: message,
      error: String(error),
    });
  }
}
