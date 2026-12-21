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
     + target_word: Chọn một từ/cụm từ là trọng tâm của điểm ngữ pháp trong bài (ví dụ: 任何).
     + sentence_with_blanks: Câu hỏi chứa ĐẦY ĐỦ CẢ 4 KHOẢNG TRỐNG theo thứ tự: "______(A)", "______(B)", "______(C)", "______(D)".
       QUY TẮC CỰC KỲ QUAN TRỌNG VỀ ĐỘ DÀI, CẤP ĐỘ VÀ VỊ TRÍ KHOẢNG TRỐNG (BẮT BUỘC TUÂN THỦ):
       - ĐỘ DÀI VÀ CẤP ĐỘ CÂU (CHỈNH CÂU VỪA SỨC, KHÔNG DÀI VÀ KHÓ):
         + Câu phải NGẮN GỌN, DỄ HIỂU, TỰ NHIÊN, VỪA SỨC TRÌNH ĐỘ HSK4: Câu chỉ gồm 2 đến 3 vế câu ngắn (tổng độ dài toàn câu chỉ từ 18 đến 28 chữ Hán, TUYỆT ĐỐI KHÔNG viết câu dài lê thê trên 35 chữ Hán).
         + Ngữ cảnh câu: Gần gũi với đời sống hàng ngày, giao tiếp thường nhật, sinh hoạt, học tập, công việc cơ bản.
         + TUYỆT ĐỐI TRÁNH: Các câu hành chính học thuật, thông báo tuyển sinh, các câu văn dài dòng phức tạp với 4 - 5 vế câu lồng ghép (như câu: "学校已经公布申请要求，国际学生先准备好证件，工作人员会核对申请材料...").
       - CÁCH ĐẶT 4 KHOẢNG TRỐNG "______(A)", "______(B)", "______(C)", "______(D)":
         + BẮT BUỘC PHẢI CHỨA ĐẦY ĐỦ CẢ 4 KHOẢNG TRỐNG theo thứ tự chữ cái: "______(A)", "______(B)", "______(C)", "______(D)" (gồm đúng 6 dấu gạch dưới liên tiếp "______" và chữ cái in hoa trong ngoặc tròn).
         + 1 khoảng trống là vị trí ĐÚNG để điền target_word.
         + 3 khoảng trống CÒN LẠI là các vị trí GÂY NHIỄU hợp lý, được chèn khéo léo vào các vị trí ngữ pháp tự nhiên trong câu (ví dụ: ở đầu câu, trước/sau chủ ngữ, trước động từ/tính từ, trước liên từ, hoặc đầu vế câu thứ hai).
         + TUYỆT ĐỐI KHÔNG ĐƯỢC CHỈ TẠO MỖI "______(A)" MÀ QUÊN B, C, D!
         + TUYỆT ĐỐI CẤM chỉ viết mỗi chữ cái A, B, C, D đơn lẻ mà thiếu phần blank "______".
         + TUYỆT ĐỐI KHÔNG đưa target_word vào bên trong câu hỏi sentence_with_blanks (vì target_word sẽ hiển thị ở tiêu đề "Điền từ {target_word} vào vị trí A,B,C,D.", nếu chèn vào câu hỏi sẽ làm lộ đáp án).
         + Câu hỏi PHẢI nằm trên 1 dòng duy nhất, TUYỆT ĐỐI KHÔNG chứa ký tự xuống dòng.
         + QUY TẮC DẤU KẾT THÚC CÂU: Cả sentence_with_blanks và full_sentence BẮT BUỘC phải kết thúc bằng dấu câu tiếng Trung chuẩn ("。", "？" hoặc "！"). TUYỆT ĐỐI KHÔNG bỏ thiếu dấu kết thúc câu.
       Ví dụ đúng chuẩn HSK4 (ngắn gọn, tự nhiên, vừa sức):
       * Ví dụ 1 (target_word: "尤其"):
         "我喜欢______(A)各种运动，______(B)踢足球，______(C)每周六______(D)都去踢球。"
       * Ví dụ 2 (target_word: "并且"):
         "他不仅______(A)工作认真，______(B)经验丰富，______(C)经常热心______(D)帮助新同事。"
       * Ví dụ 3 (target_word: "根据"):
         "______(A)大家的要求，______(B)经理______(C)重新调整了______(D)开会时间。"
       * Ví dụ 4 (target_word: "其实"):
         "这道题______(A)看起来很难，______(B)只要认真思考，______(C)一点儿也______(D)不复杂。"
     + answer_index: Số thứ tự của vị trí đúng (1 cho A, 2 cho B, 3 cho C, 4 cho D).
       QUY TẮC BẮT BUỘC VỀ PHÂN BỔ ĐÁP ÁN ĐÚNG (CHỐNG TRÙNG LẶP & TUẦN TỰ):
       - 5 câu hỏi BẮT BUỘC PHẢI PHÂN BỔ ĐA DẠNG VÀ ĐỀU KHẮP CẢ 4 VỊ TRÍ A, B, C, D:
         + Trong 5 câu hỏi, PHẢI XUẤT HIỆN ĐỦ CẢ 4 CHỮ CÁI A, B, C, D (ví dụ: 1 chữ cái xuất hiện 2 lần, 3 chữ cái còn lại mỗi chữ cái xuất hiện đúng 1 lần).
         + Phân bổ phải xáo trộn ngẫu nhiên, ví dụ hợp lệ:
           * [3, 1, 4, 2, 3] (tương ứng C, A, D, B, C)
           * [2, 4, 1, 3, 4] (tương ứng B, D, A, C, D)
           * [4, 2, 3, 1, 2] (tương ứng D, B, C, A, B)
           * [1, 3, 2, 4, 1] (tương ứng A, C, B, D, A)
       - CÁC ĐIỀU TUYỆT ĐỐI CẤM:
         + TUYỆT ĐỐI CẤM tất cả 5 câu cùng chọn 1 vị trí (ví dụ CẤM toàn bộ 5 câu đều là A (1), hoặc đều là B (2)...).
         + TUYỆT ĐỐI CẤM một vị trí xuất hiện quá 2 lần trong 5 câu.
         + TUYỆT ĐỐI CẤM 2 câu liên tiếp có cùng một đáp án (ví dụ không được để câu 1 là A và câu 2 cũng là A).
         + TUYỆT ĐỐI CẤM sinh đáp án theo thứ tự tuần tự tăng dần: CẤM [1, 2, 3, 4, 1] (A, B, C, D, A) hoặc giảm dần: CẤM [4, 3, 2, 1, 4] (D, C, B, A, D).
     + full_sentence: Câu gốc đã thay thế khoảng trống đúng bằng target_word và loại bỏ 3 khoảng trống còn lại.
     + grammar_index: Số thứ tự điểm ngữ pháp tra cứu từ PDF (chỉ điền 1 số nguyên như 1, 2, 3).
