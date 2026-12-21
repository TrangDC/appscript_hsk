// File createGrammarSheet.gs

// --- Khai báo các biến và hàm hỗ trợ dùng chung trong thư viện ---
// Đảm bảo các biến này được định nghĩa một lần ở cấp độ file/module
var boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
var italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();
var colorBlue = "#c9daf8";
var colorRed = "#f4cccc";
var colorGreen = "#d9ead3";

var LAST_USED_GEMINI_KEY_INDEX_KEY = "LAST_USED_GEMINI_KEY_INDEX"; // Key để lưu index của key Gemini đã dùng
var MAX_API_RETRIES = 10; // Số lần thử lại tối đa cho mỗi API call

/**
 * Hàm hỗ trợ tạo RichTextValue cho tiêu đề cột có 2 dòng.
 * @param {string} line1 Dòng đầu tiên (thường là tên cột).
 * @param {string} line2 Dòng thứ hai (thường là hướng dẫn, sẽ là in nghiêng).
 * @returns {GoogleAppsScript.Spreadsheet.RichTextValue} Đối tượng RichTextValue.
 */
function createHeaderRichText(line1, line2) {
  var fullText = line1 + (line2 ? "\n" + line2 : "");
  var builder = SpreadsheetApp.newRichTextValue().setText(fullText);
  builder.setTextStyle(0, line1.length, boldStyle);
  if (line2) {
     builder.setTextStyle(line1.length + 1, fullText.length, italicStyle);
  }
  return builder.build();
}

/**
 * Hàm mới để tạo một Spreadsheet riêng chỉ cho các câu hỏi ngữ pháp.
 * Nó sẽ tạo một sheet theo tên khóa học và điền các nội dung ngữ pháp đã lọc vào đó,
 * theo cấu trúc dạng bài tập đã định sẵn cho HSK4 và HSK5.
 * Sau đó, nó sẽ gọi Gemini API để điền nội dung câu hỏi thực tế.
 *
 * @param {string} simplifiedKhoaHoc Tên khóa học đã được làm sạch (ví dụ: "H1 + H2", "HSK 3", "HSK 4", "HSK 5").
 * @param {string[]} grammarLessons Mảng các chuỗi bài học ngữ pháp (ví dụ: ["Ngữ pháp: ABC", "Ngữ pháp: XYZ"]).
 * @returns {Object} Đối tượng kết quả { success: boolean, message?: string, data?: { newSheetUrl: string } }.
 */
