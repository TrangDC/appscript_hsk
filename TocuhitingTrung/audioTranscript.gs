const OPENAI_AUDIO_TRANSCRIPT_ENDPOINT = "https://api.openai.com/v1/audio/transcriptions";
const OPENAI_AUDIO_TRANSCRIPT_MODEL = "gpt-transcribe";
const AUDIO_TRANSCRIPT_CACHE_PREFIX = "legacy_audio_transcript__";
const AUDIO_TRANSCRIPT_MAX_PROPERTY_LENGTH = 8000;
const AUDIO_TRANSCRIPT_USE_SCRIPT_PROPERTIES = false;

function buildShortMp3Label_(mp3Url) {
  if (!mp3Url) {
    return "";
  }

  var normalizedUrl = String(mp3Url);
  if (normalizedUrl.length <= 80) {
    return normalizedUrl;
  }

  return normalizedUrl.substring(0, 77) + "...";
}

function buildTranscriptPreview_(transcriptText) {
  if (!transcriptText) {
    return "";
  }

  var normalizedText = String(transcriptText).replace(/\s+/g, " ").trim();
  if (normalizedText.length <= 40) {
    return normalizedText;
  }

  return normalizedText.substring(0, 37) + "...";
}

function isListeningExerciseType_(exerciseType) {
  return [
    "word_listen_fill",
    "word_listen_select",
    "grammar_listen_select",
    "word_listen_select_hsk3"
  ].indexOf(exerciseType || "") !== -1;
}

function extractMp3UrlFromLegacyContent_(content) {
  if (!content) {
    return "";
  }

  var match = String(content).match(/url:\s*(https?:\/\/\S+?\.mp3(?:\?\S*)?)/i);
  return match ? match[1] : "";
}

function buildAudioTranscriptCacheKey_(mp3Url) {
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, mp3Url || "", Utilities.Charset.UTF_8);
  var hash = digest.map(function(byte) {
    var normalized = byte < 0 ? byte + 256 : byte;
    return ("0" + normalized.toString(16)).slice(-2);
  }).join("");
  return AUDIO_TRANSCRIPT_CACHE_PREFIX + hash;
}

function getCachedAudioTranscript_(mp3Url) {
  if (!mp3Url) {
    return "";
  }

  var cacheKey = buildAudioTranscriptCacheKey_(mp3Url);
  var cache = CacheService.getScriptCache();
  var cachedValue = cache.get(cacheKey);
  if (cachedValue) {
    Logger.log("[Transcript] CacheService hit: " + buildShortMp3Label_(mp3Url));
    return cachedValue;
  }

  if (!AUDIO_TRANSCRIPT_USE_SCRIPT_PROPERTIES) {
    Logger.log("[Transcript] Cache miss (không dùng ScriptProperties): " + buildShortMp3Label_(mp3Url));
    return "";
  }

  var storedValue = PropertiesService.getScriptProperties().getProperty(cacheKey);
  if (storedValue) {
    Logger.log("[Transcript] ScriptProperties hit: " + buildShortMp3Label_(mp3Url));
    cache.put(cacheKey, storedValue, 21600);
    return storedValue;
  }

  Logger.log("[Transcript] Cache miss: " + buildShortMp3Label_(mp3Url));

  return "";
}

function setCachedAudioTranscript_(mp3Url, transcriptText) {
  if (!mp3Url || !transcriptText) {
    return;
  }

  var cacheKey = buildAudioTranscriptCacheKey_(mp3Url);
  var normalizedText = String(transcriptText).trim();
  CacheService.getScriptCache().put(cacheKey, normalizedText, 21600);
  if (AUDIO_TRANSCRIPT_USE_SCRIPT_PROPERTIES && normalizedText.length <= AUDIO_TRANSCRIPT_MAX_PROPERTY_LENGTH) {
    PropertiesService.getScriptProperties().setProperty(cacheKey, normalizedText);
  }
  Logger.log("[Transcript] Đã lưu cache transcript: " + buildShortMp3Label_(mp3Url));
}

