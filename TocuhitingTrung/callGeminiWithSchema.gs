/**
 * Bước 1.1: Hàm gọi Gemini AI hỗ trợ gửi NHIỀU File PDF trực tiếp (Base64)
 * @param {string} prompt Câu lệnh
 * @param {number} number Loại Schema
 * @param {Array<Blob>} pdfBlobs Mảng chứa các file PDF (Ví dụ: [BlobBàiHọc, BlobMụcLục])
 */
function callGeminiWithSchema(prompt, number, pdfBlobs = null) {
  const MAX_RETRIES = 5;          // Số lần thử lại
  const WAIT_TIME_MS = 5000;      // Thời gian chờ giữa các lần thử lại
  const propertyKey = "VERTEX_AI_JSON_CREDENTIALS";
  const credentialsStr = PropertiesService.getScriptProperties().getProperty(propertyKey);
  const credentials = JSON.parse(credentialsStr);
  
  // Lấy Project ID và Location từ credentials
  const projectId = credentials.project_id;
  const location = "us-central1"; // Có thể thay đổi location tùy ý
  const modelName = "gemini-2.5-pro"; // Model Gemini Vertex AI

  let schema = "";
  
  // Cấu trúc Schema cho Dạng 1
  const responseSchema = {
    "type": "object",
    "properties": {
      "options": { 
        "type": "array", 
        "items": { "type": "string" },
        "description": "Danh sách 6 từ Hán đơn làm lựa chọn A, B, C, D, E, F" 
      },
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "full_word": { "type": "string", "description": "Từ vựng đầy đủ (VD: 学生)" },
            "q_text": { "type": "string", "description": "Nội dung có chỗ trống (VD: （ ）生)" },
            "pinyin": { "type": "string", "description": "Phiên âm của cả từ" },
            "answer_index": { "type": "integer", "description": "Số thứ tự đáp án đúng từ 1 đến 6" },
            "meaning": { "type": "string", "description": "Nghĩa tiếng Việt" },
            "analysis_paragraph": {
              "type": "string",
              "description": "Lời giải ngắn gọn bằng Tiếng Việt."
            }
          },
          "required": ["full_word", "q_text", "pinyin", "answer_index", "meaning", "analysis_paragraph"]
        }
      }
    },
    "required": ["options", "questions"]
  };

  const responseSchemaDang2 = {
    "type": "object",
    "properties": {
      "pairs": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string" },
            "pinyin": { "type": "string" },
            "meaning": { "type": "string" },
            "explanation": { "type": "string", "description": "Câu giải thích mẫu: - 是 phiên âm là shì, có nghĩa là 'là'" }
          },
          "required": ["word", "pinyin", "meaning", "explanation"]
        }
      },
      "shuffled_pinyins": {
        "type": "array",
        "items": { "type": "string" }
      },
      "answer_string": { "type": "string", "description": "Đáp án cho 4 cặp nối, để theo format {số}{số}, {số}{số}" }
    },
    "required": ["pairs", "shuffled_pinyins", "answer_string"]
  };

  const responseSchemaDang3 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string" },
            "pinyin": { "type": "string" },
            "displayed_meaning": { "type": "string" },
            "is_correct": { "type": "integer" },
            "explanation": { 
              "type": "string", 
              "description": "Lời giải bắt đầu bằng cụm 'Khẳng định... là SAI/ĐÚNG.' sau đó mới giải thích chi tiết." 
            }
          },
          // ĐÚNG: Các trường này là bắt buộc đối với mỗi item trong mảng
          "required": ["word", "pinyin", "displayed_meaning", "is_correct", "explanation"] 
        }
      }
    },
    // ĐÚNG: Ở cấp độ ngoài cùng, chỉ có trường "questions" là bắt buộc
    "required": ["questions"] 
  };

  // Thêm vào trong hàm callGeminiWithSchema đoạn Schema cho Dạng 4
  const responseSchemaDang4 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string", "description": "Từ vựng đầy đủ (VD: 老师)" },
            "pinyin": { "type": "string" },
            "meaning": { "type": "string" },
            "display_format": { "type": "string", "description": "Định dạng điền từ (VD: 老[师])" },
            "explanation": { "type": "string", "description": "Lời giải mẫu: 老师 có phiên âm là lǎoshī, nghĩa là 'Thầy, cô giáo'" }
          },
          "required": ["word", "pinyin", "meaning", "display_format", "explanation"]
        }
      }
    },
    "required": ["questions"]
  };

  const responseSchemaDang5 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string" },
            "pinyin": { "type": "string" },
            "meaning": { "type": "string" },
            "options": { 
              "type": "array", 
              "items": { "type": "string" },
              "description": "3 phương án lựa chọn. Với câu 1-2 là text đơn, câu 3-4 AI cung cấp dạng 'ChữHán|Pinyin'"
            },
            "answer_index": { 
              "type": "integer", 
              "description": "Vị trí đáp án đúng (1, 2, hoặc 3). BẮT BUỘC phải xáo trộn vị trí này giữa 4 câu hỏi." 
            },
            "explanation": { "type": "string" }
          },
          "required": ["word", "pinyin", "meaning", "options", "answer_index", "explanation"]
        }
      }
    },
    "required": ["questions"]
  };

  const responseSchema6 = {
    "type": "object",
    "properties": {
      "hoc_lieu": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "hanzi": { "type": "string" },
            "pinyin": { "type": "string" }
          }
        },
        "minItems": 5, "maxItems": 5
      },
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "speaker_A_hanzi": { "type": "string" },
            "speaker_A_pinyin": { "type": "string" },
            "speaker_B_hanzi": { "type": "string" },
            "speaker_B_pinyin": { "type": "string" },
            "blank_position": { "type": "string", "enum": ["A", "B"] },
            "answer_index": { "type": "integer" },
            "explanation_analysis": { "type": "string" },
            "translation_A": { "type": "string", "description": "Bản dịch Tiếng Việt lời thoại của người nói A" },
            "translation_B": { "type": "string", "description": "Bản dịch Tiếng Việt lời thoại của người nói B" },
            "grammar_index": { 
              "type": "integer", 
              "description": "Chỉ ghi con số (VD: 1, 2, 3). CHỈ ĐIỀN DUY NHẤT 1 CON SỐ NGUYÊN (VD: '1', '2', '3'). CẤM ĐIỀN các dạng số thập phân hay liệt kê như '1.2', '3.3', '1,2'. Số ở đây là Số thứ tự của cấu trúc ngữ pháp dùng trong câu, tra cứu từ PDF Mục lục." 
            }
          }
        },
        "minItems": 5, "maxItems": 5
      }
    },
    "required": ["hoc_lieu", "questions"]
  };

  const responseSchema7 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "q_text": { "type": "string", "description": "Gồm 2 dòng: Chữ Hán và Pinyin" },
            "is_ok": { "type": "integer", "description": "1 là đúng, 0 là sai" },
            "explanation": { "type": "string" },
            "grammar_index": { 
              "type": "integer", 
              "description": "Chỉ ghi con số (VD: 1, 2, 3). Số thứ tự của cấu trúc ngữ pháp dùng trong câu, tra cứu từ PDF Mục lục. CHỈ ĐIỀN DUY NHẤT 1 CON SỐ NGUYÊN (VD: '1', '2', '3'). CẤM ĐIỀN các dạng số thập phân hay liệt kê như '1.2', '3.3', '1,2'." 
            }
          }
        }
      }
    },
    "required": ["questions"]
  };

  const responseSchema8 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "scrambled_elements": { 
              "type": "string", 
              "description": "Chuỗi từ bị xáo trộn, ngăn cách bởi dấu chấm phẩy (;). Số lượng thành phần TỪ 5 ĐẾN 8." 
            },
            "correct_order": { 
              "type": "integer", 
              "description": "CHỈ CHỨA CÁC CHỮ SỐ viết liền nhau (VD: '31524'). TUYỆT ĐỐI KHÔNG viết chữ Hán vào đây." 
            },
            "explanation_logic": { "type": "string" },
            "translation": { "type": "string" },
            "grammar_index": { 
              "type": "integer", 
              "description": "Chỉ ghi SỐ NGUYÊN (VD: 1, 2, 3)." 
            }
          }
        }
      }
    },
    "required": ["questions"]
  };

  const responseSchema9 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "script_text": { "type": "string" },
            "options": { "type": "array", "items": { "type": "string" } },
            "answer_index": { "type": "integer" },
            "explanation_logic": { "type": "string" },
            "translation": { "type": "string" },
            "grammar_index": { 
              "type": "integer", 
              "description": "Chỉ ghi con số (VD: 1, 2, 3). Số thứ tự của cấu trúc ngữ pháp dùng trong câu, tra cứu từ PDF Mục lục. CHỈ ĐIỀN DUY NHẤT 1 CON SỐ NGUYÊN (VD: '1', '2', '3'). CẤM ĐIỀN các dạng số thập phân hay liệt kê như '1.2', '3.3', '1,2'." 
            }
          }
        }
      }
    },
    "required": ["questions"]
  };

  const responseSchema10 = {
    "type": "object",
    "properties": {
      "hoc_lieu": {
        "type": "array",
        "items": { "type": "string" },
        "description": "Mảng gồm đúng 6 từ vựng để làm học liệu, ví dụ: ['着急', '游戏', '带', '搬', '地图', '打算']"
      },
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "dialogue": { "type": "string", "description": "Đoạn hội thoại có chỗ trống (  )" },
            "answer_index": { "type": "integer", "description": "Số thứ tự đáp án đúng, từ 1 đến 6" },
            "filled_word": { "type": "string", "description": "Từ Hán được điền vào" },
            "word_meaning": { "type": "string", "description": "Nghĩa của từ đó, ví dụ: 'dự định'" },
            "explanation": { "type": "string", "description": "Giải thích ngắn gọn nối tiếp sau nghĩa (VD: 'phù hợp với ngữ cảnh...'). Bắt đầu bằng chữ thường." },
            "full_dialogue": { "type": "string", "description": "Đoạn hội thoại hoàn chỉnh đã điền từ. BẮT BUỘC dùng \\n để xuống dòng giữa A: và B:" },
            "translation": { "type": "string", "description": "Bản dịch tiếng Việt của hội thoại. BẮT BUỘC dùng \\n để xuống dòng giữa A: và B:" }
          },
          "required": ["dialogue", "answer_index", "filled_word", "word_meaning", "explanation", "full_dialogue", "translation"]
        }
      }
    },
    "required": ["hoc_lieu", "questions"]
  };

  const responseSchema11 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string", "description": "Chữ Hán được điền (VD: 复习)" },
            "pinyin": { "type": "string", "description": "Phiên âm của chữ Hán (VD: fùxí)" },
            "meaning": { "type": "string", "description": "Nghĩa tiếng Việt (VD: Ôn tập)" },
            "sentence_with_blank": { "type": "string", "description": "Câu hỏi có chứa đáp án trong ngoặc vuông và phiên âm (VD: 你 [复习] (fùxí) 好明天的考试了吗？)" },
            "explanation": { "type": "string", "description": "Giải thích lý do điền từ này (VD: là từ phù hợp vì có bổ ngữ...). Bắt đầu bằng chữ thường." },
            "full_sentence": { "type": "string", "description": "Câu hoàn chỉnh không có ngoặc (VD: 你复习好明天的考试了吗？)" },
            "translation": { "type": "string", "description": "Bản dịch tiếng Việt của câu hoàn chỉnh" }
          },
          "required": ["word", "pinyin", "meaning", "sentence_with_blank", "explanation", "full_sentence", "translation"]
        },
        "minItems": 4,
        "maxItems": 4
      }
    },
    "required": ["questions"]
  };

  const responseSchema12 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string" },
            "explanation_intro": { "type": "string", "description": "Câu giải thích dẫn dắt, ví dụ: Người phụ nữ nói \"我在玩游戏\"" },
            "explanation_intro_trans": { "type": "string", "description": "Nghĩa của câu dẫn dắt trong ngoặc đơn, ví dụ: (Tôi đang chơi game)" },
            "options": {
              "type": "array",
              "items": { "type": "string" },
              "description": "Đúng 3 phương án tiếng Trung"
            },
            "options_translation": {
              "type": "array",
              "items": { "type": "string" },
              "description": "Nghĩa tiếng Việt của 3 phương án tương ứng, đặt trong ngoặc đơn. Ví dụ: (Đọc sách)"
            },
            "answer_index": { "type": "integer", "description": "Số thứ tự đáp án đúng từ 1 đến 3" },
            "script": { "type": "string", "description": "Nội dung script tiếng Trung. BẮT BUỘC dùng \\n để xuống dòng giữa 男:, 女:, 问:" },
            "translation": { "type": "string", "description": "Bản dịch tiếng Việt của script. BẮT BUỘC dùng Nam:, Nữ:, Câu Hỏi: và dùng \\n để xuống dòng giữa chúng." }
          },
          "required": ["word", "explanation_intro", "explanation_intro_trans", "options", "options_translation", "answer_index", "script", "translation"]
        },
        "minItems": 5,
        "maxItems": 5
      }
    },
    "required": ["questions"]
  };

  // Cập nhật switch case trong hàm callGeminiWithSchema
  switch (number) {
    case 1: schema = responseSchema; break;
    case 2: schema = responseSchemaDang2; break;
    case 3: schema = responseSchemaDang3; break;
    case 4: schema = responseSchemaDang4; break;
    case 5: schema = responseSchemaDang5; break; // Case cho dạng 5
    case 6: schema = responseSchema6; break;
    case 7: schema = responseSchema7; break;
    case 8: schema = responseSchema8; break;
    case 9: schema = responseSchema9; break;
    case 10: schema = responseSchema10; break;
    case 11: schema = responseSchema11; break;
    case 12: schema = responseSchema12; break;
  }

  let requestParts = [
    { "text": prompt }
  ];

  // Nếu có pdfBlob, chuyển sang Base64 và thêm vào mảng Parts
  if (pdfBlobs && Array.isArray(pdfBlobs)) {
    pdfBlobs.forEach((blob, index) => {
      if (blob && blob.getContentType() === "application/pdf") {
        try {
          let base64Data = Utilities.base64Encode(blob.getBytes());
          requestParts.push({
            "inline_data": {
              "mime_type": "application/pdf",
              "data": base64Data
            }
          });
          Logger.log(`Hành động: Đã đóng gói file PDF thứ ${index + 1} vào payload gửi cho AI.`);
        } catch (err) {
          Logger.log(`Cảnh báo: Lỗi khi mã hóa PDF thứ ${index + 1}: ` + err.message);
        }
      }
    });
  }
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      if (attempt > 0) {
        Logger.log(`Đang thử lại lần ${attempt}...`);
        Utilities.sleep(WAIT_TIME_MS); // Nghỉ một chút trước khi thử lại
      }

      // Tạo JWT token từ service account credentials
      const accessToken = createAccessTokenFromServiceAccount(credentials);
      
      // Xây dựng URL endpoint cho Vertex AI
      const url = `https://${location}-aiplatform.googleapis.com/v1/projects/${projectId}/locations/${location}/publishers/google/models/${modelName}:generateContent`;
      
      let payload = {
        "contents": [{ 
          "role": "user",
          "parts": requestParts 
        }], // Gửi cả Text và PDF
        "generationConfig": {
          "response_mime_type": "application/json",
          "response_schema": schema,
          "temperature": 0.7,      // <-- ĐÃ THÊM: Độ sáng tạo thấp để AI tập trung vào logic
          "top_p": 0.9,            // <-- ĐÃ THÊM: Cắt tỉa các từ khóa quá phi lý
        }
      };

      let options = {
        "method": "post",
        "contentType": "application/json",
        "payload": JSON.stringify(payload),
        "headers": {
          "Authorization": "Bearer " + accessToken
        },
        "muteHttpExceptions": true
      };

      let response = UrlFetchApp.fetch(url, options);
      let resJson = JSON.parse(response.getContentText());
      
      if (response.getResponseCode() === 200 && resJson.candidates && resJson.candidates[0].content && resJson.candidates[0].content.parts[0].text) {
        return JSON.parse(resJson.candidates[0].content.parts[0].text);
      } else {
        const errorMsg = resJson.error ? resJson.error.message : "AI trả về kết quả không hợp lệ hoặc dính lỗi an toàn (Safety).";
        throw new Error(errorMsg);
      }

    } catch (e) {
      Logger.log(`Lỗi lần thử ${attempt + 1}: ${e.message}`);
      if (attempt === MAX_RETRIES) {
        throw new Error("Tất cả lần thử đều thất bại. Lỗi cuối cùng: " + e.message);
      }
    }
  }
}


