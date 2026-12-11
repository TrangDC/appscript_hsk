const GCP_TTS_ENDPOINT = "https://texttospeech.googleapis.com/v1/text:synthesize";
const GEMINI_JWT_PROPERTY_NAME = "GEMINI_JWT_TOKEN";
const GCP_TTS_MAX_RETRIES = 3;
const GENERATED_AUDIO_FOLDER_NAME = "generated_audio";

const TARGET_LISTENING_SHEET_PATTERNS = [
  /^nghe và điền từ vào chỗ trống \(hsk[12]\)$/,
  /^nghe và chọn đáp án đúng \(hsk[12]\)$/,
  /^nghe và chọn đáp án đúng \(grammar\) \(hsk[12]\)$/,
  /^nghe và chọn đáp án đúng \(hsk[34]\) \(word\)$/
];

// Cấu hình mã giọng Chirp 3 HD theo từng vai đọc
const GCP_TTS_ROLE_CONFIG = {
  male: {
    voiceName: "cmn-CN-Chirp3-HD-Charon"
  },
  female: {
    voiceName: "cmn-CN-Chirp3-HD-Zephyr"
  },
  femaleQuestion: {
    voiceName: "cmn-CN-Chirp3-HD-Leda"
  }
};

// Cache lưu trữ byte mp3 khoảng lặng để không phải gọi API tạo khoảng lặng nhiều lần
var SILENCE_BYTES_CACHE_ = {};

function normalizeLegacyTextForComparison_(text) {
  return String(text || "").trim().toLowerCase();
}

function isListeningQuestionTitle_(title) {
  return normalizeLegacyTextForComparison_(title).indexOf("nghe") !== -1;
}

function hasListeningSubtitleHeader_(explanationText) {
  var normalized = normalizeLegacyTextForComparison_(explanationText);
  if (!normalized) {
    return false;
  }
  return /^(?:1\s*[\.\):\-]\s*)?phụ đề(?:\s|$|[:：])/.test(normalized);
}

function isTargetListeningSheetName_(sheetName) {
  var normalizedName = normalizeLegacyTextForComparison_(sheetName);
  return TARGET_LISTENING_SHEET_PATTERNS.some(function(pattern) {
    return pattern.test(normalizedName);
  });
}

function normalizeListeningScriptFromCell_(cellValue) {
  if (cellValue === null || cellValue === undefined) {
    return "";
  }
  var normalizedText = String(cellValue).replace(/\r/g, "").trim();
  if (!normalizedText) {
    return "";
  }
  return normalizedText.replace(/^script\s*:\s*/i, "").trim();
}

function extractAudioFileNameFromColumnN_(cellValue) {
  if (cellValue === null || cellValue === undefined) {
    return "";
  }
  var normalizedText = String(cellValue).replace(/\r/g, "").trim();
  if (!normalizedText) {
    return "";
  }
  var match = normalizedText.match(/^url\s*:\s*(.+)$/i);
  if (match && match[1]) {
    return String(match[1]).trim();
  }
  return normalizedText;
}

