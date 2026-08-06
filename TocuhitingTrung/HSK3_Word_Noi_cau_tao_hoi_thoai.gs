function populateHSK3_Word_ConnectConversation(sheet, wordsInput, specificPrompt, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Nối câu tạo hội thoại hoàn chỉnh (HSK3) (Word)' ---");
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "word_connect_conversation");

  // 1. Chuẩn bị Prompt
  const defaultPrompt = `
Bạn là một chuyên gia ra đề thi HSK3.
Hãy sử dụng danh sách từ vựng sau để tạo ra một bài tập Nối câu tạo hội thoại hoàn chỉnh.
Danh sách từ vựng: {WORDS}

Yêu cầu:
1. Tạo 5 cặp câu (1 câu hỏi, 1 câu trả lời). Mỗi cặp sử dụng ít nhất một từ vựng trong danh sách.
2. Trả về mảng 5 câu hỏi (q_sentence) và bản dịch (q_translation).
3. Trả về mảng 5 câu trả lời (a_sentence) tương ứng và bản dịch (a_translation). Cung cấp phần giải thích logic nối câu (explanation).
4. Quan trọng nhất: Trả về mảng \`shuffled_answers\` chứa 5 câu trả lời ở trên nhưng BẮT BUỘC ĐẢO LỘN thứ tự một cách ngẫu nhiên.
5. Cung cấp chuỗi \`answer_string\` chỉ định cách nối (Ví dụ: '15,21,34,42,53').
Trả về dữ liệu JSON theo đúng schema.
  `;
  const basePrompt = (specificPrompt && specificPrompt.trim() !== "") 
    ? specificPrompt.replace("{WORDS}", wordsInput) 
    : defaultPrompt.replace("{WORDS}", wordsInput);
  const finalPrompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại bộ câu hỏi, câu trả lời và sơ đồ nối cũ.\n");

  Logger.log("Prompt gửi cho AI: " + finalPrompt);

  // 2. Gọi API Gemini
  let responseData = callGeminiWithSchema(finalPrompt, 13);

  if (!responseData || !responseData.pairs || !responseData.shuffled_answers) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  let pairs = responseData.pairs;
  let shuffled_answers = responseData.shuffled_answers;
  let answer_string = responseData.answer_string;
  let candidateItems = [buildComparableItem_("word_connect_conversation", "Nối câu để tạo thành đoạn hội thoại hoàn chỉnh", "", pairs.map(p => p.q_sentence).join('\n') + "\n---\n" + shuffled_answers.join('\n'), answer_string || "")];
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng nối câu HSK3. Thử sinh lại 1 lần.");
    responseData = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại bộ nối câu và đáp án cũ.\n"), 13);
    pairs = responseData.pairs;
    shuffled_answers = responseData.shuffled_answers;
    answer_string = responseData.answer_string;
  }

  // 3. Chuẩn bị mảng để fill dữ liệu (Dạng này chỉ cần 1 dòng duy nhất)
  let startRow = 2;
  
  let columnA = maDVKT || "";
  let columnB = ""; 
  let columnC = "N";
  let columnD = "NB";
  let columnE = "Nối câu để tạo thành đoạn hội thoại hoàn chỉnh";
  let columnF = ""; 
  
  // Cột G: 5 câu hỏi, dải phân cách '---', 5 câu trả lời bị xáo trộn
  let qBlock = pairs.map(p => p.q_sentence).join('\n');
  let aBlock = shuffled_answers.join('\n');
  let columnG = qBlock + "\n---\n" + aBlock;
  
  let columnH = answer_string;
  
  let outputData = [[
    columnA, // A
    columnB, // B
    columnC, // C
    columnD, // D
    columnE, // E
    columnF, // F
    columnG, // G
    columnH, // H
    ""       // I (Dành cho Richtext)
  ]];

  // 4. Set Value
  sheet.getRange(startRow, 1, 1, 9).setValues(outputData);

  // 5. Xử lý RichText cho cột I (Hướng dẫn giải)
  // Xây dựng chuỗi Hướng dẫn giải
  let fullExplanationText = "";
  let richTextBlocks = []; // Lưu lại các mốc start/end để áp định dạng

  // Mapping letters A,B,C,D,E tới shuffled_answers
  const letters = ["A", "B", "C", "D", "E"];
  
  for (let i = 0; i < 5; i++) {
    let pair = pairs[i];
    let q_text = `${i+1}. ${pair.q_sentence}\n`;
    let q_trans = `(${pair.q_translation})\n`;
    
    // Tìm câu trả lời gốc này nằm ở vị trí chữ cái nào trong shuffled_answers
    let shuffledIndex = shuffled_answers.indexOf(pair.a_sentence);
    let letter = (shuffledIndex !== -1) ? letters[shuffledIndex] : "?";
    
    let a_text = `${letter}. ${pair.a_sentence}\n`;
    let a_trans = `(${pair.a_translation})\n`;
    let exp_label = "Giải thích: ";
    let exp_content = `${pair.explanation}`;
    let spacing = (i < 4) ? "\n\n" : "";

    let blockStart = fullExplanationText.length;
    
    fullExplanationText += q_text;
    
    let qTransStart = fullExplanationText.length;
    fullExplanationText += q_trans;
    let qTransEnd = fullExplanationText.length;
    
    fullExplanationText += a_text;
    
    let aTransStart = fullExplanationText.length;
    fullExplanationText += a_trans;
    let aTransEnd = fullExplanationText.length;
    
    let expLabelStart = fullExplanationText.length;
    fullExplanationText += exp_label;
    let expLabelEnd = fullExplanationText.length;
    
    fullExplanationText += exp_content + spacing;

    richTextBlocks.push({
      qTransStart: qTransStart, qTransEnd: qTransEnd,
      aTransStart: aTransStart, aTransEnd: aTransEnd,
      expLabelStart: expLabelStart, expLabelEnd: expLabelEnd
    });
  }

  let richText = SpreadsheetApp.newRichTextValue().setText(fullExplanationText);
  let italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();
  let boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();

  // Áp dụng format cho từng block
  richTextBlocks.forEach(block => {
    // Bản dịch in nghiêng
    richText.setTextStyle(block.qTransStart, block.qTransEnd, italicStyle);
    richText.setTextStyle(block.aTransStart, block.aTransEnd, italicStyle);
    
    // Giải thích in đậm
    richText.setTextStyle(block.expLabelStart, block.expLabelEnd, boldStyle);
  });

  sheet.getRange(startRow, 9).setRichTextValue(richText.build());

  // 6. Định dạng thêm
  sheet.getRange(startRow, 1, 1, 9).setVerticalAlignment("middle").setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  Logger.log("--- HOÀN THÀNH: Xử lý dạng 'Nối câu tạo hội thoại hoàn chỉnh (HSK3) (Word)' ---");
}