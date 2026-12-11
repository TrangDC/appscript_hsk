/**
 * File: HSK4_Word_Backfill_Cau6.gs
 * Công cụ bổ sung câu hỏi thứ 6 còn thiếu cho các file HSK4 (Word) đã chạy trước đó với 5 câu / 6 phương án.
 *
 * Cách chạy:
 * - Mở Apps Script của thư viện TocuhitingTrung
 * - Chọn hàm `backfillHsk4WordFillInBlankMissingQuestion` và bấm Run.
 * - Hàm tự động bỏ qua các file đã có đủ 6 câu. Nếu có nhiều file và chạm giới hạn thời gian (~4.5 phút),
 *   chỉ cần bấm Run lại để tiếp tục xử lý nốt các file còn lại.
 */

const HSK4_BACKFILL_VOCAB_SHEET_ID = "1lpyI2gfgEObh8PiPewZ0qhXN0eN5q6OYpmzXqnMQg0Y";
const HSK4_BACKFILL_TARGET_FOLDER_ID = "1IPrDMAHQ33HWVYAlEx5kYzuAvYA1IhU2";
const HSK4_BACKFILL_VOCAB_TABS = ["HSK4 (3.0) Q1", "HSK4 (3.0) Q2"];
const HSK4_BACKFILL_MAX_RUNTIME_MS = 270000; // 4.5 phút (tránh timeout 6 phút của Apps Script)

/**
 * Hàm chính: Quét toàn bộ file Google Sheet trong folder và bổ sung câu hỏi thứ 6 còn thiếu.
 */
function backfillHsk4WordFillInBlankMissingQuestion(folderId, vocabSheetId) {
  var startTime = Date.now();
  var targetFolderId = folderId || HSK4_BACKFILL_TARGET_FOLDER_ID;
  var sourceVocabSheetId = vocabSheetId || HSK4_BACKFILL_VOCAB_SHEET_ID;

  Logger.log("=== BẮT ĐẦU BỔ SUNG CÂU THỨ 6 CHO HSK4 WORD (CHỌN TỪ ĐIỀN CHỖ TRỐNG) ===");
  Logger.log("Folder đích: " + targetFolderId);
  Logger.log("Sheet từ vựng: " + sourceVocabSheetId);

  var vocabLookup = buildHsk4VocabLookup_(sourceVocabSheetId, HSK4_BACKFILL_VOCAB_TABS);
  Logger.log("Đã nạp từ vựng cho " + Object.keys(vocabLookup.byLesson).length + " bài học.");

  var rootFolder = DriveApp.getFolderById(targetFolderId);
  var files = collectSpreadsheetsInFolder_(rootFolder);
  Logger.log("Tìm thấy tổng cộng " + files.length + " file Google Sheets trong folder.");

  var summary = {
    totalFiles: files.length,
    updatedCount: 0,
    skippedCount: 0,
    errorCount: 0,
    stoppedEarlyForTime: false,
    details: []
  };

  for (var i = 0; i < files.length; i++) {
    if (Date.now() - startTime > HSK4_BACKFILL_MAX_RUNTIME_MS) {
      summary.stoppedEarlyForTime = true;
      Logger.log("Tạm dừng an toàn để tránh timeout 6 phút. Hãy chạy lại hàm để xử lý tiếp các file còn lại.");
      break;
    }

    var file = files[i];
    var fileName = file.getName();
    try {
      var result = backfillSingleHsk4FillBlankFile_(file, vocabLookup);
      summary.details.push(fileName + ": " + result.status + (result.note ? " (" + result.note + ")" : ""));
      if (result.status === "UPDATED") {
        summary.updatedCount++;
      } else if (result.status === "SKIPPED") {
        summary.skippedCount++;
      } else {
        summary.errorCount++;
      }
      Logger.log("[" + (i + 1) + "/" + files.length + "] " + fileName + " -> " + result.status + (result.note ? " | " + result.note : ""));
    } catch (err) {
      summary.errorCount++;
      summary.details.push(fileName + ": ERROR (" + err.message + ")");
      Logger.log("[" + (i + 1) + "/" + files.length + "] LỖI ở file '" + fileName + "': " + err.message);
    }
  }

  Logger.log("=== KẾT THÚC BỔ SUNG ===");
  Logger.log("Tổng file: " + summary.totalFiles + " | Đã bổ sung: " + summary.updatedCount + " | Bỏ qua: " + summary.skippedCount + " | Lỗi: " + summary.errorCount);
  if (summary.stoppedEarlyForTime) {
    Logger.log("LƯU Ý: Còn file chưa chạy hết do giới hạn thời gian. Vui lòng bấm Run lại, các file đã đủ 6 câu sẽ tự động bỏ qua.");
  }

  return summary;
}

