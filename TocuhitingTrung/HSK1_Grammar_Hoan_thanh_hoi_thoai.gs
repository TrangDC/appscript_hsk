/**
 * Bước 4: Hàm tạo câu hỏi và định dạng cho Dạng 6 (HSK1 Grammar)
 */
function getPrompt_HSK1_Conversation_Grammar(wordsString, lessonNumber) {
  return `Bạn là chuyên gia ngôn ngữ Tiếng Trung. 
Nhiệm vụ: Tạo bài tập "Chọn đáp án phù hợp để hoàn thành hội thoại" (5 câu).

Dữ liệu đầu vào:
- Bài học hiện tại: BÀI SỐ ${lessonNumber}
- Từ vựng: ${wordsString}
- Tài liệu đính kèm (Có 2 file PDF):
  + PDF 1 (Bài học): Dùng để lấy cấu trúc, kiến thức ngữ pháp của phần "小语讲堂 - Xiaoyu's Classroom".
  + PDF 2 (Mục lục khóa học): Dùng để tra cứu số thứ tự của ngữ pháp.

⚠️ YÊU CẦU NGỮ PHÁP & TRA CỨU:
1. Phải tìm và sử dụng kiến thức từ PDF 1 (phần Xiaoyu's Classroom) làm tài liệu sinh câu hỏi.
2. Không sử dụng lại nguyên văn những ví dụ đã có từ file PDF 1. Sinh ra các bối cảnh tương tự có chung chủ đề.
3. TRA CỨU MỤC LỤC: Mở PDF 2 (Mục lục), tìm chính xác đến Bài số ${lessonNumber}. Đọc cột "小语讲堂 Xiaoyu's Classroom" để xem bài này dạy những điểm ngữ pháp nào và số thứ tự của chúng (1, 2, 3...).
    + LƯU Ý: MỖI MỘT CÂU KHÔNG CẦN SỬ DỤNG NHIỀU NGỮ PHÁP CÙNG LÚC có trong bài. Chỉ cần áp dụng 1 ngữ pháp trong bài. Ví dụ có 3 ngữ pháp, một câu chỉ cần dùng 1 trong 3 ngữ pháp trong đó, thay vì dùng 2 hay cả 3 ngữ pháp.
4. TẠO CÂU HỎI: Dựa CHÍNH XÁC vào các cấu trúc ngữ pháp vừa tìm được ở Bước 3 kết hợp với PDF 1, hãy đặt 5 cặp hội thoại (Hỏi - Đáp). Sau khi tạo câu, kiểm tra lại lần lượt từng câu, Xác định xem cấu trúc sử dụng trong câu đó là số mấy (1, 2, 3...). Điền con số đó vào trường "grammar_index".
    + LƯU Ý: MỖI MỘT CÂU KHÔNG CẦN SỬ DỤNG NHIỀU NGỮ PHÁP CÙNG LÚC có trong bài. Chỉ cần áp dụng 1 ngữ pháp trong bài. Ví dụ có 3 ngữ pháp, một câu chỉ cần dùng 1 trong 3 ngữ pháp trong đó, thay vì dùng 2 hay cả 3 ngữ pháp. Số thứ tự ngữ pháp trong bài luôn là SỐ NGUYÊN BẮT ĐẦU TỪ 1 (như 1, 2, 3). KHÔNG CÓ số phụ (kiểu 1.1, 1.2).
5. TẠO HỌC LIỆU A-E: Từ 5 cặp hội thoại trên, hãy rút ra 5 câu (có thể là câu hỏi hoặc câu đáp) để làm 5 phương án lựa chọn.
   => QUAN TRỌNG: 5 phương án này PHẢI là CÂU HỘI THOẠI HOÀN CHỈNH, TUYỆT ĐỐI KHÔNG ĐƯỢC CHỈ LÀ TỪ VỰNG ĐƠN LẺ.     
6. ĐA DẠNG NGỮ PHÁP (QUAN TRỌNG): 5 câu hỏi PHẢI áp dụng các dạng ngữ pháp KHÁC NHAU có trong Bài số ${lessonNumber}. Tùy thuộc vào bài học có bao nhiêu dạng ngữ pháp, hãy phân bổ đồng đều. Đảm bảo cả 5 câu áp dụng các dạng ngữ pháp có trong Bài số ${lessonNumber}.

⚠️ YÊU CẦU NỘI DUNG THOẠI:
1. Hội thoại phải tự nhiên, thực tế. Tránh đặt câu máy móc, kì cục. CẤM ĐẶT TÌNH HUỐNG 2 CÂU THOẠI TRƯỚC SAU GIỐNG HỆT NHAU.
2. TUYỆT ĐỐI KHÔNG thêm vai vế người nói (ví dụ A:, B:, Tên người:) vào nội dung câu hội thoại.

⚠️ YÊU CẦU JSON & ĐÁP ÁN:
1. "hoc_lieu": Chứa 5 câu hội thoại hoàn chỉnh vừa rút ra ở Bước 3. Trả về hanzi và pinyin riêng biệt. CẤM thêm "A:", "B:", "____", "( )".
2. "questions": Chứa 5 cặp hội thoại. Lưu ý: Một trong hai câu (speaker_A hoặc speaker_B) PHẢI TRÙNG KHỚP 100% với một câu nằm trong mảng "hoc_lieu".
3. "blank_position": Phân bổ ngẫu nhiên: "A" (nếu câu cần điền là người nói trước), "B" (nếu câu cần điền là người đáp sau).
4. "answer_index": Chỉ ra chính xác vị trí (1 đến 5) của câu đáp án trong mảng "hoc_lieu". Phải ngẫu nhiên (VD: 3, 5, 1, 4, 2). Cấm 12345.
   - Nếu "blank_position" là "A", hãy xem nội dung của "speaker_A_hanzi" trùng với câu thứ mấy trong mảng "hoc_lieu" thì đó là answer_index.
   - Nếu "blank_position" là "B", hãy xem nội dung của "speaker_B_hanzi" trùng với câu thứ mấy trong mảng "hoc_lieu" thì đó là answer_index.
   - Cần đảm bảo tính ngẫu nhiên cho các câu hỏi, không để đáp án là 1,2,3,4,5 theo thứ tự.
5. "translation_A": Bản dịch Tiếng Việt lời thoại của người nói A
6. ""translation_B": Bản dịch Tiếng Việt lời thoại của người nói B

### KHÔNG SỬ DỤNG TIẾNG ANH.

⚠️ YÊU CẦU LỜI GIẢI (explanation_analysis):
Viết nội dung giải thích bằng Tiếng Việt bám sát theo mẫu (TUYỆT ĐỐI KHÔNG viết cụm từ "Tạm dịch:"):
"Câu trả lời[Câu dẫn] ([Pinyin]) nghĩa là [Dịch]. Để dẫn dắt đến câu trả lời này, một câu phù hợp sẽ là [Câu đáp], nghĩa là [Dịch]."
LƯU Ý: Không nhắc đến "người A", "người B", "Speaker". Luôn dùng tiếng Trung Giản thể.
- Không sử dụng thuật ngữ Tiếng Anh.

⚠️ VÍ DỤ ĐỊNH DẠNG JSON MẪU:
{
  "hoc_lieu":[{"hanzi": "你好", "pinyin": "Nǐ hǎo"}],
  "questions":[{
    "speaker_A_hanzi": "你好",
    "speaker_A_pinyin": "Nǐ hǎo",
    "speaker_B_hanzi": "你好",
    "speaker_B_pinyin": "Nǐ hǎo",
    "blank_position": "B",
    "answer_index": 1,
    "explanation_analysis": "Câu trả lời '你好' ('Nǐ hǎo') nghĩa là 'Chào bạn.'. Để dẫn dắt đến câu trả lời này, một câu phù hợp sẽ là '你好', nghĩa là 'Chào bạn.'",
    "translation_A": "Chào bạn.",
    "translation_B": "Chào bạn.",
    "grammar_index": "1"
  }]
}
Kết quả trả về JSON đúng cấu trúc.`;
}

