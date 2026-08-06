/**
 * Bước 4 (Dạng 8): Sắp xếp từ thành câu hoàn chỉnh (Grammar) HSK1
 * Đã hỗ trợ PDF Mục lục (Cột A) và Đa dạng ngữ pháp.
 */
function getPrompt_HSK1_ArrangeSentences_Grammar(wordsString, lessonNumber) {
  return `Bạn là chuyên gia soạn đề HSK. 

Dữ liệu đầu vào:
- Bài học hiện tại: BÀI SỐ ${lessonNumber}
- Từ vựng: ${wordsString}
- Tài liệu đính kèm (Có 2 file PDF):
  + PDF 1 (Bài học): Dùng để lấy cấu trúc, kiến thức ngữ pháp của phần "小语讲堂 - Xiaoyu's Classroom".
  + PDF 2 (Mục lục khóa học): Dùng để tra cứu số thứ tự của ngữ pháp.

Nhiệm vụ: Tạo 5 câu hỏi "Sắp xếp từ thành câu hoàn chỉnh".

⚠️ QUY TRÌNH TẠO CÂU HỎI (BẮT BUỘC):
1. TRA CỨU: Mở PDF 2, tìm đến Bài số ${lessonNumber}, cột Xiaoyu's Classroom để xem các điểm ngữ pháp (Số thứ tự là 1, 2, 3...).
2. TẠO CÂU: Dùng kiến thức ở PDF 1 tạo 5 câu. MỖI CÂU CHỈ DÙNG 1 NGỮ PHÁP DUY NHẤT. Phân bổ đa dạng các ngữ pháp cho 5 câu.
3. GẮN TAG: Điền số thứ tự ngữ pháp vào "grammar_index". YÊU CẦU: CHỈ ĐIỀN 1 SỐ NGUYÊN (như 1, 2, 3). Cấm điền dạng 1.2 hay 1,3. Nếu bài không có ngữ pháp thì điền 0.

⚠️ QUY TẮC CẤU TRÚC JSON (CỰC KỲ QUAN TRỌNG):
1. "scrambled_elements": 
   - Số lượng thành phần (ngăn cách bởi dấu ;) PHẢI nằm trong khoảng TỪ 5 TỚI 8 THÀNH PHẦN.
   - TRONG ĐÓ: Luôn có 1 thành phần duy nhất là dấu kết thúc câu (。 hoặc ? hoặc !).
   - TUYỆT ĐỐI KHÔNG sử dụng dấu phẩy (,).
   Ví dụ 5 thành phần: 他 ; 是 ; 哪 ; 国人 ; ?
   Ví dụ 6 thành phần: 的 ; 儿子 ; 是 ; 他 ; 妈妈 ; 。
2. "correct_order": 
   - ĐÂY LÀ CHUỖI SỐ ĐÁP ÁN. TUYỆT ĐỐI KHÔNG ĐƯỢC VIẾT CHỮ HÁN VÀO ĐÂY.
   - Bạn phải xác định vị trí của từng thành phần trong "scrambled_elements" (tính từ 1) và xếp chúng lại thành chuỗi số.
   - Ví dụ: Với scrambled_elements là "的 ; 儿子 ; 是 ; 他 ; 妈妈 ; 。"
     Câu đúng là: "他 是 妈妈 的 儿子 。" 
     Thứ tự tương ứng là "他"(4) "是"(3) "妈妈"(5) "的"(1) "儿子"(2) "。"(6)
     => correct_order PHẢI ĐIỀN LÀ: "435126"
3. ĐÁP ÁN NGẪU NHIÊN: Chuỗi số đáp án phải ngẫu nhiên (như 35142, 435126). CẤM để thứ tự 12345 hoặc 54321.

### KHÔNG SỬ DỤNG TIẾNG ANH.

⚠️ YÊU CẦU LỜI GIẢI (explanation_logic):
Viết lời giải ngắn gọn, rõ ràng tự nhiên bằng Tiếng Việt.
Phân tích thành phần câu (Chủ ngữ, vị ngữ, tân ngữ, từ để hỏi...).
- Ví dụ mẫu 1: Chủ ngữ câu này là "他"(anh ấy) đứng đầu câu, đây là câu chữ "是" trong tiếng Trung dùng để khẳng định mối quan hệ giữa chủ ngữ "他" và tân ngữ "中国人".
- Ví dụ mẫu 2: Câu này sử dụng ngữ pháp câu chữ 是 trong tiếng Trung để khẳng định mối quan hệ giữa chủ ngữ "她" (cô ấy) và tân ngữ "美国人" (người Mỹ), trợ từ nghi vấn "吗" (không, à) đứng cuối câu hỏi có không.
- Không sử dụng thuật ngữ Tiếng Anh.

Kết quả trả về JSON đúng Schema.`;
}

