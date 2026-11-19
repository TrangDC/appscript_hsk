// File: populateData.gs

/**
 * Main dispatcher function. Iterates through all sheets in the spreadsheet
 * and calls the appropriate specific populating function based on sheet name.
 * @param {string} spreadsheetId The ID of the spreadsheet to populate.
 */

// --- Constants for Prompt Sheet ---
const PROMPT_SPREADSHEET_ID = "1QSVQhg6u8MwxabBmvfUxxdPAiQ0M6GPI86sZtVfGibY";
const PROMPT_SHEET_NAME = "Prompt_tao";
const PROMPT_SOLUTION_SHEET_NAME = "Prompt_giai";
const PROMPT_COL_DANG_BAI = 1; // Column B (index 1 in 0-based array)
const PROMPT_COL_PROMPT = 2;   // Column C (index 2 in 0-based array)

const TOC_PDF_LINKS = {
  HSK1: "https://drive.google.com/file/d/1KNWX7-HFRTQL-DRBUnGKWknsHJhxTrZm/view?usp=sharing",
  HSK2: "https://drive.google.com/file/d/1W3ZlwJT0M_3dmJyGGdvRMxqUzWJZtSxP/view?usp=drive_link",
  HSK3: "https://drive.google.com/file/d/1ZbBUZ08GT-TXFHK_wre9xqCJh0PLdZgD/view?usp=drive_link",
  HSK4_Q1: "https://drive.google.com/file/d/1sO-m35GsM9zkN2Fw-sxtMo5AXrhmwf4-/view?usp=sharing",
  HSK4_Q2: "https://drive.google.com/file/d/1c3vR-Oa2sRYYRRV0qumAk_5ceYr9lab8/view?usp=sharing"
};

function extractCoreHskLevel_(value) {
  if (!value || typeof value !== 'string') {
    return "";
  }

  var match = value.match(/HSK\s*(\d)/i);
  return match ? "HSK" + match[1] : "";
}

/**
 * Trích xuất key dùng để tra cứu PDF mục lục.
 * Hỗ trợ phân biệt các tập/cuốn (ví dụ: HSK4 (3.0) Q1 -> HSK4_Q1).
 */
function extractTocKey_(value) {
  if (!value || typeof value !== 'string') {
    return "";
  }

  var hskMatch = value.match(/HSK\s*(\d)/i);
  if (!hskMatch) {
    return "";
  }
  var baseHsk = "HSK" + hskMatch[1];

  var qMatch = value.match(/Q\s*([12])/i);
  if (qMatch) {
    return baseHsk + "_Q" + qMatch[1];
  }

  return baseHsk;
}

function getTocPdfLinkForLevel_(hskLevel) {
  var tocKey = extractTocKey_(hskLevel);
  if (!tocKey) {
    Logger.log("Cảnh báo: Không xác định được cấp HSK để chọn PDF mục lục từ chuỗi '" + hskLevel + "'.");
    return "";
  }

  var tocPdfLink = TOC_PDF_LINKS[tocKey] || TOC_PDF_LINKS[extractCoreHskLevel_(hskLevel)] || "";
  if (!tocPdfLink) {
    Logger.log("Cảnh báo: Chưa cấu hình link PDF mục lục cho key '" + tocKey + "'.");
  } else {
    Logger.log("Đã chọn PDF mục lục với key: " + tocKey);
  }

  return tocPdfLink;
}

/**
 * Fetches prompts from the specified Google Sheet.
 * @returns {Map<string, string> | null} A Map where keys are sheet names ('Dạng bài')
 * and values are prompts, or null if fetching fails.
 */
