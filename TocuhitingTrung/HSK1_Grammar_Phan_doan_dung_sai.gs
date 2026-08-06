/**
 * Bước 4 (Dạng 7): Phán đoán đúng sai ngữ pháp HSK1 (Hỗ trợ Mục lục PDF & Đa dạng)
 */
function getPrompt_HSK1_TrueFalse_Grammar(wordsString, lessonNumber) {
  return `Bạn là chuyên gia ngữ pháp HSK.

Dữ liệu đầu vào:
- Bài học hiện tại: BÀI SỐ ${lessonNumber}
- Từ vựng: ${wordsString}
- Tài liệu đính kèm: PDF 1 (Bài học) và PDF 2 (Mục lục).

Nhiệm vụ: Tạo 5 câu hỏi "Phán đoán đúng sai" về ngữ pháp.

⚠️ QUY TRÌNH TẠO CÂU HỎI (BẮT BUỘC TUÂN THỦ THEO THỨ TỰ):
1. TRA CỨU MỤC LỤC TRƯỚC: Mở PDF 2, tìm đến Bài số ${lessonNumber}, cột "小语讲堂 Xiaoyu's Classroom" để xác định các điểm ngữ pháp. (Chú ý: Số ngữ pháp luôn là số nguyên 1, 2, 3... Không có 1.1 hay 1.2).
2. TẠO CÂU: Dựa vào kiến thức trong PDF 1, tạo 5 câu khẳng định (có câu đúng, có câu sai cấu trúc). 
   - CHỈ ÁP DỤNG 1 NGỮ PHÁP cho mỗi câu. Không dùng chồng chéo.
   - Phân bổ ĐA DẠNG các điểm ngữ pháp của bài cho 5 câu.
3. GẮN TAG (grammar_index): Điền số thứ tự của ngữ pháp dùng trong câu đó. BẮT BUỘC CHỈ ĐIỀN 1 SỐ NGUYÊN DUY NHẤT (VD: 1, 2, hoặc 3). CẤM ĐIỀN thập phân (như 1.2) hay nhiều số (1, 3). Nếu Bài không có ngữ pháp, điền 0.

⚠️ YÊU CẦU NỘI DUNG JSON:
1. "q_text": Gồm 2 dòng (Dòng 1: Chữ Hán, Dòng 2: Pinyin).
2. "is_ok": Điền 1 nếu câu đúng, 0 nếu câu sai.
3. "explanation": Viết lời giải ngắn gọn, rõ ràng tự nhiên bằng Tiếng Việt.
   - Nếu câu SAI: Giải thích ngắn gọn tại sao sai (nghĩa từ, cấu trúc), dịch nghĩa câu sai đó, sau đó ghi "Sửa: [Câu đúng] - [Dịch câu đúng]".
   - Nếu câu ĐÚNG: Phân tích ngắn gọn các thành phần (Chủ ngữ, động từ, từ để hỏi...), nêu ý nghĩa ngữ pháp và dịch nghĩa toàn câu.
   - Không sử dụng thuật ngữ Tiếng Anh.

### KHÔNG SỬ DỤNG TIẾNG ANH.   

⚠️ QUY TẮC VỀ BỘ CHỮ (QUAN TRỌNG NHẤT):
1. CHỈ sử dụng tiếng Trung GIẢN THỂ (Simplified Chinese). 
2. KHÔNG sử dụng chữ PHỒN THỂ
3. Các chữ Hán, câu từ ở phần câu hỏi, đề bài được trích dẫn lại trong phần "explanation" PHẢI trùng khớp 100% từng nét với chữ Hán đã viết trong phần "q_text".

**Ví dụ về lời giải explanation:**

Sai vì "他" (Tā) nghĩa là "anh ấy," còn "中国" (Zhōngguó) nghĩa là "Trung Quốc."
Câu này dịch là "Anh ấy là Trung Quốc," không hợp lý vì người không thể là một quốc gia.

Sửa: "他是中国人。" (Tā shì Zhōngguó rén.) – "Anh ấy là người Trung Quốc."

**hoặc**:
"你叫什么名字？" (Nǐ jiào shénme míngzì?) có nghĩa là "Bạn tên là gì?". Đây là mẫu câu hỏi tên trong tiếng Trung. Đại từ nhân xưng "你" (bạn) đứng đầu câu, 叫 (gọi) là là động từ dùng để hỏi về tên. "什么" (Gì) là từ để hỏi, đứng trước danh từ "名字" (tên) là tân ngữ của câu.

Kết quả trả về JSON đúng Schema.`;
}

