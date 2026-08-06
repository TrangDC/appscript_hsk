
function populateHSK3_Word_FillInBlank(sheet, wordsInput, specificPrompt, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Chọn từ cần điền vào chỗ trống (HL) (HSK3) (Word)' ---");
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "word_fill_blank_hsk3");

  // 1. Chuẩn bị Prompt
  const defaultPrompt = `
Bạn là một chuyên gia ra đề thi HSK3.
Hãy sử dụng danh sách từ vựng sau để tạo ra 6 câu hỏi điền từ vào chỗ trống.
Danh sách từ vựng: {WORDS}

Yêu cầu:
1. Chọn ra 6 từ vựng phù hợp từ danh sách trên để làm 6 phương án (A, B, C, D, E, F).
2. Tạo 6 câu hỏi dạng hội thoại (A: ... B: ...) phù hợp với trình độ HSK3, mỗi câu có một chỗ trống (  ) tương ứng với 1 trong 6 từ đã chọn. Mỗi từ chỉ được sử dụng đúng 1 lần.
3. Phần 'explanation' BẮT BUỘC là một đoạn văn HOÀN CHỈNH, ĐỘC LẬP giải thích chi tiết lý do chọn từ. Phải viết rõ thành câu hoàn chỉnh bao gồm cả từ được điền, nghĩa của từ và phân tích ngữ cảnh. Ví dụ: 'Từ "着急" (lo lắng) là lựa chọn phù hợp nhất vì ngữ cảnh có từ khóa 周末 (cuối tuần).'
4. Đoạn hội thoại 'full_dialogue' và bản dịch 'translation' BẮT BUỘC phải có dấu xuống dòng (\\n) giữa lời nhân vật A và B. Ví dụ:
A: ...
B: ...
+ Yêu cầu về thứ tự đáp án đúng: Đảo thứ tự đáp án ngẫu nhiên, không theo tuần tự (1-2-3-4-5-6) hay (6-5-4-3-2-1).
Trả về dữ liệu dưới dạng JSON theo đúng schema.
  `;
  const basePrompt = (specificPrompt && specificPrompt.trim() !== "") 
    ? specificPrompt.replace("{WORDS}", wordsInput) 
    : defaultPrompt.replace("{WORDS}", wordsInput);
  const finalPrompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại các đoạn hội thoại điền từ cũ hoặc biến thể quá sát.\n");

  Logger.log("Prompt gửi cho AI: " + finalPrompt);

  // 2. Gọi API Gemini
  let responseData = callGeminiWithSchema(finalPrompt, 10);

  if (!responseData || !responseData.hoc_lieu || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  let hocLieuArr = responseData.hoc_lieu;
  let questions = responseData.questions;
  let candidateItems = questions.map(q => buildComparableItem_("word_fill_blank_hsk3", "Chọn từ cần điền vào chỗ trống (mỗi 1 từ chỉ sử dụng 1 lần)", q.dialogue || "", String(hocLieuArr.length || 0), String(q.answer_index || "")));
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng fill blank HSK3. Thử sinh lại 1 lần.");
    responseData = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại đoạn hội thoại và đáp án cũ.\n"), 10);
    hocLieuArr = responseData.hoc_lieu;
    questions = responseData.questions;
  }

  // 3. Chuẩn bị mảng để fill dữ liệu
  let numRows = questions.length;
  let startRow = 2;

  // Mảng 2 chiều chứa dữ liệu cho các cột từ A đến I
  let outputData = [];

  for (let i = 0; i < numRows; i++) {
    let q = questions[i];
    
    let columnA = maDVKT || "";
    let columnB = ""; // Sẽ merge và điền sau
    let columnC = "TN";
    let columnD = "NB";
    let columnE = (i === 0) ? "Chọn từ cần điền vào chỗ trống (mỗi 1 từ chỉ sử dụng 1 lần)" : "";
    let columnF = q.dialogue;
    let columnG = hocLieuArr.length; // Thường là 6
    let columnH = q.answer_index;
    
    // Cột I: Hướng dẫn giải (Sẽ dùng RichText sau)
    // Tạm thời để trống text raw, ta sẽ update riêng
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

  // 4. Set Value cho các cột
  if (outputData.length > 0) {
    sheet.getRange(startRow, 1, numRows, 9).setValues(outputData);
  }

  // 5. Xử lý cột B (Học liệu) - Merge 6 ô và set RichText
  // Định dạng: A. 着急 \n B. 游戏 ...
  const letters = ["A", "B", "C", "D", "E", "F"];
  let hocLieuText = "";
  for(let i=0; i<hocLieuArr.length; i++) {
    hocLieuText += letters[i] + ". " + hocLieuArr[i] + (i < hocLieuArr.length - 1 ? "\n" : "");
  }
  
  let bRange = sheet.getRange(startRow, 2, numRows, 1);
  bRange.merge();
  bRange.setValue(hocLieuText);
  bRange.setVerticalAlignment("middle");

  // 6. Xử lý RichText cho cột I (Hướng dẫn giải)
  for (let i = 0; i < numRows; i++) {
    let q = questions[i];
    
    let text1 = `${q.explanation.trim()}\n\n`;
    
    // Đảm bảo A: và B: có xuống dòng nếu AI quên \n
    let dialog = q.full_dialogue.replace(/ B:/g, '\nB:');
    let text2 = `${dialog}\n\n`;
    let text3 = `Tạm dịch:\n`;
    let trans = q.translation.replace(/ B:/g, '\nB:');
    let text4 = `${trans}`;
    
    let fullText = text1 + text2 + text3 + text4;
    
    let richText = SpreadsheetApp.newRichTextValue().setText(fullText);
    
    let index1_start = 0;
    let index1_end = text1.length;
    
    let index2_start = index1_end;
    let index2_end = index2_start + text2.length;
    
    let index3_start = index2_end;
    let index3_end = index3_start + text3.length;
    
    let index4_start = index3_end;
    let index4_end = index4_start + text4.length;

    let italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();

    // In nghiêng các cụm trong ngoặc đơn () ở phần giải thích (text1)
    // Chỉ in nghiêng đối với nội dung Tiếng Việt (KHÔNG chứa ký tự Tiếng Trung)
    let match;
    let regex = /\([^)]+\)|（[^）]+）/g;
    let chineseRegex = /[\u4e00-\u9fa5]/; // Regex kiểm tra ký tự tiếng Trung (chữ Hán)
    
    while ((match = regex.exec(text1)) !== null) {
      let matchedText = match[0];
      
      // Nếu đoạn text trong ngoặc KHÔNG chứa tiếng Trung thì mới áp dụng in nghiêng
      if (!chineseRegex.test(matchedText)) {
        richText.setTextStyle(match.index, match.index + matchedText.length, italicStyle);
      }
    }
    
    // Tạm dịch: -> In đậm
    let boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
    richText.setTextStyle(index3_start, index3_end, boldStyle);
    
    // Phần dịch dưới nó -> In nghiêng
    richText.setTextStyle(index4_start, index4_end, italicStyle);
    
    // Tìm cụm từ trong thoại để tô màu xanh lá cây
    let wordIndexInDialog = text2.indexOf(q.filled_word);
    if (wordIndexInDialog !== -1) {
      let colorStyle = SpreadsheetApp.newTextStyle().setForegroundColor("#34a853").build();
      let startColor = index2_start + wordIndexInDialog;
      let endColor = startColor + q.filled_word.length;
      richText.setTextStyle(startColor, endColor, colorStyle);
    }
    
    sheet.getRange(startRow + i, 9).setRichTextValue(richText.build());
  }

  // 7. Định dạng thêm
  sheet.getRange(startRow, 1, numRows, 9).setVerticalAlignment("middle").setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  Logger.log("--- HOÀN THÀNH: Xử lý dạng 'Chọn từ cần điền vào chỗ trống (HL) (HSK3) (Word)' ---");
}