/**
 * File: HSK4_Word_Nghe_chon_dap_an.gs
 * Dạng 2 Từ vựng HSK4: Nghe và chọn đáp án đúng (Thoại 4 lượt lời + câu hỏi + 4 phương án)
 */

function getPrompt_HSK4_Word_ListenSelect(wordsString) {
  return `Bạn là chuyên gia soạn đề thi Nghe HSK4.
Nhiệm vụ: Dựa vào danh sách từ vựng, hãy tạo 5 câu hỏi "Nghe và chọn đáp án đúng" theo chuẩn đề thi HSK4.

DANH SÁCH TỪ VỰNG ĐẦU VÀO:
${wordsString}

YÊU CẦU BẮT BUỘC:
1. NỘI DUNG NGHE (script):
   - Mỗi câu hỏi gồm một đoạn hội thoại đúng 4 LƯỢT LỜI (Nam - Nữ - Nam - Nữ hoặc Nữ-Nam-Nữ-Nam) và kèm 1 CÂU HỎI (问:).
   - Định dạng bắt buộc xuống dòng:
     男: ...
     女: ...
     男: ...
     女: ...
     问: ...

     hoặc
     女: ...
     男: ...
     女: ...     
     男: ...
     问: ...

2. PHƯƠNG ÁN LỰA CHỌN (options):
   - Đúng 4 phương án tiếng Trung (tương ứng A, B, C, D).
   - Các phương án nhiễu phải hợp lý, tự nhiên, liên quan đến ngữ cảnh của đoạn thoại.
   - answer_index: Vị trí đáp án đúng (1, 2, 3, hoặc 4). Cần xáo trộn đều vị trí đáp án giữa 5 câu.

3. HƯỚNG DẪN GIẢI (explanation_data) theo chuẩn 4 mục HSK4:
   - subtitle:
     + full_hanzi: Đầy đủ nội dung đoạn thoại, câu hỏi và các phương án A, B, C, D bằng chữ Hán.
     + pinyin: Pinyin của đoạn thoại và câu hỏi.
     + translation: Bản dịch tiếng Việt đầy đủ của đoạn thoại, câu hỏi và 4 phương án A, B, C, D (dùng Nam:, Nữ:, Câu hỏi:).
   - detailed_explanation:
     + keywords: Danh sách từ khóa xuất hiện trong đoạn thoại (word, pinyin, pos, meaning).
     + content_comparison: Giải thích chi tiết dựa trên lượt lời của người đàn ông và người phụ nữ để dẫn ra đáp án đúng.
     + correct_answer_text: Ghi rõ nhãn chữ cái và nội dung đáp án đúng (VD: "A. 国际贸易").
   - supplementary_vocab: 2 - 4 từ vựng mới liên quan (word, pinyin, meaning).
   - grammar_points: 1 - 2 cấu trúc ngữ pháp có trong đoạn thoại (structure_name, usage, 2 examples).

Kết quả trả về JSON đúng Schema 18.`;
}

function populateHSK4_Word_ListenSelect(sheet, wordsString, specificPrompt, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Nghe và chọn đáp án đúng (HSK4) (Word)' ---");

  const prompt = (specificPrompt && specificPrompt.trim() !== "")
    ? specificPrompt
    : getPrompt_HSK4_Word_ListenSelect(wordsString);

  Logger.log("Gọi AI Schema 18 cho HSK4 Word Listen Select...");
  let responseData = callGeminiWithSchema(prompt, 18);

  if (!responseData || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI cho HSK4 Word Listen Select.");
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

    // Cột C: TN
    sheet.getRange("C" + row).setValue("TN");

    // Cột D: TH
    sheet.getRange("D" + row).setValue("TH");

    // Cột E: Tiêu đề dạng bài
    sheet.getRange("E" + row).setValue("Nghe và chọn đáp án đúng");

    // Cột F: Script thoại 4 lượt lời + câu hỏi
    sheet.getRange("F" + row).setValue(q.script);

    // Cột G: 4 phương án (nối bằng xuống dòng)
    var optionsText = Array.isArray(q.options) ? q.options.join("\n") : String(q.options || "");
    sheet.getRange("G" + row).setValue(optionsText);

    // Cột H: Vị trí đáp án đúng (1-4)
    sheet.getRange("H" + row).setValue(q.answer_index);

    // Cột I: Hướng dẫn giải (Rich Text 4 mục)
    try {
      var expData = q.explanation_data || {};
      var subtitle = expData.subtitle || {};
      var detailedExp = expData.detailed_explanation || {};

      var richTextData = {
        subtitleHeader: "1. Phụ đề",
        showHanziLabel: true,
        hanziContent: subtitle.full_hanzi || q.script,
        highlightWord: "",
        pinyinContent: subtitle.pinyin || "",
        showTranslationLabel: true,
        translationContent: subtitle.translation || "",
        keywords: detailedExp.keywords || [],
        contentComparison: detailedExp.content_comparison || "",
        correctAnswerText: detailedExp.correct_answer_text || ("Đáp án " + q.answer_index),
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

  Logger.log("Hoàn thành điền dữ liệu dạng Nghe và chọn đáp án đúng HSK4.");
}
