function populateHSK3_Word_FillChineseChar(sheet, wordsInput, specificPrompt, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Điền chữ Hán thích hợp (HSK3) (Word)' ---");
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "word_fill_chinese_char");

  // 1. Chuẩn bị Prompt
  const defaultPrompt = `
Bạn là một chuyên gia ra đề thi HSK3.
Hãy sử dụng danh sách từ vựng sau để tạo ra 4 câu hỏi dạng Điền chữ Hán thích hợp.
Danh sách từ vựng: {WORDS}

Yêu cầu:
1. Chọn ra 4 từ vựng từ danh sách trên để tạo 4 câu hỏi độc lập.
2. Với mỗi câu hỏi, tạo một câu tiếng Trung có chứa từ vựng đó. Trong phần đề bài câu hỏi (sentence_with_blank), từ vựng đáp án phải được đặt trong ngoặc vuông [], theo sau là phiên âm trong ngoặc đơn (). Ví dụ: 你 [复习] (fùxí) 好明天的考试了吗？
3. Cung cấp nghĩa tiếng Việt của từ (meaning), và phần giải thích (explanation) logic ngữ pháp/ngữ nghĩa tại sao lại điền từ đó. Bắt đầu giải thích bằng chữ thường nối tiếp để tạo câu liền mạch.
4. Cung cấp câu hoàn chỉnh (full_sentence) không chứa ngoặc, và bản dịch tiếng Việt (translation).
Trả về dữ liệu JSON theo đúng schema.
  `;
  const basePrompt = (specificPrompt && specificPrompt.trim() !== "") 
    ? specificPrompt.replace("{WORDS}", wordsInput) 
    : defaultPrompt.replace("{WORDS}", wordsInput);
  const finalPrompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại câu điền chữ Hán cũ hoặc chỉ đổi rất ít từ.\n");

  Logger.log("Prompt gửi cho AI: " + finalPrompt);

  // 2. Gọi API Gemini
  let responseData = callGeminiWithSchema(finalPrompt, 11);

  if (!responseData || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  let questions = responseData.questions;
  let candidateItems = questions.map(q => buildComparableItem_("word_fill_chinese_char", "Điền chữ Hán thích hợp.", "", q.sentence_with_blank || "", ""));
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng điền chữ Hán HSK3. Thử sinh lại 1 lần.");
    responseData = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại câu điền chữ Hán cũ.\n"), 11);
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
    let columnC = "DT";
    let columnD = "NB";
    let columnE = "Điền chữ Hán thích hợp.";
    let columnF = ""; 
    let columnG = q.sentence_with_blank; 
    let columnH = ""; 
    let columnI = ""; 

    outputData.push([
      columnA, // A
      columnB, // B
      columnC, // C
      columnD, // D
      columnE, // E
      columnF, // F
      columnG, // G
      columnH, // H
      columnI  // I
    ]);
  }

  // 4. Set Value cho các cột (từ A đến I)
  if (outputData.length > 0) {
    sheet.getRange(startRow, 1, numRows, 9).setValues(outputData);
  }

  // 5. Xử lý RichText cho cột I (Hướng dẫn giải)
  for (let i = 0; i < numRows; i++) {
    let q = questions[i];
    
    let text1 = `"${q.word}" (phiên âm là ${q.pinyin}) `;
    let text2 = `(${q.meaning})`;
    
    // Đảm bảo chữ cái đầu của giải thích là viết thường
    let exp = q.explanation.trim();
    if (exp.length > 0) {
      exp = exp.charAt(0).toLowerCase() + exp.slice(1);
    }
    let text3 = ` ${exp}\n\n`;
    let text4 = `${q.full_sentence}\n`;
    let text5 = `Tạm dịch:\n`;
    let text6 = `${q.translation}`;
    
    let fullText = text1 + text2 + text3 + text4 + text5 + text6;
    
    let richText = SpreadsheetApp.newRichTextValue().setText(fullText);
    
    let index1_end = text1.length;
    
    let index2_start = index1_end;
    let index2_end = index2_start + text2.length;
    
    let index3_end = index2_end + text3.length;
    
    let index4_start = index3_end;
    let index4_end = index4_start + text4.length;
    
    let index5_start = index4_end;
    let index5_end = index5_start + text5.length;
    
    let index6_start = index5_end;
    let index6_end = index6_start + text6.length;

    // (Ôn tập) -> In nghiêng
    let italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();
    richText.setTextStyle(index2_start, index2_end, italicStyle);
    
    // "复习" ở câu hoàn chỉnh tô màu xanh lá cây
    let wordIndexInSentence = text4.indexOf(q.word);
    if (wordIndexInSentence !== -1) {
      let colorStyle = SpreadsheetApp.newTextStyle().setForegroundColor("#34a853").build();
      let startColor = index4_start + wordIndexInSentence;
      let endColor = startColor + q.word.length;
      richText.setTextStyle(startColor, endColor, colorStyle);
    }
    
    // Tạm dịch: -> In đậm
    let boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
    richText.setTextStyle(index5_start, index5_end, boldStyle);
    
    // Phần câu dịch ở dưới in nghiêng
    richText.setTextStyle(index6_start, index6_end, italicStyle);
    
    sheet.getRange(startRow + i, 9).setRichTextValue(richText.build());
  }

  // 6. Định dạng
  sheet.getRange(startRow, 1, numRows, 9).setVerticalAlignment("middle").setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  Logger.log("--- HOÀN THÀNH: Xử lý dạng 'Điền chữ Hán thích hợp (HSK3) (Word)' ---");
}
