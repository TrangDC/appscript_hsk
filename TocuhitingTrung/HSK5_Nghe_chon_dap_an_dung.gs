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
 * Populates a sheet with Listening Comprehension data.
 * Calls Gemini API once to get 3 listening items, potentially with varying numbers of questions.
 * Expects JSON format: [{hoc_lieu: string, cau_hoi: [{chinese: string, trans: string}, ...]}, ...]
 * Data is populated starting from row 2, assuming row 1 is the header.
 * Handles varying numbers of questions per item based on the API response.
 * @param {Sheet} sheet The sheet object to modify.
 * @param {string} hskLevel The HSK level (for prompt).
 * @param {string} combinedName The topic name (for prompt).
 * @param {string} wordsString The vocabulary list (for prompt).
 * @param {string} specificPrompt The base prompt text for the Gemini API call.
 */
function populateListenAndCorrectAnswer_SpecificHSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt) {
  try {
    var sheetName = sheet.getName(); // Get name for logging
    Logger.log("  -> Running population for Listening Comprehension sheet: '" + sheetName + "' (Adjusted for varying questions)");

    var startRow = 2; // Data starts from row 2, assuming row 1 is header
    var expectedItemsCount = 3; // We still expect 3 listening items in the main array
    var numCols = 10; // Assuming columns A to J are used

    // --- 1. Initial Sheet Setup ---
    // Clear previous content and format from the data area (row 2 onwards)
    var lastRow = sheet.getLastRow();
    var rowsToClear = lastRow >= startRow ? lastRow - startRow + 1 : 0;

    if (rowsToClear > 0) {
       Logger.log(`    -> Clearing rows ${startRow} to ${lastRow} (${rowsToClear} rows).`);
       // Clear previous merges and contents in the data area
       sheet.getRange(startRow, 1, rowsToClear, numCols).clearContent().clearFormat();
    } else {
       Logger.log(`    -> No existing data rows from row ${startRow} downwards (last row: ${lastRow}), skipping clear.`);
    }

    // Merging Column B and filling static columns (C, D, E) will be done *after* getting API data,
    // based on the actual number of questions per item.

    Logger.log("  -> Finished initial sheet setup (clearing content). Merging/filling will be done after API call.");

    // --- 2. Check for Prompt and Prepare Final Prompt ---
    if (!specificPrompt) {
      Logger.log("  -> Skipping Gemini API call: No prompt provided for this sheet.");
      // Add placeholder error message if no prompt
      sheet.getRange(startRow, 2).setValue("Lỗi: Không có prompt để gọi API.");
      return; // Exit if no prompt
    }

    let finalPrompt = specificPrompt;
    finalPrompt = finalPrompt.replace(/{level}/g, hskLevel || "{Chưa xác định}");
    finalPrompt = finalPrompt.replace(/{topic}/g, combinedName || "{Chưa xác định}");
    finalPrompt = finalPrompt.replace(/{vocabulary}/g, wordsString || "{Không có từ vựng}");

    Logger.log("    -> Final Prompt being sent to Gemini:\n" + finalPrompt);

    // --- 3. Call API (Once) ---
    Logger.log("  -> Calling Gemini API...");
    var apiResponseData = callGeminiAndParseJson(finalPrompt);

    // --- 4. Process API Response and Populate Sheet ---
    Logger.log("  -> Processing API response...");

    // Check for API errors or invalid basic response structure
    if (!apiResponseData || apiResponseData.error) {
        let errorMessage = apiResponseData ? JSON.stringify(apiResponseData.error) : "Phản hồi API rỗng hoặc không xác định.";
        Logger.log("  -> Error or invalid response received from Gemini API: " + errorMessage);
        // Write error message to the sheet (e.g., in the first cell of data area)
        sheet.getRange(startRow, 2).setValue("Lỗi API: " + errorMessage);
        return; // Stop further processing
    }

    // Check if the response is an array and has at least the expected number of items
    if (!Array.isArray(apiResponseData) || apiResponseData.length < expectedItemsCount) {
        Logger.log(`  -> Invalid data structure received: Expected an array of at least ${expectedItemsCount} items, but got ${Array.isArray(apiResponseData) ? apiResponseData.length : 'not an array'}.`);
         let errorMessage = `Lỗi dữ liệu: Cấu trúc phản hồi API không đúng (mong đợi ít nhất ${expectedItemsCount} mục, nhận ${Array.isArray(apiResponseData) ? apiResponseData.length : 'không phải mảng'}).`;
        sheet.getRange(startRow, 2).setValue(errorMessage);
        return; // Stop further processing
    }

    Logger.log(`  -> API response structure seems valid (received array of ${apiResponseData.length} items). Populating sheet...`);

    let currentRow = startRow; // Keep track of the current row for placement

    // Loop through each item in the API response array (we expect at least 3 items)
    // Use expectedItemsCount to ensure we only process the first 3, even if API sends more
    for (let i = 0; i < expectedItemsCount; i++) {
      let itemData = apiResponseData[i];
      Logger.log(`    -> Processing item ${i+1} starting at row ${currentRow}.`);

      // Determine the actual number of questions for this item
      let actualQuestionsCount = (itemData && Array.isArray(itemData.cau_hoi)) ? itemData.cau_hoi.length : 0;
      // Each item should occupy at least one row in the sheet for its hoc_lieu and basic info, even if no questions
      let rowsToUseForThisItem = Math.max(1, actualQuestionsCount);
      let itemEndRow = currentRow + rowsToUseForThisItem - 1;

      // --- Populate Hoc Lieu (Column B) and merge ---
      try {
        // Merge the cells for this item's hoc_lieu
        sheet.getRange(currentRow, 2, rowsToUseForThisItem, 1).mergeVertically();
        // Set value in the top-left cell of the merged range
        sheet.getRange(currentRow, 2).setValue(itemData && itemData.hoc_lieu ? itemData.hoc_lieu : "{Hoc Lieu bị thiếu}");
        Logger.log(`      -> Populated 'hoc_lieu' for item ${i+1} into B${currentRow}:B${itemEndRow}.`);
      } catch(e){
        Logger.log(`      -> Error setting 'hoc_lieu' for item ${i+1} at B${currentRow}: ${e}`);
        sheet.getRange(currentRow, 2).setValue("{Lỗi ghi Hoc Lieu}"); // Write error into cell
      }

      // --- Populate Static Columns C, D, E for all rows of this item ---
      for (let k = 0; k < rowsToUseForThisItem; k++) {
        let dataRow = currentRow + k;
        sheet.getRange(dataRow, 3).setValue("TN"); // Column C
        sheet.getRange(dataRow, 4).setValue("VD"); // Column D
        if (k === 0) { // Only put the main instruction on the first row of the item block
           sheet.getRange(dataRow, 5).setValue("Nghe và chọn đáp án đúng"); // Column E
           Logger.log(`      -> Filled static columns C, D, E for item ${i+1} row ${dataRow}.`);
        } else {
           sheet.getRange(dataRow, 3, 1, 2).setValues([["TN", "VD"]]); // Fill C and D for subsequent rows
           sheet.getRange(dataRow, 5).clearContent(); // Clear E for subsequent rows
           Logger.log(`      -> Filled static columns C, D for item ${i+1} row ${dataRow}.`);
        }
      }


      // --- Populate Questions (Columns F, G, H) ---
      if (actualQuestionsCount > 0) {
         Logger.log(`      -> Item ${i+1} has ${actualQuestionsCount} questions.`);
        for (let j = 0; j < actualQuestionsCount; j++) {
          let questionRow = currentRow + j; // Row for this specific question
          let questionData = (itemData && itemData.cau_hoi && Array.isArray(itemData.cau_hoi) && itemData.cau_hoi[j]) ? itemData.cau_hoi[j] : null;

          // Populate Chinese (Column G)
          if (questionData && questionData.chinese && questionData.question) {
            try {
              sheet.getRange(questionRow, 6).setValue(questionData.question); // Column F (index 6)
              sheet.getRange(questionRow, 7).setValue(questionData.chinese); // Column G (index 7)
               Logger.log(`        -> Populated 'chinese' for item ${i+1}, question ${j+1} into G${questionRow}.`);
            } catch(e) {
              Logger.log(`        -> Error setting 'chinese' for item ${i+1}, question ${j+1} at G${questionRow}: ${e}`);
              sheet.getRange(questionRow, 7).setValue("{Lỗi ghi Câu hỏi}");
            }
          } else {
             Logger.log(`        -> Warning: 'chinese' missing or invalid for item ${i+1}, question ${j+1}.`);
             sheet.getRange(questionRow, 7).setValue("{Câu hỏi bị thiếu}");
          }

          // Populate Trans (Column H)
           // Accept both string and number for 'trans' as per the JSON example
           if (questionData && (typeof questionData.trans === 'string' || typeof questionData.trans === 'number')) {
            try {
               sheet.getRange(questionRow, 8).setValue(questionData.trans); // Column H (index 8)
                Logger.log(`        -> Populated 'trans' for item ${i+1}, question ${j+1} into H${questionRow}.`);
            } catch(e) {
               Logger.log(`        -> Error setting 'trans' for item ${i+1}, question ${j+1} at H${questionRow}: ${e}`);
               sheet.getRange(questionRow, 8).setValue("{Lỗi ghi Đáp án}");
            }
          } else {
              Logger.log(`        -> Warning: 'trans' missing or invalid for item ${i+1}, question ${j+1}.`);
              sheet.getRange(questionRow, 8).setValue("{Đáp án bị thiếu}");
          }
        } // End inner loop (questions per item)

         // If actual questions were less than the rows allocated (only happens if actualQuestionsCount is 0 and rowsToUseForThisItem is 1)
         // or if there were structural issues leading to less questions than rowsToUseForThisItem.
         // We already handled the 0 questions case above. If actualQuestionsCount > 0 but less than rowsToUseForThisItem,
         // it means rowsToUseForThisItem was 1. This scenario shouldn't really happen if actualQuestionsCount > 0.
         // So, the main case to handle here is if actualQuestionsCount < rowsToUseForThisItem
         // which only matters if there were issues getting question data.
         // The inner loop covers actualQuestionsCount. Any rows *after* that within the allocated block need placeholders.
         for (let j = actualQuestionsCount; j < rowsToUseForThisItem; j++) {
              let missingQuestionRow = currentRow + j;
              sheet.getRange(missingQuestionRow, 7).setValue("{Lỗi: Thiếu dữ liệu câu hỏi}");
              sheet.getRange(missingQuestionRow, 8).setValue("{Lỗi: Thiếu dữ liệu đáp án}");
              Logger.log(`        -> Filled placeholders for missing question data for item ${i+1}, row ${missingQuestionRow}.`);
         }


      } else { // actualQuestionsCount is 0
        Logger.log(`      -> Warning: Item ${i+1} has no valid questions in 'cau_hoi'.`);
         // Fill the single allocated row's G & H with error
         sheet.getRange(currentRow, 7).setValue("{Không có câu hỏi cho mục này}");
         sheet.getRange(currentRow, 8).setValue("{Không có đáp án}");
      }

      // Update currentRow for the next item
      currentRow = itemEndRow + 1;

    } // End outer loop (items)

    // --- 5. Apply Borders and Alignment ---
    var finalDataLastRow = currentRow - 1; // The last row actually used for data

    // Only apply borders if there was some data populated (at least the first item)
    if (finalDataLastRow >= startRow) {
        Logger.log(`  -> Applying borders and alignment from row 1 to ${finalDataLastRow}.`);
        var borderRange = sheet.getRange(1, 1, finalDataLastRow, numCols); // From A1 down to the last data row
        borderRange.setBorder(true, true, true, true, true, true, "#000000", SpreadsheetApp.BorderStyle.SOLID);
        var dataRange = sheet.getRange(startRow, 1, finalDataLastRow - startRow + 1, numCols); // Data area
        dataRange.setVerticalAlignment("middle");
        // Optional: Align Hoc Lieu (Column B) to top-left if preferred for long text
        sheet.getRange(startRow, 2, finalDataLastRow - startRow + 1, 1).setVerticalAlignment("top").setHorizontalAlignment("left");
         // Optional: Align Questions (Column G) to top-left
        sheet.getRange(startRow, 7, finalDataLastRow - startRow + 1, 1).setVerticalAlignment("top").setHorizontalAlignment("left");
    } else {
        Logger.log("  -> No data rows populated, skipping border/alignment application.");
    }


    Logger.log("  -> Finished populating Listening Comprehension sheet: '" + sheetName + "' (Adjusted).");

  } catch (e) {
    // Catch errors specific to this function's overall execution
    Logger.log("  -> Critical Error in populateListenAndCorrectAnswer_SpecificHSK5_Adjusted for '" + sheet.getName() + "': " + e + "\nStack: " + e.stack);
    // Attempt to write critical error message to the sheet
     // Attempt to write error message to the first data cell, if startRow is valid
     if (startRow >= 1) {
        try {
             sheet.getRange(startRow, 2).setValue("Lỗi nghiêm trọng khi xử lý: " + e.message);
        } catch(e2) {
            Logger.log("    -> Failed to write critical error message to sheet after main error: " + e2);
        }
     }
  }
}

// Ensure callGeminiAndParseJson is accessible (either defined in the same file
// or included from another file in the same Apps Script project).
// Ensure GEMINI_API_ENDPOINT and API_KEYS_PROPERTY_NAME constants are defined.