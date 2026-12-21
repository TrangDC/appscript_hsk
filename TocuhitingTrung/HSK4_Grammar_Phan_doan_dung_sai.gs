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
2. TẠO CÂU HỎI VÀ PHÂN BỔ ĐÚNG/SAI (is_correct):
   - Tạo 5 câu tiếng Trung chuẩn ngữ pháp HSK4, phân bổ đa dạng các điểm ngữ pháp khác nhau của bài.
   - QUY TẮC DẤU KẾT THÚC CÂU: Mỗi câu đề bài (statement) và câu đã sửa (corrected_sentence) BẮT BUỘC phải có đầy đủ dấu kết thúc câu tiếng Trung chuẩn ("。", "？" hoặc "！"). TUYỆT ĐỐI KHÔNG bỏ thiếu dấu kết thúc câu.
   - Mỗi câu điền is_correct: 1 (Đúng) hoặc 0 (Sai).
   - QUY TẮC BẮT BUỘC VỀ PHÂN BỔ ĐÁP ÁN ĐÚNG/SAI (CHỐNG TRÙNG LẶP & TUẦN TỰ):
     + Tỉ lệ Đúng/Sai giữa 5 câu BẮT BUỘC PHẢI CÂN BẰNG: đúng 3 câu Đúng và 2 câu Sai (3 Đúng - 2 Sai) HOẶC 2 câu Đúng và 3 câu Sai (2 Đúng - 3 Sai).
     + TUYỆT ĐỐI CẤM tất cả 5 câu đều là Đúng (100% Đúng: [1, 1, 1, 1, 1]) hoặc tất cả 5 câu đều là Sai (100% Sai: [0, 0, 0, 0, 0]).
     + TUYỆT ĐỐI CẤM để quá 2 câu có cùng trạng thái đứng liền kề nhau (ví dụ: TUYỆT ĐỐI CẤM [1, 1, 1, 0, 0] hoặc [0, 0, 0, 1, 1]).
     + Phải phân bổ và xáo trộn xen kẽ tự nhiên, ví dụ hợp lệ:
       * [1, 0, 1, 1, 0]
       * [0, 1, 0, 1, 1]
       * [1, 1, 0, 1, 0]
       * [0, 1, 1, 0, 1]
   - Với mỗi câu, điền số thứ tự của điểm ngữ pháp vào trường grammar_index (chỉ điền 1 số nguyên như 1, 2, 3).
   - Nếu câu Sai (is_correct = 0), cung cấp câu đã sửa chuẩn vào corrected_sentence; nếu Đúng thì để chuỗi rỗng.
3. HƯỚNG DẪN GIẢI (explanation_data) theo chuẩn 4 mục HSK4:
   - LƯU Ý ĐẶC BIỆT:
     + TUYỆT ĐỐI KHÔNG dùng ký tự markdown như * hoặc ** hoặc _ trong bất kỳ chuỗi văn bản nào (đặc biệt là translation và meaning) vì hệ thống đã tự động định dạng font chữ.
     + TUYỆT ĐỐI KHÔNG dùng dấu câu tiếng Trung (như dấu chấm "。", dấu phẩy "，", dấu chấm phẩy "；") trong các câu/đoạn giải thích và dịch nghĩa tiếng Việt. Mọi câu tiếng Việt BẮT BUỘC dùng dấu câu tiếng Việt chuẩn (".", ",", ";").
     + QUY TẮC DẤU KẾT THÚC CÂU:
       * Đề bài (statement), câu sửa (corrected_sentence), statement_hanzi và câu chữ Hán trong grammar_points.examples (hanzi) BẮT BUỘC phải có đầy đủ dấu kết thúc câu tiếng Trung chuẩn ("。", "？" hoặc "！"). TUYỆT ĐỐI KHÔNG bỏ thiếu dấu chấm câu.
       * Pinyin của câu ví dụ trong grammar_points.examples (pinyin) BẮT BUỘC phải có dấu kết thúc câu tương ứng (".", "?" hoặc "!", ví dụ: "Děng dàjiā dào qí le wǒmen jiù kāishǐ.").
       * Câu dịch tiếng Việt (translation, examples.meaning) BẮT BUỘC phải có đầy đủ dấu kết thúc câu tiếng Việt (".", "?" hoặc "!").
       * RIÊNG trường meaning của Từ khóa (keywords) và Từ vựng bổ sung (supplementary_vocab): TUYỆT ĐỐI KHÔNG thêm dấu chấm (".", "。") ở cuối (ví dụ: "đợi đến khi, đến lúc", "nhà ăn, nhà hàng").
   - subtitle:
     + statement_hanzi: Câu tiếng Trung cần phán đoán.
     + translation: Bản dịch tiếng Việt của câu (không dùng dấu *, không dùng dấu "。").
     (TUYỆT ĐỐI KHÔNG CÓ PINYIN ở Mục 1 Tạm dịch này).
   - detailed_explanation:
     + keywords: Mảng các từ vựng/ngữ pháp quan trọng trong câu (word, pinyin, meaning — meaning KHÔNG có dấu chấm cuối).
     + content_comparison: Phân tích chi tiết quy tắc ngữ pháp, giải thích rõ ràng tại sao đúng hoặc tại sao sai (nêu cách sửa cụ thể nếu sai).
     + correct_answer: Ghi rõ "Đúng." hoặc "Sai.".
   - supplementary_vocab: 2 - 4 từ vựng mới liên quan (word, pinyin, meaning — meaning KHÔNG có dấu chấm cuối).
   - grammar_points: Cấu trúc ngữ pháp trọng điểm của câu:
     + structure_name: BẮT BUỘC ghi rõ tên cấu trúc ngữ pháp (TUYỆT ĐỐI KHÔNG ĐỂ TRỐNG).
     + usage: Cách dùng ngắn gọn trọng tâm bằng tiếng Việt (TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ vào trường usage này vì ví dụ phải đặt riêng trong mảng examples; KHÔNG dùng dấu "。" ở cuối câu tiếng Việt).
     + examples: Đúng 2 ví dụ mới (hanzi BẮT BUỘC có dấu 。/？/！ ở cuối, pinyin BẮT BUỘC có dấu ./?/! ở cuối, meaning BẮT BUỘC có dấu ./?/! ở cuối).
     + note: Lưu ý nếu có (không bắt buộc).