function populateHSK1_ArrangeSentences_Grammar(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("Bắt đầu Dạng 8: Sắp xếp câu (Grammar) cho sheet " + sheet.getName());
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "grammar_arrange_hsk1");

  // Trích xuất số bài
  var ssName = SpreadsheetApp.getActiveSpreadsheet().getName();
  var lessonMatch = ssName.match(/HSK\d+\s*-\s*(\d+)/);
  var lessonNumber = lessonMatch ? lessonMatch[1] : "1";
  
  // 1. XÂY DỰNG PROMPT
  const basePrompt = getPrompt_HSK1_ArrangeSentences_Grammar(wordsString, lessonNumber);
  const prompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại bộ thành phần xáo trộn hoặc thứ tự đáp án cũ.\n");

  // 2. GỌI AI (Truyền mảng pdfBlobs)
  let data = callGeminiWithSchema(prompt, 8, pdfBlobs);
  let candidateItems = (data.questions || []).map(q => buildComparableItem_("grammar_arrange_hsk1", "Sắp xếp từ thành câu hoàn chỉnh", "", (q.scrambled_elements || "").replace(/;[,，];/g, ";"), q.correct_order || ""));
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng sắp xếp grammar HSK1/2. Thử sinh lại 1 lần.");
    data = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại chuỗi xáo trộn và đáp án cũ.\n"), 8, pdfBlobs);
  }

  const startRow = 2;
  const numQuestions = 5;

  // 3. LẶP ĐIỀN DỮ LIỆU
  data.questions.forEach((q, index) => {
    let row = startRow + index;
    
    // ĐIỀN CỘT A: SỐ THỨ TỰ NGỮ PHÁP
    sheet.getRange("A" + row).setValue(maDVKT); 

    sheet.getRange("C" + row).setValue("SX");
    sheet.getRange("D" + row).setValue("NB");
    sheet.getRange("E" + row).setValue("Sắp xếp từ thành câu hoàn chỉnh");
    sheet.getRange("K" + row).setValue(q.grammar_index);
    
    // Cột G: Chuỗi từ xáo trộn (Ví dụ: 他;中国;人; là;。)
    // BỘ LỌC AN TOÀN: Xóa dấu phẩy nếu AI lỡ sinh ra
    let cleanElements = q.scrambled_elements.replace(/;[,，];/g, ";");
    sheet.getRange("G" + row).setValue(cleanElements);
    
    // Cột H: Chuỗi số thứ tự (Ví dụ: 14235)
    sheet.getRange("H" + row).setValue(q.correct_order);
    
    // --- XỬ LÝ RICH TEXT CỘT I (LỜI GIẢI) ---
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
  sheet.getRange(startRow, 3, numQuestions, 3).setHorizontalAlignment("center");
  sheet.getRange(startRow, 8, numQuestions, 1).setHorizontalAlignment("center");
  
  tableRange.setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
  sheet.getRange(startRow, 6, numQuestions, 4).setVerticalAlignment("top");

  Logger.log("Hoàn thành Dạng 8.");
}