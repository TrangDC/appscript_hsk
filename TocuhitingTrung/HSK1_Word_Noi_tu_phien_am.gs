function getPrompt_HSK1_MatchPinyin(wordsString) {
  return `Bạn là chuyên gia soạn đề thi HSK1.
Nhiệm vụ: Tạo 1 bài tập "Nối từ với phiên âm" gồm 4 cặp từ vựng từ danh sách: ${wordsString}

Yêu cầu:
1. Chọn 4 từ vựng đơn.
2. Đảo lộn thứ tự 4 phiên âm.
3. answer_string nối vị trí chữ Hán (1,2,3,4) với vị trí phiên âm đúng (1,2,3,4). Mỗi cặp nối đúng cách nhau bởi dấu phẩy. Ví dụ: 12,24,31,43
4. Với mỗi cặp từ, hãy viết 1 câu giải thích vào trường "explanation" theo mẫu:
- [Từ Hán] phiên âm là [pinyin], có nghĩa là "[nghĩa]"`;
}

function populateHSK1_MatchPinyin(sheet, wordsString, specificPrompt, maDVKT, legacyReference) {
  Logger.log("Đang tạo dữ liệu cho: " + sheet.getName());
  
  var legacyItems = getLegacyItemsByExerciseType_(legacyReference, "word_match_pinyin");
  const basePrompt = getPrompt_HSK1_MatchPinyin(wordsString);
  const prompt = basePrompt + buildGenericPromptSuffix_(legacyItems, "- Không được lặp lại bộ từ ghép nối, thứ tự nối hoặc phương án cũ quá giống nhau.\n");
  let data = callGeminiWithSchema(prompt, 2);
  let candidateItems = [
    buildComparableItem_(
      "word_match_pinyin",
      "Nối từ với phiên âm thích hợp",
      "",
      data.pairs.map(p => p.word).join("\n") + "\n---\n" + data.shuffled_pinyins.join("\n"),
      data.answer_string
    )
  ];
  let duplicates = findDuplicateComparableItems_(candidateItems, legacyItems);
  if (duplicates.length > 0) {
    Logger.log("Phát hiện trùng ở dạng nối pinyin. Thử sinh lại 1 lần.");
    data = callGeminiWithSchema(
      basePrompt + buildGenericPromptSuffix_(legacyItems, "- Đây là lần sinh lại. Không được lặp lại bộ từ và sơ đồ nối cũ.\n"),
      2
    );
  }

  const row = 2; 

  // Điền C, D, E
  sheet.getRange("A" + row).setValue(maDVKT); 
  sheet.getRange("C" + row).setValue("N");
  sheet.getRange("D" + row).setValue("NB");
  sheet.getRange("E" + row).setValue("Nối từ với phiên âm thích hợp");

  // Điền G: Chữ Hán + ---- + Phiên âm
  let wordsPart = data.pairs.map(p => p.word).join("\n");
  let pinyinsPart = data.shuffled_pinyins.join("\n");
  sheet.getRange("G" + row).setValue(wordsPart + "\n---\n" + pinyinsPart);

  // Điền H: Đáp án
  sheet.getRange("H" + row).setValue(data.answer_string);

  // --- SỬA CỘT I: LẤY TỪNG CÂU GIẢI THÍCH VÀ NỐI DÒNG ---
  let solutionLines = data.pairs.map(p => p.explanation).join("\n");
  sheet.getRange("I" + row).setValue(solutionLines);

  // Format và Kẻ viền
  let tableRange = sheet.getRange(1, 1, 2, 9);
  tableRange.setBorder(true, true, true, true, true, true, "black", SpreadsheetApp.BorderStyle.SOLID);

  sheet.getRange("C" + row + ":D" + row).setHorizontalAlignment("center");
  sheet.getRange("H" + row).setHorizontalAlignment("center");
  sheet.getRange("G" + row).setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP).setVerticalAlignment("top");

  Logger.log("Hoàn thành Dạng 2 HSK1.");
}