/**
 * File: HSK4_Word_Chon_tu_can_dien_cho_trong.gs
 * Dạng 1 Từ vựng HSK4: Chọn từ cần điền vào chỗ trống (HL) (HSK4) (Word)
 * Định dạng: Học liệu B merge 6 từ A-F, Cột C: TN, Cột D: TH, Cột F: Hội thoại có ( ), Cột G: 6, Cột H: Vị trí 1-6
 */

function getPrompt_HSK4_Word_FillInBlank(wordsString) {
  return `Bạn là chuyên gia khảo thí Tiếng Trung HSK4.
Nhiệm vụ: Dựa vào danh sách từ vựng được cung cấp, hãy tạo bài tập "Chọn từ cần điền vào chỗ trống" gồm 5 câu hỏi (dạng Trắc nghiệm theo học liệu Cột B).

DANH SÁCH TỪ VỰNG ĐẦU VÀO:
${wordsString}

YÊU CẦU BẮT BUỘC:
1. HỌC LIỆU (hoc_lieu):
   - Chọn đúng 6 từ vựng tiêu biểu từ danh sách từ vựng trên và gán nhãn A, B, C, D, E, F.
   - Mỗi phần tử trong hoc_lieu BẮT BUỘC gồm:
     + label: Nhãn chữ cái A, B, C, D, E, F.
     + word: Từ vựng chữ Hán.
     + meaning: Nghĩa tiếng Việt ngắn gọn, tự nhiên của từ (KHÔNG ghi dấu chấm cuối câu, KHÔNG dùng ký tự markdown).
   - 5 từ sẽ được chọn làm đáp án đúng cho 5 câu hỏi (mỗi từ dùng duy nhất 1 lần, không trùng lặp giữa các câu).
   - 1 từ còn lại đóng vai trò là phương án gây nhiễu hợp lý.

2. CÂU HỎI (questions):
   - Tạo đúng 5 câu hỏi, mỗi câu là một cặp hội thoại tự nhiên, thực tế (A: ... \\n B: ...).
   - Một trong hai lượt thoại chứa CHỖ TRỐNG CẦN ĐIỀN ĐƯỢC ĐÁNH DẤU BẰNG CẶP NGOẶC ĐƠN ( ), ví dụ:
     A: 你女儿毕业了吗？
     B: 她今年大学( )了，现在在找工作。
   - TUYỆT ĐỐI KHÔNG dùng dấu gạch dưới hay ngoặc vuông, BẮT BUỘC dùng ngoặc đơn ( ) làm chỗ trống.
   - QUY TẮC DẤU KẾT THÚC CÂU: BẮT BUỘC mỗi lượt thoại (A:, B:) trong câu hỏi PHẢI có đầy đủ dấu kết thúc câu tiếng Trung chuẩn ("。", "？" hoặc "！"). TUYỆT ĐỐI KHÔNG bỏ thiếu dấu kết thúc câu (quy tắc không ghi dấu chấm cuối chỉ áp dụng cho nghĩa từng từ đơn trong hoc_lieu).
   - answer_index: Vị trí số nguyên của đáp án đúng (từ 1 đến 6 tương ứng với A=1, B=2, C=3, D=4, E=5, F=6).
   - correct_label: Nhãn chữ cái của đáp án đúng (A, B, C, D, E, hoặc F).
   - correct_word: Từ vựng được điền vào chỗ trống.

3. QUY TẮC PHÂN BỔ ĐÁP ÁN ĐÚNG (CHỐNG TUẦN TỰ & DỄ ĐOÁN):
   - 5 câu hỏi BẮT BUỘC phải có đáp án đúng xáo trộn ngẫu nhiên, phân bổ đa dạng (ví dụ: [6, 3, 5, 4, 1] tương ứng F, C, E, D, A).
   - TUYỆT ĐỐI CẤM sinh đáp án đúng theo thứ tự tuần tự tăng dần: 1, 2, 3, 4, 5 (tức A, B, C, D, E) hoặc giảm dần: 6, 5, 4, 3, 2.
   - TUYỆT ĐỐI CẤM 2 câu liền kề có đáp án theo thứ tự bảng chữ cái trực tiếp (như câu trước là 1 thì câu sau là 2).
   - TUYỆT ĐỐI CẤM trùng lặp đáp án (mỗi câu 1 từ khác nhau).

4. HƯỚNG DẪN GIẢI (explanation_data) theo chuẩn 4 mục HSK4:
   - LƯU Ý ĐẶC BIỆT:
     + TUYỆT ĐỐI KHÔNG dùng ký tự markdown như * hoặc ** hoặc _ trong bất kỳ chuỗi văn bản nào (đặc biệt là translation và meaning) vì hệ thống đã tự động định dạng font chữ.
     + QUY TẮC DẤU KẾT THÚC CÂU: Mọi câu hoàn chỉnh trong dialogue_hanzi, translation (các lượt thoại A:, B:) và grammar_points.examples BẮT BUỘC phải có đầy đủ dấu kết thúc câu chuẩn ("。", "？", "！" cho tiếng Trung; ".", "?", "!" cho tiếng Việt). TUYỆT ĐỐI KHÔNG bỏ thiếu dấu kết thúc câu.
   - subtitle:
     + dialogue_hanzi: Cặp thoại hoàn chỉnh đã điền từ đúng.
     + target_word: Từ vựng được điền vào chỗ trống (để tô màu làm nổi bật).
     + translation: Bản dịch tiếng Việt hoàn chỉnh của cặp thoại (khi liệt kê nghĩa các phương án A. - F. thì BẮT BUỘC viết hoa chữ cái đầu mỗi phương án, ví dụ: A. Tài liệu, B. Video, C. Đúng giờ).
     (TUYỆT ĐỐI KHÔNG CÓ PINYIN ở Mục 1 này).
   - detailed_explanation:
     + keywords: Mảng các từ khóa (word, pinyin, meaning).
     + content_comparison: Giải thích ngắn gọn lý do vì sao chọn điền từ đó, ngữ cảnh và sự kết hợp từ.
     + correct_answer: Ghi rõ chữ cái và từ đúng, ví dụ: "F. 毕业".
   - supplementary_vocab: Đúng 2 từ vựng mới ngoài đề (word, pinyin, meaning).
   - grammar_points: 1 cấu trúc ngữ pháp xuất hiện trong cặp thoại:
     + structure_name: BẮT BUỘC ghi rõ tên cấu trúc (TUYỆT ĐỐI KHÔNG ĐỂ TRỐNG, ví dụ: "适应 + danh từ").
     + usage: Cách dùng ngắn gọn trọng tâm bằng tiếng Việt (TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường usage này vì ví dụ đã đặt riêng trong mảng examples).
     + examples: Đúng 2 ví dụ (hanzi, pinyin, meaning).
     + note: Lưu ý nếu có (không bắt buộc).

Kết quả trả về JSON đúng Schema 17.`;
}

