function summarizeLegacyReferenceForLog_(legacyReference) {
  if (!legacyReference) {
    return null;
  }

  var questionBankSummary = {};
  var questionBankByType = legacyReference.questionBankByType || {};
  var exerciseTypes = Object.keys(questionBankByType);

  for (var i = 0; i < exerciseTypes.length; i++) {
    var exerciseType = exerciseTypes[i];
    var bucket = questionBankByType[exerciseType];
    questionBankSummary[exerciseType] = {
      groupCount: bucket.groupCount,
      itemCount: bucket.itemCount,
      titles: bucket.titles
    };
  }

  return {
    spreadsheetId: legacyReference.spreadsheetId,
    spreadsheetName: legacyReference.spreadsheetName,
    sheetName: legacyReference.sheetName,
    headerRowNumber: legacyReference.headerRowNumber,
    blockCount: legacyReference.blockCount,
    groupCount: legacyReference.groupCount,
    questionBankSummary: questionBankSummary
  };
}

function getLegacyItemsByExerciseType_(legacyReference, exerciseType) {
  if (!legacyReference || !legacyReference.questionBankByType || !legacyReference.questionBankByType[exerciseType]) {
    return [];
  }

  return legacyReference.questionBankByType[exerciseType].items || [];
}

function buildComparableItem_(exerciseType, title, content, options, answer) {
  return {
    exerciseType: exerciseType || "",
    title: title || "",
    content: content || "",
    options: options || "",
    answer: answer || "",
    fingerprint: normalizeLegacyTextForComparison_([
      exerciseType || "",
      title || "",
      content || "",
      options || "",
      answer || ""
    ].join(" | "))
  };
}

function summarizeLegacyItemForPrompt_(item) {
  var parts = [];
  if (item.title) {
    parts.push("Đề bài: " + item.title);
  }
  if (item.transcriptText) {
    parts.push("Transcript cũ: " + item.transcriptText);
  }
  if (item.content) {
    parts.push("Nội dung: " + item.content);
  }
  if (item.options) {
    parts.push("Phương án/Học liệu: " + item.options);
  }
  if (item.answer) {
    parts.push("Đáp án: " + item.answer);
  }
  return parts.join(" | ");
}

function buildPromptSuffixFromLegacyItems_(legacyItems, maxItems, instructionLines) {
  if (!legacyItems || legacyItems.length === 0) {
    return "";
  }

  var lines = [];
  var limit = Math.min(legacyItems.length, maxItems || 6);
  for (var i = 0; i < limit; i++) {
    lines.push((i + 1) + ". " + summarizeLegacyItemForPrompt_(legacyItems[i]));
  }

  return "\n\n+ YÊU CẦU CHỐNG TRÙNG:\n"
    + instructionLines.join("\n") + "\n"
    + "- Các mẫu cũ cần tránh:\n"
    + lines.join("\n");
}

function buildGenericPromptSuffix_(legacyItems, instructions) {
  if (!legacyItems || legacyItems.length === 0) {
    return "";
  }

  var lines = [];
  var maxItems = Math.min(legacyItems.length, 6);
  for (var i = 0; i < maxItems; i++) {
    lines.push((i + 1) + ". " + summarizeLegacyItemForPrompt_(legacyItems[i]));
  }

  return "\n\n+ YÊU CẦU CHỐNG TRÙNG:\n"
    + (instructions || "- Không được lặp lại các mẫu câu cũ hoặc các biến thể quá gần của chúng.\n")
    + "- Các mẫu cũ cần tránh:\n"
    + lines.join("\n");
}

function buildGrammarConversationPromptSuffix_(legacyItems, isRetry) {
  return buildPromptSuffixFromLegacyItems_(legacyItems, 6, [
    "- KHÔNG được lặp lại cặp hội thoại, vị trí chỗ trống, hoặc đáp án cũ dưới đây.",
    "- Hãy đổi điểm ngữ pháp được khai thác, đổi chủ thể nói, đổi ngữ cảnh hội thoại và đổi câu còn lại trong cặp thoại.",
    "- Nếu bắt buộc dùng lại cùng điểm ngữ pháp, phải đổi rõ khung câu, từ khóa và tình huống giao tiếp.",
    isRetry ? "- Đây là lần sinh lại. Ưu tiên chọn một cấu trúc hội thoại khác hẳn các mẫu cũ." : "- Tránh tạo các biến thể chỉ thay 1 đến 2 từ nhưng giữ nguyên khung hội thoại cũ."
  ]);
}

function buildGrammarTrueFalsePromptSuffix_(legacyItems, isRetry) {
  return buildPromptSuffixFromLegacyItems_(legacyItems, 6, [
    "- KHÔNG được lặp lại câu ngữ pháp, mệnh đề khẳng định/phủ định, hoặc đáp án Đúng/Sai cũ dưới đây.",
    "- Hãy đổi điểm ngữ pháp, đổi chủ ngữ, đổi vị ngữ, và đổi bối cảnh sử dụng câu để tránh trùng.",
    "- Không tạo biến thể quá gần chỉ bằng cách đảo 1 từ, thêm 1 phó từ, hoặc thay rất ít thành phần câu.",
    isRetry ? "- Đây là lần sinh lại. Ưu tiên chọn mẫu câu và điểm ngữ pháp khác hẳn các câu đã có." : "- Nếu cần dùng lại cùng dạng ngữ pháp, phải đổi mạnh nội dung câu và logic đánh giá Đúng/Sai."
  ]);
}

