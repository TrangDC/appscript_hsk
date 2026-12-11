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
   - Mỗi câu hỏi gồm một đoạn hội thoại đúng 4 LƯỢT LỜI (Nam - Nữ - Nam - Nữ hoặc Nữ - Nam - Nữ - Nam) và kèm 1 CÂU HỎI (问:).
   - Hội thoại tự nhiên, thực tế theo đúng ngữ cảnh đề thi HSK4.
   - Trong câu hỏi tiếng Trung bắt đầu bằng "问:", khi nhắc đến người đàn ông hoặc người phụ nữ trong hội thoại, BẮT BUỘC dùng "男的" và "女的" tương ứng; không dùng "男士" hoặc "女士".
   - QUY TẮC DẤU CÂU HỘI THOẠI: BẮT BUỘC mỗi lượt lời (男:, 女:) và câu hỏi (问:) PHẢI có đầy đủ dấu kết thúc câu tiếng Trung chuẩn ("。", "？" hoặc "！"). TUYỆT ĐỐI KHÔNG bỏ thiếu dấu chấm câu ở các lượt lời hội thoại.
   - Định dạng bắt buộc xuống dòng (TUYỆT ĐỐI KHÔNG viết dính liền trên 1 dòng, BẮT BUỘC mỗi lượt lời và câu hỏi nằm trên 1 dòng riêng biệt bằng ký tự xuống dòng):
     男: ...
     女: ...
     男: ...
     女: ...
     问: ...

2. PHƯƠNG ÁN LỰA CHỌN (options):
   - Đúng 4 phương án tiếng Trung (tương ứng A, B, C, D) cho mỗi câu hỏi.
   - Các phương án nhiễu phải hợp lý, tự nhiên, liên quan chặt chẽ đến ngữ cảnh của đoạn thoại.
   - QUY TẮC BẮT BUỘC VỀ DẤU CÂU PHƯƠNG ÁN (CHỈ ÁP DỤNG CHO 4 PHƯƠNG ÁN A, B, C, D): KHÔNG thêm dấu chấm (. hoặc 。) ở cuối các phương án A, B, C, D (kể cả trong options lẫn phần Phụ đề/HDG). Lưu ý: quy tắc này CHỈ áp dụng cho phương án A/B/C/D, tuyệt đối KHÔNG bỏ dấu chấm câu ở các lượt lời hội thoại (男:/女:/问:, Nam:/Nữ:/Câu hỏi:).
   - answer_index: Vị trí số của đáp án đúng (1 cho A, 2 cho B, 3 cho C, 4 cho D).

3. QUY TẮC BẮT BUỘC VỀ PHÂN BỔ ĐÁP ÁN ĐÚNG (CHỐNG TRÙNG LẶP & TUẦN TỰ):
   - Vị trí đáp án đúng (answer_index) giữa 5 câu BẮT BUỘC PHẢI ĐA DẠNG VÀ NGẪU NHIÊN:
     + Trong 5 câu hỏi PHẢI XUẤT HIỆN ít nhất 3 đến 4 vị trí khác nhau (ví dụ: [2, 4, 1, 3, 2], [3, 1, 4, 2, 1], [4, 2, 3, 1, 3], [1, 3, 2, 4, 2]).
   - CÁC ĐIỀU TUYỆT ĐỐI CẤM:
     + TUYỆT ĐỐI CẤM tất cả các câu cùng chọn 1 đáp án (ví dụ CẤM toàn bộ 5 câu đều là 1, hoặc toàn bộ là 2...).
     + TUYỆT ĐỐI CẤM một vị trí đáp án xuất hiện quá 2 lần trong bài 5 câu.
     + TUYỆT ĐỐI CẤM 2 câu liên tiếp có cùng một đáp án (ví dụ không được để câu 1 là 2 và câu 2 cũng là 2).
     + TUYỆT ĐỐI CẤM sinh đáp án theo thứ tự tuần tự tăng dần (như 1, 2, 3, 4, 1) hoặc giảm dần (như 4, 3, 2, 1, 4).

