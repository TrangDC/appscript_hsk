function getPrompt_HSK1_FillInBlank_Words(wordsString) {
  return `Bạn là chuyên gia soạn đề thi HSK1. 
Nhiệm vụ: Tạo 1 bài tập "Chọn từ điền vào chỗ trống" gồm 6 câu hỏi từ danh sách từ vựng sau:
${wordsString}

Yêu cầu:
1. Chọn ra 6 từ vựng (ưu tiên từ 2 chữ Hán trở lên).
2. Với mỗi từ, hãy tách ra 1 chữ Hán để làm đáp án, chữ còn lại giữ nguyên và thay chữ kia bằng "（ ）".
3. Tạo 6 đáp án lựa chọn (A đến F) từ 6 chữ Hán đã tách ra.
4. Mỗi từ chỉ dùng 1 lần. 
5. Cung cấp phiên âm (pinyin) cho cả từ vựng đó.
6. Cung cấp nghĩa tiếng Việt để làm hướng dẫn giải.

+ Yêu cầu về thứ tự đáp án đúng: Đảo thứ tự đáp án đúng, không theo tuần tự (1-2-3-4-5-6) hay (6-5-4-3-2-1).

+ Yêu cầu về trường "analysis_paragraph":
 - Lời giải phải ngắn gọn, nêu rõ từ hoàn chỉnh, phiên âm pinyin đi kèm và nghĩa làm lí do để điền từ cần điền vào chỗ trống.
Ví dụ lời giải: 
"什么 (shénme)" có nghĩa là Gì, dùng để hỏi về đối tượng hoặc sự vật, nên từ cần điền là "么"

Kết quả trả về phải là JSON theo cấu trúc yêu cầu.`;
}

function populateHSK1_FillInBlank_Words(sheet, wordsString, specificPrompt, maDVKT, legacyReference) {
  Logger.log("Đang tạo dữ liệu cho: " + sheet.getName());
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "word_fill_blank_hsk1");
  
  // 1. Gọi AI lấy dữ liệu
  const basePrompt = getPrompt_HSK1_FillInBlank_Words(wordsString);
  const duplicatePromptSuffix = buildFillBlankPromptSuffix_(legacyItems);
  let prompt = basePrompt + duplicatePromptSuffix;
  let data = callGeminiWithSchema(prompt, 1);
  let duplicates = findDuplicateFillBlankQuestions_(data.questions || [], legacyItems);

  if (duplicates.length > 0) {
    Logger.log("Phát hiện câu hỏi trùng ở dạng fill blank. Thử sinh lại 1 lần.");
    prompt = basePrompt + duplicatePromptSuffix + "\n- Đây là lần sinh lại. TUYỆT ĐỐI không được lặp lại bất kỳ mẫu cũ nào vừa nêu.\n";
    data = callGeminiWithSchema(prompt, 1);
    duplicates = findDuplicateFillBlankQuestions_(data.questions || [], legacyItems);
    if (duplicates.length > 0) {
      Logger.log("Vẫn còn câu hỏi trùng sau lần sinh lại: " + JSON.stringify(duplicates));
    }
  }
  
  const numQuestions = data.questions.length; // Thường là 6
  const startRow = 2;
  const lastRow = startRow + numQuestions - 1;

  // 2. Điền Học liệu vào cột B và MERGE
  const labels = ["A", "B", "C", "D", "E", "F"];
  let hocLieuText = data.options.map((opt, idx) => labels[idx] + ". " + opt).join("\n");
  
  let rangeB = sheet.getRange(startRow, 2, numQuestions, 1); // Cột B từ hàng 2 đến hàng 7
  rangeB.merge(); // Gộp 6 ô thành 1
  rangeB.setValue(hocLieuText);
  rangeB.setVerticalAlignment("top"); // Cho chữ nằm ở phía trên ô đã gộp

  // 3. Điền Tiêu đề đề bài vào cột E (Hàng 2)
  sheet.getRange("E2").setValue("Chọn từ cần điền vào chỗ trống (mỗi 1 từ chỉ sử dụng 1 lần)");

  // 4. Lặp câu hỏi để điền dữ liệu
  data.questions.forEach((q, index) => {
    let row = startRow + index;
    sheet.getRange("A" + row).setValue(maDVKT); 
    sheet.getRange("C" + row).setValue("TN");
    sheet.getRange("D" + row).setValue("NB");
    sheet.getRange("F" + row).setValue(q.q_text + "\n" + q.pinyin);
    sheet.getRange("G" + row).setValue(6);
    sheet.getRange("H" + row).setValue(q.answer_index);
    
    // Hướng dẫn giải (HDG)
    let solutionText = q.analysis_paragraph;
    sheet.getRange("I" + row).setValue(solutionText);
  });

  // 5. FORMAT VÀ KẺ VIỀN
  // Xác định phạm vi bảng (Từ cột A đến cột I, từ hàng 1 đến hàng cuối)
  let tableRange = sheet.getRange(1, 1, lastRow, 9); 
  
  // Kẻ viền đen (Border)
  // setBorder(top, left, bottom, right, vertical, horizontal, color, style)
  tableRange.setBorder(true, true, true, true, true, true, "black", SpreadsheetApp.BorderStyle.SOLID);

  // Căn giữa các cột cố định
  sheet.getRange(startRow, 3, numQuestions, 2).setHorizontalAlignment("center"); // Cột C, D
  sheet.getRange(startRow, 7, numQuestions, 2).setHorizontalAlignment("center"); // Cột G, H
  
  // Wrap text
  sheet.getRange(startRow, 2).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP); // Cột B
  sheet.getRange(startRow, 6, numQuestions, 1).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP); // Cột F

  Logger.log("Hoàn thành điền dữ liệu và định dạng cho Dạng 1 HSK1.");
}