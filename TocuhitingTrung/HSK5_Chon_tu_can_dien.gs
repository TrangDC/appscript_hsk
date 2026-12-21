/**
 * Lấy danh sách API keys từ Script Properties.
 * @returns {string[] | null} Mảng các API keys hoặc null nếu không tìm thấy/lỗi.
 */
function getApiKeysFromProperties() {
  try {
    const keysJsonString = PropertiesService.getScriptProperties().getProperty(API_KEYS_PROPERTY_NAME);
    if (!keysJsonString) {
      Logger.log("Lỗi: Không tìm thấy thuộc tính '" + API_KEYS_PROPERTY_NAME + "' trong Script Properties.");
      return null;
    }

    const apiKeys = JSON.parse(keysJsonString);
    if (!Array.isArray(apiKeys) || apiKeys.length === 0) {
      Logger.log("Lỗi: Dữ liệu trong '" + API_KEYS_PROPERTY_NAME + "' không phải là mảng hợp lệ hoặc mảng rỗng.");
      return null;
    }
    // Logger.log("Lấy thành công " + apiKeys.length + " API keys từ Properties.");
    return apiKeys;

  } catch (e) {
    Logger.log("Lỗi khi lấy hoặc phân tích API keys từ Properties: " + e);
    return null;
  }
}

/**
 * Gọi Gemini API với một prompt, sử dụng danh sách keys từ Properties,
 * và thực hiện retry nếu gặp lỗi.
 * @param {string} prompt Câu lệnh yêu cầu gửi đến Gemini.
 * @return {object|null} Đối tượng JavaScript đã được phân tích từ phản hồi JSON,
 *                       hoặc một đối tượng lỗi { error: string, details?: any } nếu tất cả keys đều lỗi.
 */
