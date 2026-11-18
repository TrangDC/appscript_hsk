// --- Shared AI Adapter Functions ---

const OPENAI_API_ENDPOINT = "https://api.openai.com/v1/responses";
const OPENAI_MODEL_NAME = "gpt-6-luna";
const OPENAI_SERVICE_TIER = "flex";
const OPENAI_JWT_PROPERTY_NAME = "OPENAI_JWT_TOKEN";
const OPENAI_MAX_RETRIES_PER_KEY = 2;
const OPENAI_RETRY_WAIT_MS = 3000;

/**
 * Decode JWT để lấy OpenAI API key từ payload.
 * Nếu chưa truyền JWT trực tiếp, hàm sẽ đọc từ Script Properties.
 * @param {string} jwtToken JWT được truyền vào từ phía caller.
 * @returns {string|null} OpenAI API key hoặc null nếu không hợp lệ.
 */
function getOpenAIKeyFromJwt_(jwtToken) {
  try {
    let tokenToDecode = jwtToken;

    if (!tokenToDecode || typeof tokenToDecode !== "string") {
      tokenToDecode = PropertiesService.getScriptProperties().getProperty(OPENAI_JWT_PROPERTY_NAME);
    }

    if (!tokenToDecode || typeof tokenToDecode !== "string") {
      Logger.log("Lỗi: Không tìm thấy JWT trong tham số hoặc Script Properties.");
      return null;
    }

    const parts = tokenToDecode.split(".");
    if (parts.length < 2) {
      Logger.log("Lỗi: JWT không đúng định dạng header.payload.signature.");
      return null;
    }

    const payloadBytes = Utilities.base64DecodeWebSafe(parts[1]);
    const payloadText = Utilities.newBlob(payloadBytes).getDataAsString("UTF-8");
    const payload = JSON.parse(payloadText);

    const openAIKey = payload && typeof payload.openai_key === "string" ? payload.openai_key.trim() : "";
    if (!openAIKey) {
      Logger.log("Lỗi: JWT không chứa trường 'openai_key' hợp lệ.");
      return null;
    }

    return openAIKey;

  } catch (e) {
    Logger.log("Lỗi khi giải mã JWT để lấy OpenAI API key: " + e);
    return null;
  }
}

function buildOpenAIInputContent_(prompt, pdfBlobs) {
  const content = [{ type: "input_text", text: prompt }];

  if (pdfBlobs && Array.isArray(pdfBlobs)) {
    pdfBlobs.forEach(function(blob, index) {
      if (!blob || blob.getContentType() !== "application/pdf") {
        return;
      }

      try {
        const base64Data = Utilities.base64Encode(blob.getBytes());
        content.push({
          type: "input_file",
          filename: "reference_" + (index + 1) + ".pdf",
          file_data: "data:application/pdf;base64," + base64Data
        });
        Logger.log("Đã đính kèm PDF #" + (index + 1) + " vào request OpenAI.");
      } catch (e) {
        Logger.log("Cảnh báo: Không thể mã hóa PDF #" + (index + 1) + ": " + e.message);
      }
    });
  }

  return content;
}

function extractOpenAITextResponse_(responseObject) {
  if (!responseObject) {
    return "";
  }

  if (typeof responseObject.output_text === "string" && responseObject.output_text.trim() !== "") {
    return responseObject.output_text;
  }

  if (Array.isArray(responseObject.output)) {
    for (let i = 0; i < responseObject.output.length; i++) {
      const item = responseObject.output[i];
      if (!item || !Array.isArray(item.content)) {
        continue;
      }

      for (let j = 0; j < item.content.length; j++) {
        const part = item.content[j];
        if (!part) {
          continue;
        }

        if (typeof part.text === "string" && part.text.trim() !== "") {
          return part.text;
        }

        if (part.type === "output_text" && typeof part.text === "string" && part.text.trim() !== "") {
          return part.text;
        }
      }
    }
  }

  return "";
}

function parseJsonTextResponse_(text) {
  const cleanedText = String(text || "").replace(/^```(?:json)?\s*|```\s*$/g, "").trim();
  return JSON.parse(cleanedText);
}

function normalizeOpenAIJsonSchema_(schemaNode) {
  if (schemaNode === null || schemaNode === undefined) {
    return schemaNode;
  }

  if (Array.isArray(schemaNode)) {
    return schemaNode.map(function(item) {
      return normalizeOpenAIJsonSchema_(item);
    });
  }

  if (typeof schemaNode !== "object") {
    return schemaNode;
  }

  const normalizedNode = {};
  Object.keys(schemaNode).forEach(function(key) {
    normalizedNode[key] = normalizeOpenAIJsonSchema_(schemaNode[key]);
  });

  if (normalizedNode.type === "object") {
    if (!normalizedNode.properties) {
      normalizedNode.properties = {};
    }

    const propertyKeys = Object.keys(normalizedNode.properties);
    if (propertyKeys.length > 0) {
      const requiredKeys = Array.isArray(normalizedNode.required) ? normalizedNode.required.slice() : [];
      propertyKeys.forEach(function(key) {
        if (requiredKeys.indexOf(key) === -1) {
          requiredKeys.push(key);
        }
      });
      normalizedNode.required = requiredKeys;
    }

    normalizedNode.additionalProperties = false;
  }

  return normalizedNode;
}

