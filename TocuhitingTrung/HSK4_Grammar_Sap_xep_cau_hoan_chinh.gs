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
2. TẠO CÂU HỎI & QUY TẮC ĐỘ DÀI, CẤP ĐỘ, XÁO TRỘN THÀNH PHẦN CÂU:
   - Tạo 5 câu tiếng Trung chuẩn ngữ pháp HSK4, phân bổ đa dạng các điểm ngữ pháp trong bài.
   - QUY TẮC BẮT BUỘC VỀ ĐỘ DÀI VÀ CẤP ĐỘ CÂU (CHỈNH CÂU VỪA SỨC, KHÔNG QUÁ DÀI VÀ KHÓ):
     + Câu phải NGẮN GỌN, DỄ HIỂU, TỰ NHIÊN, VỪA SỨC TRÌNH ĐỘ HSK4: Độ dài toàn câu chỉ từ 10 đến 15 chữ Hán (TUYỆT ĐỐI KHÔNG vượt quá 18 chữ Hán).
     + Ngữ cảnh câu: Gần gũi với đời sống hàng ngày, giao tiếp thường nhật, sinh hoạt, học tập, thói quen, cảm xúc, kinh nghiệm thực tế.
     + TUYỆT ĐỐI TRÁNH: Các câu hành chính học thuật, thông báo tuyển sinh/học bổng phức tạp, câu chứa nhiều mệnh đề lồng nhau hoặc từ ngữ quá cao cấp ngoài phạm vi bài học (ví dụ CẤM những câu phức tạp như "学校提供的奖学金都可以申请...").
   - QUY TẮC BẮT BUỘC VỀ SỐ LƯỢNG VÀ ĐỊNH DẠNG THÀNH PHẦN:
     + Chia câu thành các cụm từ ngữ tự nhiên, hợp lý (như chủ ngữ, trạng ngữ, cụm giới từ, cụm vị ngữ/tân ngữ, liên từ) và đúng 1 thành phần là dấu kết thúc câu "。".
     + QUY TẮC BẮT BUỘC VỀ DẤU CÂU TRONG ĐỀ BÀI (scrambled_elements):
       * CHỈ ĐƯỢC TỒN TẠI DUY NHẤT DẤU CHẤM KẾT THÚC CÂU "。" (ngoài dấu ";" dùng làm ký tự ngăn cách giữa các thành phần).
       * TUYỆT ĐỐI CẤM sinh dấu phẩy ("，" hoặc ","), dấu chấm hỏi ("？" hoặc "?"), dấu chấm than ("！" hoặc "!"), dấu ngoặc kép hoặc BẤT KỲ dấu câu nào khác trong câu đề bài (không được tách dấu phẩy làm 1 thành phần riêng và CŨNG TUYỆT ĐỐI KHÔNG để dấu phẩy dính vào cuối bất kỳ cụm từ nào, ví dụ CẤM "很忙，").
       * Chọn câu trần thuật đơn giản, mạch lạc sao cho tự nhiên mà không cần dùng dấu phẩy giữa câu.
     + TỔNG SỐ THÀNH PHẦN CHỈ TỪ 5 ĐẾN 6 THÀNH PHẦN (gồm 4 - 5 thành phần từ ngữ + 1 thành phần dấu "。"). TUYỆT ĐỐI KHÔNG TẠO QUÁ 6 THÀNH PHẦN (CẤM 7 thành phần).
     + Mỗi thành phần từ ngữ phải là một cụm từ có nghĩa tự nhiên, không chia quá vụn vặt.
     + TUYỆT ĐỐI KHÔNG để dấu chấm phẩy (; hoặc ；) bên trong bất kỳ thành phần nào.
     + Các thành phần ngăn cách nhau bằng duy nhất 1 dấu chấm phẩy (;). Đặt vào trường scrambled_elements.
   - QUY TẮC BẮT BUỘC VỀ XÁO TRỘN VÀ CHUỖI THỨ TỰ (CHỐNG DỄ ĐOÁN, CHỐNG TUẦN TỰ):
     + Trong scrambled_elements: Các thành phần từ ngữ BẮT BUỘC PHẢI ĐƯỢC XÁO TRỘN MẠNH MẼ, ĐẢO LỘN HOÀN TOÀN so với trật tự câu đúng.
     + Dấu kết thúc câu "。" cũng phải nằm ở vị trí ngẫu nhiên trong danh sách xáo trộn (ví dụ ở giữa hoặc đầu, tuyệt đối KHÔNG phải lúc nào cũng nằm ở cuối danh sách).
     + correct_order: Chuỗi các chữ số biểu thị thứ tự ghép câu đúng (ví dụ: "31524", "426153", "25143"). TUYỆT ĐỐI CẤM viết chữ Hán vào trường này.
     + CÁC ĐIỀU TUYỆT ĐỐI CẤM VỀ correct_order:
       * TUYỆT ĐỐI CẤM correct_order là dãy số tuần tự tăng dần: CẤM 12345, 123456.
       * TUYỆT ĐỐI CẤM correct_order là dãy số tuần tự giảm dần: CẤM 54321, 654321.
       * TUYỆT ĐỐI CẤM correct_order chỉ hoán đổi đơn giản 1 hoặc 2 vị trí liền kề (như CẤM 21345, 12354, 13245, 123465...).
       * Cả 5 câu hỏi BẮT BUỘC phải có kiểu xáo trộn khác nhau hoàn toàn, không lặp lại mô thức sắp xếp.
     + Ví dụ mẫu chuẩn ngắn gọn, đúng cấp độ HSK4 (KHÔNG có dấu phẩy):
       * Mẫu 5 thành phần:
         Câu hoàn chỉnh: 他对国际贸易很感兴趣。
         scrambled_elements: 很感兴趣;。;他;对;国际贸易
         correct_order: 34512
       * Mẫu 5 thành phần:
         Câu hoàn chỉnh: 我们应该互相多理解。
         scrambled_elements: 互相;我们;多理解;应该;。
         correct_order: 24135
       * Mẫu 6 thành phần:
         Câu hoàn chỉnh: 即使很忙他也要坚持锻炼身体。
         scrambled_elements: 也要;即使很忙;。;锻炼身体;他;坚持
         correct_order: 251643
   - Điền số thứ tự của điểm ngữ pháp vào trường grammar_index (chỉ điền 1 số nguyên như 1, 2, 3).