/**
 * Xử lý bổ sung câu 6 cho 1 file Google Sheet.
 */
function backfillSingleHsk4FillBlankFile_(file, vocabLookup) {
  var ss = SpreadsheetApp.openById(file.getId());
  var sheet = findHsk4FillBlankSheet_(ss);
  if (!sheet) {
    return { status: "SKIPPED", note: "Không có tab Chọn từ cần điền (HSK4) (Word)" };
  }

  var values = sheet.getRange("A2:I7").getDisplayValues();
  var row7HasDialogue = String(values[5][5] || "").trim() !== "";
  var row7HasAnswer = String(values[5][7] || "").trim() !== "";
  if (row7HasDialogue && row7HasAnswer) {
    return { status: "SKIPPED", note: "Đã có đủ 6 câu (dòng 7 đã có dữ liệu)" };
  }

  // Kiểm tra 5 dòng hiện tại (dòng 2 -> 6)
  var existingDialogues = [];
  var usedIndices = [];
  var maDVKT = "";
  for (var r = 0; r < 5; r++) {
    if (!maDVKT && String(values[r][0] || "").trim()) {
      maDVKT = String(values[r][0]).trim();
    }
    var dlg = String(values[r][5] || "").trim();
    var ansRaw = String(values[r][7] || "").trim();
    if (!dlg || !ansRaw) {
      return { status: "SKIPPED", note: "Dòng " + (r + 2) + " chưa có dữ liệu câu hỏi/đáp án (không phải dạng 5 câu tiêu chuẩn)" };
    }
    existingDialogues.push(dlg);
    var ansNum = parseInt(ansRaw, 10);
    if (!isNaN(ansNum)) {
      usedIndices.push(ansNum);
    }
  }

  // Đọc học liệu 6 từ A-F ở ô B2
  var hocLieuRaw = String(values[0][1] || "").trim();
  var choicesList = parseHocLieuChoicesFromCell_(hocLieuRaw);
  if (choicesList.length !== 6) {
    return { status: "ERROR", note: "Cột B không có đủ 6 lựa chọn A-F (tìm thấy " + choicesList.length + ")" };
  }

  // Xác định đúng 1 chỉ số còn thiếu trong [1..6]
  var missingIndices = [];
  for (var idx = 1; idx <= 6; idx++) {
    if (usedIndices.indexOf(idx) === -1) {
      missingIndices.push(idx);
    }
  }
  if (missingIndices.length !== 1) {
    return { status: "ERROR", note: "Không xác định được duy nhất 1 đáp án còn thiếu (đã dùng: [" + usedIndices.join(",") + "], thiếu: [" + missingIndices.join(",") + "])" };
  }

  var missingIndex = missingIndices[0];
  var labels = ["A", "B", "C", "D", "E", "F"];
  var missingLabel = labels[missingIndex - 1];
  var missingChoice = choicesList[missingIndex - 1];
  var missingWord = missingChoice.word;

  // Lấy danh sách nghĩa tiếng Việt A-F từ Cột I dòng 2 để đồng bộ 100% với 5 câu cũ
  var existingMeaningLines = extractHocLieuMeaningBlockFromCellI_(values[0][8]);

  // Tìm từ vựng bài học tương ứng từ Sheet từ vựng HSK4 Q1/Q2
  var lessonNum = detectLessonNumber_(file.getName(), maDVKT, vocabLookup);
  var lessonVocabList = (lessonNum && vocabLookup.byLesson[lessonNum]) ? vocabLookup.byLesson[lessonNum] : [];
  var wordsString = lessonVocabList.length > 0
    ? lessonVocabList.join(", ")
    : choicesList.map(function(c) { return c.word; }).join(", ");

  // Gọi AI Schema 24 sinh đúng 1 câu hỏi thứ 6
  var prompt = getPrompt_HSK4_Word_FillInBlank_SingleMissing_({
    hocLieuRaw: hocLieuRaw,
    missingLabel: missingLabel,
    missingIndex: missingIndex,
    missingWord: missingWord,
    existingDialogues: existingDialogues,
    wordsString: wordsString,
    existingMeaningLines: existingMeaningLines
  });

  var q = null;
  var lastErr = "";
  for (var attempt = 1; attempt <= 3; attempt++) {
    try {
      var reqPrompt = !lastErr
        ? prompt
        : prompt + "\n\nLẦN TRƯỚC KHÔNG HỢP LỆ (" + lastErr + "). Hãy tạo lại đúng Schema 24 cho từ '" + missingWord + "' (nhãn " + missingLabel + ", chỉ số " + missingIndex + ").";
      var res = callGeminiWithSchema(reqPrompt, 24);
      var checkErr = validateSingleBackfillQuestion_(res, missingWord);
      if (!checkErr) {
        q = res;
        break;
      }
      lastErr = checkErr;
    } catch (apiErr) {
      lastErr = apiErr.message;
    }
  }

  if (!q) {
    return { status: "ERROR", note: "Gọi AI thất bại sau 3 lần: " + lastErr };
  }

  // Ghi bổ sung dòng 7 và gộp lại Cột B (B2:B7)
  var targetRow = 7;

  // Copy định dạng viền/font từ dòng 6 sang dòng 7 để đồng bộ giao diện
  sheet.getRange("A6:I6").copyTo(sheet.getRange("A7:I7"), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);

  // Mở merge B2:B6 rồi merge lại B2:B7 giữ nguyên nội dung B2
  var colBRange = sheet.getRange("B2:B7");
  colBRange.breakApart();
  colBRange.merge()
    .setValue(hocLieuRaw)
    .setVerticalAlignment("top")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  if (maDVKT) {
    sheet.getRange("A" + targetRow).setValue(maDVKT);
  }
  sheet.getRange("C" + targetRow).setValue("TN");
  sheet.getRange("D" + targetRow).setValue("TH");

  var cleanDialogue = cleanDialogueWithParentheses_(q.dialogue, missingWord);
  sheet.getRange("F" + targetRow).setValue(cleanDialogue);
  sheet.getRange("G" + targetRow).setValue(6);
  sheet.getRange("H" + targetRow).setValue(missingIndex);

  // Render Cột I (Rich Text 4 mục đồng bộ hoàn toàn với 5 câu cũ)
  var expData = q.explanation_data || {};
  var subtitle = expData.subtitle || {};
  var detailedExp = expData.detailed_explanation || {};
  var labelText = missingLabel + ". " + missingWord;

  var hanziDialogue = String(subtitle.dialogue_hanzi || subtitle.full_hanzi || "");
  var translationDialogue = String(subtitle.translation || "");

  var richTextData = {
    subtitleHeader: "1. Tạm dịch",
    showHanziLabel: true,
    hanziContent: appendHsk4FillBlankChoices_(hanziDialogue, hocLieuRaw),
    highlightWord: subtitle.target_word || missingWord,
    showTranslationLabel: true,
    translationContent: capitalizeVietnameseOptionLines_(
      appendHsk4FillBlankChoices_(translationDialogue, existingMeaningLines)
    ),
    boldSpeakerLabels: true,
    keywords: detailedExp.keywords || [],
    contentComparison: detailedExp.content_comparison || "",
    correctAnswerText: labelText,
    supplementaryVocab: expData.supplementary_vocab || [],
    grammarPoints: expData.grammar_points || []
  };

  var richTextValue = buildHsk4RichTextExplanation_(richTextData);
  sheet.getRange("I" + targetRow).setRichTextValue(richTextValue);

  sheet.getRange("A7:I7")
    .setVerticalAlignment("top")
    .setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

  return {
    status: "UPDATED",
    note: "Đã bổ sung câu 6 cho đáp án " + missingLabel + ". " + missingWord + " (Bài " + (lessonNum || "?") + ")"
  };
}