function generateGrammarQuestions(simplifiedKhoaHoc, grammarLessons) {
  try {
    if (simplifiedKhoaHoc === "H1 + H2" || simplifiedKhoaHoc === "HSK 3") {
      Logger.log(`Skipping question generation for ${simplifiedKhoaHoc} as it's not yet supported.`);
      return { success: false, message: `Tạo câu hỏi cho ${simplifiedKhoaHoc} hiện tại chưa được hỗ trợ.` };
    }

    // --- BƯỚC 1: TẠO VÀ ĐỊNH DẠNG SPREADSHEET CƠ BẢN ---
    var now = new Date();
    var dateTime = Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyyMMdd_HHmmss");
    
    var spreadsheetName = `${simplifiedKhoaHoc} Ngữ pháp - ${dateTime}`;
    var spreadsheet = SpreadsheetApp.create(spreadsheetName);
    Logger.log(`Created Spreadsheet for Grammar Questions: ID=${spreadsheet.getId()}, Name=${spreadsheetName}`);

    var sheet = spreadsheet.getSheets()[0];
    sheet.setName(simplifiedKhoaHoc);
    Logger.log(`Renamed default sheet to '${simplifiedKhoaHoc}'.`);

    var fullSheetRange = sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns());
    fullSheetRange.setFontSize(11);
    fullSheetRange.setFontFamily("Arial");

    var widerColumnWidth = 150;
    sheet.setColumnWidths(2, 6, widerColumnWidth); // Cột B đến G (Học liệu đến Đáp án đúng)
    sheet.setColumnWidths(9, 2, widerColumnWidth); // Cột I đến J (Hướng dẫn giải đến XML Nhập liệu)
    sheet.setColumnWidth(1, 50); // Cột A (STT) nhỏ hơn

    var headerRange = sheet.getRange("A1:J1");
    headerRange.setVerticalAlignment("bottom");
    headerRange.setHorizontalAlignment("center");
    headerRange.setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

    sheet.getRange("A1:D1").setBackground(colorBlue);
    sheet.getRange("E1:H1").setBackground(colorRed);
    sheet.getRange("I1").setBackground(colorBlue);
    sheet.getRange("J1").setBackground(colorGreen);

    sheet.getRange("A1").setRichTextValue(createHeaderRichText("Đơn vị kiến thức", "<Mã ĐVKT>/<Dạng bài>"));
    sheet.getRange("B1").setRichTextValue(createHeaderRichText("Học liệu", "<nhập nội dung dạng HTML>"));
    sheet.getRange("C1").setRichTextValue(createHeaderRichText("Dạng câu hỏi", "{TN = Trắc Nghiệm\nDT = Điền Từ\nDD = Dropdown\nSX = Sắp Xếp\nN = Nối\nKT = Kéo Thả\nTL = Tự Luận \nS = Speaking\nDS = Đúng Sai}"));
    sheet.getRange("D1").setRichTextValue(createHeaderRichText("Cấp độ nhận biết", "{NB = Nhận biết\nTH = Thông hiểu\nVD = Vận dụng\nVDC = Vận dụng cao}"));
    sheet.getRange("E1").setRichTextValue(createHeaderRichText("Đề bài câu hỏi", ""));
    sheet.getRange("F1").setRichTextValue(createHeaderRichText("Nội dung câu hỏi", "{Ảnh: <tên hình ảnh>\nURL: https://mathplay-library.s3.amazonaws.com/TIENGTRUNG/%C4%90%E1%BB%81%20HSK/S%C3%A1ch/<tên audio>\nImage: = Ảnh:\nAudio, ảnh: = Audio, image:}"));
    sheet.getRange("G1").setRichTextValue(createHeaderRichText("Phương án câu hỏi", ""));
    sheet.getRange("H1").setRichTextValue(createHeaderRichText("Đáp án đúng", ""));
    sheet.getRange("I1").setRichTextValue(createHeaderRichText("Hướng dẫn giải", "{URL: <link audio>\nFlashcardVideo: <idFlashcard>}"));
    sheet.getRange("J1").setRichTextValue(createHeaderRichText("XML Nhập liệu", "<Lưu ý: Phần này hệ thống sẽ tự động điền nên không viết vào cột này>"));

    // --- BƯỚC 2: ĐIỀN DỮ LIỆU CẤU TRÚC (TĨNH) DỰA TRÊN KHÓA HỌC ---
    if (simplifiedKhoaHoc === "HSK 4") {
      populateHSK4GrammarSheet(sheet, grammarLessons);
    } else if (simplifiedKhoaHoc === "HSK 5") {
      populateHSK5GrammarSheet(sheet, grammarLessons);
    } else {
      Logger.log(`No specific grammar population logic for: ${simplifiedKhoaHoc}. Lessons will be empty.`);
    }

    // --- BƯỚC 3: GỌI GEMINI API VÀ ĐIỀN NỘI DUNG CÂU HỎI (NỘI DUNG TỪ callGeminiApiAndFillData) ---
    Logger.log(`Starting Gemini API call and data filling for ${simplifiedKhoaHoc} on new spreadsheet.`);
    
    if (simplifiedKhoaHoc !== "HSK 4" && simplifiedKhoaHoc !== "HSK 5") {
        return { success: false, message: "Chức năng API ngữ pháp chỉ hỗ trợ HSK 4 và HSK 5." };
    }

    // Lấy API keys
    const apiKeysJson = PropertiesService.getScriptProperties().getProperty(API_KEYS_PROPERTY_NAME);
    if (!apiKeysJson) {
        throw new Error("Không tìm thấy API keys Gemini. Vui lòng cấu hình 'storeApiKeys()' trước.");
    }
    const apiKeys = JSON.parse(apiKeysJson);
    if (!apiKeys || apiKeys.length === 0) {
        throw new Error("Danh sách API keys Gemini rỗng. Vui lòng cấu hình.");
    }

    // Lấy prompts từ sheet prompt
    const promptSpreadsheet = SpreadsheetApp.openById(PROMPT_SPREADSHEET_ID);
    const promptSheetName = `Prompt_ngu_phap_${simplifiedKhoaHoc.replace(" ", "")}`; // e.g., Prompt_ngu_phap_HSK4
    const promptSheet = promptSpreadsheet.getSheetByName(promptSheetName);
    if (!promptSheet) {
        throw new Error(`Không tìm thấy sheet prompt '${promptSheetName}' trong Spreadsheet prompt.`);
    }

    // Đọc dữ liệu prompts (STT, Dạng bài, Prompt)
    let promptDataRange = promptSheet.getRange(2, 1, promptSheet.getLastRow() - 1, 3); 
    let promptValues = promptDataRange.getValues();

    if (!promptValues || promptValues.length === 0) {
        throw new Error(`Không tìm thấy prompts trong sheet '${promptSheetName}'.`);
    }

    // === BỔ SUNG LỌC PROMPT TẠI ĐÂY ===
    promptValues = promptValues.filter(row => {
        const promptType = String(row[1]).trim(); // Đảm bảo lấy giá trị dạng string và loại bỏ khoảng trắng
        // Chỉ giữ lại các prompt KHÔNG bắt đầu bằng "Giải "
        return !promptType.startsWith("Giải ");
    });
    Logger.log(`Filtered prompts. Remaining prompts to process: ${promptValues.map(row => row[1]).join(", ")}`);
    // =================================

    const grammarListString = grammarLessons.join(', '); // Nối bằng ', ' cho prompt rõ ràng hơn
    Logger.log("Grammar lessons string for prompt: " + grammarListString);

    let lastUsedKeyIndex = parseInt(PropertiesService.getScriptProperties().getProperty(LAST_USED_GEMINI_KEY_INDEX_KEY) || '-1');
    
    let currentRowForData = 2; // Bắt đầu đổ dữ liệu từ hàng thứ 2 (sau tiêu đề)

    for (let i = 0; i < promptValues.length; i++) {
        const promptRow = promptValues[i];
        const promptType = promptRow[1]; // Cột B: Dạng bài
        const basePrompt = promptRow[2]; // Cột C: Prompt

        const fullPrompt = basePrompt.replace("{grammar}", grammarListString);
        Logger.log(`Processing prompt type: '${promptType}' with prompt: '${fullPrompt.substring(0, Math.min(fullPrompt.length, 100))}...'`);

        let geminiResponseText;
        try {
            const apiCallResult = makeGeminiApiCallWithRetryAndRotation(fullPrompt, apiKeys, lastUsedKeyIndex);
            geminiResponseText = apiCallResult.response;
            lastUsedKeyIndex = apiCallResult.newIndex; // Cập nhật index sau mỗi lần gọi thành công
            PropertiesService.getScriptProperties().setProperty(LAST_USED_GEMINI_KEY_INDEX_KEY, lastUsedKeyIndex.toString());
            Logger.log(`Gemini API call successful for '${promptType}'. Using key index: ${lastUsedKeyIndex}.`);
        } catch (apiError) {
            Logger.log(`Lỗi nghiêm trọng khi gọi Gemini API cho dạng bài '${promptType}': ${apiError.message}`);
            continue; // Bỏ qua prompt này và tiếp tục với prompt khác
        }

        let responseParsedData; 
        try {
            let cleanResponse = geminiResponseText.replace(/```json\n?|\n?```/g, '').trim();
            // Cố gắng loại bỏ dấu phẩy thừa trước ngoặc đóng `}` hoặc `]`
            cleanResponse = cleanResponse.replace(/,\s*([}\]])/g, "$1"); 
            responseParsedData = JSON.parse(cleanResponse);
            if (!responseParsedData || !Array.isArray(responseParsedData.cau_hoi)) { 
                throw new Error("Phản hồi Gemini không phải là một đối tượng JSON hợp lệ với key 'cau_hoi' là mảng.");
            }
            Logger.log(`Parsed ${responseParsedData.cau_hoi.length} objects from Gemini response for '${promptType}'.`);
        } catch (parseError) {
            Logger.log(`Lỗi khi parse phản hồi JSON từ Gemini cho dạng bài '${promptType}': ${parseError.message}. Phản hồi thô: ${geminiResponseText.substring(0, Math.min(geminiResponseText.length, 200))}`);
            continue; // Bỏ qua prompt này và tiếp tục với prompt khác
        }

        // Đổ dữ liệu vào sheet đích
        fillSpecificGrammarData(sheet, simplifiedKhoaHoc, promptType, responseParsedData.cau_hoi, currentRowForData);

        // Cập nhật currentRowForData cho dạng bài tiếp theo
        if (simplifiedKhoaHoc === "HSK 4") {
            if (promptType === "Phán đoán đúng sai") currentRowForData += 7;
            else if (promptType === "Sắp xếp thành câu hoàn chỉnh") currentRowForData += 6;
            else if (promptType === "Điền từ vào vị trí A,B,C,D.") currentRowForData += 6;
        } else if (simplifiedKhoaHoc === "HSK 5") {
            if (promptType === "Phán đoán đúng sai") currentRowForData += 5;
            else if (promptType === "Sắp xếp thành câu hoàn chỉnh") currentRowForData += 5;
        }
    }

    // --- BƯỚC 4: HOÀN TẤT VÀ TRẢ VỀ KẾT QUẢ ---
    sheet.autoResizeColumns(1, sheet.getLastColumn()); // Tự động điều chỉnh chiều rộng các cột sau khi điền tất cả dữ liệu

    var spreadsheetUrl = spreadsheet.getUrl();
    Logger.log("Grammar Questions Spreadsheet created and filled successfully: " + spreadsheetUrl);

    return { success: true, data: { newSheetUrl: spreadsheetUrl } };

  } catch (e) {
    Logger.log("Lỗi trong generateGrammarQuestions (integrated): " + e.message + "\nStack: " + e.stack);
    return { success: false, message: "Lỗi khi tạo và điền câu hỏi ngữ pháp: " + e.message };
  }
}