3. HƯỚNG DẪN GIẢI (explanation_data) theo chuẩn 4 mục HSK4:
   - LƯU Ý ĐẶC BIỆT:
     + TUYỆT ĐỐI KHÔNG dùng ký tự markdown như * hoặc ** hoặc _ trong bất kỳ chuỗi văn bản nào (đặc biệt là translation và meaning) vì hệ thống đã tự động định dạng font chữ.
     + QUY TẮC DẤU KẾT THÚC CÂU:
       * Câu chữ Hán hoàn chỉnh (full_sentence, full_sentence_hanzi, correct_answer) và câu chữ Hán trong grammar_points.examples (hanzi) BẮT BUỘC phải có đầy đủ dấu kết thúc câu tiếng Trung chuẩn ("。", "？" hoặc "！"). TUYỆT ĐỐI KHÔNG bỏ thiếu dấu chấm câu.
       * Pinyin của câu ví dụ trong grammar_points.examples (pinyin) BẮT BUỘC phải có dấu kết thúc câu tương ứng (".", "?" hoặc "!", ví dụ: "Děng dàjiā dào qí le wǒmen jiù kāishǐ.").
       * Câu dịch tiếng Việt (translation, examples.meaning) BẮT BUỘC phải có đầy đủ dấu kết thúc câu tiếng Việt (".", "?" hoặc "!").
       * RIÊNG trường meaning của Từ khóa (keywords) và Từ vựng bổ sung (supplementary_vocab): TUYỆT ĐỐI KHÔNG thêm dấu chấm (".", "。") ở cuối (ví dụ: "đợi đến khi, đến lúc", "nhà ăn, nhà hàng").
   - subtitle:
     + full_sentence_hanzi: Câu tiếng Trung hoàn chỉnh sau khi sắp xếp đúng.
     + translation: Bản dịch tiếng Việt của câu hoàn chỉnh (không dùng dấu *).
     (TUYỆT ĐỐI KHÔNG CÓ PINYIN ở Mục 1 Tạm dịch này).
   - detailed_explanation:
     + keywords: Mảng các từ vựng/ngữ pháp quan trọng trong câu (word, pinyin, meaning — meaning KHÔNG có dấu chấm cuối).
     + content_comparison: Phân tích chi tiết quy tắc ngữ pháp và trật tự các thành phần câu (vế điều kiện, vế kết quả, chủ ngữ, trạng ngữ, động từ, tân ngữ...).
       QUY TẮC BẮT BUỘC: Khi dẫn chứng các từ/cụm từ tiếng Hán thì đặt trong ngoặc kép "", và ngay sau đó phần dịch nghĩa tiếng Việt tương ứng BẮT BUỘC phải đặt trong dấu ngoặc đơn (...) để hệ thống tự động in nghiêng.
       Ví dụ: liên từ "要是" (nếu) kết hợp với chủ ngữ "你" (bạn), tiếp theo là cụm giới từ "根据自己的表现" (dựa vào biểu hiện của bản thân)...
     + correct_answer: Câu tiếng Trung hoàn chỉnh sau khi sắp xếp đúng.
   - supplementary_vocab: 2 - 4 từ vựng mới liên quan (word, pinyin, meaning — meaning KHÔNG có dấu chấm cuối).
   - grammar_points: Cấu trúc ngữ pháp trọng điểm được sử dụng:
     + structure_name: BẮT BUỘC ghi rõ tên cấu trúc ngữ pháp (TUYỆT ĐỐI KHÔNG ĐỂ TRỐNG).
     + usage: Cách dùng ngắn gọn trọng tâm bằng tiếng Việt (TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường usage này vì ví dụ đã đặt riêng trong mảng examples).
     + examples: Đúng 2 ví dụ mới (hanzi BẮT BUỘC có dấu 。/？/！ ở cuối, pinyin BẮT BUỘC có dấu ./?/! ở cuối, meaning BẮT BUỘC có dấu ./?/! ở cuối).
     + note: Lưu ý nếu có (không bắt buộc).