/**
 * Prompt sinh bổ sung đúng 1 câu hỏi cho từ còn thiếu (Schema 24).
 */
function getPrompt_HSK4_Word_FillInBlank_SingleMissing_(ctx) {
  return `Bạn là chuyên gia khảo thí Tiếng Trung HSK4.
Nhiệm vụ: Tạo ĐÚNG 1 CÂU HỎI bổ sung (câu số 6) cho bài tập "Chọn từ cần điền vào chỗ trống" (HSK4) (Word).

HỌC LIỆU 6 TỪ HIỆN CÓ CỦA BÀI:
${ctx.hocLieuRaw}

TỪ CẦN TẠO CÂU HỎI BỔ SUNG (BẮT BUỘC DÙNG TỪ NÀY LÀM ĐÁP ÁN ĐÚNG):
- Nhãn: ${ctx.missingLabel}
- Vị trí số nguyên (answer_index): ${ctx.missingIndex}
- Từ vựng chữ Hán (correct_word): ${ctx.missingWord}

DANH SÁCH TỪ VỰNG CÙNG BÀI HỌC ĐỂ THAM KHẢO NGỮ CẢNH:
${ctx.wordsString}

5 CÂU HỎI ĐÃ CÓ TRONG BÀI (KHÔNG ĐƯỢC LẶP LẠI TÌNH HUỐNG/CÂU HỎI):
${ctx.existingDialogues.map(function(d, idx) { return (idx + 1) + ".\n" + d; }).join("\n\n")}

YÊU CẦU BẮT BUỘC:
1. CÂU HỎI (dialogue):
   - Tạo đúng 1 cặp hội thoại 2 lượt lời tự nhiên, thực tế ở trình độ HSK4 (A: ... \\n B: ...).
   - Một trong hai lượt thoại chứa CHỖ TRỐNG CẦN ĐIỀN ĐƯỢC ĐÁNH DẤU BẰNG CẶP NGOẶC ĐƠN ( ) tương ứng vị trí điền từ "${ctx.missingWord}".
   - Ví dụ định dạng:
     A: 你女儿毕业了吗？
     B: 她今年大学( )了，现在在找工作。
   - TUYỆT ĐỐI KHÔNG dùng dấu gạch dưới hay ngoặc vuông, BẮT BUỘC dùng ngoặc đơn ( ) làm chỗ trống.
   - QUY TẮC DẤU KẾT THÚC CÂU: BẮT BUỘC mỗi lượt thoại (A:, B:) PHẢI có đầy đủ dấu kết thúc câu tiếng Trung chuẩn ("。", "？" hoặc "！").
   - answer_index: BẮT BUỘC là ${ctx.missingIndex}.
   - correct_label: BẮT BUỘC là "${ctx.missingLabel}".
   - correct_word: BẮT BUỘC là "${ctx.missingWord}".

2. HƯỚNG DẪN GIẢI (explanation_data) theo chuẩn 4 mục HSK4:
   - LƯU Ý ĐẶC BIỆT:
     + TUYỆT ĐỐI KHÔNG dùng ký tự markdown như * hoặc ** hoặc _ trong bất kỳ chuỗi văn bản nào.
     + Mọi câu hoàn chỉnh trong dialogue_hanzi, translation (các lượt thoại A:, B:) và grammar_points.examples BẮT BUỘC có đầy đủ dấu kết thúc câu chuẩn ("。", "？", "！" cho tiếng Trung; ".", "?", "!" cho tiếng Việt).
   - subtitle:
     + dialogue_hanzi: Cặp thoại hoàn chỉnh đã điền từ "${ctx.missingWord}" vào chỗ trống (dùng A: ... \\n B: ...).
     + target_word: "${ctx.missingWord}".
     + translation: Bản dịch tiếng Việt hoàn chỉnh của cặp thoại (dùng A: ... \\n B: ...)${ctx.existingMeaningLines ? "" : ", kèm nghĩa 6 phương án A. - F. viết hoa chữ cái đầu"}.
     (TUYỆT ĐỐI KHÔNG CÓ PINYIN ở Mục 1 này).
   - detailed_explanation:
     + keywords: Mảng các từ khóa quan trọng (word, pinyin, meaning).
     + content_comparison: Giải thích ngắn gọn bằng tiếng Việt lý do vì sao chọn điền từ "${ctx.missingWord}", ngữ cảnh và sự kết hợp từ.
     + correct_answer: "${ctx.missingLabel}. ${ctx.missingWord}".
   - supplementary_vocab: Đúng 2 từ vựng mới ngoài đề (word, pinyin, meaning).
   - grammar_points: 1 cấu trúc ngữ pháp xuất hiện trong cặp thoại:
     + structure_name: BẮT BUỘC ghi rõ tên cấu trúc (TUYỆT ĐỐI KHÔNG ĐỂ TRỐNG).
     + usage: Cách dùng ngắn gọn trọng tâm bằng tiếng Việt (TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường usage này vì ví dụ đã đặt riêng trong mảng examples).
     + examples: Đúng 2 ví dụ (hanzi, pinyin, meaning).
     + note: Lưu ý nếu có (không bắt buộc).

Kết quả trả về JSON đúng Schema 24.`;
}