function populateHSK1_TrueFalse_Grammar(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("Bắt đầu Dạng 7: Phán đoán đúng sai (Grammar) cho sheet " + sheet.getName());
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "grammar_true_false");

  // Trích xuất số bài
  var ssName = SpreadsheetApp.getActiveSpreadsheet().getName();
  var lessonMatch = ssName.match(/HSK\d+\s*-\s*(\d+)/);
  var lessonNumber = lessonMatch ? lessonMatch[1] : "1";
  
  // 1. XÂY DỰNG PROMPT
  const basePrompt = getPrompt_HSK1_TrueFalse_Grammar(wordsString, lessonNumber);
  const prompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại các câu khẳng định ngữ pháp cũ hoặc biến thể quá sát.\n");

  // 2. GỌI AI (Truyền mảng pdfBlobs)
  let data = callGeminiWithSchema(prompt, 7, pdfBlobs);
  let candidateItems = (data.questions || []).map(q => buildComparableItem_("grammar_true_false", "Phán đoán đúng sai", q.q_text || "", "", "đúng sai: " + q.is_ok));
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng đúng/sai grammar HSK1/2. Thử sinh lại 1 lần.");
    data = callGeminiWithSchema(basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại câu ngữ pháp và đáp án cũ.\n"), 7, pdfBlobs);
  }

  const startRow = 2;
  const numQuestions = 5;

  // 3. ĐIỀN TIÊU ĐỀ ĐỀ BÀI (E2)
  sheet.getRange("E2").setValue("Phán đoán đúng sai");

  // 4. LẶP ĐIỀN DỮ LIỆU
  data.questions.forEach((q, index) => {
    let row = startRow + index;
    
    // Điền Số thứ tự ngữ pháp vào Cột A
    sheet.getRange("A" + row).setValue(maDVKT); 

    sheet.getRange("C" + row).setValue("DS");
    sheet.getRange("D" + row).setValue("NB");
    
    // Cột F: Nội dung câu hỏi
    sheet.getRange("F" + row).setValue(q.q_text);
    
    // Cột H: Đáp án
    sheet.getRange("H" + row).setValue("đúng sai: " + q.is_ok);
    
    // Cột I: Lời giải
    sheet.getRange("I" + row).setValue(q.explanation);
    sheet.getRange("K" + row).setValue(q.grammar_index);
  });

  // 5. ĐỊNH DẠNG VÀ KẺ VIỀN
  let lastRow = startRow + numQuestions - 1;
  let tableRange = sheet.getRange(1, 1, lastRow, 9);
  
  tableRange.setBorder(true, true, true, true, true, true, "black", SpreadsheetApp.BorderStyle.SOLID);
  
  // Căn chỉnh
  sheet.getRange(startRow, 1, numQuestions, 1).setHorizontalAlignment("center"); // Cột A
  sheet.getRange(startRow, 3, numQuestions, 2).setHorizontalAlignment("center"); // Cột C, D
  sheet.getRange(startRow, 8, numQuestions, 1).setHorizontalAlignment("center"); // Cột H
  
  // Wrap text & Vertical Align
  tableRange.setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);
  sheet.getRange(startRow, 6, numQuestions, 1).setVerticalAlignment("top");
  sheet.getRange(startRow, 9, numQuestions, 1).setVerticalAlignment("top");

  Logger.log("Hoàn thành Dạng 7.");
}