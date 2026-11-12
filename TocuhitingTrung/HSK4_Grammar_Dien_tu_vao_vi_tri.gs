/**
 * File: HSK4_Grammar_Dien_tu_vao_vi_tri.gs
 * Dạng 3 Ngữ pháp HSK4: Điền từ vào vị trí A,B,C,D (Grammar) kèm HDG chuẩn 4 mục
 */

function getPrompt_HSK4_Grammar_FillWordPosition(wordsString, lessonNumber) {
  return `Bạn là chuyên gia khảo thí Ngữ pháp Tiếng Trung HSK4.
Dựa vào câu tiếng Trung và từ cho sẵn, hãy xác định từ có thể điền vào các vị trí A, B, C, D và trình bày kết quả theo đúng các mục dưới đây. Không thêm lời mở đầu, kết luận hoặc mục ngoài yêu cầu.

Dữ liệu đầu vào:
- Bài học hiện tại: BÀI SỐ ${lessonNumber}
- Danh sách từ vựng: ${wordsString}
- Tài liệu đính kèm: PDF Bài học và PDF Mục lục HSK4.

QUY TẮC XỬ LÝ BẮT BUỘC:
1. TRA CỨU MỤC LỤC & BÀI HỌC:
   - Tra cứu PDF Mục lục Bài ${lessonNumber} để xem các cấu trúc ngữ pháp trọng tâm và số thứ tự của chúng (1, 2, 3...).
   - Đọc PDF Bài học (Xiaoyu's Classroom) để nắm chính xác cấu trúc ngữ pháp cần sử dụng.
2. TẠO CÂU HỎI:
   - Tạo 5 câu hỏi "Điền từ vào vị trí A, B, C, D", phân bổ đa dạng các điểm ngữ pháp trong bài.
   - Mỗi câu gồm:
     + target_word: Chọn một từ/cụm từ là trọng tâm của điểm ngữ pháp trong bài.
     + sentence_with_blanks: Câu hỏi chứa 4 khoảng trống đánh dấu A, B, C, D (ví dụ: ______(A), ______(B), ______(C), ______(D)). Các khoảng trống KHÔNG đặt liền kề nhau mà xen kẽ với các từ khác.
     + answer_index: Số thứ tự của vị trí đúng (1 cho A, 2 cho B, 3 cho C, 4 cho D).
     + full_sentence: Câu gốc đã thay thế khoảng trống đúng bằng target_word và loại bỏ 3 khoảng trống còn lại.
     + grammar_index: Số thứ tự điểm ngữ pháp tra cứu từ PDF (chỉ điền 1 số nguyên như 1, 2, 3).
3. HƯỚNG DẪN GIẢI (explanation_data) theo chuẩn 4 mục HSK4:
   - subtitle:
     + full_sentence_hanzi: Câu tiếng Trung hoàn chỉnh (đã điền từ vào vị trí đúng).
     + target_word: Từ vựng được điền vào vị trí đúng (để tô màu nổi bật).
     + translation: Bản dịch tiếng Việt hoàn chỉnh của câu (in nghiêng).
     (TUYỆT ĐỐI KHÔNG CÓ PINYIN ở Mục 1 Tạm dịch này).
   - detailed_explanation:
     + keyword: Thông tin từ cần điền (word, pinyin, pos, meaning).
     + positions_analysis: Phân tích chi tiết 4 vị trí A, B, C, D (analysis_A, analysis_B, analysis_C, analysis_D - giải thích tại sao vị trí này phù hợp hoặc không phù hợp với ngữ pháp).
     + correct_answer: Chỉ ghi chữ cái vị trí đúng (VD: "A" hoặc "B" hoặc "C" hoặc "D").
   - supplementary_vocab: Đúng 4 từ/cụm từ mới liên quan bài học (word, pinyin, meaning).
   - grammar_points: Cấu trúc ngữ pháp trọng điểm của câu:
     + structure_name: BẮT BUỘC ghi rõ tên cấu trúc ngữ pháp (TUYỆT ĐỐI KHÔNG ĐỂ TRỐNG, ví dụ: "另外 + danh từ/phân câu").
     + usage: Cách dùng ngắn gọn trọng tâm.
     + examples: Đúng 2 ví dụ mới (hanzi, pinyin, meaning).
     + note: Lưu ý nếu có (không bắt buộc).

Kết quả trả về JSON đúng Schema 21.`;
}