function validateSingleBackfillQuestion_(q, missingWord) {
  if (!q || typeof q !== "object") return "JSON rỗng.";
  if (!q.dialogue || !String(q.dialogue).trim()) return "Thiếu dialogue.";
  var cleaned = cleanDialogueWithParentheses_(q.dialogue, missingWord);
  if (cleaned.indexOf("( )") === -1) return "dialogue không có chỗ trống ( ).";
  if (!q.explanation_data || !q.explanation_data.subtitle) return "Thiếu explanation_data.subtitle.";
  return "";
}

function findHsk4FillBlankSheet_(ss) {
  var exact = ss.getSheetByName("Chọn từ cần điền vào chỗ trống (HL) (HSK4) (Word)");
  if (exact) return exact;
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var name = sheets[i].getName();
    if (name.indexOf("Chọn từ cần điền vào chỗ trống") !== -1 && name.indexOf("HSK4") !== -1) {
      return sheets[i];
    }
  }
  return null;
}

function parseHocLieuChoicesFromCell_(hocLieuRaw) {
  var expectedLabels = ["A", "B", "C", "D", "E", "F"];
  var map = {};
  String(hocLieuRaw || "")
    .replace(/\\n/g, "\n")
    .split(/[\r\n]+/)
    .forEach(function(line) {
      var m = line.trim().match(/^([A-F])\s*[\.、:]\s*(.+)$/i);
      if (m) {
        map[m[1].toUpperCase()] = m[2].trim();
      }
    });

  var result = [];
  expectedLabels.forEach(function(label) {
    if (map[label]) {
      result.push({ label: label, word: map[label] });
    }
  });
  return result;
}

