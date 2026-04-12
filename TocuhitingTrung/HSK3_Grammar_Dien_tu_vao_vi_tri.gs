function populateHSK3_Grammar_FillWordPosition(sheet, wordsInput, specificPrompt, pdfBlobs, maDVKT) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Điền từ vào vị trí (HSK3) (Grammar)' ---");

  // 1. Chuẩn bị Prompt
  const defaultPrompt = `
Bạn là một chuyên gia ra đề thi HSK3.
Dựa vào cấu trúc ngữ pháp được cung cấp trong file PDF đính kèm (hoặc kiến thức ngữ pháp HSK3 nếu không có PDF).
Hãy tạo ra 5 câu hỏi Điền từ vào vị trí (A, B, C, D).

Yêu cầu:
1. Tạo 5 câu hoàn chỉnh bằng tiếng Trung có sử dụng một từ/cụm từ ngữ pháp trọng tâm (gọi là target_word).
2. Tạo câu hỏi (sentence_with_blanks) bằng cách gỡ bỏ target_word và thay bằng 4 khoảng trống đánh dấu A, B, C, D (ví dụ: ______(A), ______(B), ______(C), ______(D)). Các khoảng trống KHÔNG ĐƯỢC đặt liền kề nhau mà phải xen kẽ với các từ khác để đánh lừa.
3. Chỉ ra số thứ tự của vị trí đúng (answer_index). Ví dụ nếu đúng ở (B) thì điền 2.
4. Cung cấp giải thích ngữ pháp chi tiết tại sao từ đó lại đứng ở vị trí đấy (explanation).
5. TUYỆT ĐỐI QUAN TRỌNG: Câu hoàn chỉnh (full_sentence) PHẢI LÀ câu gốc được lấy lại từ \`sentence_with_blanks\` và chỉ thay thế 1 khoảng trống thành \`target_word\` (Bỏ 3 khoảng trống đi), TUYỆT ĐỐI không được rút ngắn câu văn.
6. Cung cấp bản dịch tiếng Việt (translation) và chỉ mục ngữ pháp (grammar_index) (ví dụ: 1, 2, 3) tương ứng với số thứ tự trong PDF.
Trả về dữ liệu JSON theo schema.
  `;
  const finalPrompt = (specificPrompt && specificPrompt.trim() !== "") 
    ? specificPrompt 
    : defaultPrompt;

  Logger.log("Prompt gửi cho AI: " + finalPrompt);

  // 2. Gọi API Gemini
  const responseData = callGeminiWithSchema(finalPrompt, 16, pdfBlobs);

  if (!responseData || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  const questions = responseData.questions;

  // 3. Chuẩn bị mảng để fill dữ liệu
  let numRows = questions.length;
  let startRow = 2;
  let outputData = [];

  for (let i = 0; i < numRows; i++) {
    let q = questions[i];
    
    let columnA = maDVKT || "";
    let columnB = ""; 
    let columnC = "TN";
    let columnD = "TH";
    
    // Cột E (Nội dung yêu cầu điền)
    let columnE = `Điền từ ${q.target_word} vào vị trí A,B,C,D.`;
    
    // Cột F (Câu bị đục lỗ A, B, C, D)
    let columnF = q.sentence_with_blanks;
    
    let columnG = 4; // Luôn có 4 phương án A, B, C, D
    let columnH = q.answer_index;
    let columnI = ""; // RichText
    
    let columnJ = ""; 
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
      columnI, // I
      columnJ, // J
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
    
    let text1 = `${q.explanation}\n\n`;
    let text2 = `${q.full_sentence}\n`;
    let text3_label = "Tạm dịch:\n";
    let text3_content = `${q.translation}`;
    
    let fullText = text1 + text2 + text3_label + text3_content;
    let richText = SpreadsheetApp.newRichTextValue().setText(fullText);
    
    let boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
    let italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();
    let colorStyle = SpreadsheetApp.newTextStyle().setForegroundColor("#34a853").build();

    // 1. Dò tìm từ cần điền (target_word) bên trong câu hoàn chỉnh để bôi xanh
    let text2Start = fullText.indexOf(text2);
    if (text2Start !== -1) {
      let targetWordIndex = fullText.indexOf(q.target_word, text2Start);
      // Chỉ bôi màu nếu từ đó nằm trong phạm vi của câu hoàn chỉnh (tránh bôi nhầm trên phần giải thích)
      if (targetWordIndex !== -1 && targetWordIndex < text2Start + text2.length) {
        richText.setTextStyle(targetWordIndex, targetWordIndex + q.target_word.length, colorStyle);
      }
    }

    // 2. Tạm dịch: -> In đậm
    let labelStart = fullText.indexOf(text3_label);
    if (labelStart !== -1) {
      richText.setTextStyle(labelStart, labelStart + 9, boldStyle);
      
      // Bản dịch -> In nghiêng
      let contentStart = labelStart + text3_label.length;
      richText.setTextStyle(contentStart, contentStart + text3_content.length, italicStyle);
    }
    
    sheet.getRange(startRow + i, 9).setRichTextValue(richText.build());
  }

  // 6. Định dạng thêm
  sheet.getRange(startRow, 1, numRows, 11).setVerticalAlignment("middle").setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  Logger.log("--- HOÀN THÀNH: Xử lý dạng 'Điền từ vào vị trí (HSK3) (Grammar)' ---");
}
