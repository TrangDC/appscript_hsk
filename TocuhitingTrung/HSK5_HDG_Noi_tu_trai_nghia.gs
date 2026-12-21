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
 * Gọi Gemini API với một prompt, yêu cầu JSON, và trích xuất text thuần từ phản hồi.
 * Thực hiện retry nếu gặp lỗi.
 * @param {string} prompt Câu lệnh yêu cầu gửi đến Gemini.
 * @return {string|object} Chuỗi text thuần trích xuất từ JSON,
 *                         hoặc một đối tượng lỗi { error: string, details?: any } nếu tất cả keys đều lỗi.
 */
function callGeminiAndGetPlainText(prompt) {
  const apiKeys = getApiKeysFromProperties();
  const url = GEMINI_API_ENDPOINT;

  if (!apiKeys) {
    return { error: "Thiếu cấu hình API Keys." };
  }
  if (!url || !GEMINI_API_ENDPOINT || url.includes("YOUR_GEMINI_API_ENDPOINT_HERE")) {
    return { error: "Thiếu cấu hình Endpoint API." };
  }

  // Yêu cầu JSON vì API trả về JSON
  const payload = JSON.stringify({
    "contents": [{
      "parts": [{
        "text": prompt
      }]
    }],
    // "generationConfig": {
    //   "response_mime_type": "application/json" // API trả về JSON
    // }
  });

  const options = {
    'method': 'post',
    'contentType': 'application/json',
    'payload': payload,
    'muteHttpExceptions': true
  };

  let lastError = null;

  for (let i = 0; i < apiKeys.length; i++) {
    const currentKey = apiKeys[i];
    Logger.log(`-> (Plain Text) Đang thử gọi API với Key #${i + 1}...`);
    try {
      const response = UrlFetchApp.fetch(url + "?key=" + currentKey, options);
      const responseCode = response.getResponseCode();
      const rawResponseText = response.getContentText();
      Logger.log(`  -> (Plain Text) Key #${i + 1}: Gemini API trả về mã: ${responseCode}`);

      if (responseCode === 200) {
        Logger.log(`  -> (Plain Text) Key #${i + 1}: Gọi API thành công. Phản hồi thô: ${rawResponseText.substring(0, 100)}...`);
        try {
          const parsedResponseObject = JSON.parse(rawResponseText); // Parse JSON
          // Kiểm tra cấu trúc JSON để lấy text
          if (
            parsedResponseObject &&
            parsedResponseObject.candidates &&
            parsedResponseObject.candidates[0] &&
            parsedResponseObject.candidates[0].content &&
            parsedResponseObject.candidates[0].content.parts &&
            parsedResponseObject.candidates[0].content.parts[0] &&
            parsedResponseObject.candidates[0].content.parts[0].text
          ) {
            const textPart = parsedResponseObject.candidates[0].content.parts[0].text;
            Logger.log(`  -> (Plain Text) Key #${i + 1}: Trích xuất thành công text part. Hoàn tất!`);
            return textPart; // Trả về chuỗi text thuần
          } else if (parsedResponseObject && parsedResponseObject.error) {
            Logger.log(`  -> (Plain Text) Key #${i + 1}: Gemini API trả về lỗi cấu trúc: ${JSON.stringify(parsedResponseObject.error)}`);
            lastError = {
              error: "Gemini API báo lỗi có cấu trúc.",
              details: `Key Index: ${i}, Error: ${JSON.stringify(parsedResponseObject.error)}`
            };
          } else {
            Logger.log(`  -> (Plain Text) Key #${i + 1}: Cấu trúc JSON trả về không như mong đợi để lấy text part.`);
            lastError = {
              error: "Cấu trúc phản hồi JSON từ Gemini không đúng định dạng mong đợi.",
              details: `Key Index: ${i}, Response: ${rawResponseText.substring(0, 100)}...`
            };
          }
        } catch (parseError) {
          Logger.log(`  -> (Plain Text) Key #${i + 1}: Lỗi khi phân tích JSON: ${parseError.message}`);
          lastError = {
            error: "Lỗi phân tích cấu trúc phản hồi từ Gemini.",
            details: `Key Index: ${i}, Response: ${rawResponseText.substring(0, 100)}...`
          };
        }
      } else {
        // Xử lý lỗi HTTP
        Logger.log(`  -> (Plain Text) Key #${i + 1}: Lỗi gọi Gemini API. Mã lỗi: ${responseCode}. Phản hồi: ${rawResponseText}`);
        let errorDetails = rawResponseText;
        try { errorDetails = JSON.parse(rawResponseText); } catch (e) { /* Ignore */ }
        lastError = {
          error: `Lỗi gọi Gemini API: ${responseCode}`,
          details: `Key Index: ${i}, Details: ${JSON.stringify(errorDetails)}`
        };
      }
    } catch (fetchError) {
      Logger.log(`-> (Plain Text) Lỗi nghiêm trọng khi gọi UrlFetchApp với Key #${i + 1}: ${fetchError.message}`);
      lastError = {
        error: "Lỗi kết nối mạng đến Gemini API.",
        details: `Key Index: ${i}, Error: ${fetchError.message}`
      };
    }
  }

  Logger.log("-> (Plain Text) Thất bại sau khi thử tất cả " + (apiKeys ? apiKeys.length : 0) + " keys.");
  if (!lastError) {
    lastError = {
      error: "Đã xảy ra lỗi không xác định sau khi thử tất cả API keys (plain text).",
      details: "Không có lỗi cụ thể nào được ghi lại."
    };
  }
  Logger.log("  -> (Plain Text) Lỗi cuối cùng ghi nhận: " + JSON.stringify(lastError));
  return lastError;
}

