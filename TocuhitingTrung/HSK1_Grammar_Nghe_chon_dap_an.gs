/**
 * Bước 4 (Dạng 9): Nghe và chọn đáp án đúng (Grammar) HSK1
 * Hỗ trợ tra cứu PDF Mục lục (Cột A) và Đa dạng ngữ pháp
 */
function getPrompt_HSK1_ListenSelect_Grammar(wordsString, lessonNumber) {
  return `Bạn là chuyên gia soạn đề HSK.

Dữ liệu đầu vào:
- Bài học hiện tại: BÀI SỐ ${lessonNumber}
- Từ vựng: ${wordsString}
- Tài liệu đính kèm (Có 2 file PDF):
  + PDF 1 (Bài học): Dùng để lấy cấu trúc, kiến thức ngữ pháp của phần "小语讲堂 - Xiaoyu's Classroom".
  + PDF 2 (Mục lục khóa học): Dùng để tra cứu số thứ tự của ngữ pháp.

Nhiệm vụ: Tạo bài tập "Nghe và chọn đáp án đúng" (5 câu).

⚠️ QUY TRÌNH TẠO CÂU HỎI (BẮT BUỘC):
1. TRA CỨU: Mở PDF 2, tìm Bài số ${lessonNumber}, cột Xiaoyu's Classroom để chốt các số thứ tự ngữ pháp (1, 2, 3...).
2. TẠO CÂU: Đặt 5 câu Hán ngữ chính xác làm nội dung nghe (script_text). MỖI CÂU CHỈ DÙNG 1 NGỮ PHÁP. Phân bổ đều các ngữ pháp của bài.
3. GẮN TAG: Điền "grammar_index". CHỈ ĐIỀN 1 SỐ NGUYÊN DUY NHẤT đại diện cho ngữ pháp đó (VD: 1, 2, 3). CẤM các số như 1.2, 1.3.4, hay 1, 2. Nếu không có ngữ pháp điền 0.

⚠️ YÊU CẦU KỸ THUẬT:
1. "script_text": Câu Hán ngữ chính xác làm nội dung nghe.
2. "options": Mỗi câu tạo ra 3 phương án lựa chọn, định dạng là "Chữ Hán|Pinyin". Các đáp án phải hao hao giống nhau (ví dụ: thay "我" thành "她", "是" thành "不是") nhưng chỉ có 1 câu khớp hoàn toàn với script_text và logic.
3. "answer_index": Vị trí đáp án đúng (1, 2, 3). PHẢI BIẾN THIÊN ngẫu nhiên (Ví dụ: 2, 1, 3, 2, 1). Cấm không được để 5 câu đều cùng 1 đáp án. Mỗi vị trí phải xuất hiện ít nhất 1 lần.

### KHÔNG SỬ DỤNG TIẾNG ANH.

⚠️ QUY TẮC LỜI GIẢI (CỘT I):
- "explanation_logic": CHỈ viết phân tích ngữ pháp. Viết lời giải ngắn gọn, rõ ràng tự nhiên bằng Tiếng Việt.
- "translation": CHỈ viết câu dịch tiếng Việt.
- TUYỆT ĐỐI KHÔNG tự viết chữ "Tạm dịch:" vào bất kỳ trường nào trong JSON. Code sẽ tự thêm chữ đó sau.
- Không sử dụng thuật ngữ Tiếng Anh.

Ví dụ trường "explanation_logic" AI cần làm theo:
"Câu này sử dụng ngữ pháp câu chữ 是 trong tiếng Trung để khẳng định mối quan hệ giữa chủ ngữ '你' (bạn) và tân ngữ '美国人' (người Mỹ), trợ từ nghi vấn '吗' (không, à) đứng cuối câu hỏi có không."

Kết quả trả về JSON đúng Schema.`;
}