function populateHSK1_Conversation_Grammar(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("Bắt đầu Dạng 6: Hội thoại HSK1 (Hỗ trợ Mục lục PDF)");
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "grammar_conversation_complete");

  // Trích xuất số bài từ tên file Spreadsheet (Ví dụ: "HSK1 - 15 - Tình huống..." -> lấy số 15)
  var ssName = SpreadsheetApp.getActiveSpreadsheet().getName();
  var lessonMatch = ssName.match(/HSK\d+\s*-\s*(\d+)/);
  var lessonNumber = lessonMatch ? lessonMatch[1] : "1"; // Mặc định là 1 nếu không tìm thấy
  Logger.log("Đã trích xuất Bài số: " + lessonNumber);

  const basePrompt = getPrompt_HSK1_Conversation_Grammar(wordsString, lessonNumber);
  const prompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại cặp hội thoại, câu khuyết hoặc đáp án cũ quá giống nhau.\n");
  
  // Lưu ý: callGeminiWithSchema giờ nhận mảng pdfBlobs chứa cả 2 file PDF
  let data = callGeminiWithSchema(prompt, 6, pdfBlobs);
  let candidateItems = (data.questions || []).map(q => {
    let sA_Hanzi = (q.speaker_A_hanzi || "").replace(/[_\(\)（）]/g, "").trim();
    let sB_Hanzi = (q.speaker_B_hanzi || "").replace(/[_\(\)（）]/g, "").trim();
    let qContentInSheet = q.blank_position === "A"
      ? "(   ) " + sB_Hanzi + "\n" + (q.speaker_B_pinyin || "")
      : sA_Hanzi + " (   )\n" + (q.speaker_A_pinyin || "");
    return buildComparableItem_("grammar_conversation_complete", "Chọn đáp án phù hợp để hoàn thành hội thoại", qContentInSheet, "5", String(q.answer_index || ""));
  });
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng hội thoại grammar. Thử sinh lại 1 lần.");
    data = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại nội dung hội thoại và đáp án cũ.\n"), 6, pdfBlobs);
  }

  const startRow = 2;
  const numQuestions = 5;
  const labels =["A", "B", "C", "D", "E"];

  // 1. Điền Học liệu (Cột B) - Kèm Bộ lọc an toàn (Xóa _____)
  let hocLieuRows = data.hoc_lieu.map((item, i) => {
    let cleanHanzi = item.hanzi.replace(/[_\(\)（）]/g, "").trim();
    return labels[i] + "  " + cleanHanzi + "\n    " + item.pinyin;
  });
  sheet.getRange(startRow, 2, 5, 1).merge().setValue(hocLieuRows.join("\n")).setVerticalAlignment("top").setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  // 2. Lặp điền 5 câu hỏi
  data.questions.forEach((q, index) => {
    let row = startRow + index;
    
    // ĐIỀN CỘT A: SỐ THỨ TỰ NGỮ PHÁP TỪ PDF MỤC LỤC
    sheet.getRange("A" + row).setValue(maDVKT); 

    sheet.getRange("C" + row).setValue("TN");
    sheet.getRange("D" + row).setValue("NB");
    sheet.getRange("E" + row).setValue("Chọn đáp án phù hợp để hoàn thành hội thoại");
    sheet.getRange("K" + row).setValue(q.grammar_index);
    
    // XỬ LÝ CỘT F: Hiện câu còn lại lên sheet (Kèm bộ lọc an toàn)
    let sA_Hanzi = q.speaker_A_hanzi.replace(/[_\(\)（）]/g, "").trim();
    let sB_Hanzi = q.speaker_B_hanzi.replace(/[_\(\)（）]/g, "").trim();

    let qContentInSheet = "";
    if (q.blank_position === "A") {
      qContentInSheet = "(   ) " + sB_Hanzi + "\n" + q.speaker_B_pinyin;
    } else {
      qContentInSheet = sA_Hanzi + " (   )\n" + q.speaker_A_pinyin;
    }
    sheet.getRange("F" + row).setValue(qContentInSheet);
    
    sheet.getRange("G" + row).setValue(5);
    sheet.getRange("H" + row).setValue(q.answer_index);

    // --- XỬ LÝ LỜI GIẢI (CỘT I) ---
    let aiLogic = q.explanation_analysis.replace(/[_\(\)（）]/g, "").trim();
    let conversationPair = `${sA_Hanzi}\n${sB_Hanzi}`;
    let tamDichLabel = "Tạm dịch:\n";
    let translationContent = `${q.translation_A}\n${q.translation_B}`;

    let fullText = aiLogic + "\n\n" + conversationPair + "\n\n" + tamDichLabel + translationContent;
    
    let tamDichIndex = fullText.indexOf(tamDichLabel);
    let contentAfterTamDich = tamDichIndex + tamDichLabel.length;

    let richText = SpreadsheetApp.newRichTextValue()
      .setText(fullText)
      .setTextStyle(tamDichIndex, tamDichIndex + 9, SpreadsheetApp.newTextStyle().setBold(true).build())
      .setTextStyle(contentAfterTamDich, fullText.length, SpreadsheetApp.newTextStyle().setItalic(true).build())
      .build();

    sheet.getRange("I" + row).setRichTextValue(richText);
  });

  // 3. Kẻ viền và định dạng
  let lastRow = startRow + 4;
  sheet.getRange(1, 1, lastRow, 9).setBorder(true, true, true, true, true, true, "black", SpreadsheetApp.BorderStyle.SOLID);
  sheet.getRange(startRow, 1, 5, 1).setHorizontalAlignment("center"); // Căn giữa cột A
  sheet.getRange(startRow, 3, 5, 2).setHorizontalAlignment("center");
  sheet.getRange(startRow, 8, 5, 1).setHorizontalAlignment("center");
  sheet.getRange(startRow, 6, 5, 4).setVerticalAlignment("top").setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
}