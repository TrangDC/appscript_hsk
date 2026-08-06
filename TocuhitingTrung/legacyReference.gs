function parseSpreadsheetIdFromUrl_(value) {
  if (!value) {
    return "";
  }

  var input = String(value).trim();
  if (!input) {
    return "";
  }

  var idMatch = input.match(/[-\w]{25,}/);
  return idMatch ? idMatch[0] : "";
}

function normalizeLegacyHeader_(value) {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value).replace(/[\s\u00A0]+/g, ' ').trim().toLowerCase();
}

function getLegacyHeaderAliases_() {
  return {
    knowledge: ["đơn vị kiến thức"],
    material: ["học liệu"],
    questionType: ["dạng câu hỏi"],
    cognitiveLevel: ["cấp độ nhận biết"],
    title: ["đề bài câu hỏi"],
    content: ["nội dung câu hỏi"],
    options: ["phương án câu hỏi"],
    answer: ["đáp án đúng"],
    solution: ["hướng dẫn giải"],
    xml: ["xml nhập liệu"]
  };
}

function findLegacyHeaderKey_(normalizedHeader) {
  var aliases = getLegacyHeaderAliases_();
  var keys = Object.keys(aliases);

  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    var aliasValues = aliases[key];
    for (var aliasIndex = 0; aliasIndex < aliasValues.length; aliasIndex++) {
      var aliasValue = aliasValues[aliasIndex];
      if (normalizedHeader === aliasValue || normalizedHeader.indexOf(aliasValue) !== -1) {
        return key;
      }
    }
  }

  return "";
}

function countLegacyHeaderMatches_(rowValues) {
  var matchedKeys = {};
  for (var colIndex = 0; colIndex < rowValues.length; colIndex++) {
    var headerKey = findLegacyHeaderKey_(normalizeLegacyHeader_(rowValues[colIndex]));
    if (headerKey) {
      matchedKeys[headerKey] = true;
    }
  }

  return Object.keys(matchedKeys).length;
}

function collectLegacyBlockHeaderMap_(headerRow, startColIndex, nextStartColIndex) {
  var headerMap = {};
  var endColIndex = nextStartColIndex === -1 ? headerRow.length - 1 : nextStartColIndex - 1;

  for (var colIndex = startColIndex; colIndex <= endColIndex; colIndex++) {
    var normalizedHeader = normalizeLegacyHeader_(headerRow[colIndex]);
    if (!normalizedHeader) {
      continue;
    }

    var headerKey = findLegacyHeaderKey_(normalizedHeader);
    if (headerKey && headerMap[headerKey] === undefined) {
      headerMap[headerKey] = colIndex + 1;
    }
  }

  return headerMap;
}

function detectLegacyBlocksFromHeaderRow_(headerRow) {
  var blockStartIndices = [];

  for (var colIndex = 0; colIndex < headerRow.length; colIndex++) {
    var normalizedHeader = normalizeLegacyHeader_(headerRow[colIndex]);
    if (findLegacyHeaderKey_(normalizedHeader) === "knowledge") {
      blockStartIndices.push(colIndex);
    }
  }

  var blocks = [];
  for (var startIndexPosition = 0; startIndexPosition < blockStartIndices.length; startIndexPosition++) {
    var startColIndex = blockStartIndices[startIndexPosition];
    var nextStartColIndex = startIndexPosition + 1 < blockStartIndices.length
      ? blockStartIndices[startIndexPosition + 1]
      : -1;
    var headerMap = collectLegacyBlockHeaderMap_(headerRow, startColIndex, nextStartColIndex);
    var endColIndex = nextStartColIndex === -1 ? headerRow.length - 1 : nextStartColIndex - 1;

    blocks.push({
      blockIndex: startIndexPosition + 1,
      startCol: startColIndex + 1,
      endCol: endColIndex + 1,
      width: endColIndex - startColIndex + 1,
      headerMap: headerMap,
      titleColumn: headerMap.title || null,
      contentColumn: headerMap.content || null,
      optionsColumn: headerMap.options || null,
      answerColumn: headerMap.answer || null,
      solutionColumn: headerMap.solution || null,
      hasGrammarColumn: endColIndex + 1 >= 11
    });
  }

  return blocks;
}

function getLegacyCoreLevel_(value) {
  if (!value) {
    return "";
  }

  var match = String(value).match(/HSK\s*\d/i);
  return match ? match[0].replace(/\s+/g, '').toUpperCase() : "";
}

