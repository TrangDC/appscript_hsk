/**
 * File: HSK4_Word_Noi_cau_tao_hoi_thoai.gs
 * Dạng 4 Từ vựng HSK4: Nối câu tạo hội thoại hoàn chỉnh (HSK4) (Word)
 * Định dạng: Cột C: N, Cột D: TH, Cột E: Nối câu để tạo thành đoạn hội thoại hoàn chỉnh, Cột F: trống, Cột G: 5 câu \n---\n 5 câu, Cột H: 15,24,33,42,51
 */

function getPrompt_HSK4_Word_ConnectConversation(wordsString) {
  return `Bạn là chuyên gia khảo thí Tiếng Trung HSK4.
Nhiệm vụ: Dựa vào danh sách từ vựng, hãy tạo 1 bài tập "Nối câu để tạo thành đoạn hội thoại hoàn chỉnh" gồm 5 cặp câu hỏi - câu trả lời.

DANH SÁCH TỪ VỰNG ĐẦU VÀO:
${wordsString}

YÊU CẦU BẮT BUỘC:
1. NỘI DUNG CÁC CẶP CÂU:
   - Tạo đúng 5 cặp câu hội thoại tự nhiên, thực tế ở trình độ HSK4. Mỗi cặp gồm 1 câu hỏi (q_sentence) và 1 câu trả lời tương ứng (a_sentence) ăn khớp logic với nhau.
   - Các cặp câu sử dụng từ vựng trong danh sách trên.
   - q_sentence: Câu hỏi bằng tiếng Trung (không ghi A: hay số thứ tự, BẮT BUỘC kết thúc bằng dấu câu chuẩn "？", "。" hoặc "！").
   - q_translation: Bản dịch tiếng Việt của câu hỏi (BẮT BUỘC có đầy đủ dấu kết thúc câu "?", "." hoặc "!").
   - a_sentence: Câu trả lời bằng tiếng Trung (không ghi B: hay số thứ tự, BẮT BUỘC có đầy đủ dấu kết thúc câu "。", "？" hoặc "！").
   - a_translation: Bản dịch tiếng Việt của câu trả lời (BẮT BUỘC có đầy đủ dấu kết thúc câu ".", "?" hoặc "!").

2. XÁO TRỘN CÂU TRẢ LỜI & SƠ ĐỒ NỐI:
   - shuffled_answers: Mảng chứa đúng 5 câu trả lời a_sentence ở trên nhưng BẮT BUỘC ĐẢO LỘN THỨ TỰ HOÀN TOÀN NGẪU NHIÊN.
   - answer_string: Chuỗi các cặp chỉ số nối cách nhau bằng dấu phẩy theo định dạng: "xy,xy,xy,xy,xy" trong đó x là số thứ tự câu hỏi (1 đến 5), y là vị trí của câu trả lời tương ứng trong mảng shuffled_answers (1 đến 5).
     Ví dụ: "15,24,33,42,51" (câu hỏi 1 nối với câu trả lời ở vị trí số 5 trong shuffled_answers, câu hỏi 2 nối câu trả lời vị trí 4...).
   - TUYỆT ĐỐI CẤM để thứ tự nối tuần tự như "11,22,33,44,55" hay "12,23,34,45,51". Sơ đồ nối phải xáo trộn mạnh mẽ.

3. HƯỚNG DẪN GIẢI (explanation_data) theo chuẩn 4 mục HSK4:
   - LƯU Ý ĐẶC BIỆT:
     + TUYỆT ĐỐI KHÔNG dùng ký tự markdown như * hoặc ** hoặc _ trong bất kỳ chuỗi văn bản nào (đặc biệt là translation và meaning) vì hệ thống đã tự động định dạng font chữ. TUYỆT ĐỐI KHÔNG dùng dấu chấm Trung (。) trong văn bản tiếng Việt.
     + QUY TẮC DẤU KẾT THÚC CÂU: Mọi câu hoàn chỉnh trong dialogues_hanzi, translation, content_comparison và grammar_points.examples BẮT BUỘC phải có đầy đủ dấu kết thúc câu chuẩn ("。", "？", "！" cho tiếng Trung; ".", "?", "!" cho tiếng Việt). TUYỆT ĐỐI KHÔNG bỏ thiếu dấu kết thúc câu.
   - subtitle:
     + dialogues_hanzi: Toàn bộ 5 cặp thoại hoàn chỉnh đã ghép nối theo thứ tự đúng.
       QUY TẮC ĐỊNH DẠNG BẮT BUỘC: TUYỆT ĐỐI KHÔNG đánh số (1., 2....) và KHÔNG dùng dấu gạch đầu dòng (-). Mỗi cặp gồm đúng 2 dòng (dòng 1 là câu hỏi, dòng 2 là câu trả lời), giữa các cặp cách nhau ĐÚNG 1 DÒNG TRỐNG. Ví dụ:
       这件毛衣打折以后多少钱？你觉得值吗？
       打完折只要八百块，我估计质量不错，买了很值。

       你年底回老家看父母吗？
       回去。无论工作多忙，我都要回去陪他们几天。
     + translation: Bản dịch tiếng Việt tương ứng của 5 cặp thoại theo ĐÚNG định dạng trên (KHÔNG đánh số, KHÔNG dấu gạch đầu dòng, mỗi cặp 2 dòng, cách nhau 1 dòng trống giữa các cặp).
     (TUYỆT ĐỐI KHÔNG CÓ PINYIN ở Mục 1 này).
   - detailed_explanation:
     + keywords: Mảng các từ vựng quan trọng xuất hiện trong các cặp thoại (word, pinyin, meaning).
     + content_comparison: BẮT BUỘC trình bày đủ 5 khối phân tích tương ứng 5 cặp câu theo đúng mẫu sau (giữa các cặp cách nhau 1 dòng trống, KHÔNG đánh số, KHÔNG dấu gạch đầu dòng):
       [Câu hỏi tiếng Trung]
       [Câu trả lời tiếng Trung]
       [Đúng 1 câu giải thích đối chiếu súc tích bằng tiếng Việt]

       QUY TẮC BẮT BUỘC CHO DÒNG GIẢI THÍCH ĐỐI CHIẾU:
       * BẮT BUỘC TRÍCH DẪN TRỰC TIẾP các từ để hỏi, từ khóa, động từ, đại từ thay thế hoặc cấu trúc CHỮ HÁN tương ứng giữa câu hỏi và câu trả lời (kèm nghĩa tiếng Việt trong ngoặc đơn hoặc đặt chữ Hán trong ngoặc đơn sau nghĩa tiếng Việt).
       * Chỉ rõ mối liên hệ trực tiếp giúp ghép cặp: từ để hỏi ↔ cấu trúc trả lời (như 为什么 ↔ 因为..., 怎么办 ↔ 先...，再..., 多少钱 ↔ con số cụ thể), từ khóa/động từ lặp lại (như 闻到了吗 ↔ 我闻到了, 回 ↔ 回去), đại từ thay thế (như 父母 ↔ 他们)...
       * TUYỆT ĐỐI CẤM chỉ tóm tắt hoặc dịch lại nội dung tiếng Việt chung chung mà không trích dẫn chữ Hán (CẤM viết kiểu: "Câu hỏi hỏi về lợi ích sức khỏe... Câu trả lời nhắc đến việc tiếp tục vận động...").

       Ví dụ mẫu chuẩn (BẮT BUỘC học theo đúng văn phong và cách trích dẫn chữ Hán này):
       这件毛衣打折以后多少钱？你觉得值吗？
       打完折只要八百块，我估计质量不错，买了很值。
       Câu hỏi hỏi về giá cả (多少钱) và sự đáng giá (值吗), câu trả lời đưa ra mức giá cụ thể (八百块) và khẳng định lại (很值).

       你年底回老家看父母吗？
       回去。无论工作多忙，我都要回去陪他们几天。
       Câu hỏi dạng có/không với động từ 回 (về), câu trả lời khẳng định trực tiếp 回去 và dùng 他们 (họ) để thay thế cho 父母 (bố mẹ).

       他今天为什么这么伤心？
       因为父亲批评了他，他觉得自己做错了，正准备向父亲道歉。
       Câu hỏi dùng từ để hỏi nguyên nhân 为什么 (tại sao), câu trả lời bắt đầu bằng 因为... (bởi vì...) để nêu lý do khiến anh ấy buồn (伤心).

       无论遇到什么困难，你觉得我们应该怎么办？
       先冷静下来，再跟大家商量，条件允许的话就一起解决。
       Câu hỏi dùng 怎么办 (làm thế nào) để hỏi cách xử lý, câu trả lời đưa ra các bước giải quyết (解决) thông qua cấu trúc 先...，再... (trước tiên..., sau đó...).
     + correct_answer: Ghi rõ chuỗi đáp án nối, ví dụ: "15, 24, 33, 42, 51".
   - supplementary_vocab: Đúng 2 đến 4 từ vựng mới liên quan ngoài đề (word, pinyin, meaning).
   - grammar_points: 1 cấu trúc ngữ pháp tiêu biểu xuất hiện trong bài:
     + structure_name: BẮT BUỘC ghi rõ tên cấu trúc (TUYỆT ĐỐI KHÔNG ĐỂ TRỐNG).
     + usage: Cách dùng ngắn gọn trọng tâm bằng tiếng Việt (KHÔNG viết kèm ví dụ vào đây).
     + examples: Đúng 2 ví dụ mới (hanzi, pinyin, meaning).

Kết quả trả về JSON đúng Schema 23.`;
}