3. HƯỚNG DẪN GIẢI (explanation_data) theo chuẩn 4 mục HSK4:
   - LƯU Ý ĐẶC BIỆT:
     + NGÔN NGỮ GIẢI THÍCH: Toàn bộ phần phân tích, giải thích, đối chiếu nội dung, cách dùng ngữ pháp BẮT BUỘC PHẢI VIẾT BẰNG TIẾNG VIỆT (chỉ trích dẫn chữ Hán cho từ/cụm từ minh họa trong câu). TUYỆT ĐỐI CẤM giải thích bằng tiếng Trung.
     + TUYỆT ĐỐI KHÔNG dùng ký tự markdown như * hoặc ** hoặc _ trong bất kỳ chuỗi văn bản nào (đặc biệt là translation và meaning) vì hệ thống đã tự động định dạng font chữ.
     + QUY TẮC DẤU KẾT THÚC CÂU:
       * Câu đề bài (sentence_with_blanks), full_sentence, full_sentence_hanzi và câu chữ Hán trong grammar_points.examples (hanzi) BẮT BUỘC phải có đầy đủ dấu kết thúc câu tiếng Trung chuẩn ("。", "？" hoặc "！"). TUYỆT ĐỐI KHÔNG bỏ thiếu dấu chấm câu.
       * Pinyin của câu ví dụ trong grammar_points.examples (pinyin) BẮT BUỘC phải có dấu kết thúc câu tương ứng (".", "?" hoặc "!", ví dụ: "Děng dàjiā dào qí le wǒmen jiù kāishǐ.").
       * Câu dịch tiếng Việt (translation, examples.meaning) BẮT BUỘC phải có đầy đủ dấu kết thúc câu tiếng Việt (".", "?" hoặc "!").
       * RIÊNG trường meaning của Từ khóa (keyword) và Từ vựng bổ sung (supplementary_vocab): TUYỆT ĐỐI KHÔNG thêm dấu chấm (".", "。") ở cuối (ví dụ: "đợi đến khi, đến lúc", "nhà ăn, nhà hàng").
   - subtitle:
     + full_sentence_hanzi: Câu tiếng Trung hoàn chỉnh (đã điền từ vào vị trí đúng).
     + target_word: Từ vựng được điền vào vị trí đúng (để tô màu nổi bật).
     + translation: Bản dịch tiếng Việt hoàn chỉnh của câu (không dùng dấu *).
     (TUYỆT ĐỐI KHÔNG CÓ PINYIN ở Mục 1 Tạm dịch này).
   - detailed_explanation:
     + keyword: Thông tin từ cần điền (word, pinyin, pos, meaning — pos và meaning viết bằng TIẾNG VIỆT, meaning KHÔNG có dấu chấm cuối).
     + positions_analysis: Phân tích chi tiết 4 vị trí A, B, C, D (analysis_A, analysis_B, analysis_C, analysis_D).
       QUY TẮC BẮT BUỘC CHO positions_analysis:
       * BẮT BUỘC VIẾT BẰNG TIẾNG VIỆT 100% (chỉ giữ chữ Hán khi trích dẫn từ/cụm từ trong câu). TUYỆT ĐỐI CẤM viết bằng tiếng Trung (CẤM các câu như "合适。...", "不合适。该位置在...").
       * Không ghi lặp lại "Vị trí A:" ở đầu chuỗi (hệ thống tự ghép). Mở đầu trực tiếp bằng "Phù hợp." hoặc "Không phù hợp." / "Không phù hợp với cấu trúc dự kiến." rồi giải thích rõ lý do ngữ pháp bằng tiếng Việt.
       * Ví dụ mẫu chuẩn:
         - analysis_A: "Phù hợp. 不仅 đứng trước cụm 学习努力, nhấn mạnh rằng anh ấy không chỉ học tập chăm chỉ mà còn có những ưu điểm khác."
         - analysis_B: "Không phù hợp với cấu trúc dự kiến. Nếu điền vào đây sẽ thành 不仅而且工作也很认真, khiến hai từ nối đặt sát nhau và không đúng cách kết hợp thông thường."
         - analysis_C: "Không phù hợp với cấu trúc dự kiến của câu. Điền vào đây sẽ thành 而且工作也很认真，不仅总是第一个完成任务. Cách diễn đạt này không tạo được quan hệ tương ứng rõ ràng theo cấu trúc 不仅……而且…… như vị trí A."
         - analysis_D: "Không phù hợp. 不仅 đứng sau 任务 ở cuối câu sẽ không liên kết tự nhiên với nội dung phía trước và không hoàn thành cấu trúc cần dùng."
     + correct_answer: Chỉ ghi chữ cái vị trí đúng (VD: "A" hoặc "B" hoặc "C" hoặc "D").
   - supplementary_vocab: Đúng 4 từ/cụm từ mới liên quan bài học (word, pinyin, meaning — meaning KHÔNG có dấu chấm cuối).
   - grammar_points: Cấu trúc ngữ pháp trọng điểm của câu:
     + structure_name: BẮT BUỘC ghi rõ tên cấu trúc ngữ pháp (TUYỆT ĐỐI KHÔNG ĐỂ TRỐNG, ví dụ: "另外 + danh từ/phân câu").
     + usage: Cách dùng ngắn gọn trọng tâm bằng tiếng Việt (TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường usage này vì ví dụ đã đặt riêng trong mảng examples).
     + examples: Đúng 2 ví dụ mới (hanzi BẮT BUỘC có dấu 。/？/！ ở cuối, pinyin BẮT BUỘC có dấu ./?/! ở cuối, meaning BẮT BUỘC có dấu ./?/! ở cuối).
     + note: Lưu ý nếu có (không bắt buộc).

