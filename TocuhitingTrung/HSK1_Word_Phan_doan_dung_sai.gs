function getPrompt_HSK1_TrueFalse(wordsString) {
  return `Bạn là chuyên gia soạn đề thi HSK1. 
Nhiệm vụ: Tạo bài tập "Phán đoán đúng sai" gồm 5 câu hỏi từ danh sách: ${wordsString}

Yêu cầu:
1. Chọn 5 từ vựng.
2. Tạo khẳng định mẫu: "[Chữ Hán] /[Pinyin]/ có nghĩa là [Nghĩa]".
3. Trường "is_correct": Điền 1 nếu khẳng định đúng, 0 nếu khẳng định sai.

4. Yêu cầu cực kỳ quan trọng về trường "explanation":
Viết lời giải theo cấu trúc: Khẳng định "[Nội dung câu hỏi]" là [ĐÚNG/SAI]. [Giải thích chi tiết nghĩa đúng].

Ví dụ 1 (Sai):
Câu hỏi: 你 /nǐ/ có nghĩa là Anh ấy
Giải thích: Khẳng định "nǐ /nǐ/ có nghĩa là Anh ấy" là SAI. 你 có phiên âm là nǐ, có nghĩa là "Bạn, anh, chị".

Ví dụ 2 (Đúng):
Câu hỏi: 老师 /lǎoshī/ có nghĩa là Giáo viên
Giải thích: Khẳng định "老师 /lǎoshī/ có nghĩa là Giáo viên" là ĐÚNG. 老师 có phiên âm là lǎoshī, có nghĩa là "Thầy giáo, cô giáo".

YÊU CẦU TRẢ VỀ ĐẦY ĐỦ CÁC TRƯỜNG YÊU CẦU CỦA SCHEMA JSON.
Kết quả trả về JSON.`;
}

function populateHSK1_TrueFalse(sheet, wordsString, specificPrompt, maDVKT, legacyReference) {
  Logger.log("Đang tạo dữ liệu cho: " + sheet.getName());
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "word_true_false");
  
  // 1. Gọi AI lấy dữ liệu
  const basePrompt = getPrompt_HSK1_TrueFalse(wordsString);
  const prompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại các mệnh đề Đúng/Sai cũ hoặc đổi nghĩa quá sát mẫu cũ.\n");
  let data = callGeminiWithSchema(prompt, 3);
  let candidateItems = (data.questions || []).map(q => buildComparableItem_(
    "word_true_false",
    "Phán đoán đúng sai",
    `${q.word} /${q.pinyin}/ có nghĩa là ${q.displayed_meaning}`,
    "",
    "đúng sai: " + q.is_correct
  ));
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng đúng/sai từ vựng. Thử sinh lại 1 lần.");
    data = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại mệnh đề và đáp án cũ.\n"), 3);
  }

  const startRow = 2;
  const numQuestions = data.questions.length; // 5 câu

  // 2. Điền Tiêu đề đề bài chung vào cột E (Ô E2)

  // 3. Lặp qua 5 câu hỏi để điền vào các dòng
  data.questions.forEach((q, index) => {
    let row = startRow + index;
    
    // Cột C, D
    sheet.getRange("A" + row).setValue(maDVKT); 
    sheet.getRange("C" + row).setValue("DS");
    sheet.getRange("D" + row).setValue("NB");
    sheet.getRange("E" + row).setValue("Phán đoán đúng sai");
    
    // Cột F: Nội dung câu hỏi (VD: 中国 /Zhōngguó/ có nghĩa là nước Mỹ)
    let questionText = `${q.word} /${q.pinyin}/ có nghĩa là ${q.displayed_meaning}`;
    sheet.getRange("F" + row).setValue(questionText);
    
    // Cột H: Đáp án (đúng sai: 0 hoặc đúng sai: 1)
    sheet.getRange("H" + row).setValue("đúng sai: " + q.is_correct);
    
    // Cột I: Lời giải
    sheet.getRange("I" + row).setValue(q.explanation);
  });

  // 4. Định dạng và Kẻ viền
  let lastRow = startRow + numQuestions - 1;
  let tableRange = sheet.getRange(1, 1, lastRow, 9); // Từ A1 đến I6
  tableRange.setBorder(true, true, true, true, true, true, "black", SpreadsheetApp.BorderStyle.SOLID);

  // Căn lề
  sheet.getRange(startRow, 3, numQuestions, 2).setHorizontalAlignment("center"); // Cột C, D
  
  // Wrap text cho các cột nội dung dài

  Logger.log("Hoàn thành Dạng 3 HSK1.");
}