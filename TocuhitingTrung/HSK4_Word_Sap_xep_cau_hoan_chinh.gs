/**
 * File: HSK4_Word_Sap_xep_cau_hoan_chinh.gs
 * Dạng 3 Từ vựng HSK4: Sắp xếp thành câu hoàn chỉnh (HSK4) (Word)
 * Định dạng: Cột C: DT, Cột D: TH, Cột E: Sắp xếp thành câu hoàn chỉnh, Cột F: trống, Cột G: A.\nB.\nC.\n\n[CBA], Cột H: trống
 */

function getPrompt_HSK4_Word_ArrangeSentences(wordsString) {
  return `Bạn là chuyên gia soạn đề thi Tiếng Trung HSK4.
Nhiệm vụ: Dựa vào danh sách từ vựng, hãy tạo 5 câu hỏi "Sắp xếp 3 phân câu thành đoạn văn/câu hoàn chỉnh" (dạng bài thi chuẩn HSK4 Phần Đọc hiểu).

DANH SÁCH TỪ VỰNG ĐẦU VÀO:
${wordsString}

YÊU CẦU BẮT BUỘC:
1. NỘI DUNG CÂU HỎI:
   - Tạo đúng 5 câu hỏi độc lập. Mỗi câu hỏi gồm ĐÚNG 3 CÂU HOÀN CHỈNH được gắn nhãn A, B, C và có sử dụng từ vựng trong danh sách trên.
   - RÀNG BUỘC CỐT LÕI VỀ MẠCH LIÊN KẾT (TUYỆT ĐỐI BẮT BUỘC):
     + 3 câu A, B, C trong cùng một câu hỏi BẮT BUỘC PHẢI LIÊN QUAN CHẶT CHẼ ĐẾN NHAU, xoay quanh CÙNG MỘT NHÂN VẬT, CÙNG MỘT SỰ VIỆC VÀ CÙNG MỘT CHỦ ĐỀ.
     + Khi xếp theo đúng thứ tự, 3 câu tạo thành MỘT ĐOẠN VĂN NGẮN MẠCH LẠC, LIỀN MẠCH về ngữ nghĩa và logic (ví dụ: bối cảnh/định hướng → nguyên nhân/sở thích/diễn biến → hành động/kết quả/lựa chọn).
     + Có sự liên kết rõ ràng giữa các câu thông qua đại từ thay thế (他, 她, 这, 那, 自己...), từ nối/liên từ (所以, 因此, 根据, 于是, 但是, 不过...) hoặc lặp lại từ khóa chủ đề.
     + TUYỆT ĐỐI CẤM sinh ra 3 câu rời rạc, không liên quan đến nhau, mỗi câu nói về một người hoặc một chuyện khác nhau.
   - sentence_A: Nội dung câu A (chỉ đưa chữ Hán hoàn chỉnh, BẮT BUỘC có dấu kết thúc câu "。", "？" hoặc "！", KHÔNG gắn nhãn "A. ").
   - sentence_B: Nội dung câu B (chỉ đưa chữ Hán hoàn chỉnh, BẮT BUỘC có dấu kết thúc câu "。", "？" hoặc "！", KHÔNG gắn nhãn "B. ").
   - sentence_C: Nội dung câu C (chỉ đưa chữ Hán hoàn chỉnh, BẮT BUỘC có dấu kết thúc câu "。", "？" hoặc "！", KHÔNG gắn nhãn "C. ").
   - correct_order: Thứ tự đúng của 3 câu viết liền nhau bằng 3 chữ cái in hoa (ví dụ: "CBA", "BAC", "BCA", "ACB", "CAB").
     Ví dụ mẫu chuẩn (3 câu cùng xoay quanh 1 nhân vật và việc chọn chuyên ngành thương mại):
     A: 根据自己的兴趣和需要，他选择了跟贸易有关的专业。
     B: 来中国学习以前，他就已经想好了自己的发展方向。
     C: 他对国际贸易很感兴趣，所以想学习更多知识。
     Thứ tự đúng: BCA
     (B: Trước khi đến Trung Quốc học tập, anh ấy đã suy nghĩ kỹ về định hướng phát triển của mình.
      C: Anh ấy rất hứng thú với thương mại quốc tế, vì vậy muốn học thêm nhiều kiến thức.
      A: Dựa theo sở thích và nhu cầu của mình, anh ấy đã chọn chuyên ngành liên quan đến thương mại.)
   - TUYỆT ĐỐI CẤM để correct_order là "ABC" (không được để sẵn thứ tự ban đầu).
   - full_sentence: Đoạn văn tiếng Trung hoàn chỉnh sau khi ghép 3 câu theo đúng thứ tự logic.

2. QUY TẮC PHÂN BỔ ĐÁP ÁN (CHỐNG DỄ ĐOÁN):
   - 5 câu hỏi BẮT BUỘC phải xáo trộn các trật tự khác nhau, không được cả 5 câu cùng một thứ tự (ví dụ đa dạng các kiểu: CBA, BAC, BCA, ACB, CAB).

3. HƯỚNG DẪN GIẢI (explanation_data) THEO CHUẨN 4 MỤC HSK4:
   - LƯU Ý ĐẶC BIỆT:
     + TUYỆT ĐỐI KHÔNG dùng ký tự markdown như * hoặc ** hoặc _ trong bất kỳ chuỗi văn bản nào (đặc biệt là translation và meaning) vì hệ thống đã tự động định dạng font chữ.
     + QUY TẮC DẤU KẾT THÚC CÂU: Mọi câu hoàn chỉnh trong full_sentence_hanzi, translation và grammar_points.examples BẮT BUỘC phải có đầy đủ dấu kết thúc câu chuẩn ("。", "？", "！" cho tiếng Trung; ".", "?", "!" cho tiếng Việt). TUYỆT ĐỐI KHÔNG bỏ thiếu dấu kết thúc câu.
   - subtitle:
     + full_sentence_hanzi: ĐÚNG 3 PHÂN CÂU CHỮ HÁN THEO THỨ TỰ ĐÚNG, ghép liền thành MỘT ĐOẠN VĂN, KHÔNG xuống dòng giữa các phân câu, KHÔNG ghi nhãn A, B, C hay gạch đầu dòng.
     + translation: Bản dịch tiếng Việt hoàn chỉnh sau khi ghép 3 phân câu theo đúng thứ tự logic (3 câu VIẾT LIỀN NHAU thành một đoạn văn tự nhiên, TUYỆT ĐỐI KHÔNG xuống dòng, KHÔNG ghi nhãn A, B, C hay gạch đầu dòng, không dùng dấu *).
     (TUYỆT ĐỐI KHÔNG CÓ PINYIN ở Mục 1 này).
   - detailed_explanation:
     + keywords: Mảng các từ vựng quan trọng trong câu (word, pinyin, meaning).
     + content_comparison: BẮT BUỘC PHÂN TÍCH CHI TIẾT VÀ SÂU SẮC vai trò của từng phân câu và mạch liên kết logic (tối thiểu 3 - 5 câu), không được viết ngắn hay qua loa.
       Cấu trúc phân tích chuẩn bắt buộc:
       * Nêu rõ phân câu nào mở đoạn và đóng vai trò gì (ví dụ: "Câu B mở đoạn bằng thông tin nền: trước khi đến Trung Quốc học tập, anh ấy đã xác định định hướng phát triển của mình.").
       * Nêu rõ phân câu tiếp theo đóng vai trò tiếp nối/chuyển ý ra sao (ví dụ: "Câu C tiếp nối bằng cách nêu rõ mối quan tâm cụ thể của anh ấy là thương mại quốc tế và lý do muốn học thêm kiến thức.").
       * Nêu rõ phân câu kết lại vấn đề như thế nào (ví dụ: "Câu A kết lại bằng lựa chọn chuyên ngành liên quan đến thương mại, phù hợp với sở thích và nhu cầu đã nêu.").
       * Khẳng định tổng kết mạch logic: "Vì vậy, thứ tự BCA tạo thành mạch logic từ định hướng chung, đến sở thích và mong muốn học tập, rồi đến quyết định chọn chuyên ngành; thứ tự này khớp với đoạn văn tự nhiên."
     + correct_answer: Ghi rõ thứ tự 3 chữ cái viết hoa (ví dụ: "BCA", "CBA", KHÔNG cần ngoặc vuông []).
   - supplementary_vocab: Đúng 2 đến 3 từ vựng mới liên quan ngoài đề (word, pinyin, meaning).
   - grammar_points: 1 cấu trúc ngữ pháp liên kết câu xuất hiện trong bài:
     + structure_name: BẮT BUỘC ghi rõ tên cấu trúc (TUYỆT ĐỐI KHÔNG ĐỂ TRỐNG, ví dụ: "来……以前，……", "对……感兴趣", "不仅……而且……").
     + usage: Cách dùng ngắn gọn trọng tâm bằng tiếng Việt (TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường usage này vì ví dụ đã đặt riêng trong mảng examples).
     + examples: Đúng 2 ví dụ mới (hanzi, pinyin, meaning).

Kết quả trả về JSON đúng Schema 22.`;
}