Kết quả trả về JSON đúng Schema 21.`;
}

function populateHSK4_Grammar_FillWordPosition(sheet, wordsString, specificPrompt, pdfBlobs, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Điền từ vào vị trí (HSK4) (Grammar)' ---");

  var ssName = SpreadsheetApp.getActiveSpreadsheet().getName();
  var lessonMatch = ssName.match(/HSK\d+.*?\s*-\s*(\d+)/);
  var lessonNumber = lessonMatch ? lessonMatch[1] : "1";

  const useSpecific = specificPrompt && specificPrompt.indexOf("Schema 21") !== -1;
  const prompt = useSpecific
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

    // Cột E: Đề bài theo cấu trúc "Điền từ {từ cần điền} vào vị trí A,B,C,D."
    var cleanTarget = (q.target_word || "").trim();
    var colEText = cleanTarget ? ("Điền từ " + cleanTarget + " vào vị trí A,B,C,D.") : "Điền từ vào vị trí A,B,C,D.";
    sheet.getRange("E" + row).setValue(colEText);

    // Cột F: Câu chứa 4 khoảng trống (TUYỆT ĐỐI không chèn từ cần điền vào Cột F)
    var rawSentence = (q.sentence_with_blanks || "").replace(/[\r\n]+/g, " ").trim();
    // Tự động khôi phục / chuẩn hóa dạng blank: đảm bảo LUÔN LUÔN CÓ ĐỦ CẢ 4 VỊ TRÍ ______(A), ______(B), ______(C), ______(D)
    var cleanSentence = ensureAllFourBlanks_(rawSentence);
    // Nếu AI vô tình gắn target_word vào đầu câu hỏi, gỡ bỏ để tránh lộ đáp án
    if (cleanTarget && cleanSentence.indexOf(cleanTarget) === 0) {
      cleanSentence = cleanSentence.substring(cleanTarget.length).trim();
    }
    cleanSentence = ensureChineseEndPunctuation_(cleanSentence);
    sheet.getRange("F" + row).setValue(cleanSentence);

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
        hanziContent: ensureChineseEndPunctuation_(subtitle.full_sentence_hanzi || subtitle.full_hanzi || q.full_sentence),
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

  // Định dạng căn dọc đầu ô (top) và tự động xuống dòng (wrap) cho toàn bộ dữ liệu
  var numCols = Math.max(sheet.getLastColumn(), 11);
  sheet.getRange(startRow, 1, questions.length, numCols)
    .setVerticalAlignment("top")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  Logger.log("Hoàn thành điền dữ liệu dạng Điền từ vào vị trí HSK4.");
}

/**
 * Đảm bảo câu hỏi điền từ vào vị trí luôn có đầy đủ cả 4 khoảng trống: ______(A), ______(B), ______(C), ______(D).
 * Nếu AI thiếu bất kỳ nhãn nào (ví dụ chỉ sinh A mà thiếu B, C, D), hàm tự động phân tích và chèn bổ sung các khoảng trống
 * còn thiếu vào các vế câu sau dấu phẩy/chấm phẩy một cách tự nhiên.
 */
function ensureAllFourBlanks_(sentence) {
  if (!sentence) return "";
  var s = String(sentence);

  // 1. Chuẩn hóa bất kỳ định dạng nào (A, (A), （A）, [A], ___A) về chuẩn ______(A)
  s = s.replace(/(?:_{1,10})?[（\(\[]?([A-D])[）\)\]]?/g, function(match, label) {
    return "______(" + label + ")";
  });

  // 2. Tìm danh sách các nhãn bị thiếu
  var missing = [];
  ["A", "B", "C", "D"].forEach(function(label) {
    if (s.indexOf("______(" + label + ")") === -1) {
      missing.push(label);
    }
  });

  // Nếu đã đủ cả 4 nhãn thì trả về ngay
  if (missing.length === 0) {
    return s;
  }

  // 3. Nếu thiếu các nhãn: chèn vào sau các dấu phẩy hoặc chấm phẩy chưa có khoảng trống
  var parts = s.split(/([，,；;])/);
  var newParts = [];
  for (var i = 0; i < parts.length; i++) {
    newParts.push(parts[i]);
    if (/^[，,；;]$/.test(parts[i]) && missing.length > 0) {
      var nextClause = parts[i + 1] || "";
      if (nextClause.indexOf("______(") === -1) {
        var nextBlank = missing.shift();
        newParts.push("______(" + nextBlank + ")");
      }
    }
  }

  // 4. Nếu sau khi duyệt hết dấu câu mà vẫn còn nhãn bị thiếu (câu quá ngắn ít dấu câu)
  while (missing.length > 0) {
    var nextBlank = missing.shift();
    var cur = newParts.join("");
    if (cur.length > 6) {
      var insertPos = cur.length - 4;
      cur = cur.substring(0, insertPos) + "______(" + nextBlank + ")" + cur.substring(insertPos);
      return cur;
    } else {
      newParts.push("______(" + nextBlank + ")");
    }
  }

  return newParts.join("");
}
