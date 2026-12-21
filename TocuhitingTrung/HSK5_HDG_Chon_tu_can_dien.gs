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

function parseHocLieuToList(hocLieuText) {
  if (!hocLieuText || typeof hocLieuText !== 'string') {
    return [];
  }
  // Tách chuỗi thành các dòng, sau đó loại bỏ các dòng trống và trim khoảng trắng thừa.
  return hocLieuText.split('\n')
                    .map(line => line.trim())
                    .filter(line => line.length > 0);
}

// Định nghĩa các kiểu Text Style ở phạm vi toàn cục
const GREEN_TEXT_STYLE = SpreadsheetApp.newTextStyle().setForegroundColor("green").build();
const BOLD_TEXT_STYLE = SpreadsheetApp.newTextStyle().setBold(true).build();
const ITALIC_TEXT_STYLE = SpreadsheetApp.newTextStyle().setItalic(true).build();

/**
 * Định dạng nội dung JSON của một ô thành RichText theo yêu cầu.
 * @param {GoogleAppsScript.Spreadsheet.Range} cell Ô cần định dạng.
 * @param {object} jsonData Đối tượng JSON chứa các part_1 đến part_6.
 * @return {boolean} True nếu định dạng thành công, False nếu có lỗi.
 */
function formatSingleCellSolutionRichText(cell, jsonData) {
  if (!cell || !jsonData || typeof jsonData !== 'object') {
    Logger.log(`formatSingleCellSolutionRichText: Dữ liệu đầu vào không hợp lệ cho ô ${cell ? cell.getA1Notation() : 'không xác định'}.`);
    return false;
  }

  const requiredParts = ['part_1', 'part_2', 'part_3', 'part_4', 'part_5', 'part_6'];
  for (const part of requiredParts) {
    if (!jsonData.hasOwnProperty(part)) {
      Logger.log(`  Ô ${cell.getA1Notation()}: Dữ liệu JSON thiếu key '${part}'. Sẽ ghi JSON gốc.`);
      cell.setValue(`JSON thiếu key '${part}': ${JSON.stringify(jsonData, null, 2)}`);
      return false;
    }
  }

  try {
    const builder = SpreadsheetApp.newRichTextValue();
    let fullText = '';
    let textStyles = [];

    // part_1
    const part1 = jsonData.part_1 || '';
    fullText += part1 + '\n\n';
    textStyles.push({ start: fullText.length - part1.length - 1, end: fullText.length - 1, style: null });

    // part_2 + part_3 (green) + part_4
    const part2 = jsonData.part_2 || '';
    const part3 = jsonData.part_3 || '';
    const part4 = jsonData.part_4 || '';
    fullText += part2;
    const startPart2 = fullText.length - part2.length;
    textStyles.push({ start: startPart2, end: fullText.length, style: null });

    if (part3.trim() !== '') {
      fullText += part3;
      textStyles.push({ start: fullText.length - part3.length, end: fullText.length, style: GREEN_TEXT_STYLE });
    }

    fullText += part4 + '\n';
    textStyles.push({ start: fullText.length - part4.length - 1, end: fullText.length - 1, style: null });

    // part_5 (bold)
    const part5 = jsonData.part_5 || '';
    if (part5.trim() !== '') {
      fullText += part5;
      textStyles.push({ start: fullText.length - part5.length, end: fullText.length, style: BOLD_TEXT_STYLE });
    }
    fullText += '\n';
    textStyles.push({ start: fullText.length - 1, end: fullText.length, style: null });

    // part_6 (italic)
    const part6 = jsonData.part_6 || '';
    if (part6.trim() !== '') {
      fullText += part6;
      textStyles.push({ start: fullText.length - part6.length, end: fullText.length, style: ITALIC_TEXT_STYLE });
    }

    // Đặt văn bản vào builder
    builder.setText(fullText);

    // Áp dụng các kiểu định dạng
    for (const styleInfo of textStyles) {
      if (styleInfo.style) {
        builder.setTextStyle(styleInfo.start, styleInfo.end, styleInfo.style);
      }
    }

    cell.setRichTextValue(builder.build());
    Logger.log(`  Ô ${cell.getA1Notation()}: Đã định dạng RichText thành công.`);
    return true;

  } catch (richTextError) {
    Logger.log(`  Ô ${cell.getA1Notation()}: Lỗi khi tạo RichTextValue: ${richTextError.message}. JSON: ${JSON.stringify(jsonData)}`);
    cell.setValue(`Lỗi định dạng RichText: ${richTextError.message}\nJSON gốc: ${JSON.stringify(jsonData, null, 2)}`);
    return false;
  }
}

/**
 * Bổ sung hướng dẫn giải vào sheet, gọi API, điền kết quả và định dạng ngay.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet Đối tượng Sheet cần xử lý.
 * @param {string} specificPrompt Template của prompt.
 */
