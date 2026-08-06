function populateHSK3_Grammar_ArrangeSentences(sheet, wordsInput, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Sắp xếp thành câu hoàn chỉnh (HSK3) (Grammar)' ---");
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "grammar_arrange_hsk3");

  // 1. Chuẩn bị Prompt
  const defaultPrompt = `
Bạn là một chuyên gia khảo thí HSK3. 
Nhiệm vụ của bạn là đọc file PDF đính kèm, tìm tất cả các điểm ngữ pháp trong mục "小语讲堂 / Xiaoyu's Classroom".

QUY TRÌNH THỰC HIỆN:
Bước 1: Quét toàn bộ các mục "小语讲堂" hoặc "Xiaoyu's Classroom" trên trang. Mỗi mục thường có một số thứ tự đi kèm (ví dụ: [1], [2]...). Hãy ghi nhớ các số thứ tự này và nội dung điểm ngữ pháp tương ứng.
Bước 2: Tạo ra 5 câu hỏi Sắp xếp từ thành câu hoàn chỉnh.

YÊU CẦU VỀ SỰ ĐA DẠNG:
- Hãy phân bổ 5 câu hỏi này dựa trên CÁC điểm ngữ pháp KHÁC NHAU mà bạn tìm thấy. 
- Tuyệt đối không dùng duy nhất 1 điểm ngữ pháp cho cả 5 câu (trừ khi file PDF chỉ có đúng 1 điểm ngữ pháp).

Yêu cầu JSON:
1. full_sentence: Tạo câu hoàn chỉnh bằng tiếng Trung có sử dụng ngữ pháp HSK3 vừa quét được.
2. Xáo trộn các thành phần trong câu (từ 6 đến 7 thành phần), cách nhau bằng dấu chấm phẩy (;). Đặt vào \`scrambled_elements\`.
  TRONG ĐÓ: Luôn có 1 thành phần duy nhất là dấu kết thúc câu (。 hoặc ? hoặc !).
3. Chỉ ra số thứ tự đúng của các thành phần để ghép thành câu đúng (Ví dụ: 315246). Đặt vào \`correct_order\`.
4. Viết phần giải thích ngữ pháp \`explanation\`. TRONG GIẢI THÍCH, PHẢI DỊCH NGHĨA tiếng Việt của các từ/cụm từ được nhắc đến và ĐẶT NGHĨA TRONG NGOẶC ĐƠN (). Ví dụ: '那 (vậy, thế thì) dùng để nối ý, 一直 (luôn luôn, cứ) bổ nghĩa cho...'
5. Cung cấp \`translation\` (bản dịch của câu).
6. grammar_index: SỐ THỨ TỰ của điểm ngữ pháp trong bài (Ví dụ: 1 hoặc 2...). Số này lấy từ Bước 1, phải tương ứng chính xác với ngữ pháp được sử dụng trong câu này.
Trả về dữ liệu JSON theo schema.
  `;
  const basePrompt = (specificPrompt && specificPrompt.trim() !== "") 
    ? specificPrompt 
    : defaultPrompt;
  const finalPrompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại bộ thành phần xáo trộn hoặc thứ tự ghép câu cũ.\n");

  Logger.log("Prompt gửi cho AI: " + finalPrompt);

  // 2. Gọi API Gemini
  let responseData = callGeminiWithSchema(finalPrompt, 15, pdfBlobs);

  if (!responseData || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  let questions = responseData.questions;
  let candidateItems = questions.map(q => buildComparableItem_("grammar_arrange_hsk3", "Sắp xếp thành câu hoàn chỉnh", (q.scrambled_elements || "").replace(/;/g, '\n').trim(), "", q.correct_order || ""));
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng sắp xếp grammar HSK3. Thử sinh lại 1 lần.");
    responseData = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại câu xáo trộn và đáp án cũ.\n"), 15, pdfBlobs);
    questions = responseData.questions;
  }

  // 3. Chuẩn bị mảng fill dữ liệu
  let numRows = questions.length;
  let startRow = 2;
  let outputData = [];

  for (let i = 0; i < numRows; i++) {
    let q = questions[i];
    
    let columnA = maDVKT || "";
    let columnB = ""; 
    let columnC = "SX";
    let columnD = "TH";
    let columnE = "Sắp xếp thành câu hoàn chỉnh";
    
    // Cột F (Đề bài bị xáo trộn): Thay dấu ; thành \n để hiển thị xuống dòng trên các dòng (hoặc giữ nguyên ; tùy yêu cầu, thông thường HSK1 dùng \n)
    let columnF = q.scrambled_elements.replace(/;/g, '\n').trim(); 
    
    let columnG = ""; 
    let columnH = q.correct_order; 
    let columnI = ""; // Sẽ set RichText
    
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

    // Dò tìm và in nghiêng tất cả các đoạn (bên trong ngoặc đơn) của phần giải thích
    let startIndex = 0;
    while (startIndex < text1.length) {
      let openParen = text1.indexOf("(", startIndex);
      if (openParen === -1) break;
      let closeParen = text1.indexOf(")", openParen);
      if (closeParen === -1) break;
      
      richText.setTextStyle(openParen, closeParen + 1, italicStyle);
      startIndex = closeParen + 1;
    }

    // Tạm dịch: -> In đậm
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

  Logger.log("--- HOÀN THÀNH: Xử lý dạng 'Sắp xếp thành câu hoàn chỉnh (HSK3) (Grammar)' ---");
}