/**
 * Bước 1: Hàm lấy dữ liệu Blob từ Link PDF.
 * Hỗ trợ cả link Google Drive (dạng /file/d/ID/view) và link trực tiếp.
 */
function getPdfBlob(pdfUrl) {
  if (!pdfUrl || typeof pdfUrl !== 'string' || pdfUrl.indexOf("http") === -1) {
    Logger.log("Thông báo: Không có link PDF hợp lệ hoặc người dùng dán text trực tiếp.");
    return null;
  }

  try {
    // 1. Xử lý nếu là link Google Drive
    if (pdfUrl.includes("drive.google.com")) {
      Logger.log("Phát hiện link Google Drive. Đang trích xuất File ID...");
      
      // Trích xuất ID từ link Drive (Dùng Regex tìm chuỗi ID nằm giữa /d/ và /view)
      var fileIdMatch = pdfUrl.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if (fileIdMatch && fileIdMatch[1]) {
        var fileId = fileIdMatch[1];
        Logger.log("Đã tìm thấy File ID: " + fileId);
        
        // Lấy Blob trực tiếp từ DriveApp (Yêu cầu quyền truy cập file)
        return DriveApp.getFileById(fileId).getBlob();
      } else {
        throw new Error("Không thể trích xuất ID từ link Google Drive này.");
      }
    }

    // 2. Xử lý nếu là link trực tiếp từ website khác
    Logger.log("Đang tải PDF từ link trực tiếp...");
    var response = UrlFetchApp.fetch(pdfUrl, {
      "muteHttpExceptions": true
    });
    
    if (response.getResponseCode() === 200) {
      var blob = response.getBlob();
      if (blob.getContentType() === "application/pdf") {
        return blob;
      } else {
        throw new Error("Link này không trỏ đến một file PDF (MimeType: " + blob.getContentType() + ")");
      }
    } else {
      throw new Error("Không thể truy cập link. HTTP Code: " + response.getResponseCode());
    }

  } catch (e) {
    Logger.log("Lỗi trong hàm getPdfBlob: " + e.message);
    return null; // Trả về null để AI vẫn chạy phần Text nếu PDF lỗi
  }
}