function fetchPrompts(promptName) {
  try {
    const ss = SpreadsheetApp.openById(PROMPT_SPREADSHEET_ID);
    const sheet = ss.getSheetByName(promptName);
    if (!sheet) {
      Logger.log("Error (fetchPrompts): Prompt sheet '" + promptName + "' not found in spreadsheet ID: " + PROMPT_SPREADSHEET_ID);
      return null;
    }
    const data = sheet.getDataRange().getValues();
    const promptMap = new Map();
    // Start from row 1 to skip header
    for (let i = 1; i < data.length; i++) {
      const sheetType = data[i][PROMPT_COL_DANG_BAI]; // 'Dạng bài' column
      const promptText = data[i][PROMPT_COL_PROMPT]; // 'Prompt' column
      if (sheetType && typeof sheetType === 'string' && sheetType.trim() !== "") {
        promptMap.set(sheetType.trim(), promptText || ""); // Store even if prompt is empty, use sheet type as key
      }
    }
    Logger.log("Successfully fetched " + promptMap.size + " prompts.");
    return promptMap;
  } catch (e) {
    Logger.log("Error fetching prompts: " + e);
    return null; // Return null on error
  }
}

function populateAllSheets(spreadsheetId, wordsInput, nameInput, options) {
  try {
    var ss = SpreadsheetApp.openById(spreadsheetId);
    if (!ss) {
      Logger.log("Error (populateAllSheets): Could not open spreadsheet with ID: " + spreadsheetId);
      return;
    }

    Logger.log("Starting population process for spreadsheet: " + ss.getName());
    options = options || {};
    var pdfLink = options.pdfLink || "";
    var maDVKT = options.maDVKT || "";
    var legacyReference = options.legacyReference || null;
    // --- Process nameInput ---
    let nameParts = [];
    let hskLevel = ""; // Store the first part (e.g., "HSK1")
    let combinedName = ""; // Store the combined string (e.g., "HSK1 - Nghề nghiệp")
    if (nameInput && typeof nameInput === 'string') {
        nameParts = nameInput.split(' - ');
        if (nameParts.length > 0) {
            hskLevel = nameParts[0].trim();
            if (nameParts.length > 1) {
                // Combine first and last parts
                combinedName = nameParts[0].trim() + " - " + nameParts[nameParts.length - 1].trim();
            } else {
                // If only one part, combined name is the same as the first part
                combinedName = hskLevel;
            }
        }
    }
    Logger.log("Processed HSK Level: " + hskLevel);
    Logger.log("Processed Combined Name: " + combinedName);

    // 1. XỬ LÝ ĐA LUỒNG PDF
    var pdfBlobs =[];
    
    // Lấy Blob PDF Bài học (do người dùng nhập từ menu)
    if (pdfLink) {
      var lessonBlob = getPdfBlob(pdfLink);
      if (lessonBlob) {
        pdfBlobs.push(lessonBlob);
        Logger.log("Đã tải thành công PDF Bài học.");
      }
    }

    // Lấy Blob PDF Mục lục theo cấp HSK
    var tocPdfLink = getTocPdfLinkForLevel_(hskLevel);
    if (tocPdfLink) {
      var tocBlob = getPdfBlob(tocPdfLink);
      if (tocBlob) {
        pdfBlobs.push(tocBlob);
        Logger.log("Đã tải thành công PDF Mục lục cho " + extractCoreHskLevel_(hskLevel) + ".");
      }
    }

    // --- Process wordsInput ---
    let wordsString = ""; // Store the newline-separated string of words
    if (Array.isArray(wordsInput)) {
        wordsString = wordsInput.join('\n'); // Join array elements with newline
    } else if (typeof wordsInput === 'string') {
        // If it's already a string, use it as is (or decide how to handle it)
        wordsString = wordsInput;
        Logger.log("Warning: wordsInput was a string, not an array. Using as is.");
    }
    // --- Fetch Prompts BEFORE processing sheets ---
    const prompts = fetchPrompts(PROMPT_SHEET_NAME);
    if (!prompts) {
       Logger.log("Warning: Proceeding without prompts due to fetch error.");
       // Decide if you want to stop execution here if prompts are mandatory
       // return;
    }
    // --- End Fetch Prompts ---
    var sheets = ss.getSheets(); // Get all sheets in the spreadsheet
    sheets.forEach(function(sheet) { // Iterate through each sheet
      var sheetName = sheet.getName();
      Logger.log("Processing sheet: '" + sheetName + "'");
      // Get the specific prompt for this sheet type from the map
      const specificPrompt = prompts ? (prompts.get(sheetName) || "") : ""; // Get prompt or empty string if not found or map is null
      
      try {
        // Use string matching (includes) to route to the correct handler function
      // This avoids hardcoding the exact level like "HSK1" in the case strings.
      // Dùng hàm includes để bắt các dạng bài dùng chung giữa HSK1, HSK2
      if (sheetName.includes("Chọn từ cần điền vào chỗ trống (HL)") && !sheetName.includes("HSK4")) {
          // Xử lý riêng cho HSK3 Word (nếu có suffix HSK3 Word)
          if (sheetName.includes("(HSK3) (Word)")) {
            populateHSK3_Word_FillInBlank(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
          } else {
            populateHSK1_FillInBlank_Words(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
          }
      }
      else if (sheetName.includes("Nối từ với phiên âm thích hợp")) {
          populateHSK1_MatchPinyin(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
      }
      else if (sheetName.includes("Phán đoán đúng sai") && !sheetName.includes("Grammar")) {
          // Phán đoán đúng sai từ vựng
          populateHSK1_TrueFalse(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
      }
      else if (sheetName.includes("Nghe và điền từ vào chỗ trống")) {
          populateHSK1_ListenAndFill(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
      }
      else if (sheetName.includes("Nghe và chọn đáp án đúng") && !sheetName.includes("Grammar") && !sheetName.includes("Word")) {
          // Nghe chọn đáp án HSK1/2
          populateHSK1_ListenSelect(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
      }
      // --- CÁC DẠNG NGỮ PHÁP (Grammar) HSK1/HSK2 ---
      else if (sheetName.includes("Chọn đáp án phù hợp để hoàn thành hội thoại")) {
          populateHSK1_Conversation_Grammar(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference);
      }
      else if (sheetName.includes("Phán đoán đúng sai (Grammar)")) {
          // Xử lý riêng cho HSK3 Grammar
          if (sheetName.includes("(HSK3) (Grammar)")) {
            populateHSK3_Grammar_TrueFalse(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference);
          } else {
            populateHSK1_TrueFalse_Grammar(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference);
          }
      }
      else if (sheetName.includes("Sắp xếp từ thành câu hoàn chỉnh (Grammar)")) {
          populateHSK1_ArrangeSentences_Grammar(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference);
      }
      else if (sheetName.includes("Nghe và chọn đáp án đúng (Grammar)")) {
          populateHSK1_ListenSelect_Grammar(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference);
      }
      // --- CÁC DẠNG MỚI HSK3 ---
      else if (sheetName.includes("Điền chữ Hán thích hợp") && sheetName.includes("(Word)")) {
          populateHSK3_Word_FillChineseChar(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
      }
      else if (sheetName.includes("Nghe và chọn đáp án đúng") && sheetName.includes("(Word)") && !sheetName.includes("HSK4")) {
          populateHSK3_Word_ListenSelect(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
      }
      else if (sheetName.includes("Nối câu tạo hội thoại hoàn chỉnh") && !sheetName.includes("HSK4")) {
          populateHSK3_Word_ConnectConversation(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
      }
      else if (sheetName.includes("Sắp xếp thành câu hoàn chỉnh") && !sheetName.includes("HSK4")) {
          populateHSK3_Grammar_ArrangeSentences(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference);
      }
      else if (sheetName.includes("Điền từ vào vị trí") && !sheetName.includes("HSK4")) {
          populateHSK3_Grammar_FillWordPosition(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference);
      }
      // --- CÁC DẠNG MỚI HSK4 ---
      else if (sheetName.includes("(HSK4) (Word)")) {
          if (sheetName.includes("Chọn từ cần điền vào chỗ trống")) {
            populateHSK4_Word_FillInBlank(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
          } else if (sheetName.includes("Nghe và chọn đáp án đúng")) {
            populateHSK4_Word_ListenSelect(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
          } else if (sheetName.includes("Sắp xếp thành câu hoàn chỉnh")) {
            populateHSK4_Word_ArrangeSentences(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
          } else if (sheetName.includes("Nối câu tạo hội thoại hoàn chỉnh")) {
            populateHSK4_Word_ConnectConversation(sheet, wordsString, specificPrompt, maDVKT, legacyReference);
          }
      }
      else if (sheetName.includes("(HSK4) (Grammar)")) {
          if (sheetName.includes("Phán đoán đúng sai")) {
            populateHSK4_Grammar_TrueFalse(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference);
          } else if (sheetName.includes("Sắp xếp thành câu hoàn chỉnh")) {
            populateHSK4_Grammar_ArrangeSentences(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference);
          } else if (sheetName.includes("Điền từ vào vị trí")) {
            populateHSK4_Grammar_FillWordPosition(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference);
          }
      }
      // --- HSK5 ---
      else if (sheetName.includes("Đọc (Chọn từ cần điền vào chỗ trống)")) {
          populateReadingFillInBlankSheet_HSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt);
      }
      else if (sheetName.includes("Nối từ với từ đồng nghĩa")) {
          populateMatchSynonyms_SpecificHSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt);
      }
      else if (sheetName.includes("Nối từ với từ trái nghĩa")) {
          populateMatchAntonyms_SpecificHSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt);
      }
      else if (sheetName.includes("Đọc và chọn đáp án đúng để trả lời câu hỏi")) {
          populateReadAndCorrectAnswer_SpecificHSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt);
      }
      else if (sheetName.includes("Nghe và chọn đáp án đúng") && sheetName.includes("HSK5")) {
          populateListenAndCorrectAnswer_SpecificHSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt);
      }
      else {
          Logger.log("  -> No specific population logic defined for this sheet: " + sheetName);
      }
      } catch (sheetErr) {
        Logger.log("Lỗi khi xử lý sheet '" + sheetName + "': " + sheetErr.message + "\n" + sheetErr.stack);
        try {
          sheet.getRange(2, 5).setValue("Lỗi xử lý: " + sheetErr.message);
        } catch (ignore) {}
      }
      
      // Áp dụng định dạng độ rộng cột
      formatSheetColumns(sheet);
    });
    Logger.log("Finished population process for spreadsheet: " + ss.getName());
  } catch (e) {
    Logger.log("Error in populateAllSheets dispatcher: " + e + "\nStack: " + e.stack);
  }
}

function generateSolutions(spreadsheetId) {
  try {
    var ss = SpreadsheetApp.openById(spreadsheetId);
    if (!ss) {
      Logger.log("Error (populateAllSheets): Could not open spreadsheet with ID: " + spreadsheetId);
      return;
    }
    // --- Fetch Prompts BEFORE processing sheets ---
    const prompts = fetchPrompts(PROMPT_SOLUTION_SHEET_NAME);
    if (!prompts) {
       Logger.log("Warning: Proceeding without prompts due to fetch error.");
       // Decide if you want to stop execution here if prompts are mandatory
       // return;
    }
    // --- End Fetch Prompts ---
    var sheets = ss.getSheets(); // Get all sheets in the spreadsheet
    sheets.forEach(function(sheet) { // Iterate through each sheet
      var sheetName = sheet.getName();
      Logger.log("Processing sheet: '" + sheetName + "'");
      // Get the specific prompt for this sheet type from the map
      const specificPrompt = prompts ? (prompts.get(sheetName) || "") : ""; // Get prompt or empty string if not found or map is null
      switch (sheetName) {
        case "Chọn từ cần điền vào chỗ trống (HL) (HSK1)":
          // Chúng ta sẽ viết hàm populateSolutionHSK1_Generic ở Bước 3
          populateSolutionHSK1_Generic(sheet, specificPrompt, pdfContext);
          break;
        case "Đọc (Chọn từ cần điền vào chỗ trống) (HSK5)":
          populateSolutionReadingFillInBlankSheet_HSK5(sheet, specificPrompt);
          break;
        case "Nối từ với từ đồng nghĩa (HSK5)":
          populateSolutionMatchSynonyms_SpecificHSK5(sheet, specificPrompt);
          break;
        case "Nối từ với từ trái nghĩa (HSK5)":
          populateSolutionMatchAntonyms_SpecificHSK5(sheet, specificPrompt);
          break;
        case "Đọc và chọn đáp án đúng để trả lời câu hỏi (HSK5)":
          populateSolutionReadAndCorrectAnswer_SpecificHSK5(sheet, specificPrompt);
          break;
        case "Nghe và chọn đáp án đúng (HSK5)":
          populateSolutionListenAndCorrectAnswer_SpecificHSK5(sheet, specificPrompt);
          break;
        default:
          Logger.log("  -> No specific population logic defined for this sheet.");
          // applyDefaultBorders(sheet); // Optional
          break;
      }

      // Áp dụng định dạng độ rộng cột
      formatSheetColumns(sheet);
    });
    return {
            success: true,
            message: `Tạo lời giải thành công.`
    };
  } catch (e) {
    Logger.log("Error in populateAllSheets dispatcher: " + e + "\nStack: " + e.stack);
  }  
}

/**
 * Định dạng chiều rộng các cột theo yêu cầu:
 * - Cột A, B, C, D, H: để mặc định.
 * - Cột E, F, G, I: rộng hơn, tính theo text dài nhất.
 */
function formatSheetColumns(sheet) {
  try {
    const defaultWidth = 100;
    // Đặt chiều rộng mặc định cho A(1), B(2), C(3), D(4), H(8)
    [1, 2, 3, 4, 8].forEach(col => {
      sheet.setColumnWidth(col, defaultWidth);
    });

    const colsToResize = [5, 6, 7, 9]; // E, F, G, I
    const lastRow = Math.max(sheet.getLastRow(), 2);
    const numRows = lastRow - 1;
    const maxCols = sheet.getMaxColumns();
    
    if (numRows <= 0 || maxCols < 9) return;

    // Lấy data từ dòng 2 đến dòng cuối cùng, bao phủ 9 cột
    const data = sheet.getRange(2, 1, numRows, 9).getDisplayValues();

    colsToResize.forEach(colIndex => {
      let maxLineLength = 0;
      for (let r = 0; r < data.length; r++) {
        let cellText = data[r][colIndex - 1] || "";
        let lines = cellText.split('\n');
        for (let line of lines) {
          if (line.length > maxLineLength) {
            maxLineLength = line.length;
          }
        }
      }
      
      // Tính toán chiều rộng dựa trên độ dài dòng chữ dài nhất (ước tính 7 pixel / ký tự)
      // Tối thiểu là 200 pixel (để rộng hơn mặc định), tối đa là 600 pixel.
      let calculatedWidth = Math.min(600, Math.max(200, maxLineLength * 7));
      sheet.setColumnWidth(colIndex, calculatedWidth);
    });

    // Định dạng dữ liệu từ hàng 2: Căn dọc đầu ô (top) và Tự động xuống dòng (wrap)
    const dataCols = Math.min(sheet.getLastColumn() || 11, sheet.getMaxColumns());
    if (numRows > 0 && dataCols > 0) {
      sheet.getRange(2, 1, numRows, dataCols)
        .setVerticalAlignment("top")
        .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
    }
  } catch (e) {
    Logger.log("Error formatting columns for sheet " + sheet.getName() + ": " + e);
  }
}