function populateHSK1_ListenSelect_Grammar(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("Bắt đầu Dạng 9: Nghe và chọn đáp án đúng (Grammar) cho sheet " + sheet.getName());
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "grammar_listen_select");

  // Trích xuất số bài
  var ssName = SpreadsheetApp.getActiveSpreadsheet().getName();
  var lessonMatch = ssName.match(/HSK\d+\s*-\s*(\d+)/);
  var lessonNumber = lessonMatch ? lessonMatch[1] : "1";
  
  // 1. XÂY DỰNG PROMPT
  const basePrompt = getPrompt_HSK1_ListenSelect_Grammar(wordsString, lessonNumber);
  const prompt = basePrompt + buildGrammarListenPromptSuffix_(legacyItems, false);

  // 2. GỌI AI (Truyền mảng pdfBlobs)
  let data = callGeminiWithSchema(prompt, 9, pdfBlobs);
  let candidateItems = (data.questions || []).map(q => buildComparableItem_(
    "grammar_listen_select",
    "Nghe và chọn đáp án đúng",
    q.script_text || "",
    (q.options || []).map(opt => opt.replace("|", "<br/>")).join("\n"),
    String(q.answer_index || "")
  ));
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng nghe chọn grammar HSK1/2. Thử sinh lại 1 lần.");
    data = callGeminiWithSchema(basePrompt + buildGrammarListenPromptSuffix_(legacyItems, true), 9, pdfBlobs);
  }

  const startRow = 2;
  const numQuestions = 5;

  // 3. LẶP ĐIỀN DỮ LIỆU
  data.questions.forEach((q, index) => {
    let row = startRow + index;
    
    // ĐIỀN CỘT A: SỐ THỨ TỰ NGỮ PHÁP TỪ MỤC LỤC
    sheet.getRange("A" + row).setValue(maDVKT); 

    sheet.getRange("C" + row).setValue("TN");
    sheet.getRange("D" + row).setValue("NB");
    sheet.getRange("E" + row).setValue("Nghe và chọn đáp án đúng");
    sheet.getRange("K" + row).setValue(q.grammar_index);
    // Cột F: Script: [Nội dung]
    sheet.getRange("F" + row).setValue("Script: " + q.script_text);
    
    // Cột G: 3 phương án, thay | bằng <br/>
    let formattedOptions = q.options.map(opt => opt.replace("|", "<br/>")).join("\n");
    sheet.getRange("G" + row).setValue(formattedOptions);
    
    // Cột H: Đáp án đúng
    sheet.getRange("H" + row).setValue(q.answer_index);

    // --- XỬ LÝ RICH TEXT CỘT I (LỜI GIẢI) ---
    // Code tự ghép để tránh lỗi AI tự sinh "Tạm dịch"
    let logicText = (q.explanation_logic || "").trim();
    let scriptText = (q.script_text || "").trim();
    let translationText = `${(q.translation || "").trim()}`;
    
    let tamDichLabel = "Tạm dịch:\n";
    
    let fullText = logicText + "\n\n" + scriptText + "\n" + tamDichLabel + translationText;
    
    let tamDichIndex = fullText.indexOf(tamDichLabel);
    let contentAfterIndex = tamDichIndex + tamDichLabel.length;

    let richText = SpreadsheetApp.newRichTextValue()
      .setText(fullText)
      // In đậm "Tạm dịch:" 
      .setTextStyle(tamDichIndex, tamDichIndex + 9, SpreadsheetApp.newTextStyle().setBold(true).build())
      // In nghiêng phần dịch nghĩa
      .setTextStyle(contentAfterIndex, fullText.length, SpreadsheetApp.newTextStyle().setItalic(true).build())
      .build();

    sheet.getRange("I" + row).setRichTextValue(richText);
  });

  // 4. ĐỊNH DẠNG VÀ KẺ VIỀN
  let lastRow = startRow + numQuestions - 1;
  let tableRange = sheet.getRange(1, 1, lastRow, 9);
  tableRange.setBorder(true, true, true, true, true, true, "black", SpreadsheetApp.BorderStyle.SOLID);
  
  // Căn chỉnh
  sheet.getRange(startRow, 1, numQuestions, 1).setHorizontalAlignment("center"); // Căn giữa cột A
  sheet.getRange(startRow, 3, numQuestions, 3).setHorizontalAlignment("center"); // Cột C, D, E
  sheet.getRange(startRow, 8, numQuestions, 1).setHorizontalAlignment("center"); // Cột H
  
  tableRange.setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
  sheet.getRange(startRow, 6, numQuestions, 4).setVerticalAlignment("top");

  Logger.log("Hoàn thành Dạng 9 - Dạng cuối cùng của HSK1 Grammar.");
}