Kết quả trả về JSON đúng Schema 20.`;
}

function populateHSK4_Grammar_ArrangeSentences(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Sắp xếp thành câu hoàn chỉnh (HSK4) (Grammar)' ---");

  var ssName = SpreadsheetApp.getActiveSpreadsheet().getName();
  var lessonMatch = ssName.match(/HSK\d+.*?\s*-\s*(\d+)/);
  var lessonNumber = lessonMatch ? lessonMatch[1] : "1";

  const useSpecific = specificPrompt && specificPrompt.indexOf("Schema 20") !== -1;
  const prompt = useSpecific
    ? specificPrompt
    : getPrompt_HSK4_Grammar_ArrangeSentences(wordsString, lessonNumber);

  Logger.log("Gọi AI Schema 20 cho HSK4 Grammar Arrange Sentences...");
  let responseData = null;
  try {
    responseData = callGeminiWithSchema(prompt, 20, pdfBlobs);
  } catch (apiError) {
    Logger.log("Lỗi khi gọi AI cho HSK4 Grammar Arrange Sentences: " + apiError.message);
    sheet.getRange(2, 5).setValue("Lỗi gọi AI: " + apiError.message);
    return;
  }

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

    // Cột D: VD (Vận dụng)
    sheet.getRange("D" + row).setValue("VD");

    // Cột E: Tiêu đề dạng bài
    sheet.getRange("E" + row).setValue("Sắp xếp từ thành câu hoàn chỉnh");

    // Cột F & H: Làm sạch dấu chấm phẩy, loại bỏ dấu phẩy/dấu câu thừa ngoài "。" và tự động cập nhật lại chỉ số thứ tự nếu có phần tử chỉ chứa dấu câu bị loại bỏ
    var rawParts = (q.scrambled_elements || "")
      .replace(/；;/g, ";")
      .replace(/；/g, ";")
      .split(";");
    var keptParts = [];
    var indexMap = {};
    var oldIdx = 0;
    rawParts.forEach(function(part) {
      var trimmed = part.trim();
      if (trimmed === "") return;
      oldIdx++;
      var cleaned = trimmed.replace(/[，,？?！!]/g, "").trim();
      if (cleaned !== "") {
        keptParts.push(cleaned);
        indexMap[String(oldIdx)] = String(keptParts.length);
      }
    });
    var cleanScrambled = keptParts.join(";");
    var cleanOrder = String(q.correct_order || "").trim().split("").map(function(ch) {
      return indexMap[ch] || "";
    }).join("");
    if (cleanOrder.length !== keptParts.length) {
      cleanOrder = String(q.correct_order || "").trim();
    }
    sheet.getRange("F" + row).setValue(cleanScrambled);

    // Cột H: Chuỗi số thứ tự đúng (VD: 315246)
    sheet.getRange("H" + row).setValue(cleanOrder);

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
        hanziContent: ensureChineseEndPunctuation_(subtitle.full_sentence_hanzi || subtitle.full_hanzi || q.full_sentence),
        highlightWord: "",
        showTranslationLabel: true,
        translationContent: subtitle.translation || "",
        keywords: detailedExp.keywords || [],
        contentComparison: detailedExp.content_comparison || "",
        italicizeParenthesesInComparison: true, // In nghiêng phần dịch nghĩa trong ngoặc (...)
        correctAnswerText: ensureChineseEndPunctuation_(detailedExp.correct_answer || detailedExp.correct_answer_text || q.full_sentence),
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

  Logger.log("Hoàn thành điền dữ liệu dạng Sắp xếp thành câu hoàn chỉnh HSK4.");
}
