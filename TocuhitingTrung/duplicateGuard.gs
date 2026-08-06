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