function populateHSK3_Grammar_TrueFalse(sheet, wordsInput, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Phán đoán đúng sai (HSK3) (Grammar)' ---");
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "grammar_true_false_hsk3");

  // 1. Chuẩn bị Prompt
  const defaultPrompt = `
Bạn là một chuyên gia ra đề thi HSK3.
Dựa vào các điểm ngữ pháp trong file PDF (các mục "小语讲堂 - Xiaoyu's Classroom").
Hãy tạo ra 5 câu hỏi Phán đoán đúng sai (1 câu đúng, hoặc 1 câu sai). Tỉ lệ đúng/sai ngẫu nhiên, ví dụ: 2 đúng 3 sai.

QUY TRÌNH THỰC HIỆN:
Bước 1: Quét toàn bộ các mục "小语讲堂". Mỗi mục thường có một số thứ tự đi kèm (ví dụ: 1, 2, 3...) cùng với nội dung ngữ pháp tương ứng. 
Bước 2: Tạo 5 câu hỏi Phán đoán đúng sai (True/False). 
YÊU CẦU VỀ SỰ ĐA DẠNG:
- Không được dùng duy nhất 1 điểm ngữ pháp cho 5 câu. 
- Hãy phân bổ 5 câu hỏi này dựa trên CÁC điểm ngữ pháp khác nhau mà bạn tìm thấy trong tài liệu. 
- Ví dụ: Nếu tài liệu có 3 điểm ngữ pháp (1, 2, 3), hãy tạo câu hỏi cho cả 3 điểm này.

CẤU TRÚC DỮ LIỆU JSON TRẢ VỀ:
Với mỗi câu hỏi, bạn phải điền chính xác số thứ tự của ngữ pháp đó vào trường 'grammar_index'.

Yêu cầu:
2. Trả về is_correct = 1 (nếu Đúng) hoặc 0 (nếu Sai).
3. Viết phần giải thích (explanation) chi tiết. Ví dụ: 'Câu này sai vì mẫu câu phủ định "一……也/都 + 不/没……" yêu cầu phải có...' hoặc 'Bổ ngữ kết quả "好" bổ nghĩa cho động từ...'.
4. Nếu is_correct = 0, CUNG CẤP CÂU ĐÃ SỬA ĐÚNG vào trường \`corrected_sentence\`. Nếu is_correct = 1, để trống chuỗi rỗng "".
5. Cung cấp \`translation\` (Bản dịch tiếng Việt của câu ĐÚNG/đã sửa đúng).
6. \`grammar_index\`: SỐ THỨ TỰ của điểm ngữ pháp trong bài (Chỉ điền 1 số nguyên, ví dụ: 1, 2, 3). Phải tương ứng với nội dung ngữ pháp dùng trong câu.
Trả về dữ liệu JSON theo đúng schema.
  `;
  const basePrompt = (specificPrompt && specificPrompt.trim() !== "") 
    ? specificPrompt 
    : defaultPrompt;
  const finalPrompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại câu Đúng/Sai ngữ pháp cũ hoặc bản sửa quá sát câu cũ.\n");

  Logger.log("Prompt gửi cho AI: " + finalPrompt);

  // 2. Gọi API Gemini kèm PDF
  let responseData = callGeminiWithSchema(finalPrompt, 14, pdfBlobs);

  if (!responseData || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  let questions = responseData.questions;
  let candidateItems = questions.map(q => buildComparableItem_("grammar_true_false_hsk3", "Phán đoán đúng sai", q.statement || "", "", "đúng sai: " + q.is_correct));
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng đúng/sai grammar HSK3. Thử sinh lại 1 lần.");
    responseData = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại câu ngữ pháp và đáp án cũ.\n"), 14, pdfBlobs);
    questions = responseData.questions;
  }

  // 3. Chuẩn bị mảng để fill dữ liệu
  let numRows = questions.length;
  let startRow = 2;
  let outputData = [];

  for (let i = 0; i < numRows; i++) {
    let q = questions[i];
    
    let columnA = maDVKT || "";
    let columnB = ""; 
    let columnC = "DS";
    let columnD = "TH";
    let columnE = "Phán đoán đúng sai";
    let columnF = q.statement;
    let columnG = ""; 
    let columnH = "đúng sai: " + q.is_correct; 
    let columnI = ""; 
    
    // Cột J để trống (XML Nhập liệu)
    // Cột K chứa grammar_index
    let columnK = q.grammar_index || "";

    outputData.push([
      columnA, // A
      columnB, // B
      columnC, // C
      columnD, // D
      columnE, // E
      columnF, // F
      columnG, // G
      columnH, // H
      columnI, // I (sẽ format RichText)
      "",      // J
      columnK  // K
    ]);
  }

  // 4. Set Value
  if (outputData.length > 0) {
    sheet.getRange(startRow, 1, numRows, 11).setValues(outputData);
  }

  // 5. Xử lý RichText cho cột I (Hướng dẫn giải)
  for (let i = 0; i < numRows; i++) {
    let q = questions[i];
    let fullText = "";
    
    // Phần giải thích
    let text1 = q.explanation.trim() + "\n\n";
    
    // Phần Sửa lại (chỉ có khi câu đó Sai)
    let text2_label = "";
    let text2_content = "";
    if (q.is_correct === 0 && q.corrected_sentence && q.corrected_sentence.trim() !== "") {
      text2_label = "Sửa:\n";
      text2_content = `${q.corrected_sentence}\n`;
    }
    
    // Phần Tạm dịch
    let text3_label = "Tạm dịch:\n";
    let text3_content = `${q.translation}`;

    fullText = text1 + text2_label + text2_content + text3_label + text3_content;
    
    let richText = SpreadsheetApp.newRichTextValue().setText(fullText);
    
    let boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
    let italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();

    // Sửa: -> In đậm
    if (text2_label !== "") {
      let label2Start = fullText.indexOf(text2_label);
      richText.setTextStyle(label2Start, label2Start + 4, boldStyle); // "Sửa:" dài 4 ký tự
      
      // Câu đã sửa bên dưới in đậm
      let content2Start = label2Start + text2_label.length;
      richText.setTextStyle(content2Start, content2Start + text2_content.length, boldStyle);
    }

    // Tạm dịch: -> In đậm
    let label3Start = fullText.indexOf(text3_label);
    if (label3Start !== -1) {
      richText.setTextStyle(label3Start, label3Start + 9, boldStyle); // "Tạm dịch:" dài 9 ký tự
      
      // Câu dịch dưới Tạm dịch -> In nghiêng
      let content3Start = label3Start + text3_label.length;
      richText.setTextStyle(content3Start, content3Start + text3_content.length, italicStyle);
    }
    
    sheet.getRange(startRow + i, 9).setRichTextValue(richText.build());
  }

  // 6. Định dạng thêm
  sheet.getRange(startRow, 1, numRows, 11).setVerticalAlignment("middle").setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  Logger.log("--- HOÀN THÀNH: Xử lý dạng 'Phán đoán đúng sai (HSK3) (Grammar)' ---");
}
