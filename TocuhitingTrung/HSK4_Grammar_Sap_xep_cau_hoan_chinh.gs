/**
 * File: HSK4_Grammar_Sap_xep_cau_hoan_chinh.gs
 * Dạng 2 Ngữ pháp HSK4: Sắp xếp thành câu hoàn chỉnh (Grammar) kèm HDG chuẩn 4 mục
 */

function getPrompt_HSK4_Grammar_ArrangeSentences(wordsString, lessonNumber) {
  return `Bạn là chuyên gia soạn đề thi Ngữ pháp Tiếng Trung HSK4.
Dữ liệu đầu vào:
- Bài học hiện tại: BÀI SỐ ${lessonNumber}
- Danh sách từ vựng: ${wordsString}
- Tài liệu đính kèm: PDF Bài học và PDF Mục lục HSK4.

Nhiệm vụ: Tạo 5 câu hỏi "Sắp xếp từ thành câu hoàn chỉnh" về ngữ pháp HSK4.

QUY TRÌNH THỰC HIỆN:
1. TRA CỨU MỤC LỤC & BÀI HỌC:
   - Tra cứu PDF Mục lục Bài ${lessonNumber} để xem các cấu trúc ngữ pháp trọng tâm và số thứ tự của chúng (1, 2, 3...).
   - Đọc PDF Bài học (Xiaoyu's Classroom) để nắm chính xác cấu trúc ngữ pháp cần sử dụng.
2. TẠO CÂU HỎI:
   - Tạo 5 câu tiếng Trung chuẩn ngữ pháp HSK4, phân bổ đa dạng các điểm ngữ pháp trong bài.
   - Xáo trộn các thành phần trong câu (từ 5 đến 8 thành phần), cách nhau bằng dấu chấm phẩy (;). Đặt vào trường scrambled_elements.
     LƯU Ý: Luôn có 1 thành phần duy nhất là dấu kết thúc câu (。 hoặc ? hoặc !).
   - Chỉ ra số thứ tự ghép câu đúng dưới dạng chuỗi số viết liền (VD: 315246 hoặc 42135). Đặt vào correct_order. CẤM viết chữ Hán vào trường này.
   - Điền số thứ tự của điểm ngữ pháp vào trường grammar_index (chỉ điền 1 số nguyên như 1, 2, 3).
3. HƯỚNG DẪN GIẢI (explanation_data) theo chuẩn 4 mục HSK4:
   - subtitle:
     + full_hanzi: Câu tiếng Trung hoàn chỉnh sau khi sắp xếp đúng.
     + pinyin: Pinyin của câu hoàn chỉnh.
     + translation: Bản dịch tiếng Việt của câu hoàn chỉnh.
   - detailed_explanation:
     + keywords: Danh sách từ vựng trong câu (word, pinyin, pos, meaning).
     + content_comparison: Phân tích chi tiết quy tắc ngữ pháp, vai trò của từng thành phần (chủ ngữ, vị ngữ, liên từ, trạng ngữ, trợ từ...) để giải thích logic sắp xếp câu.
     + correct_answer_text: Câu tiếng Trung hoàn chỉnh sau khi sắp xếp.
   - supplementary_vocab: 2 - 4 từ vựng mới liên quan (word, pinyin, meaning).
   - grammar_points: Cấu trúc ngữ pháp trọng điểm được sử dụng (structure_name, usage, 2 ví dụ mới).

Kết quả trả về JSON đúng Schema 20.`;
}

function populateHSK4_Grammar_ArrangeSentences(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Sắp xếp thành câu hoàn chỉnh (HSK4) (Grammar)' ---");

  var ssName = SpreadsheetApp.getActiveSpreadsheet().getName();
  var lessonMatch = ssName.match(/HSK\d+.*?\s*-\s*(\d+)/);
  var lessonNumber = lessonMatch ? lessonMatch[1] : "1";

  const prompt = (specificPrompt && specificPrompt.trim() !== "")
    ? specificPrompt
    : getPrompt_HSK4_Grammar_ArrangeSentences(wordsString, lessonNumber);

  Logger.log("Gọi AI Schema 20 cho HSK4 Grammar Arrange Sentences...");
  let responseData = callGeminiWithSchema(prompt, 20, pdfBlobs);

  if (!responseData || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI cho HSK4 Grammar Arrange Sentences.");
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

    // Cột C: SX
    sheet.getRange("C" + row).setValue("SX");

    // Cột D: TH
    sheet.getRange("D" + row).setValue("TH");

    // Cột E: Tiêu đề dạng bài
    sheet.getRange("E" + row).setValue("Sắp xếp từ thành câu hoàn chỉnh");

    // Cột F: Các thành phần từ bị xáo trộn ngăn cách bởi dấu chấm phẩy
    sheet.getRange("F" + row).setValue(q.scrambled_elements);

    // Cột H: Chuỗi số thứ tự đúng (VD: 315246)
    sheet.getRange("H" + row).setValue(q.correct_order);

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
        hanziContent: subtitle.full_hanzi || q.full_sentence,
        highlightWord: "",
        pinyinContent: subtitle.pinyin || "",
        showTranslationLabel: true,
        translationContent: subtitle.translation || "",
        keywords: detailedExp.keywords || [],
        contentComparison: detailedExp.content_comparison || "",
        correctAnswerText: detailedExp.correct_answer_text || q.full_sentence,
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

  Logger.log("Hoàn thành điền dữ liệu dạng Sắp xếp thành câu hoàn chỉnh HSK4.");
}