function getCellDisplayValue_(rowValues, oneBasedColumnIndex) {
  if (!oneBasedColumnIndex) {
    return "";
  }

  var zeroBasedIndex = oneBasedColumnIndex - 1;
  if (zeroBasedIndex < 0 || zeroBasedIndex >= rowValues.length) {
    return "";
  }

  return String(rowValues[zeroBasedIndex] || "").trim();
}

function normalizeLegacyExerciseTitle_(value) {
  return normalizeLegacyHeader_(value).replace(/\.+$/g, '');
}

function classifyLegacyExerciseType_(groupTitle, context, groupMeta) {
  var normalizedTitle = normalizeLegacyExerciseTitle_(groupTitle);
  var comboMode = context && context.comboMode ? context.comboMode : 0;
  var coreLevel = context && context.coreLevel ? context.coreLevel : "";
  var questionTypeCode = normalizeLegacyHeader_(groupMeta.questionTypeCode || "");
  var cognitiveLevel = normalizeLegacyHeader_(groupMeta.cognitiveLevel || "");

  if (!normalizedTitle) {
    return "unknown";
  }

  if (/^điền từ .+ vào vị trí a,b,c,d$/.test(normalizedTitle)) {
    return "grammar_fill_word_position";
  }

  if (normalizedTitle.indexOf("chọn đáp án phù hợp để hoàn thành hội thoại") !== -1) {
    return "grammar_conversation_complete";
  }

  if (normalizedTitle.indexOf("nối từ với phiên âm thích hợp") !== -1) {
    return "word_match_pinyin";
  }

  if (normalizedTitle.indexOf("nghe và điền từ vào chỗ trống") !== -1) {
    return "word_listen_fill";
  }

  if (normalizedTitle.indexOf("điền chữ hán thích hợp") !== -1) {
    return "word_fill_chinese_char";
  }

  if (normalizedTitle.indexOf("nối câu để tạo thành đoạn hội thoại hoàn chỉnh") !== -1) {
    return "word_connect_conversation";
  }

  if (normalizedTitle.indexOf("sắp xếp từ thành câu hoàn chỉnh") !== -1) {
    return "grammar_arrange_hsk1";
  }

  if (normalizedTitle.indexOf("sắp xếp thành câu hoàn chỉnh") !== -1) {
    return "grammar_arrange_hsk3";
  }

  if (normalizedTitle.indexOf("chọn từ cần điền vào chỗ trống") !== -1) {
    return coreLevel === "HSK3" ? "word_fill_blank_hsk3" : "word_fill_blank_hsk1";
  }

  if (normalizedTitle.indexOf("nghe và chọn đáp án đúng") !== -1) {
    if (coreLevel === "HSK3" && comboMode === 1) {
      return "word_listen_select_hsk3";
    }
    return comboMode === 2 ? "grammar_listen_select" : "word_listen_select";
  }

  if (normalizedTitle.indexOf("phán đoán đúng sai") !== -1) {
    if (coreLevel === "HSK3" && cognitiveLevel === "th") {
      return "grammar_true_false_hsk3";
    }
    if (comboMode === 2) {
      return coreLevel === "HSK3" ? "grammar_true_false_hsk3" : "grammar_true_false";
    }
    return "word_true_false";
  }

  if (questionTypeCode === "n") {
    return "word_matching_unknown";
  }

  if (questionTypeCode === "sx") {
    return cognitiveLevel === "th" ? "grammar_arrange_hsk3" : "grammar_arrange_hsk1";
  }

  return "unknown";
}

function rowHasLegacyGroupData_(rowValues, block) {
  var columnsToCheck = [
    block.titleColumn,
    block.contentColumn,
    block.optionsColumn,
    block.answerColumn,
    block.solutionColumn,
    block.headerMap && block.headerMap.questionType,
    block.headerMap && block.headerMap.cognitiveLevel
  ];

  for (var index = 0; index < columnsToCheck.length; index++) {
    if (getCellDisplayValue_(rowValues, columnsToCheck[index])) {
      return true;
    }
  }

  return false;
}

