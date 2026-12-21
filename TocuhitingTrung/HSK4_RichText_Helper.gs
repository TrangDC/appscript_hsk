/**
 * File: HSK4_RichText_Helper.gs
 * Helper chuẩn hóa định dạng Hướng dẫn giải (HDG) 4 mục cho HSK4 trong Google Sheets
 */

function buildHsk4RichTextExplanation_(data) {
  var boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
  var italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();
  var boldItalicStyle = SpreadsheetApp.newTextStyle().setBold(true).setItalic(true).build();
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

  function cleanMarkdownText(str) {
    if (!str && str !== "") return "";
    var s = String(str).trim();
    // Loại bỏ các ký tự markdown bọc ngoài: *text*, **text**, _text_, __text__
    s = s.replace(/^[\*\s_]+|[\*\s_]+$/g, "").trim();
    return s;
  }

  function cleanVietnamesePunctuation(str, isPureVietnamese) {
    if (!str && str !== "") return "";
    var s = String(str);
    if (isPureVietnamese) {
      // Toàn bộ là tiếng Việt: chuyển dấu chấm Trung "。" thành "."
      s = s.replace(/。/g, ".");
    } else {
      // Văn bản tiếng Việt có xen chữ Hán: chỉ chuyển "。" đứng ngay sau ký tự Latin/tiếng Việt/số/ngoặc đóng
      s = s.replace(/([A-Za-zÀ-ỹ0-9\)])。/g, "$1.");
    }
    return s;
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

  function appendFormattedLines(rawText, baseStyle, highlightWord, boldSpeakerLabels) {
    if (!rawText) return;
    var textStr = String(rawText);
    if (!boldSpeakerLabels) {
      if (highlightWord) {
        appendHighlightedHanzi(textStr, highlightWord);
      } else {
        appendText(textStr, baseStyle);
      }
      return;
    }

    var labelStyle = (baseStyle === italicStyle) ? boldItalicStyle : boldStyle;
    var labelRegex = /^((?:A|B|男|女|问|Nam|Nữ|Câu hỏi)\s*[:：])([\s\S]*)$/i;
    var optionLineRegex = /^[A-F]\s*[\.、]/;
    var lines = textStr.split("\n");
    for (var idx = 0; idx < lines.length; idx++) {
      var line = lines[idx];
      var isOptionLine = optionLineRegex.test(line.trim());
      var effectiveHighlight = isOptionLine ? "" : highlightWord;
      var m = line.match(labelRegex);
      if (m) {
        appendText(m[1], labelStyle);
        if (effectiveHighlight) {
          appendHighlightedHanzi(m[2], effectiveHighlight);
        } else {
          appendText(m[2], baseStyle);
        }
      } else {
        if (effectiveHighlight) {
          appendHighlightedHanzi(line, effectiveHighlight);
        } else {
          appendText(line, baseStyle);
        }
      }
      if (idx < lines.length - 1) {
        appendText("\n");
      }
    }
  }

  function appendTextWithParenthesesItalic(rawText) {
    if (!rawText) return;
    var str = String(rawText);
    var regex = /(\([^\)]+\)|（[^）]+）)/g;
    var lastIdx = 0;
    var match;
    while ((match = regex.exec(str)) !== null) {
      if (match.index > lastIdx) {
        appendText(str.substring(lastIdx, match.index));
      }
      appendText(match[0], italicStyle);
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < str.length) {
      appendText(str.substring(lastIdx));
    }
  }

  // --- MỤC 1: PHỤ ĐỀ / TẠM DỊCH ---
  // Theo quy chuẩn mới: LOẠI BỎ hoàn toàn Pinyin ở Mục 1
  var subHeader = data.subtitleHeader || "1. Tạm dịch";
  appendText(subHeader + "\n\n", boldStyle);

  if (data.showHanziLabel !== false) {
    appendText("Chữ Hán:\n", boldStyle);
  }
  appendFormattedLines(data.hanziContent || "", null, data.highlightWord || "", !!data.boldSpeakerLabels);
  appendText("\n\n");

  if (data.showTranslationLabel !== false) {
    appendText("Nghĩa tiếng Việt:\n", boldStyle);
  }
  var cleanTranslation = cleanVietnamesePunctuation(cleanMarkdownText(data.translationContent) || "", true);
  appendFormattedLines(cleanTranslation, italicStyle, "", !!data.boldSpeakerLabels);
  appendText("\n\n");

  // --- MỤC 2: GIẢI THÍCH CHI TIẾT ---
  appendText("2. Giải thích chi tiết\n\n", boldStyle);

  // 2.1 Từ khóa
  appendText("- Từ khóa:\n", boldStyle);
  if (data.keyword && typeof data.keyword === 'object') {
    var kwLine = data.keyword.word + " /" + (data.keyword.pinyin || "") + "/";
    if (data.keyword.pos) {
      kwLine += " (" + data.keyword.pos + ")";
    }
    kwLine += ": ";
    appendText(kwLine);
    appendText(cleanVietnamesePunctuation(cleanMarkdownText(data.keyword.meaning), true).replace(/[\.。]+$/, "").trim(), italicStyle);
    appendText("\n");
  } else if (Array.isArray(data.keywords) && data.keywords.length > 0) {
    data.keywords.forEach(function(kw) {
      var kwLine = kw.word + " /" + kw.pinyin + "/";
      if (kw.pos) {
        kwLine += " (" + kw.pos + ")";
      }
      kwLine += ": ";
      appendText(kwLine);
      appendText(cleanVietnamesePunctuation(cleanMarkdownText(kw.meaning), true).replace(/[\.。]+$/, "").trim(), italicStyle);
      appendText("\n");
    });
  } else if (typeof data.keywords === 'string' && data.keywords.trim() !== "") {
    appendText(cleanVietnamesePunctuation(cleanMarkdownText(data.keywords), false) + "\n");
  }
  appendText("\n");

  // 2.2 Đối chiếu nội dung
  appendText("- Đối chiếu nội dung:\n", boldStyle);
  if (data.positionsAnalysis && typeof data.positionsAnalysis === 'object') {
    var pA = data.positionsAnalysis.analysis_A ? "Vị trí A: " + cleanVietnamesePunctuation(data.positionsAnalysis.analysis_A, false) : "";
    var pB = data.positionsAnalysis.analysis_B ? "Vị trí B: " + cleanVietnamesePunctuation(data.positionsAnalysis.analysis_B, false) : "";
    var pC = data.positionsAnalysis.analysis_C ? "Vị trí C: " + cleanVietnamesePunctuation(data.positionsAnalysis.analysis_C, false) : "";
    var pD = data.positionsAnalysis.analysis_D ? "Vị trí D: " + cleanVietnamesePunctuation(data.positionsAnalysis.analysis_D, false) : "";
    var posLines = [pA, pB, pC, pD].filter(function(l) { return !!l; }).join("\n");
    appendText(posLines + "\n\n");
  } else {
    var comparisonText = cleanVietnamesePunctuation((data.contentComparison || "Đang cập nhật phân tích.").trim(), false);
    if (data.italicizeParenthesesInComparison) {
      appendTextWithParenthesesItalic(comparisonText);
    } else {
      appendText(comparisonText);
    }
    appendText("\n\n");
  }

  // 2.3 Đáp án đúng
  if (!data.hideCorrectAnswer) {
    var ansStr = "- Đáp án đúng: " + (data.correctAnswerText || "");
    appendText(ansStr + "\n\n", boldStyle);
  }

  // --- MỤC 3: TỪ VỰNG BỔ SUNG ---
  appendText("3. Từ vựng bổ sung\n\n", boldStyle);
  if (Array.isArray(data.supplementaryVocab) && data.supplementaryVocab.length > 0) {
    data.supplementaryVocab.forEach(function(item) {
      appendText(item.word + " /" + item.pinyin + "/: ");
      appendText(cleanVietnamesePunctuation(cleanMarkdownText(item.meaning), true).replace(/[\.。]+$/, "").trim(), italicStyle);
      appendText("\n");
    });
  } else if (typeof data.supplementaryVocab === 'string' && data.supplementaryVocab.trim() !== "") {
    appendText(cleanVietnamesePunctuation(cleanMarkdownText(data.supplementaryVocab), false) + "\n");
  }
  appendText("\n");

  // --- MỤC 4: NGỮ PHÁP CẦN NHỚ ---
  appendText("4. Ngữ pháp cần nhớ\n\n", boldStyle);
  if (Array.isArray(data.grammarPoints) && data.grammarPoints.length > 0) {
    var globalExampleIndex = 1;
    data.grammarPoints.forEach(function(gp, gIndex) {
      var structIdx = gp.structureIndex || gp.structure_index || (gIndex + 1);
      var sName = cleanMarkdownText(gp.structure_name || gp.structureName || gp.structure || "");
      appendText("Cấu trúc " + structIdx + ": " + sName + "\n", boldStyle);
      appendText("Cách dùng: ", boldStyle);
      appendText(cleanVietnamesePunctuation((gp.usage || "").trim(), false) + "\n\n");

      if (Array.isArray(gp.examples) && gp.examples.length > 0) {
        gp.examples.forEach(function(ex) {
          var exNum = globalExampleIndex++;
          var hanziText = ensureChineseEndPunctuation_(ex.hanzi || "");
          appendText("Ví dụ " + exNum + ": ", boldStyle);
          appendText(hanziText + "\n");

          var pinyinText = ensurePinyinEndPunctuation_(ex.pinyin || "", hanziText);
          if (pinyinText) {
            appendText("/" + pinyinText + "/\n");
          }

          var meaningText = ensureVietnameseEndPunctuation_(
            cleanVietnamesePunctuation(cleanMarkdownText(ex.meaning || ""), true),
            hanziText
          );
          if (meaningText) {
            appendText(meaningText, italicStyle);
            appendText("\n");
          }
        });
      }
      var noteText = cleanVietnamesePunctuation((gp.note || "").toString().trim(), false);
      if (noteText !== "" && !/^(không|không có|none|null|n\/a)$/i.test(noteText)) {
        appendText("\nLưu ý: ", boldStyle);
        appendText(noteText + "\n");
      }
      appendText("\n");
    });
  } else if (typeof data.grammarPoints === 'string' && data.grammarPoints.trim() !== "") {
    appendText(cleanVietnamesePunctuation(data.grammarPoints.trim(), false) + "\n");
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

/**
 * Đảm bảo câu chữ Hán hoàn chỉnh có dấu kết thúc câu (chỉ bù dấu khi thiếu, không xóa chữ).
 */
function ensureChineseEndPunctuation_(text) {
  if (!text) return "";
  var s = String(text).trim();
  if (!s) return "";
  if (/\.$/.test(s)) {
    return s.replace(/\.+$/, "。");
  }
  if (!/[。？！?!…"'”’」』]$/.test(s)) {
    return s + "。";
  }
  return s;
}

/**
 * Đảm bảo dòng Pinyin của câu ví dụ có dấu kết thúc câu tương ứng với câu chữ Hán.
 */
function ensurePinyinEndPunctuation_(pinyinText, hanziText) {
  if (!pinyinText) return "";
  var p = String(pinyinText).trim().replace(/^\/+|\/+$/g, "").trim();
  if (!p) return "";
  p = p.replace(/。$/g, ".").replace(/？$/g, "?").replace(/！$/g, "!");
  if (!/[.?!…"'”’\)]$/.test(p)) {
    var h = String(hanziText || "").trim();
    if (/[？?]$/.test(h)) {
      p += "?";
    } else if (/[！!]$/.test(h)) {
      p += "!";
    } else {
      p += ".";
    }
  }
  return p;
}

/**
 * Đảm bảo câu dịch nghĩa tiếng Việt của câu ví dụ có dấu kết thúc câu tương ứng.
 */
function ensureVietnameseEndPunctuation_(meaningText, hanziText) {
  if (!meaningText) return "";
  var m = String(meaningText).trim();
  if (!m) return "";
  if (!/[.?!…"'”’\)]$/.test(m)) {
    var h = String(hanziText || "").trim();
    if (/[？?]$/.test(h)) {
      m += "?";
    } else if (/[！!]$/.test(h)) {
      m += "!";
    } else {
      m += ".";
    }
  }
  return m;
}
