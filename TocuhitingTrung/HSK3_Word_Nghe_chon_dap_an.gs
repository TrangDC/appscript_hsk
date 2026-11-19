function populateHSK3_Word_ListenSelect(sheet, wordsInput, specificPrompt, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Nghe và chọn đáp án đúng (HSK3) (Word)' ---");
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "word_listen_select_hsk3");

  // 1. Chuẩn bị Prompt
  const defaultPrompt = `
Bạn là một chuyên gia ra đề thi HSK3.
Hãy sử dụng danh sách từ vựng sau để tạo ra 5 câu hỏi Nghe và chọn đáp án đúng.
Danh sách từ vựng: {WORDS}

Yêu cầu:
1. Chọn ra 5 từ vựng từ danh sách để làm đáp án cho 5 câu hỏi độc lập.
2. Mỗi câu hỏi gồm 1 đoạn script hội thoại ngắn (1 câu nam, 1 câu nữ) và 1 câu hỏi (hỏi về chi tiết trong thoại).
3. Cung cấp 3 phương án lựa chọn bằng tiếng Trung và bản dịch nghĩa của chúng.
4. Cung cấp lời giải chi tiết (explanation) theo cấu trúc: Người [đàn ông/phụ nữ] nói "[Câu trích dẫn tiếng Trung]" ([Dịch nghĩa tiếng Việt]) [Lý do chọn đáp án].
   - Ví dụ: Người phụ nữ nói "考试快要到了" (sắp đến kì thi rồi) vì vậy cô ấy đang lo lắng về kì thi.
   - Phần dẫn dắt và tên nhân vật phải bằng tiếng Việt (Ví dụ: Người đàn ông nói..., Người phụ nữ nói...).
   - Phần dịch nghĩa quote phải nằm trong ngoặc đơn.
   - Phần lý do chọn đáp án phải giải thích logic tại sao chọn đáp án đó dựa trên quote.
5. Đảm bảo dùng dấu xuống dòng (\\n) trong đoạn script và translation. Các nhãn phải chính xác là: 男:, 女:, 问: đối với script và Nam:, Nữ:, Câu Hỏi: đối với translation.
Trả về dữ liệu JSON theo đúng schema.
  `;
  const basePrompt = (specificPrompt && specificPrompt.trim() !== "") 
    ? specificPrompt.replace("{WORDS}", wordsInput) 
    : defaultPrompt.replace("{WORDS}", wordsInput);
  const finalPrompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại transcript hội thoại nghe, phương án hay đáp án cũ.\n");

  Logger.log("Prompt gửi cho AI: " + finalPrompt);

  // 2. Gọi API Gemini
  let responseData = callGeminiWithSchema(finalPrompt, 12);

  if (!responseData || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  let questions = responseData.questions;
  let candidateItems = questions.map(q => buildComparableItem_(
    "word_listen_select_hsk3",
    "Nghe và chọn đáp án đúng",
    q.script || "",
    (q.options || []).slice(0, 3).join("\n"),
    String(q.answer_index || "")
  ));
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng nghe chọn HSK3 word. Thử sinh lại 1 lần.");
    responseData = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại transcript, phương án và đáp án cũ.\n"), 12);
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
    let columnD = "NB";
    let columnE = "Nghe và chọn đáp án đúng";
    
    // Cột F: Script tiếng Trung (chuẩn hóa xuống dòng và dấu hai chấm)
    let columnF = (q.script || "").replace(/\\n/g, '\n').replace(/\s*(男|女|问)[:：]/g, '\n$1:').trim();
    
    // Cột G: 3 Phương án
    let columnG = "";
    if (q.options && q.options.length >= 3) {
      columnG = q.options.slice(0,3).join('\n');
    }
    
    let columnH = q.answer_index;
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

    // 5. Xử lý RichText cho cột I (Hướng dẫn giải)
  for (let i = 0; i < numRows; i++) {
    let q = questions[i];
    
    // Câu giải thích gộp chung
    let text_explanation = (q.explanation || "") + "\n\n";
    
    let text_options = "";
    const letters = ["A. ", "B. ", "C. "];
    for (let j = 0; j < 3; j++) {
      let optStr = q.options[j] || "";
      let transStr = (q.options_translation[j] || "").replace(/[()]/g, "");
      let formattedTrans = "(" + transStr + ")";
      text_options += letters[j] + optStr + "\n" + formattedTrans + (j < 2 ? "\n" : "\n\n");
    }
    
    let text_phude_label = "Phụ đề:\n";
    let text_script = q.script.replace(/\s*(男|女|问)[:：]/g, '\n$1:').trim() + "\n\n";
    
    let text_tamdich_label = "Tạm dịch:\n";
    let text_trans = q.translation.replace(/ Nam:/g, '\nNam:').replace(/ Nữ:/g, '\nNữ:').replace(/ Câu Hỏi:/gi, '\nCâu Hỏi:').trim();
    
    let fullText = text_explanation + text_options + text_phude_label + text_script + text_tamdich_label + text_trans;
    
    let richText = SpreadsheetApp.newRichTextValue().setText(fullText);
    
    let boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
    let italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();
    let boldItalicStyle = SpreadsheetApp.newTextStyle().setBold(true).setItalic(true).build();
    
    // In nghiêng phần dịch trong ngoặc đơn ở câu giải thích đầu tiên
    let match = text_explanation.match(/\(([^)]+)\)/);
    if (match) {
      let startIdx = fullText.indexOf(match[0]);
      richText.setTextStyle(startIdx, startIdx + match[0].length, italicStyle);
    }
    
    // Nghĩa các phương án (Đọc sách) -> In nghiêng (bao gồm cả ngoặc đơn)
    for (let j = 0; j < 3; j++) {
      let transStr = (q.options_translation[j] || "").replace(/[()]/g, "");
      let formattedTrans = "(" + transStr + ")";
      
      // Tìm vị trí của formattedTrans (bao gồm cả ngoặc) trong fullText
      let optIdx = fullText.indexOf(formattedTrans, text_explanation.length);
      if (optIdx !== -1) {
        richText.setTextStyle(optIdx, optIdx + formattedTrans.length, italicStyle);
      }
    }
    
    // Phụ đề: -> In đậm
    let pdIdx = fullText.indexOf(text_phude_label);
    if (pdIdx !== -1) {
      richText.setTextStyle(pdIdx, pdIdx + "Phụ đề:".length, boldStyle);
    }
    
    // 男:, 女:, 问: -> In đậm (Trong phạm vi phụ đề)
    let tdIdx = fullText.indexOf(text_tamdich_label);
    const scriptLabels = ["男:", "女:", "问:", "男：", "女：", "问："];
    scriptLabels.forEach(label => {
      let searchStart = (pdIdx !== -1) ? pdIdx : 0;
      let pos = fullText.indexOf(label, searchStart);
      while (pos !== -1 && (tdIdx === -1 || pos < tdIdx)) {
        richText.setTextStyle(pos, pos + label.length, boldStyle);
        pos = fullText.indexOf(label, pos + label.length);
      }
    });
    
    // Tạm dịch: -> In đậm
    if (tdIdx !== -1) {
      richText.setTextStyle(tdIdx, tdIdx + "Tạm dịch:".length, boldStyle);
    }
    
    // Phần dịch thoại -> In nghiêng toàn bộ block
    let transStart = fullText.indexOf(text_trans);
    if (transStart !== -1) {
      richText.setTextStyle(transStart, transStart + text_trans.length, italicStyle);
    }
    
    // Nam:, Nữ:, Câu Hỏi: -> In đậm và In nghiêng (Trong phạm vi phần dịch)
    const transLabels = ["Nam:", "Nữ:", "Câu Hỏi:"];
    transLabels.forEach(label => {
      let pos = fullText.indexOf(label, tdIdx);
      while (pos !== -1) {
        richText.setTextStyle(pos, pos + label.length, boldItalicStyle);
        pos = fullText.indexOf(label, pos + label.length);
      }
    });

    sheet.getRange(startRow + i, 9).setRichTextValue(richText.build());
  }

  // 6. Định dạng thêm
  sheet.getRange(startRow, 1, numRows, 9).setVerticalAlignment("middle").setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  Logger.log("--- HOÀN THÀNH: Xử lý dạng 'Nghe và chọn đáp án đúng (HSK3) (Word)' ---");
}
