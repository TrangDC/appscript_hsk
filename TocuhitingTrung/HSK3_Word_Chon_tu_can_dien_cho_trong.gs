function populateHSK3_Word_FillInBlank(sheet, wordsInput, specificPrompt, maDVKT) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Chọn từ cần điền vào chỗ trống (HL) (HSK3) (Word)' ---");

  // 1. Chuẩn bị Prompt
  const defaultPrompt = `
Bạn là một chuyên gia ra đề thi HSK3.
Hãy sử dụng danh sách từ vựng sau để tạo ra 6 câu hỏi điền từ vào chỗ trống.
Danh sách từ vựng: {WORDS}

Yêu cầu:
1. Chọn ra 6 từ vựng phù hợp từ danh sách trên để làm 6 phương án (A, B, C, D, E, F).
2. Tạo 6 câu hỏi dạng hội thoại (A: ... B: ...), mỗi câu có một chỗ trống (  ) tương ứng với 1 trong 6 từ đã chọn. Mỗi từ chỉ được sử dụng đúng 1 lần.
3. Phần 'explanation' chỉ viết lý do ngắn gọn tiếp nối ngay sau nghĩa tiếng Việt (không lặp lại từ). Bắt đầu bằng chữ thường. Ví dụ: 'phù hợp với ngữ cảnh nói về kế hoạch cuối tuần.'
4. Đoạn hội thoại 'full_dialogue' và bản dịch 'translation' BẮT BUỘC phải có dấu xuống dòng (\\n) giữa lời nhân vật A và B. Ví dụ:
A: ...
B: ...
Trả về dữ liệu dưới dạng JSON theo đúng schema.
  `;
  const finalPrompt = (specificPrompt && specificPrompt.trim() !== "") 
    ? specificPrompt.replace("{WORDS}", wordsInput) 
    : defaultPrompt.replace("{WORDS}", wordsInput);

  Logger.log("Prompt gửi cho AI: " + finalPrompt);

  // 2. Gọi API Gemini
  const responseData = callGeminiWithSchema(finalPrompt, 10);

  if (!responseData || !responseData.hoc_lieu || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  const hocLieuArr = responseData.hoc_lieu;
  const questions = responseData.questions;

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
    
    let text1 = `"${q.filled_word}"`;
    let text2 = ` (${q.word_meaning}) `;
    
    // Đảm bảo chữ cái đầu của giải thích là viết thường để nối chữ cho mượt
    let exp = q.explanation.trim();
    if (exp.length > 0) {
      exp = exp.charAt(0).toLowerCase() + exp.slice(1);
    }
    let text3 = `${exp}\n\n`;
    
    // Đảm bảo A: và B: có xuống dòng nếu AI quên \n
    let dialog = q.full_dialogue.replace(/ B:/g, '\nB:');
    let text4 = `${dialog}\n`;
    let text5 = `Tạm dịch:\n`;
    let trans = q.translation.replace(/ B:/g, '\nB:');
    let text6 = `${trans}`;
    
    let fullText = text1 + text2 + text3 + text4 + text5 + text6;
    
    let richText = SpreadsheetApp.newRichTextValue().setText(fullText);
    
    let index1_start = 0;
    let index1_end = text1.length;
    
    let index2_start = index1_end;
    let index2_end = index2_start + text2.length;
    
    let index3_start = index2_end;
    let index3_end = index3_start + text3.length;
    
    let index4_start = index3_end;
    let index4_end = index4_start + text4.length;
    
    let index5_start = index4_end;
    let index5_end = index5_start + text5.length;
    
    let index6_start = index5_end;
    let index6_end = index6_start + text6.length;

    // (dự định) -> In nghiêng
    let italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();
    richText.setTextStyle(index2_start, index2_end, italicStyle);
    
    // Tạm dịch: -> In đậm
    let boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
    richText.setTextStyle(index5_start, index5_end, boldStyle);
    
    // Phần dịch dưới nó -> In nghiêng
    richText.setTextStyle(index6_start, index6_end, italicStyle);
    
    // Tìm cụm từ trong thoại để tô màu xanh lá cây
    let wordIndexInDialog = text4.indexOf(q.filled_word);
    if (wordIndexInDialog !== -1) {
      let colorStyle = SpreadsheetApp.newTextStyle().setForegroundColor("#34a853").build();
      let startColor = index4_start + wordIndexInDialog;
      let endColor = startColor + q.filled_word.length;
      richText.setTextStyle(startColor, endColor, colorStyle);
    }
    
    sheet.getRange(startRow + i, 9).setRichTextValue(richText.build());
  }

  // 7. Định dạng thêm
  sheet.getRange(startRow, 1, numRows, 9).setVerticalAlignment("middle").setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  Logger.log("--- HOÀN THÀNH: Xử lý dạng 'Chọn từ cần điền vào chỗ trống (HL) (HSK3) (Word)' ---");
}