function deleteAudioTranscriptCacheProperties(limit) {
  var scriptProperties = PropertiesService.getScriptProperties();
  var allProperties = scriptProperties.getProperties();
  var cacheKeys = Object.keys(allProperties).filter(function(key) {
    return key.indexOf(AUDIO_TRANSCRIPT_CACHE_PREFIX) === 0;
  });
  var maxDelete = typeof limit === "number" && limit > 0 ? Math.floor(limit) : cacheKeys.length;
  var deletedCount = 0;

  cacheKeys.slice(0, maxDelete).forEach(function(key) {
    scriptProperties.deleteProperty(key);
    deletedCount++;
  });

  CacheService.getScriptCache().removeAll(cacheKeys.slice(0, maxDelete));

  Logger.log("[Transcript] Đã xóa " + deletedCount + " property cache transcript.");

  return {
    deletedCount: deletedCount,
    remainingCount: Math.max(cacheKeys.length - deletedCount, 0)
  };
}

function deleteAllAudioTranscriptCacheProperties() {
  return deleteAudioTranscriptCacheProperties();
}

function countAudioTranscriptCacheProperties() {
  var allProperties = PropertiesService.getScriptProperties().getProperties();
  var cacheKeys = Object.keys(allProperties).filter(function(key) {
    return key.indexOf(AUDIO_TRANSCRIPT_CACHE_PREFIX) === 0;
  });

  Logger.log("[Transcript] Số property cache transcript hiện có: " + cacheKeys.length);

  return {
    count: cacheKeys.length,
    sampleKeys: cacheKeys.slice(0, 10)
  };
}

function downloadMp3BlobFromUrl_(mp3Url) {
  var response = UrlFetchApp.fetch(mp3Url, {
    muteHttpExceptions: true,
    followRedirects: true
  });
  var responseCode = response.getResponseCode();
  if (responseCode < 200 || responseCode >= 300) {
    throw new Error("Không thể tải file mp3. HTTP " + responseCode);
  }

  var blob = response.getBlob();
  blob.setName("legacy-audio.mp3");
  return blob;
}

function transcribeMp3WithOpenAI_(mp3Url, jwtToken) {
  Logger.log("[Transcript] Bắt đầu gọi OpenAI transcript: " + buildShortMp3Label_(mp3Url));
  var apiKey = getOpenAIKeyFromJwt_(jwtToken);
  if (!apiKey) {
    throw new Error("Thiếu JWT hợp lệ chứa OpenAI API key trong payload.");
  }

  var mp3Blob = downloadMp3BlobFromUrl_(mp3Url);
  Logger.log("[Transcript] Đã tải mp3 thành công, đang gửi OpenAI: " + buildShortMp3Label_(mp3Url));
  var response = UrlFetchApp.fetch(OPENAI_AUDIO_TRANSCRIPT_ENDPOINT, {
    method: "post",
    payload: {
      model: OPENAI_AUDIO_TRANSCRIPT_MODEL,
      file: mp3Blob,
      response_format: "json"
    },
    headers: {
      Authorization: "Bearer " + apiKey
    },
    muteHttpExceptions: true
  });

  var responseCode = response.getResponseCode();
  var responseText = response.getContentText();
  Logger.log("[Transcript] OpenAI transcript trả về mã: " + responseCode + " cho " + buildShortMp3Label_(mp3Url));
  if (responseCode < 200 || responseCode >= 300) {
    throw new Error("OpenAI transcript lỗi HTTP " + responseCode + ": " + responseText.substring(0, 300));
  }

  var responseObject = JSON.parse(responseText);
  var transcriptText = responseObject && responseObject.text ? String(responseObject.text).trim() : "";
  if (!transcriptText) {
    throw new Error("OpenAI không trả transcript hợp lệ.");
  }

  Logger.log("[Transcript] Nhận transcript thành công, độ dài " + transcriptText.length + " ký tự, preview: " + buildTranscriptPreview_(transcriptText));

  return transcriptText;
}

function getOrCreateAudioTranscript_(mp3Url, jwtToken) {
  if (!mp3Url) {
    return "";
  }

  var cachedTranscript = getCachedAudioTranscript_(mp3Url);
  if (cachedTranscript) {
    return cachedTranscript;
  }

  var transcriptText = transcribeMp3WithOpenAI_(mp3Url, jwtToken);
  setCachedAudioTranscript_(mp3Url, transcriptText);
  return transcriptText;
}