function populateHSK4_Word_ConnectConversation(sheet, wordsString, specificPrompt, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Nối câu tạo hội thoại hoàn chỉnh (HSK4) (Word)' ---");

  const useSpecific = specificPrompt && specificPrompt.indexOf("Schema 23") !== -1;
  const prompt = useSpecific ? specificPrompt : getPrompt_HSK4_Word_ConnectConversation(wordsString);

  Logger.log("Gọi AI Schema 23 cho HSK4 Word Connect Conversation...");
  let responseData = null;
  try {
    responseData = callGeminiWithSchema(prompt, 23);
  } catch (apiError) {
    Logger.log("Lỗi khi gọi AI cho HSK4 Word Connect Conversation: " + apiError.message);
    sheet.getRange(2, 5).setValue("Lỗi gọi AI: " + apiError.message);
    return;
  }

  if (!responseData || !responseData.pairs || !responseData.shuffled_answers) {
    Logger.log("Lỗi: Không nhận được dữ liệu pairs/shuffled_answers hợp lệ từ AI.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu hợp lệ từ AI.");
    return;
  }

  const startRow = 2;
  const pairs = responseData.pairs;
  const shuffledAnswers = responseData.shuffled_answers;
  const answerString = (responseData.answer_string || "").trim();

  // Dạng này chỉ có 1 dòng dữ liệu chính tại hàng 2
  // Cột A: Mã ĐVKT
  if (maDVKT) {
    sheet.getRange("A" + startRow).setValue(maDVKT);
  }

  // Cột C: N (Nối)
  sheet.getRange("C" + startRow).setValue("N");

  // Cột D: TH (Thông hiểu)
  sheet.getRange("D" + startRow).setValue("TH");

  // Cột E: Đề bài câu hỏi
  sheet.getRange("E" + startRow).setValue("Nối câu để tạo thành đoạn hội thoại hoàn chỉnh");

  // Cột F: Nội dung câu hỏi (để trống)
  sheet.getRange("F" + startRow).setValue("");

  // Cột G: 5 câu hỏi \n---\n 5 câu trả lời xáo trộn (đảm bảo đủ dấu kết thúc câu)
  var qBlock = pairs.map(function(p) { return ensureChineseEndPunctuation_(p.q_sentence); }).join("\n");
  var aBlock = shuffledAnswers.map(function(a) { return ensureChineseEndPunctuation_(a); }).join("\n");
  var colGText = qBlock + "\n---\n" + aBlock;
  sheet.getRange("G" + startRow).setValue(colGText);

  // Cột H: Chuỗi nối đáp án đúng (ví dụ: 15,24,33,42,51)
  sheet.getRange("H" + startRow).setValue(answerString);

  // Cột I: Hướng dẫn giải (Rich Text 4 mục)
  try {
    var expData = responseData.explanation_data || {};
    var subtitle = expData.subtitle || {};
    var detailedExp = expData.detailed_explanation || {};

    // Chuẩn hóa nội dung 5 cặp thoại theo mẫu mới: không đánh số/gạch đầu dòng, mỗi cặp 2 dòng, cách nhau 1 dòng trống
    var fullHanzi = pairs.map(function(p) {
      return ensureChineseEndPunctuation_(p.q_sentence) + "\n" + ensureChineseEndPunctuation_(p.a_sentence);
    }).join("\n\n");

    var hasPairTranslations = pairs.every(function(p) {
      return p.q_translation && p.a_translation;
    });
    var fullTrans = hasPairTranslations
      ? pairs.map(function(p) {
          return ensureVietnameseEndPunctuation_(p.q_translation, p.q_sentence) + "\n" +
                 ensureVietnameseEndPunctuation_(p.a_translation, p.a_sentence);
        }).join("\n\n")
      : String(subtitle.translation || "").replace(/\\n/g, "\n").trim();

    var richTextData = {
      subtitleHeader: "1. Tạm dịch",
      showHanziLabel: true,
      hanziContent: fullHanzi,
      highlightWord: "",
      showTranslationLabel: true,
      translationContent: fullTrans,
      keywords: detailedExp.keywords || [],
      contentComparison: String(detailedExp.content_comparison || "").replace(/\\n/g, "\n").trim(),
      hideCorrectAnswer: true,
      correctAnswerText: detailedExp.correct_answer || answerString,
      supplementaryVocab: expData.supplementary_vocab || [],
      grammarPoints: expData.grammar_points || []
    };

    var richTextValue = buildHsk4RichTextExplanation_(richTextData);
    sheet.getRange("I" + startRow).setRichTextValue(richTextValue);
  } catch (err) {
    Logger.log("Lỗi render RichText dạng Nối câu HSK4: " + err.message);
    sheet.getRange("I" + startRow).setValue(JSON.stringify(responseData.explanation_data));
  }

  // Định dạng căn dọc đầu ô (top) và tự động xuống dòng (wrap) cho toàn bộ dòng dữ liệu
  var numCols = Math.max(sheet.getLastColumn(), 9);
  sheet.getRange(startRow, 1, 1, numCols)
    .setVerticalAlignment("top")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  Logger.log("Hoàn thành điền dữ liệu dạng Nối câu tạo hội thoại hoàn chỉnh (HSK4) (Word).");
}
