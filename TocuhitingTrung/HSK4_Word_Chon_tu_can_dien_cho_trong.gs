/**
 * File: HSK4_Word_Chon_tu_can_dien_cho_trong.gs
 * Dạng 1 Từ vựng HSK4: Chọn từ cần điền vào chỗ trống (Dropdown 6 câu)
 */

function getPrompt_HSK4_Word_FillInBlank(wordsString) {
  return `Bạn là chuyên gia khảo thí Tiếng Trung HSK4.
Nhiệm vụ: Dựa vào danh sách từ vựng được cung cấp, hãy tạo bài tập "Chọn từ cần điền vào chỗ trống" gồm 6 câu hỏi (dạng Dropdown).

DANH SÁCH TỪ VỰNG ĐẦU VÀO:
${wordsString}

YÊU CẦU BẮT BUỘC:
1. HỌC LIỆU (hoc_lieu):
   - Chọn đúng 6 từ vựng tiêu biểu từ danh sách từ vựng trên và gán nhãn A, B, C, D, E, F.
   - Mỗi phương án chỉ được sử dụng DUY NHẤT 1 LẦN cho 1 câu hỏi (không trùng lặp từ được điền giữa 6 câu).

2. CÂU HỎI (questions):
   - Tạo đúng 6 câu hỏi, mỗi câu là một cặp hội thoại tự nhiên, thực tế (A: ... \\n B: ...).
   - Một trong hai lượt thoại chứa chỗ trống cần điền theo ĐỊNH DẠNG DROPDOWN:
     Cú pháp: [Đáp_án_đúng/Phương_án_sai_1/Phương_án_sai_2/...]
     Trong đó: Chữ cái đáp án đúng luôn đứng đầu, các chữ cái còn lại xếp theo thứ tự bảng chữ cái.
     Ví dụ: Nếu đáp án đúng là D, trong ngoặc vuông viết: [D/A/B/C/E/F].
     Ví dụ mẫu:
     A: 你对小王的第一[D/A/B/C/E/F]怎么样？
     B: 我觉得他很热情，也很聪明。

3. HƯỚNG DẪN GIẢI (explanation_data) theo chuẩn 4 mục HSK4:
   - subtitle:
     + dialogue_hanzi: Cặp thoại hoàn chỉnh đã điền từ đúng.
     + target_word: Từ vựng được điền vào chỗ trống (để tô màu làm nổi bật).
     + translation: Bản dịch tiếng Việt hoàn chỉnh của cặp thoại (in nghiêng).
     (TUYỆT ĐỐI KHÔNG CÓ PINYIN ở Mục 1 này).
   - detailed_explanation:
     + keywords: Mảng các từ khóa (word, pinyin, meaning).
     + content_comparison: Giải thích ngắn gọn lý do vì sao chọn điền từ đó, ngữ cảnh và sự kết hợp từ.
     + correct_answer: Chữ cái đáp án đúng (ví dụ: "C.").
   - supplementary_vocab: Đúng 2 từ vựng mới ngoài đề (word, pinyin, meaning).
   - grammar_points: 1 cấu trúc ngữ pháp xuất hiện trong cặp thoại:
     + structure_name: BẮT BUỘC ghi rõ tên cấu trúc (TUYỆT ĐỐI KHÔNG ĐỂ TRỐNG, ví dụ: "适应 + danh từ").
     + usage: Cách dùng ngắn gọn trọng tâm.
     + examples: Đúng 2 ví dụ (hanzi, pinyin, meaning).
     + note: Lưu ý nếu có (không bắt buộc).

Kết quả trả về JSON đúng Schema 17.`;
}

function populateHSK4_Word_FillInBlank(sheet, wordsString, specificPrompt, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Chọn từ cần điền vào chỗ trống (HSK4) (Word)' ---");

  const useSpecific = specificPrompt && specificPrompt.indexOf("Schema 17") !== -1;
  const prompt = useSpecific ? specificPrompt : getPrompt_HSK4_Word_FillInBlank(wordsString);

  Logger.log("Gọi AI Schema 17 cho HSK4 Word Fill in Blank...");
  let responseData = null;
  try {
    responseData = callGeminiWithSchema(prompt, 17);
  } catch (apiError) {
    Logger.log("Lỗi khi gọi AI cho HSK4 Word Fill in Blank: " + apiError.message);
    sheet.getRange(2, 5).setValue("Lỗi gọi AI: " + apiError.message);
    return;
  }

  if (!responseData || !responseData.hoc_lieu || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI cho HSK4 Word Fill in Blank.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  const startRow = 2;
  const numQuestions = 6;
  const hocLieuList = responseData.hoc_lieu; // Mảng 6 phần tử { label, word }
  const questions = responseData.questions;   // Mảng 6 câu hỏi

  // 1. Điền Cột B (Học liệu merge 6 dòng)
  var hocLieuText = hocLieuList.map(function(item) {
    return item.label + ". " + item.word;
  }).join("\n");

  sheet.getRange(startRow, 2, numQuestions, 1)
    .merge()
    .setValue(hocLieuText)
    .setVerticalAlignment("top")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  // 2. Điền Cột E (Tiêu đề ở ô đầu tiên dòng 2)
  sheet.getRange("E" + startRow).setValue("Chọn từ cần điền vào chỗ trống (mỗi 1 từ chỉ sử dụng 1 lần)");

  // 3. Lặp điền 6 câu hỏi
  questions.forEach(function(q, index) {
    var row = startRow + index;

    // Cột A: Mã ĐVKT
    if (maDVKT) {
      sheet.getRange("A" + row).setValue(maDVKT);
    }

    // Cột C: DD (Dropdown)
    sheet.getRange("C" + row).setValue("DD");

    // Cột D: TH (Thông hiểu)
    sheet.getRange("D" + row).setValue("TH");

    // Cột G: Phương án câu hỏi dạng [D/A/B/C/E/F]
    sheet.getRange("G" + row).setValue(q.dialogue_dropdown);

    // Cột H: Đáp án đúng (chữ cái A-F)
    sheet.getRange("H" + row).setValue(q.correct_label);

    // Cột I: Hướng dẫn giải (Rich Text 4 mục)
    try {
      var expData = q.explanation_data || {};
      var subtitle = expData.subtitle || {};
      var detailedExp = expData.detailed_explanation || {};

      var richTextData = {
        subtitleHeader: "1. Tạm dịch",
        showHanziLabel: true,
        hanziContent: subtitle.dialogue_hanzi || subtitle.full_hanzi || "",
        highlightWord: subtitle.target_word || q.correct_word || "",
        pinyinContent: subtitle.pinyin || "",
        showTranslationLabel: true,
        translationContent: subtitle.translation || "",
        keywords: detailedExp.keywords || [],
        contentComparison: detailedExp.content_comparison || "",
        correctAnswerText: detailedExp.correct_answer || detailedExp.correct_answer_text || (q.correct_label + ". " + (q.correct_word || "")),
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

  Logger.log("Hoàn thành điền dữ liệu dạng Chọn từ cần điền vào chỗ trống HSK4.");
}