function extractHocLieuMeaningBlockFromCellI_(cellIText) {
  if (!cellIText) return "";
  var text = String(cellIText);
  var viIdx = text.indexOf("Nghĩa tiếng Việt:");
  var subSection = viIdx !== -1 ? text.substring(viIdx) : text;
  var sec2Idx = subSection.indexOf("2. Giải thích chi tiết");
  if (sec2Idx !== -1) {
    subSection = subSection.substring(0, sec2Idx);
  }

  var expectedLabels = ["A", "B", "C", "D", "E", "F"];
  var map = {};
  subSection.split(/[\r\n]+/).forEach(function(line) {
    var m = line.trim().match(/^([A-F])\s*[\.、]\s*(.+)$/i);
    if (m) {
      map[m[1].toUpperCase()] = m[2].trim();
    }
  });

  var lines = [];
  expectedLabels.forEach(function(label) {
    if (map[label]) {
      lines.push(label + ". " + map[label]);
    }
  });
  return lines.length === 6 ? lines.join("\n") : "";
}

function collectSpreadsheetsInFolder_(folder) {
  var result = [];
  var fileIter = folder.getFilesByType(MimeType.GOOGLE_SHEETS);
  while (fileIter.hasNext()) {
    result.push(fileIter.next());
  }
  // Quét thêm thư mục con cấp 1 (nếu folder chia Q1 / Q2)
  var subIter = folder.getFolders();
  while (subIter.hasNext()) {
    var subFolder = subIter.next();
    var subFiles = subFolder.getFilesByType(MimeType.GOOGLE_SHEETS);
    while (subFiles.hasNext()) {
      result.push(subFiles.next());
    }
  }
  result.sort(function(a, b) {
    var numA = parseInt(detectLessonNumber_(a.getName(), "", null) || "999", 10);
    var numB = parseInt(detectLessonNumber_(b.getName(), "", null) || "999", 10);
    if (numA !== numB) return numA - numB;
    return a.getName().localeCompare(b.getName());
  });
  return result;
}