// --- HÀM HỖ TRỢ: Đổ dữ liệu cho HSK4 ---
/**
 * Đổ dữ liệu ngữ pháp vào sheet theo cấu trúc HSK4.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet Sheet đích.
 * @param {string[]} grammarLessons Mảng các chuỗi bài học ngữ pháp.
 */
function populateHSK4GrammarSheet(sheet, grammarLessons) {
  Logger.log("Populating HSK4 grammar sheet...");
  let rowNum = 2; // Bắt đầu từ hàng thứ 2 (sau tiêu đề)
  let lessonIndex = 0; // Index để lấy bài học từ mảng grammarLessons

  // 7 dòng đầu tiên: DS, VD, Phán đoán đúng sai
  for (let i = 0; i < 7; i++) {
    sheet.getRange(rowNum, 1).setValue(rowNum - 1); // STT
    sheet.getRange(rowNum, 3).setValue("DS"); // Dạng câu hỏi
    sheet.getRange(rowNum, 4).setValue("VD"); // Cấp độ nhận biết
    sheet.getRange(rowNum, 5).setValue("Phán đoán đúng sai"); // Đề bài câu hỏi
    rowNum++;
  }

  // 6 dòng tiếp theo: SX, TH, Sắp xếp thành câu hoàn chỉnh
  for (let i = 0; i < 6; i++) {
    sheet.getRange(rowNum, 1).setValue(rowNum - 1);
    sheet.getRange(rowNum, 3).setValue("SX");
    sheet.getRange(rowNum, 4).setValue("TH");
    sheet.getRange(rowNum, 5).setValue("Sắp xếp thành câu hoàn chỉnh");
    rowNum++;
  }

  // 6 dòng cuối: TN, TH
  for (let i = 0; i < 6; i++) {
    sheet.getRange(rowNum, 1).setValue(rowNum - 1);
    sheet.getRange(rowNum, 3).setValue("TN");
    sheet.getRange(rowNum, 4).setValue("TH");
    // Cột E (Đề bài câu hỏi) sẽ trống
    rowNum++;
  }
  
  Logger.log("Finished populating HSK4 grammar sheet.");
}