function populateSolutionReadingFillInBlankSheet_HSK5(sheet, specificPrompt) {
  if (!sheet) {
    Logger.log("Lỗi: Đối tượng sheet không được cung cấp.");
    return;
  }
  if (!specificPrompt || typeof specificPrompt !== 'string') {
    Logger.log("Lỗi: specificPrompt không được cung cấp hoặc không phải là chuỗi.");
    return;
  }

  Logger.log(`Bắt đầu bổ sung và định dạng hướng dẫn giải cho sheet: "${sheet.getName()}"`);

  const firstDataRow = 2;
  const lastRowInSheet = sheet.getLastRow();
  const numRowsPerGroup = 8;

  const hocLieuCol = 2;
  const cauHoiCol = 6;
  const dapAnIndexCol = 8;
  const huongDanGiaiCol = 9;

  let currentHocLieuRawText = "";
  let currentHocLieuList = [];

  for (let row = firstDataRow; row <= lastRowInSheet; row++) {
    Logger.log(`Đang xử lý dòng ${row}...`);
    const solutionCell = sheet.getRange(row, huongDanGiaiCol);

    try {
      if ((row - firstDataRow) % numRowsPerGroup === 0) {
        currentHocLieuRawText = sheet.getRange(row, hocLieuCol).getValue();
        currentHocLieuList = parseHocLieuToList(String(currentHocLieuRawText));
        Logger.log(`  Dòng ${row}: Tải học liệu mới. Số mục: ${currentHocLieuList.length}. Học liệu (đầu): "${String(currentHocLieuRawText).substring(0,50)}..."`);
        if (currentHocLieuList.length === 0) {
          Logger.log(`  Dòng ${row}: Học liệu nhóm này trống.`);
        }
      }

      if (currentHocLieuList.length === 0) {
        Logger.log(`  Dòng ${row}: Học liệu nhóm hiện tại trống. Ghi lỗi.`);
        solutionCell.setValue(`Lỗi: Học liệu của nhóm này trống hoặc không hợp lệ`);
        continue;
      }

      const cauHoiText = sheet.getRange(row, cauHoiCol).getValue();
      const dapAnNumericIndex = sheet.getRange(row, dapAnIndexCol).getValue();
      let dapAnFullItem = '';

      if (typeof dapAnNumericIndex === 'number' && dapAnNumericIndex >= 1 && dapAnNumericIndex <= currentHocLieuList.length) {
        dapAnFullItem = currentHocLieuList[dapAnNumericIndex - 1];
      } else {
        Logger.log(`  Dòng ${row}: Chỉ số đáp án (${dapAnNumericIndex}) không hợp lệ. Bỏ qua.`);
        solutionCell.setValue(`Lỗi: Chỉ số đáp án (${dapAnNumericIndex}) không hợp lệ.`);
        continue;
      }

      if (!cauHoiText || String(cauHoiText).trim() === "") {
          Logger.log(`  Dòng ${row}: Câu hỏi trống. Bỏ qua.`);
          solutionCell.setValue("Câu hỏi trống");
          continue;
      }

      Logger.log(`  Dòng ${row}: Câu hỏi: "${String(cauHoiText).substring(0,50)}...", Đáp án: "${dapAnFullItem}"`);

      let promptForRow = specificPrompt
        .replace(/{hoc_lieu}/g, currentHocLieuRawText || "")
        .replace(/{cau_hoi}/g, cauHoiText || "")
        .replace(/{dap_an}/g, dapAnFullItem || "");

      const geminiResponse = callGeminiAndParseJson(promptForRow);

      if (geminiResponse && geminiResponse.error) {
        Logger.log(`  Dòng ${row}: Lỗi từ API Gemini: ${geminiResponse.error}. Chi tiết: ${JSON.stringify(geminiResponse.details)}`);
        solutionCell.setValue(`Lỗi API: ${geminiResponse.error}`);
      } else if (geminiResponse && typeof geminiResponse === 'object') {
        // Gọi hàm định dạng ngay tại đây với đối tượng JSON đã nhận được
        const formatSuccess = formatSingleCellSolutionRichText(solutionCell, geminiResponse);
        if (formatSuccess) {
            Logger.log(`  Dòng ${row}: Đã ghi và định dạng hướng dẫn giải.`);
        } else {
            Logger.log(`  Dòng ${row}: Có lỗi khi định dạng RichText hoặc JSON thiếu key. Đã ghi JSON gốc/lỗi vào ô.`);
            // Hàm formatSingleCellSolutionRichText đã tự ghi lỗi hoặc JSON gốc
        }
      } else {
        Logger.log(`  Dòng ${row}: Phản hồi không mong đợi hoặc null từ API Gemini.`);
        solutionCell.setValue("Lỗi API: Phản hồi không hợp lệ hoặc null.");
      }

    } catch (e) {
      Logger.log(`  Dòng ${row}: Lỗi ngoại lệ khi xử lý: ${e.message}\nStack: ${e.stack}`);
      try {
        solutionCell.setValue(`Lỗi hệ thống: ${e.message}`);
      } catch (writeError) {
        Logger.log(`  Dòng ${row}: Không thể ghi lỗi vào sheet: ${writeError.message}`);
      }
    }
    // Utilities.sleep(100); // Cân nhắc nếu cần để tránh rate limit, hoặc API call chậm
  }
  Logger.log(`Hoàn tất bổ sung và định dạng hướng dẫn giải cho sheet: "${sheet.getName()}"`);
}