function buildHsk4VocabLookup_(vocabSheetId, tabNames) {
  var byLesson = {};
  var lessonByMaDVKT = {};

  try {
    var ss = SpreadsheetApp.openById(vocabSheetId);
    tabNames.forEach(function(tabName) {
      var sheet = ss.getSheetByName(tabName);
      if (!sheet) {
        Logger.log("Cảnh báo: Không tìm thấy tab từ vựng '" + tabName + "'");
        return;
      }
      var allValues = sheet.getDataRange().getDisplayValues();
      if (allValues.length < 2) return;

      var headers = allValues[0].map(function(h) {
        return String(h || "").trim().toLowerCase();
      });
      var idxBai = headers.indexOf("stt bài");
      var idxTuVung = headers.indexOf("từ vựng");
      var idxMaDVKT = headers.indexOf("mã đvkt");

      if (idxBai === -1 || idxTuVung === -1) {
        Logger.log("Cảnh báo: Tab '" + tabName + "' thiếu cột 'STT bài' hoặc 'Từ vựng'.");
        return;
      }

      var currentLesson = "";
      for (var r = 1; r < allValues.length; r++) {
        var row = allValues[r];
        var baiRaw = String(row[idxBai] || "").trim();
        if (baiRaw) {
          var m = baiRaw.match(/\d+/);
          if (m) currentLesson = String(parseInt(m[0], 10));
        }
        if (!currentLesson) continue;

        if (!byLesson[currentLesson]) {
          byLesson[currentLesson] = [];
        }
        var word = String(row[idxTuVung] || "").trim();
        if (word && byLesson[currentLesson].indexOf(word) === -1) {
          byLesson[currentLesson].push(word);
        }
        if (idxMaDVKT !== -1) {
          var ma = String(row[idxMaDVKT] || "").trim();
          if (ma && !lessonByMaDVKT[ma]) {
            lessonByMaDVKT[ma] = currentLesson;
          }
        }
      }
    });
  } catch (e) {
    Logger.log("Cảnh báo khi đọc sheet từ vựng: " + e.message);
  }

  return {
    byLesson: byLesson,
    lessonByMaDVKT: lessonByMaDVKT
  };
}

function detectLessonNumber_(fileName, maDVKT, vocabLookup) {
  if (maDVKT && vocabLookup && vocabLookup.lessonByMaDVKT[maDVKT]) {
    return vocabLookup.lessonByMaDVKT[maDVKT];
  }
  var name = String(fileName || "");
  var m = name.match(/(?:bài|bai|lesson)\s*(\d{1,2})(?!\d)/i)
    || name.match(/HSK\s*4.*?\s*-\s*(\d{1,2})(?!\d)/i)
    || name.match(/\bB(\d{1,2})(?!\d)/i);
  if (m) {
    return String(parseInt(m[1], 10));
  }
  return "";
}