function callGeminiAndParseJson(prompt) {
  const apiKeys = getApiKeysFromProperties();
  const url = GEMINI_API_ENDPOINT;

  if (!apiKeys) {
    return { error: "Thiếu cấu hình API Keys. Vui lòng chạy hàm storeApiKeys()." };
  }
  if (!url || !GEMINI_API_ENDPOINT || url.includes("YOUR_GEMINI_API_ENDPOINT_HERE")) { // Check constant directly too
      Logger.log("Lỗi: Vui lòng cập nhật hằng số GEMINI_API_ENDPOINT.");
      return { error: "Thiếu cấu hình Endpoint API." };
  }

  const payload = JSON.stringify({
    "contents": [{
      "parts": [{
        "text": prompt
      }]
    }],
    "generationConfig": {
       "response_mime_type": "application/json",
    },
    // "safetySettings": [...]
  });

  const options = {
    'method': 'post',
    'contentType': 'application/json',
    'payload': payload,
    'muteHttpExceptions': true // Quan trọng để xử lý lỗi thủ công
  };

  let lastError = null; // Lưu lỗi cuối cùng gặp phải

  // Lặp qua từng key để thử
  for (let i = 0; i < apiKeys.length; i++) {
    const currentKey = apiKeys[i];
    Logger.log(`-> Đang thử gọi API với Key #${i + 1}...`);

    let response;
    let responseCode;
    let rawResponseText = '';

    try {
      response = UrlFetchApp.fetch(url + "?key=" + currentKey, options);
      responseCode = response.getResponseCode();
      rawResponseText = response.getContentText();

      Logger.log(`  -> Key #${i + 1}: Gemini API trả về mã: ${responseCode}`);

      if (responseCode === 200) {
        Logger.log(`  -> Key #${i + 1}: Gọi API thành công. Phản hồi thô: ${rawResponseText}`);

        // --- Xử lý phản hồi thành công ---
        try {
          const parsedResponseObject = JSON.parse(rawResponseText);

          if (parsedResponseObject && parsedResponseObject.candidates && parsedResponseObject.candidates[0] &&
              parsedResponseObject.candidates[0].content && parsedResponseObject.candidates[0].content.parts &&
              parsedResponseObject.candidates[0].content.parts[0] && parsedResponseObject.candidates[0].content.parts[0].text) {

            const textPart = parsedResponseObject.candidates[0].content.parts[0].text;
            Logger.log("  -> Key #${i + 1}: Đã trích xuất text part.");

            try {
              const cleanedTextPart = textPart.replace(/^```(?:json)?\s*|```\s*$/g, '').trim();
              const jsonData = JSON.parse(cleanedTextPart);
              Logger.log("  -> Key #${i + 1}: Phân tích thành công JSON bên trong text part. Hoàn tất!");
              return jsonData; // *** THÀNH CÔNG -> Trả về kết quả và thoát hàm ***

            } catch (innerParseError) {
              Logger.log(`  -> Key #${i + 1}: Lỗi khi phân tích JSON bên trong text part: ${innerParseError.message}`);
              Logger.log(`    -> Nội dung text part: "${textPart}"`);
              lastError = { error: "Nội dung trả về từ Gemini không phải JSON hợp lệ.", details: `Key Index: ${i}, Text Part: ${textPart.substring(0,100)}...` };
              // KHÔNG return, tiếp tục thử key tiếp theo
            }
          } else if (parsedResponseObject && parsedResponseObject.error) {
             Logger.log(`  -> Key #${i + 1}: Gemini API trả về lỗi cấu trúc: ${JSON.stringify(parsedResponseObject.error)}`);
             lastError = { error: "Gemini API báo lỗi có cấu trúc.", details: `Key Index: ${i}, Error: ${JSON.stringify(parsedResponseObject.error)}` };
             // KHÔNG return, tiếp tục thử key tiếp theo
          } else {
             Logger.log("  -> Key #${i + 1}: Cấu trúc JSON trả về không như mong đợi.");
             lastError = { error: "Cấu trúc phản hồi JSON từ Gemini không đúng định dạng mong đợi.", details: `Key Index: ${i}, Response: ${rawResponseText.substring(0,100)}...` };
             // KHÔNG return, tiếp tục thử key tiếp theo
          }
        } catch (outerParseError) {
          Logger.log(`  -> Key #${i + 1}: Lỗi khi phân tích JSON bao ngoài: ${outerParseError.message}`);
          Logger.log(`    -> Phản hồi thô gây lỗi: "${rawResponseText}"`);
          lastError = { error: "Lỗi phân tích cấu trúc phản hồi cơ bản từ Gemini.", details: `Key Index: ${i}, Response: ${rawResponseText.substring(0,100)}...` };
          // KHÔNG return, tiếp tục thử key tiếp theo
        }

      } else {
        // Mã lỗi HTTP khác 200 (ví dụ: 429 Too Many Requests, 400 Bad Request, 5xx)
        Logger.log(`  -> Key #${i + 1}: Lỗi gọi Gemini API. Mã lỗi: ${responseCode}. Phản hồi: ${rawResponseText}`);
        let errorDetails = rawResponseText;
        try { errorDetails = JSON.parse(rawResponseText); } catch (e) { /* Ignore */ }
        lastError = { error: `Lỗi gọi Gemini API: ${responseCode}`, details: `Key Index: ${i}, Details: ${JSON.stringify(errorDetails)}` };
        // KHÔNG return, tiếp tục thử key tiếp theo (đây là mục đích của retry)
      }

    } catch (fetchError) {
      // Lỗi mạng hoặc lỗi nghiêm trọng khi gọi UrlFetchApp với key hiện tại
      Logger.log(`-> Lỗi nghiêm trọng khi gọi UrlFetchApp với Key #${i + 1}: ${fetchError.message}`);
      lastError = { error: "Lỗi kết nối mạng đến Gemini API.", details: `Key Index: ${i}, Error: ${fetchError.message}` };
      // KHÔNG return, tiếp tục thử key tiếp theo
    }
  } // Kết thúc vòng lặp for (thử các key)

  // Nếu vòng lặp kết thúc mà không trả về thành công -> Tất cả các key đều lỗi
  Logger.log("-> Thất bại sau khi thử tất cả " + apiKeys.length + " keys.");
  if (!lastError) {
      // Trường hợp rất hiếm, có lỗi không xác định
      lastError = { error: "Đã xảy ra lỗi không xác định sau khi thử tất cả API keys.", details: "Không có lỗi cụ thể nào được ghi lại." };
  }
   Logger.log("  -> Lỗi cuối cùng ghi nhận: " + JSON.stringify(lastError));
  return lastError; // Trả về lỗi cuối cùng gặp phải
}

/**
 * Populates the "Đọc (Chọn từ cần điền vào chỗ trống)" sheet.
 * Calls Gemini API twice to populate two groups of 5 questions.
 * @param {Sheet} sheet The sheet object to modify.
 * @param {string[]} words The list of words (likely unused here, passed for consistency).
 * @param {string} prompt The base prompt text for the Gemini API call. Might need modification if API requires distinct prompts for batches.
 */
