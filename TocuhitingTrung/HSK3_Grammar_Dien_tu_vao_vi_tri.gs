function populateHSK3_Grammar_FillWordPosition(sheet, wordsInput, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Điền từ vào vị trí (HSK3) (Grammar)' ---");
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "grammar_fill_word_position");

  // 1. Chuẩn bị Prompt
  const defaultPrompt = `
Bạn là một chuyên gia khảo thí HSK3. 
Nhiệm vụ của bạn là đọc file PDF đính kèm, tìm tất cả các điểm ngữ pháp trong mục "小语讲堂 / Xiaoyu's Classroom".

QUY TRÌNH THỰC HIỆN:
Bước 1: Quét toàn bộ các mục "小语讲堂" hoặc "Xiaoyu's Classroom" trên trang. Mỗi mục thường có một số thứ tự đi kèm (ví dụ: [1], [2]...). Hãy ghi nhớ các số thứ tự này và nội dung điểm ngữ pháp tương ứng.
Bước 2: Tạo ra 5 câu hỏi Điền từ vào vị trí (A, B, C, D).

YÊU CẦU VỀ SỰ ĐA DẠNG:
- Hãy phân bổ 5 câu hỏi này dựa trên CÁC điểm ngữ pháp KHÁC NHAU mà bạn tìm thấy. 
- Tuyệt đối không dùng duy nhất 1 điểm ngữ pháp cho cả 5 câu (trừ khi file PDF chỉ có đúng 1 điểm ngữ pháp).

YÊU CẦU NỘI DUNG JSON:
1. target_word: Chọn một từ/cụm từ là trọng tâm của điểm ngữ pháp vừa quét được.
2. sentence_with_blanks: Tạo câu hỏi bằng cách gỡ bỏ target_word và thay bằng 4 khoảng trống đánh dấu A, B, C, D (ví dụ: ______(A), ______(B), ______(C), ______(D)). LƯU Ý: Các khoảng trống KHÔNG ĐƯỢC đặt liền kề nhau mà phải xen kẽ với các từ khác để đánh lừa.
3. answer_index: Chỉ ra số thứ tự của vị trí đúng (1 cho A, 2 cho B, 3 cho C, 4 cho D).
4. explanation: Cung cấp giải thích ngữ pháp chi tiết bằng tiếng Việt tại sao từ đó lại đứng ở vị trí đấy.
5. full_sentence: TUYỆT ĐỐI QUAN TRỌNG: Đây PHẢI LÀ câu gốc được lấy lại từ \`sentence_with_blanks\` và chỉ thay thế 1 khoảng trống (vị trí đúng) thành \`target_word\` (Bỏ 3 khoảng trống đi). TUYỆT ĐỐI không được rút ngắn hay tự ý thay đổi câu văn so với đề bài.
6. translation: Cung cấp bản dịch tiếng Việt của câu hoàn chỉnh.
7. grammar_index: SỐ THỨ TỰ của điểm ngữ pháp trong bài (Ví dụ: 1 hoặc 2...). Số này lấy từ Bước 1, phải tương ứng chính xác với ngữ pháp được sử dụng trong câu này.
  `;
  const basePrompt = (specificPrompt && specificPrompt.trim() !== "") 
    ? specificPrompt 
    : defaultPrompt;
  const finalPrompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại câu điền vị trí A,B,C,D cũ hoặc chỉ đổi rất ít từ.\n");

  Logger.log("Prompt gửi cho AI: " + finalPrompt);

  // 2. Gọi API Gemini
  let responseData = callGeminiWithSchema(finalPrompt, 16, pdfBlobs);

  if (!responseData || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  let questions = responseData.questions;
  let candidateItems = questions.map(q => buildComparableItem_("grammar_fill_word_position", `Điền từ ${q.target_word} vào vị trí A,B,C,D.`, q.sentence_with_blanks || "", "4", String(q.answer_index || "")));
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng điền vị trí grammar HSK3. Thử sinh lại 1 lần.");
    responseData = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại câu điền vị trí và đáp án cũ.\n"), 16, pdfBlobs);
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
