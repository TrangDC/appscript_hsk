/**
 * File: HSK4_RichText_Helper.gs
 * Helper chuẩn hóa định dạng Hướng dẫn giải (HDG) 4 mục cho HSK4 trong Google Sheets
 */

function buildHsk4RichTextExplanation_(data) {
  var boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
  var italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();
  var highlightWordStyle = SpreadsheetApp.newTextStyle()
    .setBold(true)
    .setForegroundColor("#399a1e")
    .build();

  var textParts = [];
  var styleRanges = []; // { start, end, style }
  var currentLength = 0;

  function appendText(str, style) {
    if (!str && str !== "") return;
    var s = String(str);
    var start = currentLength;
    var end = currentLength + s.length;
    textParts.push(s);
    currentLength = end;
    if (style && end > start) {
      styleRanges.push({ start: start, end: end, style: style });
    }
  }

  function appendHighlightedHanzi(fullHanzi, targetWord) {
    if (!fullHanzi) return;
    if (!targetWord || fullHanzi.indexOf(targetWord) === -1) {
      appendText(fullHanzi);
      return;
    }

    var remaining = fullHanzi;
    while (remaining.length > 0) {
      var idx = remaining.indexOf(targetWord);
      if (idx === -1) {
        appendText(remaining);
        break;
      }
      if (idx > 0) {
        appendText(remaining.substring(0, idx));
      }
      appendText(targetWord, highlightWordStyle);
      remaining = remaining.substring(idx + targetWord.length);
    }
  }

  // --- MỤC 1: PHỤ ĐỀ / TẠM DỊCH ---
  var subHeader = data.subtitleHeader || "1. Tạm dịch";
  appendText(subHeader + "\n\n", boldStyle);

  if (data.showHanziLabel !== false) {
    appendText("Chữ Hán:\n", boldStyle);
  }
  if (data.highlightWord) {
    appendHighlightedHanzi(data.hanziContent || "", data.highlightWord);
  } else {
    appendText(data.hanziContent || "");
  }
  appendText("\n\n");

  if (data.pinyinContent && String(data.pinyinContent).trim() !== "") {
    if (data.showPinyinLabel) {
      appendText("Pinyin:\n", boldStyle);
    }
    appendText(String(data.pinyinContent).trim() + "\n\n");
  }

  if (data.showTranslationLabel !== false) {
    appendText("Nghĩa tiếng Việt:\n", boldStyle);
  }
  appendText(data.translationContent || "", italicStyle);
  appendText("\n\n");

  // --- MỤC 2: GIẢI THÍCH CHI TIẾT ---
  appendText("2. Giải thích chi tiết\n\n", boldStyle);

  // 2.1 Từ khóa
  appendText("- Từ khóa:\n", boldStyle);
  if (Array.isArray(data.keywords) && data.keywords.length > 0) {
    data.keywords.forEach(function(kw) {
      var kwLine = kw.word + " /" + kw.pinyin + "/: ";
      if (kw.pos) {
        kwLine = kw.word + " /" + kw.pinyin + "/ (" + kw.pos + "): ";
      }
      appendText(kwLine);
      appendText(kw.meaning || "", italicStyle);
      appendText("\n");
    });
  } else if (typeof data.keywords === 'string' && data.keywords.trim() !== "") {
    appendText(data.keywords.trim() + "\n");
  }
  appendText("\n");

  // 2.2 Đối chiếu nội dung
  appendText("- Đối chiếu nội dung:\n", boldStyle);
  appendText((data.contentComparison || "Đang cập nhật phân tích.").trim() + "\n\n");

  // 2.3 Đáp án đúng
  var ansStr = "- Đáp án đúng: " + (data.correctAnswerText || "");
  appendText(ansStr + "\n\n", boldStyle);

  // --- MỤC 3: TỪ VỰNG BỔ SUNG ---
  appendText("3. Từ vựng bổ sung\n\n", boldStyle);
  if (Array.isArray(data.supplementaryVocab) && data.supplementaryVocab.length > 0) {
    data.supplementaryVocab.forEach(function(item) {
      appendText(item.word + " /" + item.pinyin + "/: ");
      appendText(item.meaning || "", italicStyle);
      appendText("\n");
    });
  } else if (typeof data.supplementaryVocab === 'string' && data.supplementaryVocab.trim() !== "") {
    appendText(data.supplementaryVocab.trim() + "\n");
  }
  appendText("\n");

  // --- MỤC 4: NGỮ PHÁP CẦN NHỚ ---
  appendText("4. Ngữ pháp cần nhớ\n\n", boldStyle);
  if (Array.isArray(data.grammarPoints) && data.grammarPoints.length > 0) {
    data.grammarPoints.forEach(function(gp, gIndex) {
      var structIdx = gp.structureIndex || (gIndex + 1);
      appendText("Cấu trúc " + structIdx + ": " + (gp.structureName || "") + "\n", boldStyle);
      appendText("Cách dùng: ", boldStyle);
      appendText((gp.usage || "").trim() + "\n\n");

      appendText("Ví dụ:\n", boldStyle);
      if (Array.isArray(gp.examples) && gp.examples.length > 0) {
        gp.examples.forEach(function(ex) {
          appendText("- " + ex.hanzi + " /" + ex.pinyin + "/: ");
          appendText((ex.meaning || "").trim(), italicStyle);
          appendText("\n");
        });
      }
      if (gp.note && String(gp.note).trim() !== "") {
        appendText("\nLưu ý: ", boldStyle);
        appendText(String(gp.note).trim() + "\n");
      }
      appendText("\n");
    });
  } else if (typeof data.grammarPoints === 'string' && data.grammarPoints.trim() !== "") {
    appendText(data.grammarPoints.trim() + "\n");
  }

  var fullText = textParts.join("");
  var builder = SpreadsheetApp.newRichTextValue().setText(fullText);

  // Áp dụng các kiểu định dạng
  for (var i = 0; i < styleRanges.length; i++) {
    var range = styleRanges[i];
    if (range.start < range.end && range.end <= fullText.length) {
      builder.setTextStyle(range.start, range.end, range.style);
    }
  }

  return builder.build();
}
