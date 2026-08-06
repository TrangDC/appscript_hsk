// Đảm bảo cấu trúc ô đúng (text align, thừa thiếu dấu cách)
// Tạo câu hỏi tương tự xong thì trả về đường dẫn file sheet.

// Hàm lấy dữ liệu JSON
function getJsonData(spreadsheetId) {
  try {
    // Luôn ưu tiên đọc từ file JSON mới nhất để đảm bảo dữ liệu cập nhật
    Logger.log("Tìm file JSON từ ID...");
    var fileId = PropertiesService.getScriptProperties().getProperty('latestJsonFileId');
    if (!fileId) {
      throw new Error('Không tìm thấy ID file JSON trong ScriptProperties. Hãy chạy Tạo File JSON trước.');
    }

    var file = DriveApp.getFileById(fileId);
    Logger.log("Đọc file JSON: " + file.getName() + " (URL: " + file.getUrl() + ")");
    var jsonContent = file.getBlob().getDataAsString();
    var excelData = JSON.parse(jsonContent);

    return { excelData: excelData };
  } catch (e) {
    Logger.log('Lỗi khi lấy dữ liệu JSON: ' + e.message);
    throw e;
  }
}

// Hàm xử lý lựa chọn từ giao diện và tìm kiếm từ vựng (ĐÃ SỬA ĐỔI)
function processSelections(spreadsheetId, selectionData) {
  // === WHEN TESTING ===
  // Comment out the real selectionData lines and uncomment/use these:
  // const sheetName = "HSK5"; // Use a valid sheet name
  // const selectedBaiRaw = "19"; // Use the lesson number as a string
  // const selectedChuDeRaw = "19 - Ẩm thực"; // Use the full topic string including number prefix
  // === END TESTING SECTION ===

  // === WHEN USING ACTUAL INPUT FROM DIALOG ===
  // Uncomment these lines and comment out the testing lines above
  Logger.log(`Processing selections: ${JSON.stringify(selectionData)}`);
  if (!selectionData || !selectionData.cap || !selectionData.bai || !selectionData.chuDe) {
    Logger.log("Error: Invalid selection data received.");
    return { success: false, data: null, message: "Dữ liệu lựa chọn không hợp lệ từ giao diện." };
  }
  const sheetName = selectionData.cap;
  const selectedBaiRaw = selectionData.bai; // This is just the number string, e.g., "19"
  const selectedChuDeRaw = selectionData.chuDe; // This is the full string, e.g., "19 - Ẩm thực"
  
  // === END ACTUAL INPUT SECTION ===

  // --- Normalize Inputs ---
  const selectedBai = normalizeSttBai_(selectedBaiRaw);
  let selectedTopicNormalized = "";
  const chuDeParts = selectedChuDeRaw.split(' - ');
  if (chuDeParts.length > 1) {
    selectedTopicNormalized = normalizeString_(chuDeParts.slice(1).join(' - '));
  } else {
    selectedTopicNormalized = normalizeString_(selectedChuDeRaw);
  }

  if (!selectedTopicNormalized) {
    Logger.log(`Error: Could not extract valid topic name from "${selectedChuDeRaw}".`);
    return { success: false, data: null, message: `Không thể xác định tên chủ đề hợp lệ từ "${selectedChuDeRaw}".` };
  }

  Logger.log(`Searching for: Cấp='${sheetName}', Bài='${selectedBai}', Chủ đề (normalized)='${selectedTopicNormalized}'`);

  try {
    // --- Access Spreadsheet and Sheet ---
    const ss = SpreadsheetApp.openById(spreadsheetId);
    const sheet = ss.getSheetByName(sheetName);

    if (!sheet) {
      Logger.log(`Error: Sheet "${sheetName}" not found.`);
      return { success: false, data: null, message: `Không tìm thấy sheet có tên "${sheetName}".` };
    }

    // --- RE-READ JSON DATA ---
    let jsonData;
    try {
      const jsonDataResult = getJsonData(); // Không cần truyền spreadsheetId ở đây nữa nếu getJsonData không dùng
      if (!jsonDataResult || !jsonDataResult.excelData) {
        throw new Error("Không thể tải dữ liệu JSON từ backend.");
      }
      jsonData = jsonDataResult.excelData;
    } catch (jsonError) {
      Logger.log(`Error re-reading JSON data: ${jsonError.message}`);
      return { success: false, data: null, message: `Không thể tải dữ liệu cấu hình. Vui lòng thử lại.` };
    }

    // --- Get start_row and end_row ---
    const lessonData = jsonData[sheetName] && jsonData[sheetName][selectedBai];
    let maDVKTFromExcel = lessonData.maDVKT || ""; // Đổi thành let // Lấy mã ĐVKT từ JSON đã lưu
    if (!lessonData) {
      Logger.log(`Error: Lesson "${selectedBai}" not found in sheet "${sheetName}" within JSON data.`);
      return { success: false, data: null, message: `Không tìm thấy bài "${selectedBai}" trong sheet "${sheetName}".` };
    }

    const startRow = lessonData.start_row;
    const endRow = lessonData.end_row;

    if (!startRow || !endRow) {
      Logger.log(`Error: Missing start_row or end_row for lesson "${selectedBai}" in sheet "${sheetName}". startRow=${startRow}, endRow=${endRow}`);
      return { success: false, data: null, message: `Thiếu thông tin dòng bắt đầu hoặc dòng kết thúc cho bài "${selectedBai}".` };
    }

    Logger.log(`Using data range from Excel row ${startRow} to ${endRow} in sheet ${sheetName}.`);

    // Get all data values
    const allValues = sheet.getDataRange().getValues();

    if (allValues.length < 2) {
      Logger.log(`Warning: Sheet "${sheetName}" is empty or has only a header.`);
      return { success: false, data: null, message: `Sheet "${sheetName}" không có dữ liệu.` };
    }

    // --- Find Column Indices ---
    const headerRow = allValues[0].map(header => normalizeString_(String(header)));
    const colIndices = {
      sttBai: headerRow.indexOf("stt bài"),
      tenChuDe: headerRow.indexOf("tên chủ đề"),
      tuVung: headerRow.indexOf(normalizeString_("Từ vựng")), // Chỉ cần cột này và tên chủ đề
      maDVKT: headerRow.indexOf("mã đvkt") // THÊM DÒNG NÀY
    };

    // Validate required columns
    if (colIndices.tenChuDe === -1) {
      Logger.log(`Error: Missing 'tên chủ đề' column in sheet "${sheetName}". Indices: ${JSON.stringify(colIndices)}`);
      return { success: false, data: null, message: `Thiếu cột 'tên chủ đề' trong sheet "${sheetName}". Không thể lọc dữ liệu.` };
    }
    if (colIndices.tuVung === -1) {
       Logger.log(`Error: Missing 'Từ vựng' column in sheet "${sheetName}". Indices: ${JSON.stringify(colIndices)}`);
       return { success: false, data: null, message: `Thiếu cột 'Từ vựng' trong sheet "${sheetName}". Không thể lấy dữ liệu.` };
    }

    // --- Filter Data ---
    const vocabularyList = []; 
    
    // Định nghĩa các từ khóa "Đặc biệt" (Do bạn tự đặt khi tạo JSON)
    // Dựa theo log của bạn, từ khóa đang là "no hsk topic"
    const SPECIAL_TOPICS = ["no hsk topic", "tất cả chủ đề", "all topics"];

    for (let excelRowIndex = startRow; excelRowIndex <= endRow; excelRowIndex++) {
      const arrayIndex = excelRowIndex - 1;
      if (arrayIndex < 0 || arrayIndex >= allValues.length) {
        continue;
      }

      const currentRow = allValues[arrayIndex];

      if (colIndices.maDVKT !== -1 && maDVKTFromExcel === "") {
        const rowMaDVKT = currentRow[colIndices.maDVKT];
        if (rowMaDVKT && String(rowMaDVKT).trim() !== "") {
          maDVKTFromExcel = String(rowMaDVKT).trim();
        }
      }
      
      // Lấy dữ liệu cột chủ đề trong sheet (Thường là rỗng với file của bạn)
      const tenChuDeSheetRaw = currentRow[colIndices.tenChuDe];
      const tenChuDeSheetNormalized = normalizeString_(tenChuDeSheetRaw);

      // --- SỬA ĐỔI TẠI ĐÂY ---
      
      // 1. Kiểm tra xem người dùng có đang chọn cái chủ đề "ảo" (No HSK topic) không?
      // selectedTopicNormalized lấy từ log của bạn là 'no hsk topic'
      var isSpecialSelection = SPECIAL_TOPICS.includes(selectedTopicNormalized);

      // 2. Logic lấy dữ liệu:
      // - Nếu tên trong sheet khớp với tên chọn (Logic cũ)
      // - HOẶC Nếu là chủ đề đặc biệt (Lấy tất cả, bất chấp cột chủ đề trong sheet là gì)
      if (tenChuDeSheetNormalized === selectedTopicNormalized || isSpecialSelection) {
        
        // Lấy giá trị từ cột 'Từ vựng'
        const tuVungValue = currentRow[colIndices.tuVung];

        // Chỉ thêm vào danh sách nếu giá trị không rỗng
        if (tuVungValue && String(tuVungValue).trim() !== "") {
           vocabularyList.push(String(tuVungValue).trim());
        }
      }
    }

    // --- Process Results ---
    if (vocabularyList.length === 0) {
      Logger.log(`No vocabulary found for Chủ đề "${selectedTopicNormalized}" within rows ${startRow}-${endRow} in sheet "${sheetName}".`);
      return { success: false, data: null, message: `Không tìm thấy từ vựng nào khớp với Chủ đề "${selectedChuDeRaw}" (Bài ${selectedBai}) trong cấp ${sheetName}.` };
    }

    Logger.log(`Found ${vocabularyList.length} vocabulary words.`);
    // Log danh sách các chuỗi từ vựng
    Logger.log(`Vocabulary List Found: ${JSON.stringify(vocabularyList, null, 2)}`);

    var jwtToken = PropertiesService.getScriptProperties().getProperty(OPENAI_JWT_PROPERTY_NAME) || "";

    var legacyReference = null;
    if (selectionData.referenceSheetUrl) {
      try {
        legacyReference = extractLegacyReferenceSummary_(selectionData.referenceSheetUrl, {
          comboMode: selectionData.comboMode || 0,
          coreLevel: selectionData.cap || ""
        }, jwtToken);
        Logger.log(`Legacy reference parsed: ${JSON.stringify(summarizeLegacyReferenceForLog_(legacyReference))}`);
      } catch (legacyError) {
        Logger.log(`Error parsing legacy reference sheet: ${legacyError.message}`);
        return {
          success: false,
          data: null,
          message: `Không thể đọc file sheet bài tập cũ: ${legacyError.message}`
        };
      }
    }

    // Tạo object options để truyền đi
    const options = {
      comboMode: selectionData.comboMode || 0, // 1: Vocab, 2: Grammar, 0: HSK5/Default
      pdfLink: selectionData.pdfLink || "",
      maDVKT: maDVKTFromExcel,
      legacyReference: legacyReference
    };

    Logger.log(`Ma dvkt: ${maDVKTFromExcel}`)

    // ----- GỌI HÀM createSheets -----
    // Tạo tên cho sheet mới dựa trên lựa chọn
    const newSheetName = `${sheetName} - ${selectedChuDeRaw}`; // Ví dụ: "HSK5 - 19 - Ẩm thực"
    Logger.log(`Attempting to call createSheets with name: "${newSheetName}" and ${vocabularyList.length} words.`);

    let newSheetUrl = null;
    try {
      // Gọi hàm createSheets
      // Hàm createSheets sẽ trả về URL của sheet mới nếu thành công
      let newSheetUrl = createSheets(newSheetName, vocabularyList, options); 
      if (newSheetUrl) {
        Logger.log(`New sheet URL: ${newSheetUrl}`);
        // Trả về kết quả thành công cùng với URL của sheet mới
        return {
            success: true,
            data: {
                vocabularyList: vocabularyList, // Vẫn giữ lại danh sách từ vựng nếu cần
                newSheetUrl: newSheetUrl        // URL của sheet mới tạo
            },
            message: `Đã tìm thấy ${vocabularyList.length} từ vựng và tạo thành công Google Sheet bài tập.`
        };
      } else {
        // Trường hợp createSheets chạy xong nhưng không trả về URL (lỗi logic trong createSheets?)
        throw new Error("Hàm createSheets đã chạy xong nhưng không trả về URL.");
      }
    } catch (createSheetError) {
      Logger.log(`Error calling createSheets: ${createSheetError.message}\n${createSheetError.stack}`);
      // Thông báo lỗi cụ thể cho người dùng
      SpreadsheetApp.getUi().alert('Lỗi Tạo Sheet', `Tìm thấy ${vocabularyList.length} từ vựng, nhưng đã xảy ra lỗi khi tạo Google Sheet mới: ${createSheetError.message}`);
      // Trả về kết quả thất bại, nhưng vẫn có thể kèm theo danh sách từ vựng đã tìm thấy
      return {
        success: false,
        data: {
           vocabularyList: vocabularyList // Vẫn cung cấp danh sách từ đã tìm được
        },
        message: `Tìm thấy ${vocabularyList.length} từ vựng, nhưng lỗi khi tạo Google Sheet mới: ${createSheetError.message}`
      };
    }

  } catch (error) {
    Logger.log(`Error in processSelections: ${error.message}\n${error.stack}`);
    return { success: false, data: null, message: `Đã xảy ra lỗi khi xử lý yêu cầu: ${error.message}` };
  }
}

