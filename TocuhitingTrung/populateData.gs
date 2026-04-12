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

const TOC_PDF_LINK = "https://drive.google.com/file/d/1KNWX7-HFRTQL-DRBUnGKWknsHJhxTrZm/view?usp=sharing";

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

function populateAllSheets(spreadsheetId, wordsInput, nameInput, pdfLink, maDVKT) {
  try {
    var ss = SpreadsheetApp.openById(spreadsheetId);
    if (!ss) {
      Logger.log("Error (populateAllSheets): Could not open spreadsheet with ID: " + spreadsheetId);
      return;
    }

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

    // Lấy Blob PDF Mục lục (Fix cứng)
    var tocBlob = getPdfBlob(TOC_PDF_LINK);
    if (tocBlob) {
      pdfBlobs.push(tocBlob);
      Logger.log("Đã tải thành công PDF Mục lục.");
    }

    Logger.log("Starting population process for spreadsheet: " + ss.getName());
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
      // Use a switch statement to route to the correct handler function
      // PASS sheet, getWords, and specificPrompt to handlers
      switch (sheetName) {
        // --- CÁC DẠNG HSK1 MỚI ---
        case "Chọn từ cần điền vào chỗ trống (HL) (HSK1)":
          // Chúng ta sẽ viết hàm populateHSK1_Generic ở Bước 3
          populateHSK1_FillInBlank_Words(sheet, wordsString, specificPrompt, maDVKT);
          break;
        case "Nối từ với phiên âm thích hợp (HSK1)":
          populateHSK1_MatchPinyin(sheet, wordsString, specificPrompt, maDVKT);
          break;
        case "Phán đoán đúng sai (HSK1)":
          populateHSK1_TrueFalse(sheet, wordsString, specificPrompt, maDVKT)
          break;
        case "Nghe và điền từ vào chỗ trống (HSK1)":
          populateHSK1_ListenAndFill(sheet, wordsString, specificPrompt, maDVKT);
          break;
        case "Nghe và chọn đáp án đúng (HSK1)":
          populateHSK1_ListenSelect(sheet, wordsString, specificPrompt, maDVKT);
          break;
        case "Chọn đáp án phù hợp để hoàn thành hội thoại (HL) (HSK1)":
          populateHSK1_Conversation_Grammar(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT);
          break;
        case "Phán đoán đúng sai (Grammar) (HSK1)":
          populateHSK1_TrueFalse_Grammar(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT);
          break;
        case "Sắp xếp từ thành câu hoàn chỉnh (Grammar) (HSK1)":
          populateHSK1_ArrangeSentences_Grammar(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT);
          break;
        case "Nghe và chọn đáp án đúng (Grammar) (HSK1)":
          populateHSK1_ListenSelect_Grammar(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT);
          break;                                                                                        
        case "Đọc (Chọn từ cần điền vào chỗ trống) (HSK5)":
          populateReadingFillInBlankSheet_HSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt);
          break;
        case "Nối từ với từ đồng nghĩa (HSK5)":
          populateMatchSynonyms_SpecificHSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt);
          break;
        case "Nối từ với từ trái nghĩa (HSK5)":
          populateMatchAntonyms_SpecificHSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt);
          break;
        case "Đọc và chọn đáp án đúng để trả lời câu hỏi (HSK5)":
          populateReadAndCorrectAnswer_SpecificHSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt);
          break;
        case "Nghe và chọn đáp án đúng (HSK5)":
          populateListenAndCorrectAnswer_SpecificHSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt);
          break;
        default:
          Logger.log("  -> No specific population logic defined for this sheet.");
          // applyDefaultBorders(sheet); // Optional
          break;
      }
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
    });
    return {
            success: true,
            message: `Tạo lời giải thành công.`
    };
  } catch (e) {
    Logger.log("Error in populateAllSheets dispatcher: " + e + "\nStack: " + e.stack);
  }  
}