function populateHSK4_Grammar_FillWordPosition(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Điền từ vào vị trí (HSK4) (Grammar)' ---");

  var ssName = SpreadsheetApp.getActiveSpreadsheet().getName();
  var lessonMatch = ssName.match(/HSK\d+.*?\s*-\s*(\d+)/);
  var lessonNumber = lessonMatch ? lessonMatch[1] : "1";

  const prompt = (specificPrompt && specificPrompt.trim() !== "")
    ? specificPrompt
    : getPrompt_HSK4_Grammar_FillWordPosition(wordsString, lessonNumber);

  Logger.log("Gọi AI Schema 21 cho HSK4 Grammar Fill Word Position...");
  let responseData = null;
  try {
    responseData = callGeminiWithSchema(prompt, 21, pdfBlobs);
  } catch (apiError) {
    Logger.log("Lỗi khi gọi AI cho HSK4 Grammar Fill Word Position: " + apiError.message);
    sheet.getRange(2, 5).setValue("Lỗi gọi AI: " + apiError.message);
    return;
  }

  if (!responseData || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI cho HSK4 Grammar Fill Word Position.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  const startRow = 2;
  const questions = responseData.questions;
  const labelMap = { 1: "A", 2: "B", 3: "C", 4: "D" };

  questions.forEach(function(q, index) {
    var row = startRow + index;

    // Cột A: Mã ĐVKT
    if (maDVKT) {
      sheet.getRange("A" + row).setValue(maDVKT);
    }

    // Cột C: TN
    sheet.getRange("C" + row).setValue("TN");

    // Cột D: TH
    sheet.getRange("D" + row).setValue("TH");

    // Cột E: Tiêu đề dạng bài
    sheet.getRange("E" + row).setValue("Điền từ vào vị trí");

    // Cột F: Từ đích + Câu chứa 4 khoảng trống
    var qContent = (q.target_word || "") + "\n" + (q.sentence_with_blanks || "");
    sheet.getRange("F" + row).setValue(qContent);

    // Cột G: 4 (số lượng phương án)
    sheet.getRange("G" + row).setValue(4);

    // Cột H: Vị trí đáp án đúng (1, 2, 3, hoặc 4)
    sheet.getRange("H" + row).setValue(q.answer_index);

    // Cột K: Số thứ tự ngữ pháp
    if (q.grammar_index !== undefined) {
      sheet.getRange("K" + row).setValue(q.grammar_index);
    }

    // Cột I: Hướng dẫn giải (Rich Text 4 mục)
    try {
      var expData = q.explanation_data || {};
      var subtitle = expData.subtitle || {};
      var detailedExp = expData.detailed_explanation || {};
      var correctLabel = labelMap[q.answer_index] || String(q.answer_index || "");

      var richTextData = {
        subtitleHeader: "1. Tạm dịch",
        showHanziLabel: true,
        hanziContent: subtitle.full_sentence_hanzi || subtitle.full_hanzi || q.full_sentence,
        highlightWord: subtitle.target_word || q.target_word || "", // Tô màu xanh lá cây #399a1e cho từ cần điền
        showTranslationLabel: true,
        translationContent: subtitle.translation || "",
        keyword: detailedExp.keyword || null,
        keywords: detailedExp.keywords || [],
        positionsAnalysis: detailedExp.positions_analysis || null,
        contentComparison: detailedExp.content_comparison || "",
        correctAnswerText: detailedExp.correct_answer || detailedExp.correct_answer_text || correctLabel,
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

  Logger.log("Hoàn thành điền dữ liệu dạng Điền từ vào vị trí HSK4.");
}