// ==================================================
// Make sure these helper functions are also present
// in your Code.gs file from previous steps
// ==================================================

/**
 * Helper function to normalize string values (lowercase, trim, remove extra spaces).
 * Handles null or undefined inputs.
 *
 * @param {any} value The value to normalize.
 * @return {string} The normalized string, or "" if input is null/undefined.
 */
function normalizeString_(value) {
  if (value === null || value === undefined) {
    return "";
  }
  // Replace various whitespace characters (including non-breaking space) with a regular space
  return String(value).replace(/[\s\u00A0]+/g, ' ').trim().toLowerCase();
}

/**
 * Helper function to normalize 'STT Bài' values from the sheet.
 * Converts to string, trims, and removes potential ".0" if it was stored as a number.
 *
 * @param {any} value The value from the 'STT Bài' column.
 * @return {string} The normalized string representation of the lesson number.
 */
function normalizeSttBai_(value) {
   if (value === null || value === undefined || value === "") {
    return "";
  }
  let strValue = String(value).trim();
  // Remove ".0" ending if it exists (handles numbers like 9.0)
  if (strValue.endsWith(".0")) {
    strValue = strValue.substring(0, strValue.length - 2);
  }
  return strValue;
}

// Hàm chính để load dữ liệu từ Google Sheets và lưu thành file JSON
function loadExcelDataAndSaveToJson(spreadsheetId) {
  try {
    var spreadsheet = SpreadsheetApp.openById(spreadsheetId);
    var sheets = spreadsheet.getSheets();
    var hskSheets = sheets.filter(sheet => sheet.getName().toUpperCase().indexOf("HSK") > -1);
    var excelData = {};
    
    if (hskSheets.length === 0) {
      Logger.log("Không tìm thấy sheet HSK nào trong Google Sheets.");
      return { error: "Không tìm thấy sheet HSK nào." };
    }
    
    var sheetNames = hskSheets.map(sheet => sheet.getName());
    Logger.log("Đã tải sheet HSK: " + sheetNames.join(", "));
    
    for (var i = 0; i < hskSheets.length; i++) {
      var sheetName = hskSheets[i].getName();
      excelData[sheetName] = populateBaiComboboxData(hskSheets[i], sheetName);
    }
    
    var totalTopics = 0;
    for (var sheet in excelData) {
      totalTopics += Object.keys(excelData[sheet]).reduce((sum, bai) => {
        return sum + (excelData[sheet][bai].topics ? excelData[sheet][bai].topics.length : 0);
      }, 0);
    }
    Logger.log("Đã tải dữ liệu Chủ đề từ tất cả các sheet: " + totalTopics + " chủ đề.");
    
    var jsonData = JSON.stringify(excelData, null, 2);
    
    var timestamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyyMMdd_HHmmss");
    var fileName = "Tong_hop_Chu_de_" + timestamp + ".json";

    // Xóa các file JSON cũ trong thư mục (tùy chọn, để tránh tích lũy file)
    var existingFiles = DriveApp.getFilesByName('Tong_hop_Chu_de_');
    while (existingFiles.hasNext()) {
      existingFiles.next().setTrashed(true);
    }

    // Tạo file JSON mới
    var file = DriveApp.createFile(fileName, jsonData, "application/json");
    Logger.log("File JSON đã được lưu: " + fileName + " tại " + file.getUrl());

    // Lưu ID file vào ScriptProperties
    PropertiesService.getScriptProperties().setProperty('latestJsonFileId', file.getId());
    // MỚI: Xóa latestJsonContent để tránh dùng bản cũ bị cache
    PropertiesService.getScriptProperties().deleteProperty('latestJsonContent');

    return {
      sheets: sheetNames,
      excelData: excelData,
      jsonFileUrl: file.getUrl(),
      jsonContent: jsonData
    };
  } catch (e) {
    Logger.log("Lỗi xử lý hoặc lưu file JSON: " + e.message);
    return { error: "Lỗi xử lý hoặc lưu file JSON: " + e.message };
  }
}