function populateReadingFillInBlankSheet_HSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt) {
  try {
    var sheetName = sheet.getName(); // Get name for logging
    Logger.log("  -> Running specific population for: '" + sheetName + "'");

    var startRow = 2;
    var numRowsPerGroup = 8;
    var numCols = 10; // A to J

    // --- 1. Initial Sheet Setup (Keep existing logic) ---
    // Merge B2:B9 (assuming 8 rows for data + 1 header row = 9 rows total in block)
    // Correcting merge range based on numRowsPerGroup
    sheet.getRange(startRow, 2, numRowsPerGroup, 1).mergeVertically();

    // Fill Static Columns C, D, E
    sheet.getRange(startRow, 3, numRowsPerGroup, 1).setValue("DD"); // Fill C2:C9 with Dropdown type
    sheet.getRange(startRow, 4, numRowsPerGroup, 1).setValue("NB"); // Fill D2:D9 with Nhận Biết level
    var textE = "Chọn từ cần điền vào chỗ trống (mỗi 1 từ chỉ sử dụng 1 lần)";
    sheet.getRange(startRow, 5).setValue(textE);                     // Fill E2

    // Apply Borders and Alignment
    var borderRange = sheet.getRange(1, 1, numRowsPerGroup + 1, numCols); // A1:J9
    borderRange.setBorder(true, true, true, true, true, true, "#000000", SpreadsheetApp.BorderStyle.SOLID);
    var dataRange = sheet.getRange(startRow, 1, numRowsPerGroup, numCols); // A2:J9
    dataRange.setVerticalAlignment("middle");

    Logger.log("  -> Finished initial sheet setup.");

    // --- 2. Check for Prompt ---
    if (!specificPrompt) {
      Logger.log("  -> Skipping Gemini API calls: No prompt provided for this sheet.");
      return; // Exit if no prompt
    }

    // *** MODIFICATION START: Replace placeholders ***
    let finalPrompt = specificPrompt;
    // Use global replace (/g) in case placeholders appear multiple times
    finalPrompt = finalPrompt.replace(/{level}/g, hskLevel || "{Chưa xác định}"); // Add fallback if needed
    finalPrompt = finalPrompt.replace(/{topic}/g, combinedName || "{Chưa xác định}"); // Add fallback if needed
    finalPrompt = finalPrompt.replace(/{vocabulary}/g, wordsString || "{Không có từ vựng}"); // Add fallback if needed

    Logger.log("    -> Final Prompt being sent to Gemini:\n" + finalPrompt); // Log the final prompt
    // *** MODIFICATION END ***

    // --- 3. API Calls and Data Processing ---
    var jsonData1 = null;

    // --- Call API for the group (Rows 2-9) ---
    Logger.log("  -> Calling Gemini API for the group (Rows " + startRow + " to " + (startRow + numRowsPerGroup - 1) + ")...");
    try {
      jsonData1 = callGeminiAndParseJson(finalPrompt);

      if (jsonData1 && jsonData1.error) {
          Logger.log("  -> Error received from Gemini API: " + JSON.stringify(jsonData1.error));
          sheet.getRange(startRow, 2).setValue("Lỗi API: " + JSON.stringify(jsonData1.error));
          jsonData1 = null; // Prevent further processing of this group
      } else if (!jsonData1 || typeof jsonData1 !== 'object') {
          Logger.log("  -> Invalid response received from Gemini API.");
          sheet.getRange(startRow, 2).setValue("Lỗi API: Phản hồi không hợp lệ.");
          jsonData1 = null;
      } else {
          Logger.log("  -> Successfully received and parsed response.");
          // Basic validation
           if (!jsonData1.hoc_lieu || typeof jsonData1.hoc_lieu !== 'string') Logger.log("    -> Warning: 'hoc_lieu' missing or not a string.");
           if (!Array.isArray(jsonData1.cau_hoi) || jsonData1.cau_hoi.length !== numRowsPerGroup) Logger.log("    -> Warning: 'cau_hoi' missing, not array, or wrong length (expected " + numRowsPerGroup + "). Found: " + (Array.isArray(jsonData1.cau_hoi) ? jsonData1.cau_hoi.length : 'N/A'));
      }
    } catch (e) {
        Logger.log("  -> Exception during API call or parsing: " + e);
        sheet.getRange(startRow, 2).setValue("Lỗi Exception API");
    }

    // --- 4. Populate Sheet with API Data ---
    Logger.log("  -> Populating sheet with data from Gemini response...");

    // Populate Hoc Lieu (Column B)
    if (jsonData1 && jsonData1.hoc_lieu) {
      try {
        sheet.getRange(startRow, 2).setValue(jsonData1.hoc_lieu); // B2 (merged)
        Logger.log("    -> Populated 'hoc_lieu' into B2.");
      } catch(e){ Logger.log("    -> Error setting 'hoc_lieu': " + e);}
    }

    // Helper function to format question data for Columns F, G, H
    // It now extracts the letter and prepares data for the correct answer columns.
    function formatQuestionDataForColumnsFGH(cauHoiArray, expectedLength) {
        var formattedData = [];
        var isValidArray = Array.isArray(cauHoiArray);
        var actualLength = isValidArray ? cauHoiArray.length : 0;
        const letterIndexMap = 'ABCDEFGH'; // Used to map letter to number (A=1, B=2, etc.)
        const regex = /\（([A-H])\）/; // Sửa ngoặc đơn từ () sang （）

        for (var i = 0; i < expectedLength; i++) {
            var columnF_content = "{Dữ liệu câu hỏi không hợp lệ}"; // Default error message for F
            var columnG_content = ""; // Default for G (no correct column)
            var columnH_content = ""; // Default for H (no correct answer index)

            if (isValidArray && i < actualLength) {
                 var item = cauHoiArray[i];
                 if (item && typeof item === 'object') {
                    var chineseTextWithLabel = item.chinese || "{Nội dung câu hỏi bị thiếu}";
                    // var pinyinText = item.trans || "{Phiên âm bị thiếu}"; // Pinyin not used in sheet for this format

                    var match = chineseTextWithLabel.match(regex);

                    if (match && match[1]) {
                        var letter = match[1]; // e.g., 'A', 'D', 'H'
                        var answerIndexInList = letterIndexMap.indexOf(letter) + 1; // Convert 'A' to 1, 'B' to 2, etc.

                        // Replace (Letter) with ( ) for Column F
                        columnF_content = chineseTextWithLabel.replace(match[0], '（ ）');

                        // Set values for Columns G and H
                        columnG_content = 8; // Always 8 for this format (meaning 8 choices)
                        columnH_content = answerIndexInList; // The index (1-8) of the correct answer based on the letter

                        Logger.log(`      -> Question ${i+1}: Found letter (${letter}), Answer Index (H): ${columnH_content}`);

                    } else {
                        Logger.log(`      -> Warning: Could not find (A)-(H) pattern in question at index ${i}: "${chineseTextWithLabel}"`);
                        columnF_content = chineseTextWithLabel + " {Lỗi: Không tìm thấy vị trí điền}";
                         // G and H remain default empty/error indicators
                    }
                 } else {
                     Logger.log("      -> Warning: Invalid item structure at index " + i);
                     // G and H remain default empty/error indicators
                 }
            } else if (i >= actualLength) {
                 Logger.log("      -> Warning: Missing question data at index " + i + " (expected " + expectedLength + ", got " + actualLength + ")");
                 columnF_content = "{Câu hỏi bị thiếu}";
                 // G and H remain default empty/error indicators
            }
            // Push the data for columns F, G, H as one row array
            formattedData.push([columnF_content, columnG_content, columnH_content]);
        }
        return formattedData;
    }

    // Populate Cau Hoi (Column F), Correct Column Index (Column G), Correct Answer Index (Column H)
    if (jsonData1) { // Only proceed if jsonData1 is not null (i.e., API call didn't fail completely)
        // The helper function now returns data for 3 columns (F, G, H)
        var questionsAndAnswersData = formatQuestionDataForColumnsFGH(jsonData1.cau_hoi, numRowsPerGroup);
        try {
            // The range now spans from Column F (index 6) across 3 columns (F, G, H)
            var questionsRange = sheet.getRange(startRow, 6, numRowsPerGroup, 3); // Columns F, G, H
            questionsRange.setValues(questionsAndAnswersData);
            Logger.log("    -> Populated questions, correct column (8), and answer indices into F" + startRow + ":H" + (startRow + numRowsPerGroup - 1) + ".");
        } catch (e) {
            Logger.log("    -> Error setting question and answer values: " + e);
        }
    } else {
         Logger.log("    -> Skipping population for questions and answers due to API errors.");
    }

    Logger.log("  -> Finished specific population for: '" + sheetName + "' including API data.");

  } catch (e) {
    // Catch errors specific to this function's overall execution
    Logger.log("  -> Error in populateReadingFillInBlankSheet_HSK5 for '" + sheet.getName() + "': " + e + "\nStack: " + e.stack);
  }
}