// --- HÀM HỖ TRỢ: Đổ dữ liệu cho HSK5 ---
/**
 * Đổ dữ liệu ngữ pháp vào sheet theo cấu trúc HSK5.
 * @param {GoogleAppsScript.Spreadsheet.Sheet} sheet Sheet đích.
 * @param {string[]} grammarLessons Mảng các chuỗi bài học ngữ pháp.
 */
function populateHSK5GrammarSheet(sheet, grammarLessons) {
  Logger.log("Populating HSK5 grammar sheet...");
  let rowNum = 2; // Bắt đầu từ hàng thứ 2 (sau tiêu đề)
  let lessonIndex = 0; // Index để lấy bài học từ mảng grammarLessons

  // 5 dòng đầu tiên: DS, VDC, Phán đoán đúng sai
  for (let i = 0; i < 5; i++) {
    sheet.getRange(rowNum, 1).setValue(rowNum - 1);
    sheet.getRange(rowNum, 3).setValue("DS");
    sheet.getRange(rowNum, 4).setValue("VDC");
    sheet.getRange(rowNum, 5).setValue("Phán đoán đúng sai");
    rowNum++;
  }

  // 5 dòng tiếp theo: SX, VD, Sắp xếp thành câu hoàn chỉnh
  for (let i = 0; i < 5; i++) {
    sheet.getRange(rowNum, 1).setValue(rowNum - 1);
    sheet.getRange(rowNum, 3).setValue("SX");
    sheet.getRange(rowNum, 4).setValue("VD");
    sheet.getRange(rowNum, 5).setValue("Sắp xếp thành câu hoàn chỉnh");
    rowNum++;
  }
  Logger.log("Finished populating HSK5 grammar sheet.");
}

/**
 * Hàm hỗ trợ để gọi Gemini API với cơ chế quay vòng key và thử lại.
 * @param {string} promptText Văn bản prompt đầy đủ.
 * @param {string[]} apiKeys Mảng các API keys.
 * @param {number} lastUsedIndex Index của key đã dùng gần nhất.
 * @returns {Object} Đối tượng { response: string, newIndex: number }.
 * @throws {Error} Nếu tất cả các lần thử đều thất bại.
 */