function populateHSK4_Word_FillInBlank(sheet, wordsString, specificPrompt, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Chọn từ cần điền vào chỗ trống (HL) (HSK4) (Word)' ---");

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
  const hocLieuList = responseData.hoc_lieu; // Mảng 6 phần tử { label, word }
  const questions = responseData.questions;   // Mảng 5 (hoặc 6) câu hỏi
  const numQuestions = questions.length;
  const labelIndexMap = { "A": 1, "B": 2, "C": 3, "D": 4, "E": 5, "F": 6 };

  // 1. Điền Cột B (Học liệu merge numQuestions dòng)
  var hocLieuText = hocLieuList.map(function(item) {
    return item.label + ". " + item.word;
  }).join("\n");

  // Chuẩn bị danh sách nghĩa tiếng Việt dùng chung cho cả 5 câu hỏi trong HDG
  var hocLieuMeaningText = hocLieuList.map(function(item) {
    var meaning = String(item.meaning || "")
      .trim()
      .replace(/^[\*\s_]+|[\*\s_]+$/g, "")
      .replace(/[\.。]+$/, "")
      .trim();
    return meaning ? (item.label + ". " + meaning) : "";
  }).filter(function(line) { return line !== ""; }).join("\n");

  sheet.getRange(startRow, 2, numQuestions, 1)
    .merge()
    .setValue(hocLieuText)
    .setVerticalAlignment("top")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  // 2. Điền Cột E (Tiêu đề ở ô đầu tiên dòng 2)
  sheet.getRange("E" + startRow).setValue("Chọn từ cần điền vào chỗ trống (mỗi 1 từ chỉ sử dụng 1 lần)");

  // 3. Lặp điền các câu hỏi
  questions.forEach(function(q, index) {
    var row = startRow + index;

    // Cột A: Mã ĐVKT
    if (maDVKT) {
      sheet.getRange("A" + row).setValue(maDVKT);
    }

    // Cột C: TN (Trắc Nghiệm)
    sheet.getRange("C" + row).setValue("TN");

    // Cột D: TH (Thông hiểu)
    sheet.getRange("D" + row).setValue("TH");

    // Cột F: Nội dung câu hỏi cặp thoại chứa chỗ trống ( )
    var rawDialogue = q.dialogue || q.dialogue_dropdown || "";
    var cleanDialogue = cleanDialogueWithParentheses_(rawDialogue, q.correct_word);
    sheet.getRange("F" + row).setValue(cleanDialogue);

    // Cột G: Số lượng phương án lựa chọn (số 6)
    sheet.getRange("G" + row).setValue(hocLieuList.length || 6);

    // Cột H: Vị trí đáp án đúng (số nguyên 1 đến 6)
    var answerIdx = q.answer_index;
    if (!answerIdx && q.correct_label) {
      answerIdx = labelIndexMap[q.correct_label.toUpperCase()] || 1;
    }
    sheet.getRange("H" + row).setValue(answerIdx);

    // Cột I: Hướng dẫn giải (Rich Text 4 mục)
    try {
      var expData = q.explanation_data || {};
      var subtitle = expData.subtitle || {};
      var detailedExp = expData.detailed_explanation || {};
      var labelText = q.correct_label ? (q.correct_label + ". " + (q.correct_word || "")) : "";

      var hanziDialogue = String(subtitle.dialogue_hanzi || subtitle.full_hanzi || "")
        .replace(/\\n/g, "\n")
        .replace(/([^\n])\s*(B\s*[:：])/gi, "$1\n$2")
        .trim();
      var fullHanziContent = (hocLieuText && !/^A\s*[\.、]/m.test(hanziDialogue))
        ? (hanziDialogue + "\n" + hocLieuText)
        : hanziDialogue;

      var transDialogue = String(subtitle.translation || "")
        .replace(/\\n/g, "\n")
        .replace(/([^\n])\s*(B\s*[:：])/gi, "$1\n$2")
        .trim();
      var fullTransContent = (hocLieuMeaningText && !/^A\s*[\.、]/m.test(transDialogue))
        ? (transDialogue + "\n" + hocLieuMeaningText)
        : transDialogue;

      var richTextData = {
        subtitleHeader: "1. Tạm dịch",
        showHanziLabel: true,
        hanziContent: fullHanziContent,
        highlightWord: subtitle.target_word || q.correct_word || "",
        showTranslationLabel: true,
        translationContent: capitalizeVietnameseOptionLines_(subtitle.translation || ""),
        boldSpeakerLabels: true,
        keywords: detailedExp.keywords || [],
        contentComparison: detailedExp.content_comparison || "",
        correctAnswerText: detailedExp.correct_answer || detailedExp.correct_answer_text || labelText,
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
  var numCols = Math.max(sheet.getLastColumn(), 9);
  sheet.getRange(startRow, 1, numQuestions, numCols)
    .setVerticalAlignment("top")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  Logger.log("Hoàn thành điền dữ liệu dạng Chọn từ cần điền vào chỗ trống HSK4.");
}

/**
 * Chuẩn hóa cặp thoại chứa chỗ trống thành định dạng ( )
 */
function cleanDialogueWithParentheses_(dialogueText, correctWord) {
  if (!dialogueText) return "";
  var text = String(dialogueText);

  // 0. Chuẩn hóa xuống dòng giữa lượt thoại A và B
  text = text.replace(/\\n/g, "\n");
  text = text.replace(/([^\n])\s*(B\s*[:：])/gi, "$1\n$2");

  // 1. Thay thế các dạng dropdown tag [X/A/B...] hoặc [X] thành ( )
  text = text.replace(/\[[A-F](?:\/[A-F])+\]/gi, "( )");
  text = text.replace(/\[[A-F]\]/gi, "( )");
  text = text.replace(/\([A-F]\)/gi, "( )");

  // 2. Thay thế các dạng gạch dưới ____ thành ( )
  text = text.replace(/_{2,}|\[_+\]/g, "( )");

  // 3. Chuẩn hóa khoảng cách trong ngoặc đơn (   ) -> ( )
  text = text.replace(/\(\s*\)/g, "( )");

  // 4. Nếu AI bọc từ trong ngoặc vuông [từ_đúng]
  if (correctWord && text.indexOf("[" + correctWord + "]") !== -1) {
    text = text.replace("[" + correctWord + "]", "( )");
  }

  // 5. Nếu trong thoại vẫn chưa có ( ) và còn chứa từ đúng, thay từ đúng bằng ( )
  if (correctWord && text.indexOf("( )") === -1 && text.indexOf(correctWord) !== -1) {
    text = text.replace(correctWord, "( )");
  }

  return text;
}

/**
 * Chuẩn hóa bản dịch tiếng Việt và tự động viết hoa chữ cái đầu cho các dòng phương án A. - F.
 */
function capitalizeVietnameseOptionLines_(text) {
  if (!text) return "";
  return String(text)
    .replace(/\\n/g, "\n")
    .replace(/([^\n])\s*(B\s*[:：])/gi, "$1\n$2")
    .split("\n")
    .map(function(line) {
      return line.replace(/^\s*([A-F])\s*\.\s*(.+)$/, function(match, label, content) {
        var trimmed = content.trim();
        if (!trimmed) return match;
        return label.toUpperCase() + ". " + trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
      });
    })
    .join("\n");
}