function buildOpenAIPayload_(prompt, jsonSchema, pdfBlobs, serviceTier) {
  const payload = {
    model: OPENAI_MODEL_NAME,
    input: [{
      role: "user",
      content: buildOpenAIInputContent_(prompt, pdfBlobs)
    }]
  };

  // Nếu có serviceTier thì gắn vào (ví dụ "flex"), nếu null/undefined thì dùng standard mặc định
  if (serviceTier) {
    payload.service_tier = serviceTier;
  }

  if (jsonSchema) {
    payload.text = {
      format: {
        type: "json_schema",
        name: "structured_output",
        schema: normalizeOpenAIJsonSchema_(jsonSchema),
        strict: true
      }
    };
  }

  return payload;
}

function callOpenAIWithOptionalSchema_(prompt, jsonSchema, pdfBlobs, jwtToken) {
  const apiKey = getOpenAIKeyFromJwt_(jwtToken);
  if (!apiKey) {
    return { error: "Thiếu JWT hợp lệ chứa OpenAI API key trong payload." };
  }

  let lastError = null;
  let currentServiceTier = OPENAI_SERVICE_TIER; // Mặc định thử "flex"
  const maxAttempts = 3; // Cho phép thử tối đa 3 lần (đặc biệt khi fallback từ flex sang standard)

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    Logger.log("-> Đang thử gọi OpenAI (tier: " + (currentServiceTier || "standard") + "), lần " + (attempt + 1) + "...");

    try {
      if (attempt > 0) {
        Utilities.sleep(OPENAI_RETRY_WAIT_MS);
      }

      const payload = buildOpenAIPayload_(prompt, jsonSchema, pdfBlobs, currentServiceTier);
      const response = UrlFetchApp.fetch(OPENAI_API_ENDPOINT, {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify(payload),
        headers: {
          Authorization: "Bearer " + apiKey
        },
        muteHttpExceptions: true
      });

      const responseCode = response.getResponseCode();
      const rawResponseText = response.getContentText();
      Logger.log("  -> OpenAI trả về mã: " + responseCode);

      let responseObject = null;
      try {
        responseObject = JSON.parse(rawResponseText);
      } catch (parseError) {
        lastError = {
          error: "Phản hồi từ OpenAI không phải JSON hợp lệ.",
          details: rawResponseText.substring(0, 300)
        };
        continue;
      }

      if (responseCode >= 200 && responseCode < 300) {
        try {
          const textOutput = extractOpenAITextResponse_(responseObject);
          if (!textOutput) {
            lastError = {
              error: "OpenAI không trả về nội dung text hợp lệ.",
              details: rawResponseText.substring(0, 300)
            };
            continue;
          }

          return parseJsonTextResponse_(textOutput);
        } catch (innerParseError) {
          lastError = {
            error: "Nội dung trả về từ OpenAI không phải JSON hợp lệ.",
            details: innerParseError.message
          };
          continue;
        }
      }

      // Xử lý fallback khi flex_unavailable
      const errCode = (responseObject && responseObject.error && responseObject.error.code) || "";
      const errMsg = (responseObject && responseObject.error && responseObject.error.message) || "";
      if (errCode === "flex_unavailable" || errMsg.indexOf("Flex processing is temporarily unavailable") !== -1) {
        Logger.log("⚠️ Phát hiện flex_unavailable! Tự động chuyển sang standard processing và thử lại ngay...");
        currentServiceTier = null; // Bỏ service_tier để chạy standard processing
        continue;
      }

      const structuredError = responseObject.error ? JSON.stringify(responseObject.error) : rawResponseText;
      lastError = {
        error: "Lỗi gọi OpenAI API: " + responseCode,
        details: structuredError
      };

      if (responseCode !== 429 && responseCode < 500) {
        break;
      }
    } catch (fetchError) {
      lastError = {
        error: "Lỗi kết nối mạng đến OpenAI API.",
        details: fetchError.message
      };
    }
  }

  Logger.log("-> Thất bại sau khi thử OpenAI API key lấy từ JWT.");
  return lastError || { error: "Đã xảy ra lỗi không xác định khi gọi OpenAI API." };
}

/**
 * Gọi Gemini API với một prompt, dùng JWT hoặc Script Properties để lấy OpenAI key,
 * và thực hiện retry nếu gặp lỗi.
 * @param {string} prompt Câu lệnh yêu cầu gửi đến Gemini.
 * @return {object|null} Đối tượng JavaScript đã được phân tích từ phản hồi JSON,
 *                       hoặc một đối tượng lỗi { error: string, details?: any } nếu tất cả keys đều lỗi.
 */
function callGeminiAndParseJson(prompt, jwtToken) {
  return callOpenAIWithOptionalSchema_(prompt, null, null, jwtToken);
}