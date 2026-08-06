function getPrompt_HSK1_ListenSelect(wordsString) {
  return `Bạn là chuyên gia soạn đề thi HSK1.
  Nhiệm vụ: Tạo bài tập "Nghe và chọn đáp án đúng" gồm 4 câu hỏi từ danh sách: ${wordsString}

  Yêu cầu về 4 câu hỏi:
  - Câu 1: Các đáp án là 3 biến thể Phiên âm (Pinyin).
  - Câu 2: Các đáp án là 3 biến thể Nghĩa tiếng Việt.
  - Câu 3 & 4: Các đáp án là dạng kết hợp "Chữ Hán|Pinyin".

  ⚠️ QUY TẮC ĐÁP ÁN (BẮT BUỘC):
  1. Vị trí đáp án đúng (answer_index) cho 4 câu hỏi PHẢI ĐA DẠNG và XÁO TRỘN ngẫu nhiên.
  2. TUYỆT ĐỐI KHÔNG để cả 4 đáp án đúng đều nằm ở cùng một vị trí (ví dụ: không được đều là số 1).
  3. TUYỆT ĐỐI KHÔNG tạo ra các dãy số dễ đoán như 1-2-3-1 hoặc 3-2-1-3. 
  4. Phân bổ các số 1, 2, 3 một cách cân bằng nhất có thể qua 4 câu.

  Trường "explanation": Viết theo mẫu "[Từ] có phiên âm là [pinyin], nghĩa là "[Nghĩa]"".

  Kết quả trả về JSON.`;
}

function populateHSK1_ListenSelect(sheet, wordsString, specificPrompt, maDVKT, legacyReference) {
  Logger.log("Đang tạo dữ liệu cho: " + sheet.getName());
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "word_listen_select");
  
  // 1. Gọi AI lấy dữ liệu
  const basePrompt = getPrompt_HSK1_ListenSelect(wordsString);
  const prompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại transcript nghe, phương án và đáp án cũ.\n");
  let data = callGeminiWithSchema(prompt, 5);
  let candidateItems = (data.questions || []).map((q, index) => buildComparableItem_(
    "word_listen_select",
    "Nghe và chọn đáp án đúng",
    q.word || "",
    index < 2 ? (q.options || []).join("\n") : (q.options || []).map(opt => opt.replace("|", "<br/>" )).join("\n"),
    String(q.answer_index || "")
  ));
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng nghe chọn từ vựng HSK1/2. Thử sinh lại 1 lần.");
    data = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại transcript, phương án và đáp án cũ.\n"), 5);
  }

  const startRow = 2;
  const numQuestions = data.questions.length; // 4 câu

  // 2. Lặp qua 4 câu hỏi
  data.questions.forEach((q, index) => {
    let row = startRow + index;
    
    // Cột C, D, E
    sheet.getRange("A" + row).setValue(maDVKT); 
    sheet.getRange("C" + row).setValue("TN");
    sheet.getRange("D" + row).setValue("NB");
    sheet.getRange("E" + row).setValue("Nghe và chọn đáp án đúng");
    
    // Cột F: Script: [Từ vựng]
    sheet.getRange("F" + row).setValue("Script: " + q.word);
    
    // Cột G: Xử lý phương án
    let formattedOptions = "";
    if (index < 2) {
      // 2 câu đầu: List bình thường
      formattedOptions = q.options.join("\n");
    } else {
      // 2 câu sau: Thay thế dấu | bằng <br/>
      formattedOptions = q.options.map(opt => opt.replace("|", "<br/>")).join("\n");
    }
    sheet.getRange("G" + row).setValue(formattedOptions);
    
    // Cột H: Đáp án đúng
    sheet.getRange("H" + row).setValue(q.answer_index);

    // Cột I: Lời giải
    sheet.getRange("I" + row).setValue(q.explanation);
  });

  // 3. Định dạng và Kẻ viền
  let lastRow = startRow + numQuestions - 1;
  let tableRange = sheet.getRange(1, 1, lastRow, 9);
  tableRange.setBorder(true, true, true, true, true, true, "black", SpreadsheetApp.BorderStyle.SOLID);

  // Căn lề
  sheet.getRange(startRow, 3, numQuestions, 2).setHorizontalAlignment("center"); // Cột C, D
  sheet.getRange(startRow, 8, numQuestions, 1).setHorizontalAlignment("center"); // Cột H

  
  // Căn lề trên
  sheet.getRange(startRow, 7, numQuestions, 1).setVerticalAlignment("top");
  sheet.getRange(startRow, 9, numQuestions, 1).setVerticalAlignment("top");

  Logger.log("Hoàn thành Dạng 5 HSK1.");
}