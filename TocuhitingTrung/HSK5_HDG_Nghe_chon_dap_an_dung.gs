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
 * Bổ sung hướng dẫn giải vào sheet cho dạng bài "Nghe (Chọn đáp án đúng)".
 * Vòng lặp qua từng dòng, lấy dữ liệu, tạo prompt, gọi API và điền JSON thô vào cột I.
 * Sau đó, chỉnh sửa script_chinese, script_vietnamese và định dạng lại cột I.
 * @param {Sheet} sheet Đối tượng Sheet cần xử lý.
 * @param {string} specificPrompt Template của prompt, chứa các placeholder: {hoc_lieu}, {cau_hoi}, {dap_an}, {phuong_an}.
 */
function populateSolutionListenAndCorrectAnswer_SpecificHSK5(sheet, specificPrompt) {
  if (!sheet) {
    Logger.log("Lỗi: Đối tượng sheet không được cung cấp.");
    return;
  }
  if (!specificPrompt || typeof specificPrompt !== 'string') {
    Logger.log("Lỗi: specificPrompt không được cung cấp hoặc không phải là chuỗi.");
    return;
  }
  Logger.log(`Bắt đầu bổ sung hướng dẫn giải cho sheet: "${sheet.getName()}"`);
  const startRow = 2; // Bỏ qua dòng tiêu đề
  const lastRow = sheet.getLastRow();
  // Xác định cột
  const hocLieuCol = 2;  // Cột B
  const cauHoiCol = 6;   // Cột F
  const phuongAnCol = 7; // Cột G (Phương án)
  const dapAnIndexCol = 8; // Cột H (Đáp án)
  const huongDanGiaiCol = 9; // Cột I (Kết quả)

  // Định nghĩa TextStyles
  const boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
  const italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();

  // Hàm tiện ích để thay thế \n literal bằng ký tự xuống dòng thực
  function normalizeNewlines(text) {
    return String(text || "").replace(/\\n/g, '\n');
  }

  // Giai đoạn 1: Ghi JSON thô vào cột I
  for (let row = startRow; row <= lastRow; row++) {
    Logger.log(`Đang xử lý dòng ${row} (Giai đoạn 1)...`);
    try {
      // 1. Lấy dữ liệu từ các ô
      // Cột B (Học liệu): Xử lý logic cho ô merge
      let hocLieuSourceRow = row; // Mặc định lấy từ dòng hiện tại
      if (row > 2 && row % 2 === 0) {
        hocLieuSourceRow = row - 1;
      }
      const hocLieuText = sheet.getRange(hocLieuSourceRow, hocLieuCol).getValue();

      // Các cột khác lấy giá trị từ dòng hiện tại
      const cauHoiText = sheet.getRange(row, cauHoiCol).getValue();
      const phuongAnText = sheet.getRange(row, phuongAnCol).getValue();
      const dapAnNumeric = sheet.getRange(row, dapAnIndexCol).getValue();

      // Kiểm tra nếu câu hỏi trống
      if (!cauHoiText || String(cauHoiText).trim() === "") {
        Logger.log(`  Dòng ${row}: Câu hỏi trống. Bỏ qua dòng này.`);
        sheet.getRange(row, huongDanGiaiCol).setValue("Câu hỏi trống");
        continue;
      }

      // Log các giá trị được sử dụng để tạo prompt
      Logger.log(`  Dòng ${row}: Học liệu (từ B${hocLieuSourceRow}): "${String(hocLieuText).substring(0, 50)}..."`);
      Logger.log(`  Dòng ${row}: Câu hỏi (từ F${row}): "${String(cauHoiText).substring(0, 50)}..."`);
      Logger.log(`  Dòng ${row}: Phương án (từ G${row}): "${String(phuongAnText).substring(0, 50)}..."`);
      Logger.log(`  Dòng ${row}: Đáp án (từ H${row}): "${dapAnNumeric}"`);

      // 2. Tạo prompt cụ thể cho dòng này
      let promptForRow = specificPrompt;
      promptForRow = promptForRow.replace(/{hoc_lieu}/g, String(hocLieuText || ""));
      promptForRow = promptForRow.replace(/{cau_hoi}/g, String(cauHoiText || ""));
      promptForRow = promptForRow.replace(/{dap_an}/g, String(dapAnNumeric || ""));
      promptForRow = promptForRow.replace(/{phuong_an}/g, String(phuongAnText || ""));

      Logger.log(`  Dòng ${row}: Prompt hoàn chỉnh: "${promptForRow.substring(0, 200)}..."`);

      // 3. Gọi API Gemini
      const geminiResponse = callGeminiAndParseJson(promptForRow);

      // 4. Ghi JSON thô vào cột I
      if (geminiResponse && geminiResponse.error) {
        Logger.log(`  Dòng ${row}: Lỗi từ API Gemini: ${geminiResponse.error}. Chi tiết: ${JSON.stringify(geminiResponse.details)}`);
        sheet.getRange(row, huongDanGiaiCol).setValue(`Lỗi API: ${geminiResponse.error} - ${JSON.stringify(geminiResponse.details).substring(0, 200)}...`);
      } else if (geminiResponse && typeof geminiResponse === 'object') {
        const solutionJsonString = JSON.stringify(geminiResponse, null, 2);
        sheet.getRange(row, huongDanGiaiCol).setValue(solutionJsonString);
        Logger.log(`  Dòng ${row}: Đã ghi JSON thô vào cột I thành công.`);
      } else {
        Logger.log(`  Dòng ${row}: Phản hồi không mong đợi hoặc null từ API Gemini.`);
        sheet.getRange(row, huongDanGiaiCol).setValue("Lỗi API: Phản hồi không hợp lệ hoặc cấu trúc không mong đợi.");
      }
    } catch (e) {
      Logger.log(`  Dòng ${row}: Lỗi ngoại lệ khi xử lý: ${e.message}\nStack: ${e.stack}`);
      try {
        sheet.getRange(row, huongDanGiaiCol).setValue(`Lỗi hệ thống: ${e.message}`);
      } catch (writeError) {
        Logger.log(`  Dòng ${row}: KHÔNG THỂ ghi lỗi hệ thống vào sheet: ${writeError.message}`);
      }
    }
    // Utilities.sleep(500); // Dừng 0.5 giây nếu cần tránh rate limit
  }

  // Giai đoạn 2: Đọc JSON từ cột I, chỉnh sửa script_chinese, script_vietnamese và định dạng lại
  Logger.log(`Bắt đầu giai đoạn 2: Chỉnh sửa và định dạng lại cột I...`);
  let jsonRow4 = null;
  let jsonRow6 = null;

  // Lấy JSON của dòng 4 và 6 trước để dùng cho dòng 3 và 5
  try {
    const jsonString4 = sheet.getRange(4, huongDanGiaiCol).getValue();
    if (jsonString4 && !jsonString4.startsWith("Lỗi")) {
      jsonRow4 = JSON.parse(jsonString4);
      Logger.log(`  Lấy JSON dòng 4 thành công.`);
    }
  } catch (e) {
    Logger.log(`  Lỗi khi parse JSON dòng 4: ${e.message}`);
  }

  try {
    const jsonString6 = sheet.getRange(6, huongDanGiaiCol).getValue();
    if (jsonString6 && !jsonString6.startsWith("Lỗi")) {
      jsonRow6 = JSON.parse(jsonString6);
      Logger.log(`  Lấy JSON dòng 6 thành công.`);
    }
  } catch (e) {
    Logger.log(`  Lỗi khi parse JSON dòng 6: ${e.message}`);
  }

  for (let row = startRow; row <= lastRow; row++) {
    Logger.log(`Đang xử lý dòng ${row} (Giai đoạn 2)...`);
    const cellForSolution = sheet.getRange(row, huongDanGiaiCol);

    try {
      // Đọc JSON từ cột I
      const jsonString = cellForSolution.getValue();
      if (!jsonString || jsonString.startsWith("Lỗi") || jsonString === "Câu hỏi trống") {
        Logger.log(`  Dòng ${row}: Nội dung cột I không phải JSON hợp lệ hoặc là lỗi. Bỏ qua.`);
        continue;
      }

      let response;
      try {
        response = JSON.parse(jsonString);
      } catch (e) {
        Logger.log(`  Dòng ${row}: Lỗi khi parse JSON: ${e.message}`);
        cellForSolution.setValue(`Lỗi parse JSON: ${e.message}`);
        continue;
      }

      if (!response || typeof response !== 'object') {
        Logger.log(`  Dòng ${row}: JSON không hợp lệ.`);
        cellForSolution.setValue("Lỗi: JSON không hợp lệ.");
        continue;
      }

      // Chỉnh sửa script_chinese
      let scriptChinese = "";
      if (row === 2) {
        // Dòng 2: script_chinese từ cột B dòng 2
        scriptChinese = normalizeNewlines(sheet.getRange(2, hocLieuCol).getValue());
      } else if (row === 3 || row === 4) {
        // Dòng 3 và 4: script_chinese từ cột B dòng 3 và 4
        const hocLieuText3 = sheet.getRange(3, hocLieuCol).getValue();
        const hocLieuText4 = sheet.getRange(4, hocLieuCol).getValue();
        scriptChinese = normalizeNewlines(hocLieuText3) + (hocLieuText4 ? "\n" + normalizeNewlines(hocLieuText4) : "");
      } else if (row === 5 || row === 6) {
        // Dòng 5 và 6: script_chinese từ cột B dòng 5 và 6
        const hocLieuText5 = sheet.getRange(5, hocLieuCol).getValue();
        const hocLieuText6 = sheet.getRange(6, hocLieuCol).getValue();
        scriptChinese = normalizeNewlines(hocLieuText5) + (hocLieuText6 ? "\n" + normalizeNewlines(hocLieuText6) : "");
      } else {
        // Các dòng khác: script_chinese từ cột B dòng hiện tại
        scriptChinese = normalizeNewlines(sheet.getRange(row, hocLieuCol).getValue());
      }

      // Kiểm tra script_chinese trống
      if (!scriptChinese || scriptChinese.trim() === "") {
        Logger.log(`  Dòng ${row}: script_chinese trống. Ghi lỗi.`);
        cellForSolution.setValue("Lỗi: script_chinese trống hoặc không hợp lệ.");
        continue;
      }

      // Chỉnh sửa script_vietnamese
      let scriptVietnamese = "";
      if (row === 3 && jsonRow4) {
        // Dòng 3: script_vietnamese từ JSON dòng 4
        scriptVietnamese = normalizeNewlines(jsonRow4.script_vietnamese || "(Không có script_vietnamese từ dòng 4)");
      } else if (row === 4) {
        // Dòng 4: script_vietnamese từ JSON dòng 4
        scriptVietnamese = normalizeNewlines(response.script_vietnamese || "(Không có script_vietnamese)");
      } else if (row === 5 && jsonRow6) {
        // Dòng 5: script_vietnamese từ JSON dòng 6
        scriptVietnamese = normalizeNewlines(jsonRow6.script_vietnamese || "(Không có script_vietnamese từ dòng 6)");
      } else if (row === 6) {
        // Dòng 6: script_vietnamese từ JSON dòng 6
        scriptVietnamese = normalizeNewlines(response.script_vietnamese || "(Không có script_vietnamese)");
      } else {
        // Các dòng khác: script_vietnamese từ JSON hiện tại
        scriptVietnamese = normalizeNewlines(response.script_vietnamese || "(Không có script_vietnamese)");
      }

      Logger.log(`  Dòng ${row}: script_chinese: "${scriptChinese.substring(0, 50)}..."`);
      Logger.log(`  Dòng ${row}: script_vietnamese: "${scriptVietnamese.substring(0, 50)}..."`);

      // Xây dựng RichTextValue
      const builder = SpreadsheetApp.newRichTextValue();
      let fullText = '';
      let textStyles = [];
      let currentIndex = 0;

      // reason
      const reasonText = normalizeNewlines(response.reason || "");
      fullText += reasonText + '\n\n';
      textStyles.push({ start: currentIndex, end: currentIndex + reasonText.length, style: null });
      currentIndex += reasonText.length + 1;

      // answers
      const answersText = normalizeNewlines(response.answers || "");
      fullText += answersText + '\n\n';
      textStyles.push({ start: currentIndex, end: currentIndex + answersText.length, style: null });
      currentIndex += answersText.length + 1;

      // Phụ đề: (tô đậm)
      const phuDeLabel = "Phụ đề:";
      fullText += phuDeLabel + '\n';
      textStyles.push({ start: currentIndex, end: currentIndex + phuDeLabel.length, style: boldStyle });
      currentIndex += phuDeLabel.length + 1;

      // script_chinese
      fullText += scriptChinese + '\n\n';
      textStyles.push({ start: currentIndex, end: currentIndex + scriptChinese.length, style: null });
      currentIndex += scriptChinese.length + 1;

      // Tạm dịch: (tô đậm)
      const tamDichLabel = "Tạm dịch:";
      fullText += tamDichLabel + '\n';
      textStyles.push({ start: currentIndex, end: currentIndex + tamDichLabel.length, style: boldStyle });
      currentIndex += tamDichLabel.length + 1;

      // script_vietnamese (in nghiêng)
      fullText += scriptVietnamese;
      textStyles.push({ start: currentIndex, end: currentIndex + scriptVietnamese.length, style: italicStyle });
      currentIndex += scriptVietnamese.length;

      // Đặt văn bản và áp dụng định dạng
      builder.setText(fullText);
      for (const styleInfo of textStyles) {
        if (styleInfo.style) {
          builder.setTextStyle(styleInfo.start, styleInfo.end, styleInfo.style);
        }
      }

      cellForSolution.setRichTextValue(builder.build());
      Logger.log(`  Dòng ${row}: Đã định dạng lại cột I thành công.`);
    } catch (e) {
      Logger.log(`  Dòng ${row}: Lỗi khi xử lý giai đoạn 2: ${e.message}\nStack: ${e.stack}`);
      try {
        cellForSolution.setValue(`Lỗi định dạng: ${e.message}`);
      } catch (writeError) {
        Logger.log(`  Dòng ${row}: KHÔNG THỂ ghi lỗi vào sheet: ${writeError.message}`);
      }
    }
  }

  Logger.log(`Hoàn tất bổ sung hướng dẫn giải cho sheet: "${sheet.getName()}"`);
}