function buildLegacyGroupObject_(block, groupStartRow, groupEndRow, groupTitle, firstRowValues, context) {
  var questionTypeCode = getCellDisplayValue_(firstRowValues, block.headerMap.questionType);
  var cognitiveLevel = getCellDisplayValue_(firstRowValues, block.headerMap.cognitiveLevel);
  var sampleContent = getCellDisplayValue_(firstRowValues, block.contentColumn);
  var sampleOptions = getCellDisplayValue_(firstRowValues, block.optionsColumn);
  var sampleAnswer = getCellDisplayValue_(firstRowValues, block.answerColumn);

  var groupMeta = {
    questionTypeCode: questionTypeCode,
    cognitiveLevel: cognitiveLevel,
    sampleContent: sampleContent,
    sampleOptions: sampleOptions,
    sampleAnswer: sampleAnswer
  };

  return {
    blockIndex: block.blockIndex,
    startRow: groupStartRow,
    endRow: groupEndRow,
    rowCount: groupEndRow - groupStartRow + 1,
    title: groupTitle,
    normalizedTitle: normalizeLegacyExerciseTitle_(groupTitle),
    questionTypeCode: questionTypeCode,
    cognitiveLevel: cognitiveLevel,
    sampleContent: sampleContent,
    sampleOptions: sampleOptions,
    sampleAnswer: sampleAnswer,
    exerciseType: classifyLegacyExerciseType_(groupTitle, context, groupMeta)
  };
}

function normalizeLegacyTextForComparison_(value) {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/[\s\u00A0]+/g, ' ')
    .trim()
    .toLowerCase();
}

function buildLegacyItemFingerprint_(item) {
  var comparableContent = item.transcriptText || item.content || "";
  var parts = [
    item.exerciseType || "",
    item.title || "",
    comparableContent,
    item.options || "",
    item.answer || ""
  ];

  return normalizeLegacyTextForComparison_(parts.join(" | "));
}

function extractLegacyItemsFromGroup_(sheetValues, block, group, jwtToken) {
  var items = [];

  for (var rowNumber = group.startRow; rowNumber <= group.endRow; rowNumber++) {
    var rowValues = sheetValues[rowNumber - 1] || [];
    var item = {
      rowNumber: rowNumber,
      exerciseType: group.exerciseType,
      title: getCellDisplayValue_(rowValues, block.titleColumn) || group.title,
      content: getCellDisplayValue_(rowValues, block.contentColumn),
      options: getCellDisplayValue_(rowValues, block.optionsColumn),
      answer: getCellDisplayValue_(rowValues, block.answerColumn),
      solution: getCellDisplayValue_(rowValues, block.solutionColumn),
      questionTypeCode: getCellDisplayValue_(rowValues, block.headerMap.questionType) || group.questionTypeCode,
      cognitiveLevel: getCellDisplayValue_(rowValues, block.headerMap.cognitiveLevel) || group.cognitiveLevel
    };

    item.mp3Url = isListeningExerciseType_(item.exerciseType) ? extractMp3UrlFromLegacyContent_(item.content) : "";
    item.transcriptText = "";
    if (item.mp3Url) {
      Logger.log("[Transcript] Phát hiện item nghe ở dòng " + rowNumber + ", exerciseType=" + item.exerciseType);
      try {
        item.transcriptText = getOrCreateAudioTranscript_(item.mp3Url, jwtToken);
        if (item.transcriptText) {
          Logger.log("[Transcript] Transcript sẵn sàng cho dòng " + rowNumber + ", dài " + item.transcriptText.length + " ký tự, preview: " + buildTranscriptPreview_(item.transcriptText));
        }
      } catch (transcriptError) {
        Logger.log("Cảnh báo transcript mp3 thất bại ở dòng " + rowNumber + ": " + transcriptError.message);
      }
    }

    item.normalizedContent = normalizeLegacyTextForComparison_(item.content);
    item.normalizedTranscript = normalizeLegacyTextForComparison_(item.transcriptText);
    item.normalizedOptions = normalizeLegacyTextForComparison_(item.options);
    item.fingerprint = buildLegacyItemFingerprint_(item);

    items.push(item);
  }

  return items;
}