4. HƯỚNG DẪN GIẢI (explanation_data) theo chuẩn 4 mục HSK4:
   - LƯU Ý ĐẶC BIỆT: TUYỆT ĐỐI KHÔNG dùng ký tự markdown như * hoặc ** hoặc _ trong bất kỳ chuỗi văn bản nào (đặc biệt là translation và meaning) vì hệ thống đã tự động định dạng font chữ.
   - subtitle:
     + full_hanzi_script: Đầy đủ chữ Hán của đoạn thoại (4 lượt lời 男: ... 女: ... có đầy đủ dấu kết thúc câu 。/？/！), câu hỏi (问: ... kết thúc bằng ？) và các phương án (A. ... B. ... C. ... D. ... không có dấu chấm cuối).
     + full_vietnamese_script: Bản dịch tiếng Việt đầy đủ tương ứng (dùng Nam:, Nữ:, Câu hỏi: có đầy đủ dấu kết thúc câu ./?/!; các phương án A. - D. không có dấu chấm cuối; không dùng dấu *).
     (TUYỆT ĐỐI KHÔNG CÓ PINYIN ở Mục 1 Phụ đề này).
   - detailed_explanation:
     + keywords: Mảng từ khóa xuất hiện trong bài nghe (word, pinyin, meaning).
     + content_comparison: Phân tích chi tiết và đối chiếu nội dung. QUY TẮC BẮT BUỘC: Khi nhắc đến vai nói, PHẢI DÙNG CHUẨN XÁC CỤM TỪ "người đàn ông" và "người phụ nữ" (TUYỆT ĐỐI KHÔNG DÙNG "người nam", "người nữ", "A", "B"). Dẫn chứng nội dung người đàn ông/người phụ nữ nói để chứng minh đáp án đúng và lý do loại trừ phương án sai.
     + correct_answer: Ghi rõ chữ cái và nội dung đáp án đúng (ví dụ: "A. 国际贸易").
   - supplementary_vocab: Đúng 3 đến 5 từ vựng mới ngoài đề (word, pinyin, meaning).
   - grammar_points: 1 - 2 cấu trúc ngữ pháp có trong bài nghe:
     + structure_name: BẮT BUỘC ghi rõ tên cấu trúc ngữ pháp (TUYỆT ĐỐI KHÔNG ĐƯỢC ĐỂ TRỐNG, ví dụ: "根据 + danh từ/cụm danh từ + động từ", "除了……以外，还……").
     + usage: Cách dùng ngắn gọn trọng tâm bằng tiếng Việt (TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường usage này vì ví dụ đã đặt riêng trong mảng examples).
     + examples: Đúng 2 ví dụ mới (hanzi, pinyin, meaning).
     + note: Lưu ý nếu có (không bắt buộc).

