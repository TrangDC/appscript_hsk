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
 * Gọi Gemini API để dịch văn bản, sử dụng danh sách keys từ Properties,
 * và thực hiện retry nếu gặp lỗi.
 * @param {string} textToTranslate Văn bản cần dịch.
 * @param {string} targetLanguage Tên ngôn ngữ đích (ví dụ: "Vietnamese").
 * @param {string} sourceLanguage Tên ngôn ngữ nguồn (ví dụ: "Chinese").
 * @return {string|object} Văn bản đã dịch, hoặc một đối tượng lỗi { error: string, details?: any } nếu tất cả keys đều lỗi.
 */
function translateTextWithGemini(textToTranslate, targetLanguage = "Vietnamese", sourceLanguage = "Chinese") {
  if (!textToTranslate || String(textToTranslate).trim() === "") {
    Logger.log("Không có văn bản để dịch.");
    return ""; // Return empty string for empty input
  }

  Logger.log(`Input text to translate: "${textToTranslate.substring(0, 100)}..."`);

  const apiKeys = getApiKeysFromProperties();
  const url = GEMINI_API_ENDPOINT;

  if (!apiKeys) {
    Logger.log("Lỗi: Thiếu API Keys.");
    return { error: "Thiếu cấu hình API Keys cho dịch thuật." };
  }
  if (!url || !GEMINI_API_ENDPOINT || url.includes("YOUR_GEMINI_API_ENDPOINT_HERE")) {
    Logger.log("Lỗi: Thiếu hoặc sai GEMINI_API_ENDPOINT.");
    return { error: "Thiếu cấu hình Endpoint API cho dịch thuật." };
  }

  const prompt = `Please translate the following ${sourceLanguage} text into ${targetLanguage}. Return the response as a JSON object with a single key "trans" containing the translated text, without any surrounding explanations, markdown, or other formatting. Example: {"trans": "translated text"}. Text to translate: "${textToTranslate}"`;

  Logger.log(`Translation prompt: "${prompt.substring(0, 150)}..."`);

  const payload = JSON.stringify({
    "contents": [{
      "parts": [{
        "text": prompt
      }]
    }],
    "generationConfig": {
      "response_mime_type": "application/json", // Request JSON response
      "temperature": 0.5
    },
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
    Logger.log(`-> Đang thử gọi API DỊCH với Key #${i + 1}...`);

    let response;
    let responseCode;
    let rawResponseText = '';

    try {
      response = UrlFetchApp.fetch(url + "?key=" + currentKey, options);
      responseCode = response.getResponseCode();
      rawResponseText = response.getContentText();
      Logger.log(`  -> Key DỊCH #${i + 1}: Gemini API trả về mã: ${responseCode}`);
      Logger.log(`  -> Raw response: ${rawResponseText.substring(0, 200)}...`);

      if (responseCode === 200) {
        try {
          const parsedResponseObject = JSON.parse(rawResponseText);
          Logger.log(`  -> Parsed response: ${JSON.stringify(parsedResponseObject, null, 2)}`);

          if (parsedResponseObject && parsedResponseObject.candidates && parsedResponseObject.candidates.length > 0 &&
              parsedResponseObject.candidates[0].content && parsedResponseObject.candidates[0].content.parts &&
              parsedResponseObject.candidates[0].content.parts.length > 0 &&
              typeof parsedResponseObject.candidates[0].content.parts[0].text === 'string') {

            const responseText = parsedResponseObject.candidates[0].content.parts[0].text.trim();
            let translatedJson;

            try {
              translatedJson = JSON.parse(responseText);
              if (translatedJson && typeof translatedJson.trans === 'string') {
                const translatedText = translatedJson.trans.trim();
                Logger.log(`  -> Key DỊCH #${i + 1}: Đã trích xuất văn bản dịch: "${translatedText.substring(0, 50)}..."`);
                return translatedText; // Return the trans value
              } else {
                Logger.log(`  -> Key DỊCH #${i + 1}: JSON không chứa trường 'trans' hợp lệ.`);
                lastError = { error: "Phản hồi JSON không chứa trường 'trans' hợp lệ.", details: `Key Index: ${i}, Response: ${responseText.substring(0,100)}...` };
              }
            } catch (jsonParseError) {
              Logger.log(`  -> Key DỊCH #${i + 1}: Lỗi phân tích JSON trong text: ${jsonParseError.message}`);
              lastError = { error: "Nội dung text không phải JSON hợp lệ.", details: `Key Index: ${i}, Response: ${responseText.substring(0,100)}...` };
            }

          } else if (parsedResponseObject && parsedResponseObject.promptFeedback && parsedResponseObject.promptFeedback.blockReason) {
            const blockReason = parsedResponseObject.promptFeedback.blockReason;
            Logger.log(`  -> Key DỊCH #${i + 1}: Prompt dịch bị chặn. Lý do: ${blockReason}`);
            lastError = { error: `Prompt dịch bị chặn bởi Gemini`, details: `Key Index: ${i}, Reason: ${blockReason}` };
          } else if (parsedResponseObject && parsedResponseObject.error) {
            Logger.log(`  -> Key DỊCH #${i + 1}: Gemini API lỗi: ${JSON.stringify(parsedResponseObject.error)}`);
            lastError = { error: "Gemini API báo lỗi có cấu trúc khi dịch.", details: `Key Index: ${i}, Error: ${JSON.stringify(parsedResponseObject.error)}` };
          } else {
            Logger.log(`  -> Key DỊCH #${i + 1}: Cấu trúc JSON không như mong đợi.`);
            lastError = { error: "Phản hồi dịch không chứa nội dung mong đợi.", details: `Key Index: ${i}, Response: ${rawResponseText.substring(0,100)}...` };
          }
        } catch (parseError) {
          Logger.log(`  -> Key DỊCH #${i + 1}: Lỗi phân tích JSON: ${parseError.message}`);
          lastError = { error: "Lỗi phân tích JSON phản hồi dịch.", details: `Key Index: ${i}, Raw: ${rawResponseText.substring(0,100)}...` };
        }
      } else {
        Logger.log(`  -> Key DỊCH #${i + 1}: Lỗi HTTP: ${responseCode}. Phản hồi: ${rawResponseText}`);
        let errorDetails = rawResponseText;
        try { errorDetails = JSON.parse(rawResponseText); } catch (e) { /* Ignore */ }
        lastError = { error: `Lỗi gọi Gemini API DỊCH: ${responseCode}`, details: `Key Index: ${i}, Details: ${JSON.stringify(errorDetails)}` };
      }
    } catch (fetchError) {
      Logger.log(`-> Lỗi nghiêm trọng với Key #${i + 1}: ${fetchError.message}`);
      lastError = { error: "Lỗi kết nối mạng đến Gemini API.", details: `Key Index: ${i}, Error: ${fetchError.message}` };
    }
  }

  Logger.log("-> Thất bại dịch sau khi thử tất cả keys.");
  return lastError || { error: "Lỗi không xác định khi dịch.", details: "Không có lỗi cụ thể." };
}

function normalizeNewlines(text) {
  return String(text || "").replace(/\\n/g, '\n');
}

/**
 * Bổ sung hướng dẫn giải vào sheet cho dạng bài "Đọc (Chọn từ cần điền vào chỗ trống)".
 * Vòng lặp qua từng dòng, lấy dữ liệu, tạo prompt, gọi API và điền kết quả vào cột I.
 * @param {Sheet} sheet Đối tượng Sheet cần xử lý.
 * @param {string} specificPrompt Template của prompt, chứa các placeholder: {hoc_lieu}, {cau_hoi}, {dap_an}, {phuong_an}.
 */
function populateSolutionReadAndCorrectAnswer_SpecificHSK5(sheet, specificPrompt) {
  if (!sheet) {
    Logger.log("Lỗi: Đối tượng sheet không được cung cấp.");
    return;
  }
  if (!specificPrompt || typeof specificPrompt !== 'string') {
    Logger.log("Lỗi: specificPrompt không được cung cấp hoặc không phải là chuỗi.");
    return;
  }
  Logger.log(`Bắt đầu bổ sung hướng dẫn giải cho sheet: "${sheet.getName()}"`);
  const startRow = 2;
  const lastRow = sheet.getLastRow();
  const hocLieuCol = 2;  // Cột B
  const cauHoiCol = 6;   // Cột F
  const phuongAnCol = 7; // Cột G (Phương án text)
  const dapAnIndexCol = 8; // Cột H (Đáp án số)
  const huongDanGiaiCol = 9; // Cột I
  const numRowsPerGroup = 8; // Giả định mỗi nhóm có 8 dòng, tương tự hàm trước

  // Định nghĩa TextStyles
  const boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
  const italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();

  let currentHocLieuText = sheet.getRange(2, hocLieuCol).getValue();

  // 2. Dịch học liệu sang Tiếng Việt
  const translationResult = "(" + translateTextWithGemini(currentHocLieuText || "Nội dung trống", "Vietnamese", "Chinese") + ")";

  for (let row = startRow; row <= lastRow; row++) {
    Logger.log(`Đang xử lý dòng ${row}...`);
    const cellForSolution = sheet.getRange(row, huongDanGiaiCol);

    try {
      // Cập nhật học liệu khi bắt đầu một nhóm mới
      if ((row - startRow) % numRowsPerGroup === 0) {
        currentHocLieuText = sheet.getRange(row, hocLieuCol).getValue();
        Logger.log(`  Dòng ${row}: Tải học liệu mới. Học liệu (đầu): "${String(currentHocLieuText).substring(0, 50)}..."`);
        if (!currentHocLieuText || String(currentHocLieuText).trim() === "") {
          Logger.log(`  Dòng ${row}: Học liệu nhóm này trống.`);
        }
      }

      // Kiểm tra học liệu có trống không
      if (!currentHocLieuText || String(currentHocLieuText).trim() === "") {
        Logger.log(`  Dòng ${row}: Học liệu nhóm hiện tại trống. Ghi lỗi.`);
        cellForSolution.setValue(`Lỗi: Học liệu của nhóm này trống hoặc không hợp lệ`);
        continue;
      }

      const cauHoiText = sheet.getRange(row, cauHoiCol).getValue();
      const phuongAnRawText = sheet.getRange(row, phuongAnCol).getValue();
      const dapAnNumeric = sheet.getRange(row, dapAnIndexCol).getValue();

      if (!cauHoiText || String(cauHoiText).trim() === "") {
        Logger.log(`  Dòng ${row}: Câu hỏi trống. Bỏ qua dòng này.`);
        continue;
      }

      let promptForRow = specificPrompt;
      promptForRow = promptForRow.replace(/{hoc_lieu}/g, currentHocLieuText || "");
      promptForRow = promptForRow.replace(/{cau_hoi}/g, cauHoiText || "");
      promptForRow = promptForRow.replace(/{dap_an}/g, dapAnNumeric || "");
      promptForRow = promptForRow.replace(/{phuong_an}/g, phuongAnRawText || "");

      Logger.log(`  Dòng ${row}: Prompt hoàn chỉnh: "${promptForRow.substring(0, 150)}..."`);

      const initialGeminiResponse = callGeminiAndParseJson(promptForRow);

      if (initialGeminiResponse && initialGeminiResponse.error) {
        Logger.log(`  Dòng ${row}: Lỗi từ API Gemini ban đầu: ${initialGeminiResponse.error}. Chi tiết: ${JSON.stringify(initialGeminiResponse.details)}`);
        cellForSolution.setValue(`Lỗi API (ban đầu): ${initialGeminiResponse.error}`);
      } else if (initialGeminiResponse && typeof initialGeminiResponse === 'object') {
        Logger.log(`  Dòng ${row}: Nhận được JSON ban đầu từ Gemini.`);
        let modifiedResponse = JSON.parse(JSON.stringify(initialGeminiResponse)); // Deep copy

        // 1. Gán script_chinese bằng học liệu gốc
        modifiedResponse.script_chinese = currentHocLieuText || "";

        if (typeof translationResult === 'string') {
          modifiedResponse.script_vietnamese = translationResult;
          Logger.log(`  Dòng ${row}: Dịch học liệu thành công.`);
        } else { // translationResult là object lỗi
          Logger.log(`  Dòng ${row}: Lỗi khi dịch học liệu: ${translationResult.error}. Chi tiết: ${JSON.stringify(translationResult.details)}`);
          modifiedResponse.script_vietnamese = `(Lỗi dịch học liệu: ${translationResult.error}. Phần dịch gốc nếu có: ${modifiedResponse.script_vietnamese || "không có"})`;
        }

        // 3. Xây dựng RichTextValue
        const builder = SpreadsheetApp.newRichTextValue();
        let fullText = '';
        let textStyles = [];

        // reason
        const reasonText = String(modifiedResponse.reason || "");
        fullText += reasonText;
        textStyles.push({ start: 0, end: reasonText.length, style: null });
        let currentIndex = reasonText.length;

        // Tạm dịch: (tô đen, bôi đậm)
        const tamDichLabel = "\n\nTạm dịch:";
        fullText += tamDichLabel;
        textStyles.push({ start: currentIndex, end: currentIndex + tamDichLabel.length, style: boldStyle });
        currentIndex += tamDichLabel.length;

        // script_chinese
        const scriptChineseText = "\n" + String(modifiedResponse.script_chinese || "");
        fullText += scriptChineseText;
        textStyles.push({ start: currentIndex, end: currentIndex + scriptChineseText.length, style: null });
        currentIndex += scriptChineseText.length;

        // script_vietnamese (in nghiêng)
        const scriptVietnameseText = "\n" + String(normalizeNewlines(modifiedResponse.script_vietnamese) || "");
        fullText += scriptVietnameseText;
        textStyles.push({ start: currentIndex, end: currentIndex + scriptVietnameseText.length, style: italicStyle });
        currentIndex += scriptVietnameseText.length;

        // question
        const questionText = "\n\n" + String(modifiedResponse.question || "");
        fullText += questionText;
        textStyles.push({ start: currentIndex, end: currentIndex + questionText.length, style: null });
        currentIndex += questionText.length;

        // answers
        const answersText = "\n" + String(modifiedResponse.answers || "");
        fullText += answersText;
        textStyles.push({ start: currentIndex, end: currentIndex + answersText.length, style: null });

        // Đặt văn bản vào builder
        builder.setText(fullText);

        // Áp dụng các kiểu định dạng
        for (const styleInfo of textStyles) {
          if (styleInfo.style) {
            builder.setTextStyle(styleInfo.start, styleInfo.end, styleInfo.style);
          }
        }

        cellForSolution.setRichTextValue(builder.build());
        Logger.log(`  Dòng ${row}: Đã ghi hướng dẫn giải (RichText) vào cột I.`);

      } else {
        Logger.log(`  Dòng ${row}: Phản hồi không mong đợi hoặc null từ API Gemini ban đầu.`);
        cellForSolution.setValue("Lỗi API (ban đầu): Phản hồi không hợp lệ.");
      }
    } catch (e) {
      Logger.log(`  Dòng ${row}: Lỗi ngoại lệ khi xử lý: ${e.message}\nStack: ${e.stack}`);
      try {
        cellForSolution.setValue(`Lỗi hệ thống: ${e.message.substring(0, 250)}`);
      } catch (writeError) {
        Logger.log(`  Dòng ${row}: Không thể ghi lỗi vào sheet: ${writeError.message}`);
      }
    }
    // Utilities.sleep(1000); // Cân nhắc nếu gặp rate limit
  }
  Logger.log(`Hoàn tất bổ sung hướng dẫn giải cho sheet: "${sheet.getName()}"`);
}
