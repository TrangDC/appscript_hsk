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
 * Populates the "Nối từ với phiên âm thích hợp" sheet.
 * @param {Sheet} sheet The sheet object to modify.
 */
function populateMatchAntonyms_SpecificHSK5(sheet, hskLevel, combinedName, wordsString, specificPrompt) {
  try {
    var sheetName = sheet.getName(); // Get name for logging
    Logger.log("  -> Running specific population for: '" + sheetName + "'");

    var startRow = 2;
    var numRows = 1;

    // *** MODIFICATION START: Replace placeholders ***
    let finalPrompt = specificPrompt;
    // Use global replace (/g) in case placeholders appear multiple times
    finalPrompt = finalPrompt.replace(/{level}/g, hskLevel || "{Chưa xác định}"); // Add fallback if needed
    finalPrompt = finalPrompt.replace(/{topic}/g, combinedName || "{Chưa xác định}"); // Add fallback if needed
    finalPrompt = finalPrompt.replace(/{vocabulary}/g, wordsString || "{Không có từ vựng}"); // Add fallback if needed

    Logger.log("    -> Final Prompt being sent to Gemini:\n" + finalPrompt); // Log the final prompt
    // *** MODIFICATION END ***

    sheet.getRange(startRow, 3, numRows, 1).setValue("N");      // Fill C2:C6
    sheet.getRange(startRow, 4, numRows, 1).setValue("VDC");      // Fill D2:D6
    sheet.getRange(startRow, 5, numRows, 1).setValue("Nối từ với từ trái nghĩa"); // Fill E2:E6

    var borderRange = sheet.getRange(1, 1, numRows + 1, 10); // A1:J6
    borderRange.setBorder(true, true, true, true, true, true, "#000000", SpreadsheetApp.BorderStyle.SOLID);

    var dataRange = sheet.getRange(startRow, 1, numRows, 10); // A2:J6
    dataRange.setVerticalAlignment("middle");

    // --- Bước 1: Gọi Gemini API ---
    Logger.log(`  -> Đang gọi Gemini với prompt cho sheet '${sheetName}'...`);
    const geminiResult = callGeminiAndParseJson(finalPrompt);

    // --- Bước 2: Kiểm tra kết quả trả về từ Gemini ---
    if (!geminiResult || geminiResult.error) {
      Logger.log(`  -> Lỗi khi gọi Gemini cho sheet '${sheetName}': ${geminiResult ? geminiResult.error : 'Kết quả không xác định'}`);
      // Có thể thêm xử lý lỗi ở đây, ví dụ: ghi lỗi vào sheet
      sheet.getRange(startRow, 1).setValue(`Lỗi Gemini: ${geminiResult ? geminiResult.error : 'Không có phản hồi'}`);
      return; // Dừng xử lý sheet này nếu có lỗi
    }

    // --- Bước 4: Chuẩn bị dữ liệu để ghi vào sheet (Tối ưu hóa) ---
    Logger.log("  -> Chuẩn bị dữ liệu để ghi vào sheet...");
    var chineseData = []; // Mảng 2D cho cột 6 (F)
    var transData = [];   // Mảng 2D cho cột 7 (G)
    var correctData = [];

    for (var i = 0; i < numRows; i++) {
      var questionItem = geminiResult.cau_hoi[i];
      if (questionItem && questionItem.chinese && questionItem.trans) {
        chineseData.push([questionItem.chinese]); // Thêm một mảng con (một hàng) vào mảng chính
        // *** THAY THẾ CHUỖI KÝ TỰ \\n BẰNG KÝ TỰ XUỐNG DÒNG \n ***
        let processedTrans = questionItem.trans.replace(/\\n/g, '\n');
        transData.push([processedTrans]); // Push giá trị đã xử lý
      } else {
        // Xử lý trường hợp thiếu dữ liệu cho một câu hỏi cụ thể
        Logger.log(`  -> Cảnh báo: Thiếu dữ liệu 'chinese' hoặc 'trans' cho câu hỏi ${i + 1}`);
        chineseData.push(["(lỗi dữ liệu)"]); // Thêm giá trị mặc định hoặc báo lỗi
        transData.push(["(lỗi dữ liệu)"]);
      }
    }

    // --- Bước 5: Ghi dữ liệu vào các cột tương ứng ---
    Logger.log("  -> Ghi dữ liệu vào cột 7 (G) và 7 (H)...");
    sheet.getRange(startRow, 7, numRows, 1).setValues(chineseData); // Ghi dữ liệu vào F2:F6
    sheet.getRange(startRow, 8, numRows, 1).setValues(transData);   // Ghi dữ liệu vào H2:H6

    Logger.log("  -> Finished specific population for: '" + sheetName + "'");
  } catch (e) {
    Logger.log("  -> Error populating '" + sheet.getName() + "': " + e);
  }
}