function sanitizeAudioFileName_(fileName) {
  var normalizedName = String(fileName || "")
    .trim()
    .replace(/[\\/:*?"<>|#%{}\[\]]+/g, "_")
    .replace(/\s+/g, " ")
    .replace(/_+/g, "_")
    .trim();

  if (!normalizedName) {
    normalizedName = "audio";
  }

  normalizedName = normalizedName.replace(/\.(mp3|wav|m4a|aac|ogg)$/i, "");
  normalizedName += ".mp3";

  return normalizedName;
}

function getApiKeyFromJwt_(jwtToken) {
  try {
    var tokenToDecode = jwtToken;

    if (!tokenToDecode || typeof tokenToDecode !== "string") {
      tokenToDecode = PropertiesService.getScriptProperties().getProperty(GEMINI_JWT_PROPERTY_NAME);
    }

    if (!tokenToDecode || typeof tokenToDecode !== "string") {
      Logger.log("Lỗi: Không tìm thấy JWT trong tham số hoặc Script Properties.");
      return null;
    }

    var parts = tokenToDecode.split(".");
    if (parts.length < 2) {
      Logger.log("Lỗi: JWT không đúng định dạng header.payload.signature.");
      return null;
    }

    var payloadBytes = Utilities.base64DecodeWebSafe(parts[1]);
    var payloadText = Utilities.newBlob(payloadBytes).getDataAsString("UTF-8");
    var payload = JSON.parse(payloadText);
    var keyCandidates = [
      payload && payload.google_api_key,
      payload && payload.GOOGLE_API_KEY,
      payload && payload.gemini_api_key,
      payload && payload.GEMINI_API_KEY,
      payload && payload.gemini_key
    ];

    for (var index = 0; index < keyCandidates.length; index++) {
      if (typeof keyCandidates[index] === "string" && keyCandidates[index].trim()) {
        return keyCandidates[index].trim();
      }
    }

    Logger.log("Lỗi: JWT không chứa Google API Key hợp lệ.");
    return null;
  } catch (e) {
    Logger.log("Lỗi khi giải mã JWT để lấy API key: " + e);
    return null;
  }
}

function getOrCreateGeneratedAudioFolder_(spreadsheet) {
  var spreadsheetFile = DriveApp.getFileById(spreadsheet.getId());
  var parentFolders = spreadsheetFile.getParents();
  var parentFolder = parentFolders.hasNext() ? parentFolders.next() : DriveApp.getRootFolder();
  var matchingFolders = parentFolder.getFoldersByName(GENERATED_AUDIO_FOLDER_NAME);

  if (matchingFolders.hasNext()) {
    return matchingFolders.next();
  }

  return parentFolder.createFolder(GENERATED_AUDIO_FOLDER_NAME);
}

function parseListeningRoleSegments_(scriptText) {
  var normalizedText = normalizeListeningScriptFromCell_(scriptText);
  if (!normalizedText) {
    return [];
  }

  return normalizedText
    .split(/\n+/)
    .map(function(line) {
      return String(line || "").trim();
    })
    .filter(function(line) {
      return !!line;
    })
    .map(function(line) {
      var match = line.match(/^(男|女|问)\s*[:：]\s*(.+)$/);
      if (!match) {
        return {
          role: "default",
          text: line
        };
      }

      var roleMap = {
        "男": "male",
        "女": "female",
        "问": "femaleQuestion"
      };

      return {
        role: roleMap[match[1]] || "default",
        text: String(match[2] || "").trim()
      };
    })
    .filter(function(segment) {
      return !!segment.text;
    });
}

function shouldUseRoleBasedVoices_(scriptText) {
  var segments = parseListeningRoleSegments_(scriptText);
  if (segments.length < 2) {
    return false;
  }

  return segments.some(function(segment) {
    return segment.role !== "default";
  });
}

/**
 * Gọi API GCP TTS để tổng hợp giọng nói. Hỗ trợ cả text thường và SSML.
 */
function callGcpSpeech_(textOrSsml, voiceName, apiKey, isSsml) {
  var inputConfig = isSsml ? { ssml: textOrSsml } : { text: textOrSsml };
  
  var payload = {
    input: inputConfig,
    voice: {
      languageCode: "cmn-CN",
      name: voiceName
    },
    audioConfig: {
      audioEncoding: "MP3"
    }
  };

  var lastError = null;

  for (var attempt = 0; attempt < GCP_TTS_MAX_RETRIES; attempt++) {
    var response = UrlFetchApp.fetch(GCP_TTS_ENDPOINT + "?key=" + encodeURIComponent(apiKey), {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    var responseCode = response.getResponseCode();
    var responseText = response.getContentText();

    if (responseCode >= 200 && responseCode < 300) {
      var responseObject = JSON.parse(responseText);
      if (responseObject && responseObject.audioContent) {
        return Utilities.base64Decode(responseObject.audioContent);
      }
      lastError = new Error("Cloud TTS không trả dữ liệu audioContent hợp lệ.");
    } else {
      lastError = new Error("Cloud TTS lỗi HTTP " + responseCode + ": " + responseText.substring(0, 300));
    }

    if (attempt < GCP_TTS_MAX_RETRIES - 1) {
      Utilities.sleep(1000 * (attempt + 1));
    }
  }

  throw lastError || new Error("Cloud TTS thất bại không rõ nguyên nhân.");
}

/**
 * Tạo đoạn MP3 khoảng lặng (silence) theo số miligiây truyền vào
 */
function getSilenceBytes_(durationMs, apiKey) {
  var cacheKey = "silence_" + durationMs;
  if (SILENCE_BYTES_CACHE_[cacheKey]) {
    return SILENCE_BYTES_CACHE_[cacheKey];
  }

  var ssml = '<speak><break time="' + durationMs + 'ms"/></speak>';
  var silenceBytes = callGcpSpeech_(ssml, GCP_TTS_ROLE_CONFIG.female.voiceName, apiKey, true);
  SILENCE_BYTES_CACHE_[cacheKey] = silenceBytes;
  
  return silenceBytes;
}

function concatenateBytes_(byteSegments) {
  var combinedBytes = [];
  byteSegments.forEach(function(segmentBytes) {
    combinedBytes = combinedBytes.concat(segmentBytes);
  });
  return combinedBytes;
}

function synthesizeSpeechBlobWithGcp_(scriptText, jwtToken) {
  var apiKey = getApiKeyFromJwt_(jwtToken);
  if (!apiKey) {
    throw new Error("Thiếu JWT hợp lệ chứa API Key trong payload.");
  }

  var normalizedScript = normalizeListeningScriptFromCell_(scriptText);
  if (!normalizedScript) {
    throw new Error("Thiếu script để tạo audio.");
  }

  // Trường hợp không chia vai: dùng mặc định giọng Nữ (Zephyr)
  if (!shouldUseRoleBasedVoices_(normalizedScript)) {
    var mp3Bytes = callGcpSpeech_(normalizedScript, GCP_TTS_ROLE_CONFIG.female.voiceName, apiKey, false);
    return Utilities.newBlob(mp3Bytes, "audio/mp3", "audio.mp3");
  }

  // Trường hợp hội thoại phân vai
  var segments = parseListeningRoleSegments_(normalizedScript);
  var segmentMp3Bytes = [];

  for (var i = 0; i < segments.length; i++) {
    var segment = segments[i];
    var roleConfig = GCP_TTS_ROLE_CONFIG[segment.role] || GCP_TTS_ROLE_CONFIG.female;
    
    // 1. Tạo audio cho lời nói của nhân vật hiện tại
    var speechBytes = callGcpSpeech_(segment.text, roleConfig.voiceName, apiKey, false);
    segmentMp3Bytes.push(speechBytes);

    // 2. Chèn khoảng lặng trước khi chuyển sang phân đoạn tiếp theo (nếu chưa phải đoạn cuối)
    if (i < segments.length - 1) {
      var nextSegment = segments[i + 1];
      
      // Nếu phân đoạn tiếp theo là CÂU HỎI (问) -> Nghỉ 2s (2000ms)
      // Nếu là lời nói giữa các nhân vật (男/女) -> Nghỉ 1s (1000ms)
      var pauseDurationMs = (nextSegment.role === "femaleQuestion") ? 2000 : 1000;
      var silenceBytes = getSilenceBytes_(pauseDurationMs, apiKey);
      
      segmentMp3Bytes.push(silenceBytes);
    }
  }

  var combinedMp3Bytes = concatenateBytes_(segmentMp3Bytes);
  return Utilities.newBlob(combinedMp3Bytes, "audio/mp3", "audio.mp3");
}

function sheetHasListeningRows_(sheet) {
  if (!sheet) {
    return false;
  }
  if (isTargetListeningSheetName_(sheet.getName())) {
    return true;
  }

  // Hỗ trợ trường hợp các dạng bài được gộp chung vào 1 sheet (VD: "Bài 1"):
  // kiểm tra Cột I (Hướng dẫn giải) từ dòng 2 xem có dòng nào bắt đầu bằng "1. Phụ đề" / "Phụ đề" không
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) {
    return false;
  }
  var explanationValues = sheet.getRange(2, 9, lastRow - 1, 1).getDisplayValues();
  return explanationValues.some(function(row) {
    return hasListeningSubtitleHeader_(row[0]);
  });
}

function buildAudioGenerationSummaryText_(summary) {
  var lines = [
    "Spreadsheet: " + summary.spreadsheetName,
    "Folder audio: " + summary.folderUrl,
    "Tổng file tạo mới: " + summary.createdCount,
    "Tổng dòng bỏ qua: " + summary.skippedCount,
    "Tổng lỗi: " + summary.errorCount
  ];

  if (summary.processedSheets.length > 0) {
    lines.push("Chi tiết sheet:");
    summary.processedSheets.forEach(function(item) {
      lines.push("- " + item.sheetName + ": tạo " + item.createdCount + ", bỏ qua " + item.skippedCount + ", lỗi " + item.errorCount);
    });
  }

  return lines.join("\n");
}

function generateAudioFilesFromSpreadsheetUrl(spreadsheetUrl) {
  if (!spreadsheetUrl || typeof spreadsheetUrl !== "string") {
    throw new Error("Cần cung cấp đường dẫn Google Sheet hợp lệ.");
  }

  var spreadsheet = SpreadsheetApp.openByUrl(spreadsheetUrl.trim());
  var folder = getOrCreateGeneratedAudioFolder_(spreadsheet);
  var jwtToken = PropertiesService.getScriptProperties().getProperty(GEMINI_JWT_PROPERTY_NAME) || "";
  
  var summary = {
    spreadsheetName: spreadsheet.getName(),
    spreadsheetUrl: spreadsheet.getUrl(),
    folderName: folder.getName(),
    folderUrl: folder.getUrl(),
    createdCount: 0,
    skippedCount: 0,
    errorCount: 0,
    processedSheets: []
  };

  spreadsheet.getSheets().forEach(function(sheet) {
    if (!sheetHasListeningRows_(sheet)) {
      return;
    }

    var lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      return;
    }

    var requiredColumnCount = Math.max(sheet.getLastColumn(), 17);
    var rowValues = sheet.getRange(2, 1, lastRow - 1, requiredColumnCount).getDisplayValues();
    var sheetSummary = {
      sheetName: sheet.getName(),
      createdCount: 0,
      skippedCount: 0,
      errorCount: 0
    };

    if (!sheet.getRange("O1").getDisplayValue()) {
      sheet.getRange("O1").setValue("Audio URL");
    }
    if (!sheet.getRange("P1").getDisplayValue()) {
      sheet.getRange("P1").setValue("Audio File ID");
    }
    if (!sheet.getRange("Q1").getDisplayValue()) {
      sheet.getRange("Q1").setValue("Audio Status");
    }

    var isTargetBySheetName = isTargetListeningSheetName_(sheet.getName());
    var listeningQuestionOrder = 0;

    rowValues.forEach(function(row, index) {
      var rowNumber = index + 2;
      var explanationText = row[8] || "";
      var isListeningRow = hasListeningSubtitleHeader_(explanationText);
      if (!isListeningRow && !isTargetBySheetName) {
        return;
      }

      listeningQuestionOrder++;

      var scriptText = normalizeListeningScriptFromCell_(row[5]);
      var rawFileName = extractAudioFileNameFromColumnN_(row[13]);
      var existingFileId = row[15] || "";

      if (!scriptText) {
        sheet.getRange("Q" + rowNumber).setValue("Bỏ qua: thiếu script ở cột F");
        sheetSummary.skippedCount++;
        summary.skippedCount++;
        return;
      }

      // Nếu cột N trống, tự động đặt tên file theo tên sheet + số thứ tự câu hỏi nghe (VD: Bài 1_1.mp3)
      if (!rawFileName) {
        rawFileName = sheet.getName() + "_" + listeningQuestionOrder;
      }

      if (existingFileId) {
        sheet.getRange("Q" + rowNumber).setValue("Bỏ qua: đã có file ID ở cột P");
        sheetSummary.skippedCount++;
        summary.skippedCount++;
        return;
      }

      try {
        var audioBlob = synthesizeSpeechBlobWithGcp_(scriptText, jwtToken);
        var sanitizedFileName = sanitizeAudioFileName_(rawFileName);
        audioBlob.setName(sanitizedFileName);
        var audioFile = folder.createFile(audioBlob);

        sheet.getRange("O" + rowNumber).setValue(audioFile.getUrl());
        sheet.getRange("P" + rowNumber).setValue(audioFile.getId());
        sheet.getRange("Q" + rowNumber).setValue("OK");

        sheetSummary.createdCount++;
        summary.createdCount++;
      } catch (error) {
        sheet.getRange("Q" + rowNumber).setValue("Lỗi: " + error.message);
        sheetSummary.errorCount++;
        summary.errorCount++;
      }
    });

    summary.processedSheets.push(sheetSummary);
  });

  summary.message = buildAudioGenerationSummaryText_(summary);
  return summary;
}