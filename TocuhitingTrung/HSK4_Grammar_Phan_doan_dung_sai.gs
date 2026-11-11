/**
 * File: HSK4_Grammar_Phan_doan_dung_sai.gs
 * Dạng 1 Ngữ pháp HSK4: Phán đoán đúng sai (Grammar) kèm HDG chuẩn 4 mục
 */

function getPrompt_HSK4_Grammar_TrueFalse(wordsString, lessonNumber) {
  return `Bạn là chuyên gia khảo thí Ngữ pháp Tiếng Trung HSK4.
Dữ liệu đầu vào:
- Bài học hiện tại: BÀI SỐ ${lessonNumber}
- Danh sách từ vựng: ${wordsString}
- Tài liệu đính kèm: PDF Bài học và PDF Mục lục HSK4.

Nhiệm vụ: Tạo 5 câu hỏi "Phán đoán đúng sai" về ngữ pháp HSK4.

QUY TRÌNH THỰC HIỆN:
1. TRA CỨU MỤC LỤC & BÀI HỌC:
   - Đọc PDF Mục lục tìm đến Bài số ${lessonNumber} để xác định các cấu trúc ngữ pháp trọng tâm và số thứ tự của chúng (1, 2, 3...).
   - Đọc PDF Bài học (mục Xiaoyu's Classroom) để nắm chính xác quy tắc sử dụng ngữ pháp.
2. TẠO CÂU HỎI:
   - Tạo 5 câu tiếng Trung (tỉ lệ Đúng/Sai ngẫu nhiên, ví dụ: 2 đúng 3 sai hoặc 3 đúng 2 sai).
   - Phân bổ đa dạng các điểm ngữ pháp khác nhau của bài cho 5 câu.
   - Với mỗi câu, điền số thứ tự của điểm ngữ pháp vào trường grammar_index (chỉ điền 1 số nguyên như 1, 2, 3).
   - Nếu câu Sai (is_correct = 0), cung cấp câu đã sửa chuẩn vào corrected_sentence; nếu Đúng thì để chuỗi rỗng.
3. HƯỚNG DẪN GIẢI (explanation_data) theo chuẩn 4 mục HSK4:
   - subtitle:
     + full_hanzi: Câu tiếng Trung cần phán đoán.
     + pinyin: Pinyin của câu.
     + translation: Bản dịch tiếng Việt chuẩn xác (nếu câu sai thì dịch câu đúng sau khi sửa).
   - detailed_explanation:
     + keywords: Danh sách từ vựng trong câu (word, pinyin, pos, meaning).
     + content_comparison: Phân tích chi tiết quy tắc ngữ pháp, giải thích rõ ràng tại sao đúng hoặc tại sao sai (nêu cách sửa).
     + correct_answer_text: Ghi rõ "Đúng" hoặc "Sai".
   - supplementary_vocab: 2 - 4 từ vựng mới liên quan (word, pinyin, meaning).
   - grammar_points: Cấu trúc ngữ pháp trọng điểm của câu (structure_name, usage, 2 ví dụ mới kèm pinyin và dịch nghĩa).

Kết quả trả về JSON đúng Schema 19.`;
}

function populateHSK4_Grammar_TrueFalse(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Phán đoán đúng sai (HSK4) (Grammar)' ---");

  var ssName = SpreadsheetApp.getActiveSpreadsheet().getName();
  var lessonMatch = ssName.match(/HSK\d+.*?\s*-\s*(\d+)/);
  var lessonNumber = lessonMatch ? lessonMatch[1] : "1";

  const prompt = (specificPrompt && specificPrompt.trim() !== "")
    ? specificPrompt
    : getPrompt_HSK4_Grammar_TrueFalse(wordsString, lessonNumber);

  Logger.log("Gọi AI Schema 19 cho HSK4 Grammar True/False...");
  let responseData = callGeminiWithSchema(prompt, 19, pdfBlobs);

  if (!responseData || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI cho HSK4 Grammar True/False.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  const startRow = 2;
  const questions = responseData.questions;

  questions.forEach(function(q, index) {
    var row = startRow + index;

    // Cột A: Mã ĐVKT
    if (maDVKT) {
      sheet.getRange("A" + row).setValue(maDVKT);
    }

    // Cột C: DS (Đúng/Sai)
    sheet.getRange("C" + row).setValue("DS");

    // Cột D: TH
    sheet.getRange("D" + row).setValue("TH");

    // Cột E: Tiêu đề
    sheet.getRange("E" + row).setValue("Phán đoán đúng sai");

    // Cột F: Câu tiếng Trung cần phán đoán
    sheet.getRange("F" + row).setValue(q.statement);

    // Cột H: 1 (Đúng) hoặc 0 (Sai)
    sheet.getRange("H" + row).setValue(q.is_correct);

    // Cột K: Số thứ tự ngữ pháp
    if (q.grammar_index !== undefined) {
      sheet.getRange("K" + row).setValue(q.grammar_index);
    }

    // Cột I: Hướng dẫn giải (Rich Text 4 mục)
    try {
      var expData = q.explanation_data || {};
      var subtitle = expData.subtitle || {};
      var detailedExp = expData.detailed_explanation || {};

      var richTextData = {
        subtitleHeader: "1. Tạm dịch",
        showHanziLabel: true,
        hanziContent: subtitle.full_hanzi || q.statement,
        highlightWord: "",
        pinyinContent: subtitle.pinyin || "",
        showTranslationLabel: true,
        translationContent: subtitle.translation || "",
        keywords: detailedExp.keywords || [],
        contentComparison: detailedExp.content_comparison || "",
        correctAnswerText: detailedExp.correct_answer_text || (q.is_correct === 1 ? "Đúng" : "Sai"),
        supplementaryVocab: expData.supplementary_vocab || [],
        grammarPoints: expData.grammar_points || []
      };

      var richTextValue = buildHsk4RichTextExplanation_(richTextData);
      sheet.getRange("I" + row).setRichTextValue(richTextValue);
    } catch (err) {
      Logger.log("Lỗi render RichText ở hàng " + row + ": " + err.message);
      sheet.getRange("I" + row).setValue(JSON.stringify(q.explanation_data));
    }
  });

  Logger.log("Hoàn thành điền dữ liệu dạng Phán đoán đúng sai HSK4.");
}