/**
 * Bổ sung hướng dẫn giải vào sheet cho dạng bài "Đọc (Chọn từ cần điền vào chỗ trống)".
 * Vòng lặp qua từng dòng, lấy dữ liệu, tạo prompt, gọi API và điền kết quả vào cột I.
 * @param {Sheet} sheet Đối tượng Sheet cần xử lý.
 * @param {string} specificPrompt Template của prompt, chứa các placeholder: {hoc_lieu}, {cau_hoi}, {dap_an}.
 */
function populateSolutionMatchAntonyms_SpecificHSK5(sheet, specificPrompt) {
  if (!sheet) {
    Logger.log("Lỗi: Đối tượng sheet không được cung cấp cho processSingleRowForSolution.");
    SpreadsheetApp.getUi().alert("Lỗi", "Sheet không hợp lệ.", SpreadsheetApp.getUi().ButtonSet.OK);
    return;
  }
  if (!specificPrompt || typeof specificPrompt !== 'string') {
    Logger.log("Lỗi: specificPrompt không được cung cấp hoặc không phải là chuỗi cho processSingleRowForSolution.");
    SpreadsheetApp.getUi().alert("Lỗi", "Prompt không hợp lệ.", SpreadsheetApp.getUi().ButtonSet.OK);
    return;
  }
  const targetRow = 2; // Chỉ xử lý dòng thứ 2
  // Định nghĩa cột
  const cauHoiCol = 7;       // Cột G (Câu hỏi)
  const dapAnCol = 8;        // Cột H (Đáp án)
  const huongDanGiaiCol = 9; // Cột I (Nơi ghi kết quả)
  Logger.log(`Bắt đầu xử lý dòng ${targetRow} cho sheet: "${sheet.getName()}"`);
  try {
    // 1. Lấy dữ liệu từ các ô của dòng targetRow
    const cauHoiText = sheet.getRange(targetRow, cauHoiCol).getValue();
    const dapAnText = sheet.getRange(targetRow, dapAnCol).getValue();

    // Kiểm tra xem dữ liệu có hợp lệ không
    if (String(cauHoiText).trim() === "") {
      Logger.log(`  Dòng ${targetRow}: Câu hỏi (cột G) trống. Không xử lý.`);
      sheet.getRange(targetRow, huongDanGiaiCol).setValue("Lỗi: Câu hỏi trống.");
      SpreadsheetApp.getUi().alert("Thông báo", `Câu hỏi ở dòng ${targetRow}, cột G trống.`, SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }
    if (String(dapAnText).trim() === "") {
      Logger.log(`  Dòng ${targetRow}: Đáp án (cột H) trống. Không xử lý.`);
      sheet.getRange(targetRow, huongDanGiaiCol).setValue("Lỗi: Đáp án trống.");
      SpreadsheetApp.getUi().alert("Thông báo", `Đáp án ở dòng ${targetRow}, cột H trống.`, SpreadsheetApp.getUi().ButtonSet.OK);
      return;
    }
    // 2. Tạo prompt cụ thể cho dòng này
    let promptForRow = specificPrompt;
    promptForRow = promptForRow.replace(/{cau_hoi}/g, String(cauHoiText));
    promptForRow = promptForRow.replace(/{dap_an}/g, String(dapAnText));
    Logger.log(`  Dòng ${targetRow}: Prompt hoàn chỉnh: "${promptForRow.substring(0, 200)}..."`);
    // 3. Gọi API Gemini
    const geminiResponse = callGeminiAndGetPlainText(promptForRow);
    // 4. Ghi kết quả vào cột I của targetRow
    if (geminiResponse && geminiResponse.error) {
      Logger.log(`  Dòng ${targetRow}: Lỗi từ API Gemini: ${geminiResponse.error}. Chi tiết: ${JSON.stringify(geminiResponse.details)}`);
      sheet.getRange(targetRow, huongDanGiaiCol).setValue(`Lỗi API: ${geminiResponse.error}`);
    } else if (typeof geminiResponse === 'string') {
      sheet.getRange(targetRow, huongDanGiaiCol).setValue(geminiResponse); // Ghi chuỗi text thuần
      Logger.log(`  Dòng ${targetRow}: Đã ghi hướng dẫn giải vào cột I.`);
    } else {
      Logger.log(`  Dòng ${targetRow}: Phản hồi không mong đợi hoặc null từ API Gemini.`);
      sheet.getRange(targetRow, huongDanGiaiCol).setValue("Lỗi API: Phản hồi không hợp lệ.");
    }

  } catch (e) {
    Logger.log(`  Dòng ${targetRow}: Lỗi ngoại lệ khi xử lý: ${e.message}\nStack: ${e.stack}`);
    try {
      sheet.getRange(targetRow, huongDanGiaiCol).setValue(`Lỗi hệ thống: ${e.message}`);
    } catch (writeError) {
      Logger.log(`  Dòng ${targetRow}: Không thể ghi lỗi vào sheet: ${writeError.message}`);
    }
    SpreadsheetApp.getUi().alert("Lỗi", `Đã xảy ra lỗi khi xử lý dòng ${targetRow}: ${e.message}`, SpreadsheetApp.getUi().ButtonSet.OK);
  }
  Logger.log(`Hoàn tất xử lý cho dòng ${targetRow}, sheet: "${sheet.getName()}"`);
}