// Hàm xử lý dữ: Hàm xử lý dữ liệu từ một sheet
function populateBaiComboboxData(sheet, sheetName) {
  try {
    var data = sheet.getDataRange().getValues();
    var topicColumnHeader = "tên chủ đề";
    var lessonNumColumnHeader = "stt bài";
    var maDVKTHeader = "mã đvkt"; // Thêm header này
    
    var headerRow = data[0];
    var topicColumnIndex = -1;
    var lessonNumColumnIndex = -1;
    var maDVKTColumnIndex = -1;
    
    for (var i = 0; i < headerRow.length; i++) {
      let headerText = headerRow[i].toString().toLowerCase().trim();
      if (headerText === topicColumnHeader) {
        topicColumnIndex = i;
      } else if (headerText === lessonNumColumnHeader) {
        lessonNumColumnIndex = i;
      } else if (headerText === maDVKTHeader) { // Tìm cột Mã ĐVKT
        maDVKTColumnIndex = i;
      }
    }
    
    // Đã sửa: Cho phép maDVKTColumnIndex tùy chọn, không bắt buộc phải có
    if (topicColumnIndex === -1 || lessonNumColumnIndex === -1) {
      Logger.log("Không tìm thấy cột 'tên chủ đề' hoặc 'stt bài' trong sheet '" + sheetName + "'.");
      return {};
    }
    
    var baiOptionsWithRanges = {};
    var currentLessonNum = null;
    var previousLessonNum = null;
    
    for (var rowIndex = 1; rowIndex < data.length; rowIndex++) {
      var lessonNumValue = data[rowIndex][lessonNumColumnIndex];
      var topicValue = data[rowIndex][topicColumnIndex];
      var maDVKTValue = maDVKTColumnIndex !== -1 ? data[rowIndex][maDVKTColumnIndex] : ""; // Lấy giá trị ĐVKT
      Logger.log("Mã ĐVKT:" + maDVKTValue);
      try {
        var lessonNumFloat = parseFloat(lessonNumValue);
        if (!isNaN(lessonNumFloat) && lessonNumFloat === Math.floor(lessonNumFloat) && lessonNumFloat >= 1) {
          currentLessonNum = parseInt(lessonNumFloat);
          
          if (currentLessonNum !== previousLessonNum) {
            if (previousLessonNum !== null) {
              baiOptionsWithRanges[previousLessonNum].end_row = rowIndex;
            }
            if (!baiOptionsWithRanges[currentLessonNum]) {
              baiOptionsWithRanges[currentLessonNum] = {
                start_row: rowIndex + 1,
                end_row: null,
                topics: [],
                maDVKT: "" // Khởi tạo rỗng
              };
            }
            previousLessonNum = currentLessonNum;
          }
        }
      } catch (e) {}
      
      if (currentLessonNum !== null && topicValue && topicValue.toString().trim() !== "") {
        var fullTopic = currentLessonNum + " - " + topicValue.toString().trim();
        baiOptionsWithRanges[currentLessonNum].topics.push(fullTopic);
      }
      if (currentLessonNum !== null && maDVKTValue && String(maDVKTValue).trim() !== "") {
        if (baiOptionsWithRanges[currentLessonNum].maDVKT === "") {
           baiOptionsWithRanges[currentLessonNum].maDVKT = String(maDVKTValue).trim();
        }
      }
    }
    
    if (currentLessonNum !== null) {
      baiOptionsWithRanges[currentLessonNum].end_row = data.length;
    }

    // ============================================================
    // PHẦN MỚI THÊM VÀO: XỬ LÝ CHO FILE THIẾU CỘT CHỦ ĐỀ
    // ============================================================
    Object.keys(baiOptionsWithRanges).forEach(function(baiKey) {
       var lessonData = baiOptionsWithRanges[baiKey];
       // Nếu bài này có dòng dữ liệu (start/end) nhưng Danh sách chủ đề lại rỗng
       if (lessonData.topics.length === 0) {
           // Tạo chủ đề mặc định: "19 - Tất cả chủ đề"
           var defaultTopic = baiKey + " - No HSK topic";
           lessonData.topics.push(defaultTopic);
       }
    });
    // ============================================================
    
    var totalTopicsInSheet = Object.keys(baiOptionsWithRanges).reduce((sum, bai) => {
      return sum + baiOptionsWithRanges[bai].topics.length;
    }, 0);
    Logger.log("Đã tải dữ liệu Chủ đề từ sheet '" + sheetName + "': " + totalTopicsInSheet + " chủ đề.");
    
    return baiOptionsWithRanges;
  } catch (e) {
    Logger.log("Lỗi đọc dữ liệu sheet '" + sheetName + "': " + e.message);
    return {};
  }
}