function makeGeminiApiCallWithRetryAndRotation(promptText, apiKeys, lastUsedIndex) {
    let currentKeyIndex = (lastUsedIndex + 1) % apiKeys.length; 
    if (currentKeyIndex < 0) currentKeyIndex = 0; // Đảm bảo index không âm nếu lastUsedIndex là -1

    for (let attempt = 0; attempt < MAX_API_RETRIES; attempt++) {
        const apiKey = apiKeys[currentKeyIndex];
        const url = `${GEMINI_API_ENDPOINT}?key=${apiKey}`;
        
        const payload = {
            contents: [{
                parts: [{
                    text: promptText
                }]
            }]
        };

        const options = {
            method: "post",
            contentType: "application/json",
            payload: JSON.stringify(payload),
            muteHttpExceptions: true
        };

        Logger.log(`Attempt ${attempt + 1}/${MAX_API_RETRIES} with API Key Index ${currentKeyIndex}.`);

        try {
            const response = UrlFetchApp.fetch(url, options);
            const responseCode = response.getResponseCode();
            const responseText = response.getContentText();

            if (responseCode === 200) {
                const responseJson = JSON.parse(responseText);
                if (responseJson.candidates && responseJson.candidates.length > 0 && 
                    responseJson.candidates[0].content && responseJson.candidates[0].content.parts && 
                    responseJson.candidates[0].content.parts.length > 0 && responseJson.candidates[0].content.parts[0].text) {
                    
                    Logger.log(`API call successful. Key index: ${currentKeyIndex}.`);
                    return { response: responseJson.candidates[0].content.parts[0].text, newIndex: currentKeyIndex };
                } else {
                    Logger.log(`API call successful (200 OK) but unexpected response structure. Response: ${responseText}`);
                    // Thử lại với key khác nếu cấu trúc không như mong đợi
                    currentKeyIndex = (currentKeyIndex + 1) % apiKeys.length;
                }
            } else {
                Logger.log(`API call failed (Code: ${responseCode}). Response: ${responseText}`);
                currentKeyIndex = (currentKeyIndex + 1) % apiKeys.length;
            }
        } catch (e) {
            Logger.log(`Error during API fetch: ${e.message}. Attempting next key.`);
            currentKeyIndex = (currentKeyIndex + 1) % apiKeys.length;
            Utilities.sleep(1500 * (attempt + 1)); 
        }
    }
    throw new Error(`Gemini API call failed after ${MAX_API_RETRIES} attempts with all available keys.`);
}


/**
 * Hàm hỗ trợ điền dữ liệu câu hỏi ngữ pháp vào sheet đích.
 *
 * @param {GoogleAppsScript.Spreadsheet.Sheet} targetSheet Sheet đích (HSK4/HSK5).
 * @param {string} simplifiedKhoaHoc Tên khóa học đã được làm sạch.
 * @param {string} promptType Loại prompt (e.g., "Phán đoán đúng sai").
 * @param {Object[]} questionsArray Mảng các đối tượng câu hỏi từ phản hồi Gemini (đã là mảng `cau_hoi`).
 * @param {number} startRow Bắt đầu điền từ hàng này.
 */