function buildGrammarArrangePromptSuffix_(legacyItems, isRetry) {
  return buildPromptSuffixFromLegacyItems_(legacyItems, 6, [
    "- KHÔNG được lặp lại bộ thành phần xáo trộn, trật tự sắp xếp, hoặc câu hoàn chỉnh cũ dưới đây.",
    "- Hãy đổi điểm ngữ pháp, đổi cụm từ nòng cốt, và đổi khung câu để bộ xáo trộn khác rõ rệt.",
    "- Không chỉ thay vài từ đồng vai trò trong khi vẫn giữ nguyên cấu trúc sắp xếp cũ.",
    isRetry ? "- Đây là lần sinh lại. Ưu tiên tạo một mẫu trật tự câu khác hẳn bộ cũ." : "- Nếu dùng lại cùng điểm ngữ pháp, phải đổi rõ thành phần câu và cách xáo trộn."
  ]);
}

function buildGrammarListenPromptSuffix_(legacyItems, isRetry) {
  return buildPromptSuffixFromLegacyItems_(legacyItems, 6, [
    "- KHÔNG được lặp lại transcript nghe, phương án lựa chọn, hoặc đáp án cũ dưới đây.",
    "- Hãy đổi điểm ngữ pháp, đổi câu nghe, đổi cặp phương án gây nhiễu và đổi bối cảnh sử dụng câu.",
    "- Không tạo transcript mới chỉ là biến thể rất gần của câu nghe cũ.",
    isRetry ? "- Đây là lần sinh lại. Ưu tiên chọn transcript và điểm ngữ pháp khác hẳn mẫu cũ." : "- Nếu dùng lại cùng điểm ngữ pháp, phải đổi mạnh nội dung nghe và bộ phương án."
  ]);
}

function buildGrammarFillWordPositionPromptSuffix_(legacyItems, isRetry) {
  return buildPromptSuffixFromLegacyItems_(legacyItems, 6, [
    "- KHÔNG được lặp lại câu điền vị trí A,B,C,D, từ cần điền, hoặc đáp án cũ dưới đây.",
    "- Hãy đổi điểm ngữ pháp, đổi câu nền, đổi vai trò của từ cần điền và đổi vị trí đúng trong bốn chỗ trống.",
    "- Không tạo biến thể quá gần chỉ bằng cách thay rất ít từ nhưng giữ nguyên khung A,B,C,D.",
    isRetry ? "- Đây là lần sinh lại. Ưu tiên chọn câu nền khác hẳn và vị trí đáp án khác mẫu cũ." : "- Nếu dùng lại cùng loại từ hoặc cùng điểm ngữ pháp, phải đổi mạnh cấu trúc câu."
  ]);
}

function findDuplicateComparableItems_(candidateItems, legacyItems) {
  if (!candidateItems || !legacyItems || legacyItems.length === 0) {
    return [];
  }

  var legacyFingerprints = {};
  for (var i = 0; i < legacyItems.length; i++) {
    var legacyItem = legacyItems[i];
    if (legacyItem && legacyItem.fingerprint) {
      legacyFingerprints[legacyItem.fingerprint] = true;
    }
  }

  var duplicates = [];
  for (var itemIndex = 0; itemIndex < candidateItems.length; itemIndex++) {
    var item = candidateItems[itemIndex];
    if (item && item.fingerprint && legacyFingerprints[item.fingerprint]) {
      duplicates.push({
        index: itemIndex,
        fingerprint: item.fingerprint,
        item: item
      });
    }
  }

  return duplicates;
}

function buildFillBlankPromptSuffix_(legacyItems) {
  if (!legacyItems || legacyItems.length === 0) {
    return "";
  }

  var lines = [];
  var maxItems = Math.min(legacyItems.length, 8);
  for (var i = 0; i < maxItems; i++) {
    var item = legacyItems[i];
    lines.push((i + 1) + ". " + item.content);
  }

  return "\n\n+ YÊU CẦU CHỐNG TRÙNG:\n"
    + "- KHÔNG được tạo lại các mẫu câu đã từng dùng dưới đây hoặc các biến thể quá gần của chúng.\n"
    + "- Sử dụng các từ vựng khác ở trong danh sách từ vựng, không sử dụng lại các từ vựng đã được chọn hoặc chỉ sử dụng lại rất ít (1 đến 2 từ) nếu chúng bắt buộc hoặc có tính chất quan trọng tới câu hỏi."
    + "- Hãy đổi từ vựng được chọn, vị trí ô trống, và bối cảnh hiển thị để tránh trùng.\n"
    + "- Các mẫu cũ cần tránh:\n"
    + lines.join("\n");
}

function buildFillBlankFingerprint_(question) {
  if (!question) {
    return "";
  }

  var parts = [question.q_text || "", question.pinyin || "", question.answer_index || ""];
  return normalizeLegacyTextForComparison_(parts.join(" | "));
}

function findDuplicateFillBlankQuestions_(questions, legacyItems) {
  if (!questions || !legacyItems || legacyItems.length === 0) {
    return [];
  }

  var legacyFingerprints = {};
  for (var i = 0; i < legacyItems.length; i++) {
    var item = legacyItems[i];
    var fingerprint = normalizeLegacyTextForComparison_((item.content || "") + " | " + (item.answer || ""));
    if (fingerprint) {
      legacyFingerprints[fingerprint] = true;
    }
  }

  var duplicates = [];
  for (var questionIndex = 0; questionIndex < questions.length; questionIndex++) {
    var question = questions[questionIndex];
    var questionFingerprint = normalizeLegacyTextForComparison_((question.q_text || "") + "\n" + (question.pinyin || "") + " | " + (question.answer_index || ""));
    if (legacyFingerprints[questionFingerprint]) {
      duplicates.push({
        index: questionIndex,
        fingerprint: questionFingerprint,
        question: question
      });
    }
  }

  return duplicates;
}