function buildLegacyQuestionBankByType_(groups, groupItemsMap) {
  var questionBankByType = {};

  for (var groupIndex = 0; groupIndex < groups.length; groupIndex++) {
    var group = groups[groupIndex];
    var exerciseType = group.exerciseType || "unknown";
    var items = groupItemsMap[groupIndex] || [];

    if (!questionBankByType[exerciseType]) {
      questionBankByType[exerciseType] = {
        exerciseType: exerciseType,
        groupCount: 0,
        itemCount: 0,
        titles: [],
        items: []
      };
    }

    questionBankByType[exerciseType].groupCount += 1;
    questionBankByType[exerciseType].itemCount += items.length;
    if (questionBankByType[exerciseType].titles.indexOf(group.title) === -1) {
      questionBankByType[exerciseType].titles.push(group.title);
    }
    questionBankByType[exerciseType].items = questionBankByType[exerciseType].items.concat(items);
  }

  return questionBankByType;
}

function buildLegacyRowMeta_(block, rowValues, context) {
  var rowTitle = getCellDisplayValue_(rowValues, block.titleColumn);
  var questionTypeCode = getCellDisplayValue_(rowValues, block.headerMap.questionType);
  var cognitiveLevel = getCellDisplayValue_(rowValues, block.headerMap.cognitiveLevel);
  var sampleContent = getCellDisplayValue_(rowValues, block.contentColumn);
  var sampleOptions = getCellDisplayValue_(rowValues, block.optionsColumn);
  var sampleAnswer = getCellDisplayValue_(rowValues, block.answerColumn);
  var groupMeta = {
    questionTypeCode: questionTypeCode,
    cognitiveLevel: cognitiveLevel,
    sampleContent: sampleContent,
    sampleOptions: sampleOptions,
    sampleAnswer: sampleAnswer
  };
  var exerciseType = classifyLegacyExerciseType_(rowTitle, context, groupMeta);

  return {
    title: rowTitle,
    normalizedTitle: normalizeLegacyExerciseTitle_(rowTitle),
    questionTypeCode: questionTypeCode,
    cognitiveLevel: cognitiveLevel,
    sampleContent: sampleContent,
    sampleOptions: sampleOptions,
    sampleAnswer: sampleAnswer,
    exerciseType: exerciseType
  };
}

function shouldMergeLegacyRowsIntoGroup_(currentGroupRowMeta, nextRowMeta) {
  if (!currentGroupRowMeta || !nextRowMeta) {
    return false;
  }

  if (!nextRowMeta.exerciseType || nextRowMeta.exerciseType === "unknown") {
    return false;
  }

  if (currentGroupRowMeta.exerciseType !== nextRowMeta.exerciseType) {
    return false;
  }

  if (currentGroupRowMeta.questionTypeCode !== nextRowMeta.questionTypeCode) {
    return false;
  }

  if (currentGroupRowMeta.cognitiveLevel !== nextRowMeta.cognitiveLevel) {
    return false;
  }

  if (nextRowMeta.exerciseType === "grammar_fill_word_position") {
    return true;
  }

  return currentGroupRowMeta.normalizedTitle === nextRowMeta.normalizedTitle;
}

function extractLegacyGroupsFromBlock_(sheetValues, block, headerRowNumber, context) {
  var groups = [];
  var currentGroupStartRow = null;
  var currentGroupTitle = "";
  var currentGroupFirstRowValues = null;
  var currentGroupRowMeta = null;
  var firstDataRow = headerRowNumber + 1;

  for (var rowNumber = firstDataRow; rowNumber <= sheetValues.length; rowNumber++) {
    var rowValues = sheetValues[rowNumber - 1] || [];
    var hasGroupData = rowHasLegacyGroupData_(rowValues, block);

    if (!hasGroupData) {
      if (currentGroupStartRow !== null) {
        groups.push(buildLegacyGroupObject_(block, currentGroupStartRow, rowNumber - 1, currentGroupTitle, currentGroupFirstRowValues, context));
        currentGroupStartRow = null;
        currentGroupTitle = "";
        currentGroupFirstRowValues = null;
        currentGroupRowMeta = null;
      }
      continue;
    }

    var rowMeta = buildLegacyRowMeta_(block, rowValues, context);
    var rowTitle = rowMeta.title;
    if (rowTitle) {
      if (currentGroupStartRow !== null && !shouldMergeLegacyRowsIntoGroup_(currentGroupRowMeta, rowMeta)) {
        groups.push(buildLegacyGroupObject_(block, currentGroupStartRow, rowNumber - 1, currentGroupTitle, currentGroupFirstRowValues, context));
        currentGroupStartRow = null;
        currentGroupTitle = "";
        currentGroupFirstRowValues = null;
        currentGroupRowMeta = null;
      }

      if (currentGroupStartRow === null) {
        currentGroupStartRow = rowNumber;
        currentGroupTitle = rowTitle;
        currentGroupFirstRowValues = rowValues;
        currentGroupRowMeta = rowMeta;
      }
      continue;
    }

    if (currentGroupStartRow === null) {
      currentGroupStartRow = rowNumber;
      currentGroupTitle = "";
      currentGroupFirstRowValues = rowValues;
      currentGroupRowMeta = rowMeta;
    }
  }

  if (currentGroupStartRow !== null) {
    groups.push(buildLegacyGroupObject_(block, currentGroupStartRow, sheetValues.length, currentGroupTitle, currentGroupFirstRowValues, context));
  }

  return groups;
}