function populateHSK4_Word_ArrangeSentences(sheet, wordsString, specificPrompt, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Sắp xếp thành câu hoàn chỉnh (HSK4) (Word)' ---");

  const useSpecific = specificPrompt && specificPrompt.indexOf("Schema 22") !== -1;
  const prompt = useSpecific ? specificPrompt : getPrompt_HSK4_Word_ArrangeSentences(wordsString);

  Logger.log("Gọi AI Schema 22 cho HSK4 Word Arrange Sentences...");
  let responseData = null;
  try {
    responseData = callGeminiWithSchema(prompt, 22);
  } catch (apiError) {
    Logger.log("Lỗi khi gọi AI cho HSK4 Word Arrange Sentences: " + apiError.message);
    sheet.getRange(2, 5).setValue("Lỗi gọi AI: " + apiError.message);
    return;
  }

  if (!responseData || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu questions hợp lệ từ AI.");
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

    // Cột C: DT (Điền Từ)
    sheet.getRange("C" + row).setValue("DT");

    // Cột D: TH (Thông hiểu)
    sheet.getRange("D" + row).setValue("TH");

    // Cột E: Đề bài câu hỏi
    sheet.getRange("E" + row).setValue("Sắp xếp thành câu hoàn chỉnh");

    // Cột F: Nội dung câu hỏi (để trống)
    sheet.getRange("F" + row).setValue("");

    // Cột G: Phương án câu hỏi gồm 3 phân câu A, B, C và tag [CBA] (đảm bảo đủ dấu kết thúc câu)
    var sA = ensureChineseEndPunctuation_((q.sentence_A || "").replace(/^[A-C][\.\:\s、]+/, "").trim());
    var sB = ensureChineseEndPunctuation_((q.sentence_B || "").replace(/^[A-C][\.\:\s、]+/, "").trim());
    var sC = ensureChineseEndPunctuation_((q.sentence_C || "").replace(/^[A-C][\.\:\s、]+/, "").trim());
    var orderTag = (q.correct_order || "").replace(/[\[\]]/g, "").trim().toUpperCase();

    var colGText = "A. " + sA + "\n" +
                   "B. " + sB + "\n" +
                   "C. " + sC + "\n\n" +
                   "[" + orderTag + "]";
    sheet.getRange("G" + row).setValue(colGText);

    // Cột H: Đáp án đúng (để trống vì đã gộp trong tag [CBA] ở Cột G)
    sheet.getRange("H" + row).setValue("");

    // Cột I: Hướng dẫn giải (Rich Text 4 mục)
    try {
      var expData = q.explanation_data || {};
      var subtitle = expData.subtitle || {};
      var detailedExp = expData.detailed_explanation || {};

      // Ghép 3 phân câu chữ Hán thành một đoạn theo thứ tự đúng
      var sentencesMap = { "A": sA, "B": sB, "C": sC };
      var orderedHanziList = [];
      for (var k = 0; k < orderTag.length; k++) {
        var letter = orderTag[k];
        if (sentencesMap[letter]) {
          orderedHanziList.push(sentencesMap[letter]);
        }
      }
      var hanziContent = orderedHanziList.length === 3
        ? orderedHanziList.join("")
        : ensureChineseEndPunctuation_(
            String(subtitle.full_sentence_hanzi || q.full_sentence || "")
              .replace(/\\n/g, "")
              .replace(/[\r\n]+/g, "")
              .trim()
          );

      // Chuẩn hóa nghĩa tiếng Việt: 3 câu xếp liền nhau thành một đoạn (thay vì xuống dòng)
      var rawTrans = (subtitle.translation || "").replace(/\\n/g, " ").trim();
      var cleanTransLines = rawTrans.split(/[\r\n]+/).map(function(line) {
        return line.replace(/^[A-C1-3][\.\:\s、\-]+/, "").trim();
      }).filter(function(line) { return line !== ""; });
      var translationContent = ensureVietnameseEndPunctuation_(
        cleanTransLines.length > 0
          ? cleanTransLines.join(" ").replace(/\s+/g, " ").trim()
          : rawTrans.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim(),
        hanziContent
      );

      var richTextData = {
        subtitleHeader: "1. Tạm dịch",
        showHanziLabel: true,
        hanziContent: hanziContent,
        highlightWord: "",
        showTranslationLabel: true,
        translationContent: translationContent,
        keywords: detailedExp.keywords || [],
        contentComparison: detailedExp.content_comparison || "",
        correctAnswerText: orderTag || (detailedExp.correct_answer || "").replace(/[\[\]]/g, "").trim(),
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
  sheet.getRange(startRow, 1, questions.length, numCols)
    .setVerticalAlignment("top")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  Logger.log("Hoàn thành điền dữ liệu dạng Sắp xếp thành câu hoàn chỉnh (HSK4) (Word).");
}