Kết quả trả về JSON đúng Schema 19.`;
}

function populateHSK4_Grammar_TrueFalse(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Phán đoán đúng sai (HSK4) (Grammar)' ---");

  var ssName = SpreadsheetApp.getActiveSpreadsheet().getName();
  var lessonMatch = ssName.match(/HSK\d+.*?\s*-\s*(\d+)/);
  var lessonNumber = lessonMatch ? lessonMatch[1] : "1";

  const useSpecific = specificPrompt && specificPrompt.indexOf("Schema 19") !== -1;
  const prompt = useSpecific ? specificPrompt : getPrompt_HSK4_Grammar_TrueFalse(wordsString, lessonNumber);

  Logger.log("Gọi AI Schema 19 cho HSK4 Grammar True/False...");
  let responseData = null;
  try {
    responseData = callGeminiWithSchema(prompt, 19, pdfBlobs);
  } catch (apiError) {
    Logger.log("Lỗi khi gọi AI cho HSK4 Grammar True/False: " + apiError.message);
    sheet.getRange(2, 5).setValue("Lỗi gọi AI: " + apiError.message);
    return;
  }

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

    // Cột D: VD (Vận dụng)
    sheet.getRange("D" + row).setValue("VD");

    // Cột E: Tiêu đề
    sheet.getRange("E" + row).setValue("Phán đoán đúng sai");

    // Cột F: Câu tiếng Trung cần phán đoán (bảo đảm đủ dấu kết thúc câu)
    var cleanStatement = ensureChineseEndPunctuation_(q.statement);
    sheet.getRange("F" + row).setValue(cleanStatement);

    // Cột H: Format chuẩn "đúng sai: 0/1"
    sheet.getRange("H" + row).setValue("đúng sai: " + q.is_correct);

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
        hanziContent: ensureChineseEndPunctuation_(subtitle.statement_hanzi || subtitle.full_hanzi || cleanStatement),
        highlightWord: "",
        pinyinContent: subtitle.pinyin || "",
        showTranslationLabel: true,
        translationContent: subtitle.translation || "",
        keywords: detailedExp.keywords || [],
        contentComparison: detailedExp.content_comparison || "",
        correctAnswerText: detailedExp.correct_answer || detailedExp.correct_answer_text || (q.is_correct === 1 ? "Đúng" : "Sai"),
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

  // Định dạng căn dọc đầu ô (top) và tự động xuống dòng (wrap) cho toàn bộ dữ liệu
  var numCols = Math.max(sheet.getLastColumn(), 11);
  sheet.getRange(startRow, 1, questions.length, numCols)
    .setVerticalAlignment("top")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  Logger.log("Hoàn thành điền dữ liệu dạng Phán đoán đúng sai HSK4.");
}