function findLegacyHeaderRow_(sheet) {
  var lastColumn = sheet.getLastColumn();
  var maxRowsToScan = Math.min(5, sheet.getLastRow());
  if (lastColumn === 0 || maxRowsToScan === 0) {
    return null;
  }

  var previewRows = sheet.getRange(1, 1, maxRowsToScan, lastColumn).getDisplayValues();
  var bestCandidate = null;

  for (var rowIndex = 0; rowIndex < previewRows.length; rowIndex++) {
    var rowValues = previewRows[rowIndex];
    var headerMatchCount = countLegacyHeaderMatches_(rowValues);
    var blocks = detectLegacyBlocksFromHeaderRow_(rowValues);

    if (!bestCandidate || blocks.length > bestCandidate.blocks.length || (blocks.length === bestCandidate.blocks.length && headerMatchCount > bestCandidate.headerMatchCount)) {
      bestCandidate = {
        rowIndex: rowIndex,
        rowNumber: rowIndex + 1,
        headerValues: rowValues,
        headerMatchCount: headerMatchCount,
        blocks: blocks
      };
    }
  }

  if (!bestCandidate || bestCandidate.blocks.length === 0 || bestCandidate.headerMatchCount < 4) {
    return null;
  }

  return bestCandidate;
}

function extractLegacyReferenceSummary_(referenceSheetUrl, context, jwtToken) {
  if (!referenceSheetUrl) {
    return null;
  }

  var spreadsheetId = parseSpreadsheetIdFromUrl_(referenceSheetUrl);
  if (!spreadsheetId) {
    throw new Error("Không đọc được Spreadsheet ID từ link file sheet cũ.");
  }

  var spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  var sheets = spreadsheet.getSheets();
  if (!sheets || sheets.length === 0) {
    throw new Error("File sheet cũ không có sheet nào để phân tích.");
  }

  var firstSheet = sheets[0];
  var sheetValues = firstSheet.getDataRange().getDisplayValues();
  var headerCandidate = findLegacyHeaderRow_(firstSheet);
  var blocks = headerCandidate ? headerCandidate.blocks : [];
  var normalizedContext = {
    comboMode: context && context.comboMode ? context.comboMode : 0,
    coreLevel: context && context.coreLevel ? getLegacyCoreLevel_(context.coreLevel) : ""
  };
  var groups = [];
  var groupItemsMap = [];

  if (headerCandidate) {
    for (var blockIndex = 0; blockIndex < blocks.length; blockIndex++) {
      groups = groups.concat(extractLegacyGroupsFromBlock_(sheetValues, blocks[blockIndex], headerCandidate.rowNumber, normalizedContext));
    }

    for (var groupIndex = 0; groupIndex < groups.length; groupIndex++) {
      var group = groups[groupIndex];
      var block = blocks[group.blockIndex - 1];
      groupItemsMap[groupIndex] = extractLegacyItemsFromGroup_(sheetValues, block, group, jwtToken);
      group.items = groupItemsMap[groupIndex];
      group.itemCount = group.items.length;
    }
  }

  var questionBankByType = buildLegacyQuestionBankByType_(groups, groupItemsMap);

  return {
    spreadsheetId: spreadsheetId,
    spreadsheetName: spreadsheet.getName(),
    sheetName: firstSheet.getName(),
    headerRowNumber: headerCandidate ? headerCandidate.rowNumber : null,
    headerMatchCount: headerCandidate ? headerCandidate.headerMatchCount : 0,
    blockCount: blocks.length,
    blocks: blocks,
    groupCount: groups.length,
    groups: groups,
    questionBankByType: questionBankByType
  };
}