/**
 * Tạo Access Token từ Service Account Credentials
 * Dùng OAuth2 JWT Bearer Token Flow
 */
function createAccessTokenFromServiceAccount(credentials) {
  const now = Math.floor(Date.now() / 1000);
  const expirationTime = now + 3600; // Token hết hạn sau 1 giờ
  
  // Tạo JWT Header
  const header = {
    alg: "RS256",
    typ: "JWT"
  };
  
  // Tạo JWT Payload
  const payload = {
    iss: credentials.client_email,
    scope: "https://www.googleapis.com/auth/cloud-platform",
    aud: "https://oauth2.googleapis.com/token",
    exp: expirationTime,
    iat: now
  };
  
  // Encode Header và Payload thành Base64
  const headerEncoded = Utilities.base64EncodeWebSafe(JSON.stringify(header));
  const payloadEncoded = Utilities.base64EncodeWebSafe(JSON.stringify(payload));
  const signatureInput = headerEncoded + "." + payloadEncoded;
  
  // Tạo chữ ký bằng private key
  const signature = Utilities.computeRsaSha256Signature(
    signatureInput,
    credentials.private_key
  );
  
  const signatureEncoded = Utilities.base64EncodeWebSafe(signature);
  const jwtToken = signatureInput + "." + signatureEncoded;
  
  // Trao đổi JWT lấy Access Token
  const options = {
    method: "post",
    contentType: "application/x-www-form-urlencoded",
    payload: {
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwtToken
    },
    muteHttpExceptions: true
  };
  
  const response = UrlFetchApp.fetch("https://oauth2.googleapis.com/token", options);
  const result = JSON.parse(response.getContentText());
  
  if (result.access_token) {
    return result.access_token;
  } else {
    throw new Error("Không thể tạo Access Token: " + (result.error || "Lỗi không xác định"));
  }
}