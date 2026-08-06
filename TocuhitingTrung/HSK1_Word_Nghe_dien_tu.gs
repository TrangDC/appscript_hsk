function getPrompt_HSK1_ListenAndFill(wordsString) {
  return `Bạn là chuyên gia soạn đề thi HSK1.
Nhiệm vụ: Tạo bài tập "Nghe và điền từ vào chỗ trống" gồm 4 câu hỏi từ danh sách: ${wordsString}

Yêu cầu:
1. Chọn 4 từ vựng (ưu tiên từ có 2 chữ Hán).
2. Trường "word": Chữ Hán đầy đủ.
3. Trường "display_format": Chọn 1 chữ Hán trong từ để đặt vào ngoặc vuông [], chữ còn lại giữ nguyên. (Ví dụ: từ "老师" thì ghi là "老[师]").
4. Trường "explanation": Viết theo mẫu "[Từ] có phiên âm là [pinyin], nghĩa là "[Nghĩa]"".

Kết quả trả về JSON.`;
}

function populateHSK1_ListenAndFill(sheet, wordsString, specificPrompt, maDVKT, legacyReference) {
  Logger.log("Đang tạo dữ liệu cho: " + sheet.getName());
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "word_listen_fill");
  
  // 1. Gọi AI lấy dữ liệu
  const basePrompt = getPrompt_HSK1_ListenAndFill(wordsString);
  const prompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại từ nghe, transcript nghe và mẫu điền từ cũ.\n");
  let data = callGeminiWithSchema(prompt, 4);
  let candidateItems = (data.questions || []).map(q => buildComparableItem_(
    "word_listen_fill",
    "Nghe và điền từ vào chỗ trống",
    q.word || "",
    (q.display_format || "") + "\n" + (q.pinyin || ""),
    ""
  ));
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng nghe điền từ HSK1/2. Thử sinh lại 1 lần.");
    data = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại transcript nghe và mẫu điền cũ.\n"), 4);
  }

  const startRow = 2;
  const numQuestions = data.questions.length; // 4 câu

  // 2. Điền Tiêu đề đề bài chung vào cột E (Ô E2)
  

  // 3. Lặp qua 4 câu hỏi để điền dữ liệu
  data.questions.forEach((q, index) => {
    let row = startRow + index;
    
    // Cột C, D
    sheet.getRange("A" + row).setValue(maDVKT); 
    sheet.getRange("C" + row).setValue("DT");
    sheet.getRange("D" + row).setValue("NB");
    sheet.getRange("E" + row).setValue("Nghe và điền từ vào chỗ trống");
    
    // Cột F: Script: [Từ vựng]
    sheet.getRange("F" + row).setValue("Script: " + q.word);
    
    // Cột G: Định dạng 老[师] + xuống dòng + pinyin
    let contentG = q.display_format + "\n" + q.pinyin;
    sheet.getRange("G" + row).setValue(contentG);
    
    // Cột I: Lời giải
    sheet.getRange("I" + row).setValue(q.explanation);
  });

  // 4. Định dạng và Kẻ viền
  let lastRow = startRow + numQuestions - 1;
  let tableRange = sheet.getRange(1, 1, lastRow, 9); // Từ A1 đến I5
  tableRange.setBorder(true, true, true, true, true, true, "black", SpreadsheetApp.BorderStyle.SOLID);

  // Căn lề
  sheet.getRange(startRow, 3, numQuestions, 2).setHorizontalAlignment("center"); // Cột C, D
  
  // Wrap text
  sheet.getRange(startRow, 6, numQuestions, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP); // Cột F
  sheet.getRange(startRow, 7, numQuestions, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP); // Cột G
  sheet.getRange(startRow, 9, numQuestions, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP); // Cột I
  
  // Căn lề trên cho cột G và I để dễ đọc
  sheet.getRange(startRow, 7, numQuestions, 1).setVerticalAlignment("top");
  sheet.getRange(startRow, 9, numQuestions, 1).setVerticalAlignment("top");

  Logger.log("Hoàn thành Dạng 4 HSK1.");
}