function fillSpecificGrammarData(targetSheet, simplifiedKhoaHoc, promptType, questionsArray, startRow) {
    Logger.log(`Starting fillSpecificGrammarData for '${promptType}' from row ${startRow}.`);
    
    // Lấy chỉ số cột một lần
    const colBIndex = targetSheet.getRange("B1").getColumn(); // Học liệu (grammar)
    const colEIndex = targetSheet.getRange("E1").getColumn(); // Đề bài câu hỏi (de_bai)
    const colFIndex = targetSheet.getRange("F1").getColumn(); // Nội dung câu hỏi (chinese)
    const colGIndex = targetSheet.getRange("G1").getColumn(); // Phương án câu hỏi (chinese cho sắp xếp)
    const colHIndex = targetSheet.getRange("H1").getColumn(); // Đáp án đúng (trans)

    // Xác định số lượng dòng cần điền (để không điền quá số ô đã được tạo sẵn)
    let numRowsToFill = 0;
    if (simplifiedKhoaHoc === "HSK 4") {
        if (promptType === "Phán đoán đúng sai") numRowsToFill = 7;
        else if (promptType === "Sắp xếp thành câu hoàn chỉnh") numRowsToFill = 6;
        else if (promptType === "Điền từ vào vị trí A,B,C,D.") numRowsToFill = 6;
    } else if (simplifiedKhoaHoc === "HSK 5") {
        if (promptType === "Phán đoán đúng sai") numRowsToFill = 5;
        else if (promptType === "Sắp xếp thành câu hoàn chỉnh") numRowsToFill = 5;
    }

    if (numRowsToFill === 0) {
        Logger.log(`Warning: numRowsToFill is 0 for ${simplifiedKhoaHoc} and ${promptType}. No data will be filled.`);
        return;
    }

    for (let i = 0; i < numRowsToFill; i++) {
        const questionObj = questionsArray[i]; // Lấy đối tượng câu hỏi tương ứng từ mảng `cau_hoi`
        const currentRow = startRow + i;

        if (questionObj) {
            // Điền cột B (Học liệu - grammar) cho tất cả các dạng bài
            targetSheet.getRange(currentRow, colBIndex).setValue(questionObj.grammar || '');

            if (promptType === "Phán đoán đúng sai") {
                targetSheet.getRange(currentRow, colFIndex).setValue(questionObj.chinese || ''); // Cột F
                targetSheet.getRange(currentRow, colHIndex).setValue(questionObj.trans || ''); // Cột H
            } else if (promptType === "Sắp xếp thành câu hoàn chỉnh") {
                targetSheet.getRange(currentRow, colGIndex).setValue(questionObj.chinese || ''); // Cột G
                targetSheet.getRange(currentRow, colHIndex).setValue(questionObj.trans || ''); // Cột H
            } else if (promptType === "Điền từ vào vị trí A,B,C,D.") {
                targetSheet.getRange(currentRow, colEIndex).setValue(questionObj.de_bai || ''); // Cột E
                targetSheet.getRange(currentRow, colFIndex).setValue(questionObj.chinese || ''); // Cột F
                targetSheet.getRange(currentRow, colHIndex).setValue(questionObj.trans || ''); // Cột H
            }
        } else {
            // Nếu Gemini trả về ít đối tượng hơn số dòng cần điền, để trống các ô còn lại
            Logger.log(`Not enough data from Gemini for ${promptType}. Missing object at index ${i}. Filling empty cells.`);
            // Có thể tùy chọn xóa nội dung cũ nếu có, hoặc cứ để trống là được
            targetSheet.getRange(currentRow, colBIndex).clearContent();
            targetSheet.getRange(currentRow, colEIndex).clearContent();
            targetSheet.getRange(currentRow, colFIndex).clearContent();
            targetSheet.getRange(currentRow, colGIndex).clearContent();
            targetSheet.getRange(currentRow, colHIndex).clearContent();
        }
    }
    Logger.log(`Finished filling data for '${promptType}'.`);
}

/**
 * Hàm này nhận ID của một Spreadsheet câu hỏi, đọc các câu hỏi đã được tạo,
 * gọi Gemini API để tạo lời giải cho mỗi câu hỏi và điền vào cột 'Hướng dẫn giải' (cột I) với định dạng Rich Text.
 *
 * @param {string} spreadsheetId ID của Spreadsheet câu hỏi cần tạo lời giải.
 * @returns {Object} Đối tượng kết quả { success: boolean, message?: string }.
 */