Kết quả trả về JSON đúng Schema 18.`;
}

function populateHSK4_Word_ListenSelect(sheet, wordsString, specificPrompt, maDVKT, legacyReference) {
  Logger.log("--- BẮT ĐẦU: Xử lý dạng 'Nghe và chọn đáp án đúng (HSK4) (Word)' ---");

  // Ưu tiên prompt nội bộ để đảm bảo khớp 100% với Schema 18
  const useSpecific = specificPrompt && specificPrompt.indexOf("Schema 18") !== -1;
  const prompt = useSpecific ? specificPrompt : getPrompt_HSK4_Word_ListenSelect(wordsString);

  Logger.log("Gọi AI Schema 18 cho HSK4 Word Listen Select...");
  let responseData = null;
  try {
    responseData = callGeminiWithSchema(prompt, 18);
  } catch (apiError) {
    Logger.log("Lỗi khi gọi AI cho HSK4 Word Listen Select: " + apiError.message);
    sheet.getRange(2, 5).setValue("Lỗi gọi AI: " + apiError.message);
    return;
  }

  if (!responseData || !responseData.questions) {
    Logger.log("Lỗi: Không nhận được dữ liệu hợp lệ từ AI cho HSK4 Word Listen Select.");
    sheet.getRange(2, 5).setValue("Lỗi: Không nhận được dữ liệu questions hợp lệ từ AI.");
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

    // Cột F: Script thoại 4 lượt lời + câu hỏi (đã chuẩn hóa xuống dòng chuẩn)
    var cleanedScript = normalizeListeningScript_(q.script);
    sheet.getRange("F" + row).setValue(cleanedScript);

    // Cột G: 4 phương án (nối bằng xuống dòng, bỏ dấu chấm kết thúc câu)
    var optionsText = Array.isArray(q.options)
      ? q.options.map(function(opt) {
          return String(opt).replace(/\\n/g, "\n").trim().replace(/[\.。]+$/, "").trim();
        }).join("\n")
      : String(q.options || "").replace(/\\n/g, "\n").split("\n").map(function(line) {
          return line.trim().replace(/[\.。]+$/, "").trim();
        }).join("\n");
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
        hanziContent: normalizeListeningScript_(subtitle.full_hanzi_script || subtitle.full_hanzi || q.script),
        highlightWord: "",
        pinyinContent: subtitle.pinyin || "",
        showTranslationLabel: true,
        translationContent: normalizeVietnameseScript_(subtitle.full_vietnamese_script || subtitle.translation || ""),
        boldSpeakerLabels: true,
        keywords: detailedExp.keywords || [],
        contentComparison: detailedExp.content_comparison || "",
        correctAnswerText: detailedExp.correct_answer || detailedExp.correct_answer_text || ("Đáp án " + q.answer_index),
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

  Logger.log("Hoàn thành điền dữ liệu dạng Nghe và chọn đáp án đúng HSK4.");
}

/**
 * Chuẩn hóa kịch bản nghe tiếng Trung:
 * 1. Chuyển đổi literal "\n" hoặc "\\n" thành ký tự xuống dòng thực tế.
 * 2. Đảm bảo ngắt dòng trước các vai nói 男:, 女:, 问: nếu AI viết dính liền trên 1 dòng.
 * 3. Chuẩn hóa khoảng trắng đầu/cuối mỗi dòng, bỏ dấu chấm cuối ở các dòng phương án A/B/C/D.
 */
function normalizeListeningScript_(rawScript) {
  if (!rawScript) return "";
  var s = String(rawScript);
  // Thay thế chuỗi text "\n" do JSON escape hoặc AI sinh thành ký tự xuống dòng thực tế
  s = s.replace(/\\n/g, "\n");
  // Tách dòng trước các vai nói 男: / 女: / 问: nếu bị dính liền trên cùng 1 dòng
  s = s.replace(/([^\n])\s*(男\s*[:：])/g, "$1\n$2")
       .replace(/([^\n])\s*(女\s*[:：])/g, "$1\n$2")
       .replace(/([^\n])\s*(问\s*[:：])/g, "$1\n$2");
  // Tách dòng trước các nhãn phương án A. B. C. D. nếu có trong kịch bản
  s = s.replace(/([^\n])\s*([A-D]\s*[\.\:、])/g, "$1\n$2");
  // Loại bỏ khoảng trắng thừa từng dòng, đảm bảo đủ dấu kết thúc câu cho lượt thoại và bỏ dấu chấm cuối ở phương án A, B, C, D
  return s.split("\n")
          .map(function(line) {
            var trimmed = line.trim();
            if (/^问\s*[:：]/.test(trimmed)) {
              trimmed = trimmed.replace(/男士/g, "男的").replace(/女士/g, "女的");
              if (!/[？?。！!…]$/.test(trimmed)) {
                trimmed += "？";
              }
            } else if (/^(男|女)\s*[:：]/.test(trimmed)) {
              if (/\.$/.test(trimmed)) {
                trimmed = trimmed.replace(/\.+$/, "。");
              } else if (!/[。？！?!…]$/.test(trimmed)) {
                trimmed += "。";
              }
            } else if (/^[A-D]\s*[\.\:、]/.test(trimmed)) {
              trimmed = trimmed.replace(/[\.。]+$/, "").trim();
            }
            return trimmed;
          })
          .filter(function(line) { return line !== ""; })
          .join("\n");
}

/**
 * Chuẩn hóa bản dịch tiếng Việt kịch bản nghe:
 */
function normalizeVietnameseScript_(rawScript) {
  if (!rawScript) return "";
  var s = String(rawScript);
  s = s.replace(/\\n/g, "\n");
  // Tách dòng trước các vai nói Nam: / Nữ: / Câu hỏi: nếu bị dính liền
  s = s.replace(/([^\n])\s*(Nam\s*[:：])/gi, "$1\n$2")
       .replace(/([^\n])\s*(Nữ\s*[:：])/gi, "$1\n$2")
       .replace(/([^\n])\s*(Câu hỏi\s*[:：])/gi, "$1\n$2");
  s = s.replace(/([^\n])\s*([A-D]\s*[\.\:、])/g, "$1\n$2");
  return s.split("\n")
          .map(function(line) {
            var trimmed = line.trim();
            if (/^Câu hỏi\s*[:：]/i.test(trimmed)) {
              if (!/[?!.…？！。]$/.test(trimmed)) {
                trimmed += "?";
              }
            } else if (/^(Nam|Nữ)\s*[:：]/i.test(trimmed)) {
              if (!/[.?!…？！。]$/.test(trimmed)) {
                trimmed += ".";
              }
            } else if (/^[A-D]\s*[\.\:、]/.test(trimmed)) {
              trimmed = trimmed.replace(/[\.。]+$/, "").trim();
            }
            return trimmed;
          })
          .filter(function(line) { return line !== ""; })
          .join("\n");
}