function generateSolutions_GrammarQuestions(spreadsheetId) {
    Logger.log(`Starting generateSolutions_GrammarQuestions for spreadsheet ID: ${spreadsheetId}`);
    try {
        const targetSpreadsheet = SpreadsheetApp.openById(spreadsheetId);
        const sheet = targetSpreadsheet.getSheets()[0];
        const sheetName = sheet.getName();

        if (sheetName !== "HSK 4" && sheetName !== "HSK 5") {
            return { success: false, message: `Tạo lời giải chỉ hỗ trợ cho sheet HSK 4 và HSK 5. Tên sheet hiện tại: ${sheetName}` };
        }

        // --- Lấy API keys và Prompts ---
        const apiKeysJson = PropertiesService.getScriptProperties().getProperty(API_KEYS_PROPERTY_NAME);
        if (!apiKeysJson) throw new Error("Không tìm thấy API keys Gemini.");
        const apiKeys = JSON.parse(apiKeysJson);
        if (!apiKeys || apiKeys.length === 0) throw new Error("Danh sách API keys Gemini rỗng.");

        const promptSpreadsheet = SpreadsheetApp.openById(PROMPT_SPREADSHEET_ID);
        const promptSheetName = `Prompt_ngu_phap_${sheetName.replace(" ", "")}`;
        const promptSheet = promptSpreadsheet.getSheetByName(promptSheetName);
        if (!promptSheet) throw new Error(`Không tìm thấy sheet prompt '${promptSheetName}'.`);

        const promptValues = promptSheet.getRange(2, 1, promptSheet.getLastRow() - 1, 3).getValues();
        if (!promptValues || promptValues.length === 0) throw new Error(`Không tìm thấy prompts trong sheet '${promptSheetName}'.`);

        const solutionPrompts = {};
        promptValues.forEach(row => {
            const promptType = row[1];
            const promptText = row[2];
            if (promptType.startsWith("Giải ")) {
                solutionPrompts[promptType] = promptText;
            }
        });
        Logger.log("Loaded solution prompts: " + Object.keys(solutionPrompts).join(", "));
        
        // --- Đọc dữ liệu từ sheet câu hỏi ---
        const lastRow = sheet.getLastRow();
        if (lastRow < 2) {
            Logger.log("Không có dòng câu hỏi nào để tạo lời giải.");
            return { success: true, message: "Không có câu hỏi nào để tạo lời giải." };
        }
        const dataRange = sheet.getRange(`B2:H${lastRow}`);
        const questionData = dataRange.getValues();

        // --- Lặp qua từng câu hỏi và tạo lời giải ---
        let lastUsedKeyIndex = parseInt(PropertiesService.getScriptProperties().getProperty(LAST_USED_GEMINI_KEY_INDEX_KEY) || '-1');

        // Định nghĩa các kiểu text styles một lần
        const boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
        const italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();
        const greenTextStyle = SpreadsheetApp.newTextStyle().setForegroundColor("#27ae60").build(); // Màu xanh lá cây

        for (let i = 0; i < questionData.length; i++) {
            const rowData = questionData[i];
            const currentRowNum = i + 2;

            const grammar = rowData[0];
            const questionType = rowData[3];
            const instruction = rowData[3];
            const questionF = rowData[4];
            const questionG = rowData[5];
            let answer = rowData[6]; // Lấy giá trị từ cột H

            if (!grammar && !questionType) {
                continue;
            }

            // === BỔ SUNG LOGIC BỎ QUA DÒNG ĐÃ CÓ LỜI GIẢI HỢP LỆ ===
            const existingSolutionContent = String(sheet.getRange(currentRowNum, 9).getValue()).trim(); // Lấy nội dung cột I
            if (existingSolutionContent !== '' && !existingSolutionContent.startsWith("Lỗi")) {
                Logger.log(`Skipping row ${currentRowNum}: Column I already contains a valid solution. Content: '${existingSolutionContent.substring(0, Math.min(existingSolutionContent.length, 50))}...'`);
                continue; // Bỏ qua dòng này
            }
            // =======================================================

            let promptText = "";
            let richTextBuilder = SpreadsheetApp.newRichTextValue();

            // Chuyển đổi đáp án A,B,C,D thành 1,2,3,4 ở cột H
            if (typeof answer === 'string') {
              const upperCaseAnswer = answer.toUpperCase().trim();
              if (upperCaseAnswer === 'A') {
                  sheet.getRange(currentRowNum, 8).setValue(1);
              } else if (upperCaseAnswer === 'B') {
                  sheet.getRange(currentRowNum, 8).setValue(2);
              } else if (upperCaseAnswer === 'C') {
                  sheet.getRange(currentRowNum, 8).setValue(3);
              } else if (upperCaseAnswer === 'D') {
                  sheet.getRange(currentRowNum, 8).setValue(4);
              }
            }
            let edit_answer = "";
            if (questionType === "Phán đoán đúng sai") {
              if (answer === "đúng sai: 0"){
                edit_answer = "Câu Sai";
              } else {
                edit_answer = "Câu Đúng";
              }
              promptText = solutionPrompts["Giải Phán đoán đúng sai"]
                    .replace("{grammar}", grammar)
                    .replace("{question}", questionF)
                    .replace("{answer}", edit_answer);
            } else if (questionType === "Sắp xếp thành câu hoàn chỉnh") {
                promptText = solutionPrompts["Giải Sắp xếp thành câu hoàn chỉnh"]
                    .replace("{grammar}", grammar)
                    .replace("{question}", questionG)
                    .replace("{answer}", answer);
            } else if (typeof questionType === 'string' && questionType.trim().startsWith("Điền từ")) {
                promptText = solutionPrompts["Giải Điền từ vào vị trí A,B,C,D."]
                    .replace("{grammar}", grammar)
                    .replace("{instruction}", instruction)
                    .replace("{question}", questionF)
                    .replace("{answer}", answer);

            } else {
                Logger.log(`Skipping row ${currentRowNum}: Unknown question type '${questionType}'`);
                continue; 
            }
            
            Logger.log(`Generating solution for row ${currentRowNum}, type: '${questionType}'`);
            
            let geminiResponseText;
            try {
                const apiCallResult = makeGeminiApiCallWithRetryAndRotation(promptText, apiKeys, lastUsedKeyIndex);
                geminiResponseText = apiCallResult.response;
                lastUsedKeyIndex = apiCallResult.newIndex;
                PropertiesService.getScriptProperties().setProperty(LAST_USED_GEMINI_KEY_INDEX_KEY, lastUsedKeyIndex.toString());
            } catch (apiError) {
                Logger.log(`Lỗi nghiêm trọng khi gọi Gemini API cho lời giải hàng ${currentRowNum}: ${apiError.message}`);
                sheet.getRange(currentRowNum, 9).setValue(`Lỗi API: ${apiError.message}`);
                SpreadsheetApp.flush(); // Flush lỗi API ngay lập tức
                continue; 
            }

            try {
                let cleanResponse = geminiResponseText
                  .replace(/```json\n?|\n?```/g, '') // Bước 1: Loại bỏ markdown code block
                  .replace(/,\s*([}\]])/g, "$1")     // Bước 2 (MỚI): Loại bỏ dấu phẩy thừa
                  .trim();
                let parsedResponse = JSON.parse(cleanResponse);

                let currentText = "";

                if (questionType === "Phán đoán đúng sai") {
                    const reason = parsedResponse.reason || '';
                    const scriptVietnamese = parsedResponse.script_vietnamese || '';
                    const correctAnswers = parsedResponse.answers || '';
                    
                    // Thêm lý do
                    currentText += reason + "\n\n";

                    // Kiểm tra đáp án để thêm phần sửa lỗi
                    if (String(answer).trim() === "đúng sai: 0") {
                      const fixText = `Sửa: ${correctAnswers}`;
                      currentText += fixText + "\n";
                    }

                    // Thêm phần dịch
                    const translationLabel = "Tạm dịch: ";
                    currentText += translationLabel + "\n";
                    currentText += scriptVietnamese;
                    
                    richTextBuilder.setText(currentText);

                    // Áp dụng định dạng
                    if (String(answer).trim() === "đúng sai: 0") {
                        const fixStartIndex = currentText.indexOf("Sửa:");
                        if(fixStartIndex !== -1){
                           richTextBuilder.setTextStyle(fixStartIndex, fixStartIndex + "Sửa:".length + correctAnswers.length, boldStyle);
                        }
                    }
                    const translationStartIndex = currentText.indexOf(translationLabel);
                    if(translationStartIndex !== -1){
                        richTextBuilder.setTextStyle(translationStartIndex, translationStartIndex + translationLabel.length, boldStyle);
                        richTextBuilder.setTextStyle(translationStartIndex + translationLabel.length, currentText.length, italicStyle);
                    }
                } 
                else if (questionType === "Sắp xếp thành câu hoàn chỉnh") {
                    const reason = parsedResponse.reason || '';
                    const scriptVietnamese = parsedResponse.script_vietnamese || '';
                    const translationLabel = "Tạm dịch:\n";

                    currentText = `${reason}\n\n${translationLabel}${scriptVietnamese}`;
                    richTextBuilder.setText(currentText);

                    // Áp dụng định dạng
                    const translationStartIndex = currentText.indexOf(translationLabel);
                    if(translationStartIndex !== -1){
                        richTextBuilder.setTextStyle(translationStartIndex, translationStartIndex + translationLabel.length, boldStyle);
                        richTextBuilder.setTextStyle(translationStartIndex + translationLabel.length, currentText.length, italicStyle);
                    }
                } 
                else if (questionType.startsWith("Điền từ")) {
                    const part1 = parsedResponse.part_1 || '';
                    const part2 = parsedResponse.part_2 || '';
                    const part3 = parsedResponse.part_3 || ''; // Từ cần điền
                    const part4 = parsedResponse.part_4 || '';
                    const part5 = parsedResponse.part_5 || ''; // Dịch nghĩa
                    const translationLabel = "Tạm dịch: ";

                    currentText = `${part1}\n\n${part2}${part3}${part4}\n${translationLabel}\n${part5}`;
                    richTextBuilder.setText(currentText);

                    // Áp dụng định dạng
                    const part3StartIndex = (part1 + "\n\n" + part2).length;
                    richTextBuilder.setTextStyle(part3StartIndex, part3StartIndex + part3.length, greenTextStyle);

                    const translationStartIndex = currentText.indexOf(translationLabel);
                    if(translationStartIndex !== -1){
                        richTextBuilder.setTextStyle(translationStartIndex, translationStartIndex + translationLabel.length, boldStyle);
                        richTextBuilder.setTextStyle(translationStartIndex + translationLabel.length, currentText.length, italicStyle);
                    }
                }

                sheet.getRange(currentRowNum, 9).setRichTextValue(richTextBuilder.build());
                Logger.log(`Successfully filled rich text solution for row ${currentRowNum}.`);

            } catch (parseError) {
                Logger.log(`Lỗi khi parse hoặc build rich text lời giải cho hàng ${currentRowNum}: ${parseError.message}. Phản hồi thô: ${geminiResponseText}`);
                sheet.getRange(currentRowNum, 9).setValue(`Lỗi Parse/Build: ${geminiResponseText}`);
                continue;
            }
            SpreadsheetApp.flush();
            Utilities.sleep(1000); 
        }

        return { success: true, message: "Đã tạo lời giải thành công." };

    } catch (e) {
        Logger.log("Lỗi trong generateSolutions: " + e.message + "\nStack: " + e.stack);
        return { success: false, message: "Lỗi khi tạo lời giải: " + e.message };
    }
}
