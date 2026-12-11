/**
 * Hàm gọi OpenAI hỗ trợ gửi prompt kèm schema và nhiều file PDF trực tiếp (Base64).
 * @param {string} prompt Câu lệnh
 * @param {number} number Loại Schema
 * @param {Array<Blob>} pdfBlobs Mảng chứa các file PDF (Ví dụ: [BlobBàiHọc, BlobMụcLục])
 * @param {string} jwtToken JWT chứa OpenAI API key trong payload
 */
function callGeminiWithSchema(prompt, number, pdfBlobs = null, jwtToken = null) {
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
            "explanation": { "type": "string", "description": "Giải thích chi tiết lý do điền từ này bằng một đoạn văn hoàn chỉnh, độc lập (đã bao gồm từ và nghĩa). VD: 'Từ \"着急\" (lo lắng) là lựa chọn đúng vì ngữ cảnh...'" },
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
            "explanation": { 
              "type": "string", 
              "description": "Lời giải chi tiết bằng Tiếng Việt. Cấu trúc: Người [đàn ông/phụ nữ] nói \"[Câu trích dẫn tiếng Trung]\" ([Dịch nghĩa tiếng Việt]) [Lý do chọn đáp án]. Ví dụ: Người phụ nữ nói \"考试快要到了\" (sắp đến kì thi rồi) vì vậy cô ấy đang lo lắng về kì thi." 
            },
            "options": {
              "type": "array",
              "items": { "type": "string" },
              "description": "Đúng 3 phương án tiếng Trung"
            },
            "options_translation": {
              "type": "array",
              "items": { "type": "string" },
              "description": "Nghĩa tiếng Việt của 3 phương án tương ứng. KHÔNG bao gồm ngoặc đơn. Ví dụ: Đọc sách"
            },
            "answer_index": { "type": "integer", "description": "Số thứ tự đáp án đúng từ 1 đến 3" },
            "script": { "type": "string", "description": "Nội dung script tiếng Trung. BẮT BUỘC dùng \\n để xuống dòng giữa 男:, 女:, 问:" },
            "translation": { "type": "string", "description": "Bản dịch tiếng Việt của script. BẮT BUỘC dùng Nam:, Nữ:, Câu Hỏi: và dùng \\n để xuống dòng giữa chúng." }
          },
          "required": ["word", "explanation", "options", "options_translation", "answer_index", "script", "translation"]
        },
        "minItems": 5,
        "maxItems": 5
      }
    },
    "required": ["questions"]
  };

  const responseSchema13 = {
    "type": "object",
    "properties": {
      "pairs": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "q_sentence": { "type": "string", "description": "Câu hỏi bằng tiếng Trung (VD: 你打算什么时候去旅行？)" },
            "q_translation": { "type": "string", "description": "Nghĩa câu hỏi (VD: Bạn dự định khi nào đi du lịch?)" },
            "a_sentence": { "type": "string", "description": "Câu trả lời tương ứng bằng tiếng Trung (VD: 我打算下个月去旅行。)" },
            "a_translation": { "type": "string", "description": "Nghĩa câu trả lời (VD: Tôi dự định đi du lịch vào tháng sau.)" },
            "explanation": { "type": "string", "description": "Phần giải thích lý do nối (VD: Câu hỏi hỏi về thời gian...)" }
          },
          "required": ["q_sentence", "q_translation", "a_sentence", "a_translation", "explanation"]
        },
        "minItems": 5,
        "maxItems": 5
      },
      "shuffled_answers": {
        "type": "array",
        "items": { "type": "string" },
        "description": "Mảng chứa 5 câu a_sentence NHƯNG đã bị ĐẢO LỘN thứ tự ngẫu nhiên (Làm thành phương án A, B, C, D, E).",
        "minItems": 5,
        "maxItems": 5
      },
      "answer_string": { 
        "type": "string", 
        "description": "Chuỗi đáp án thể hiện việc nối. Dạng số nối liền, ngăn cách dấu phẩy. VD: '15,21,34,42,53' nghĩa là Câu 1 nối đáp án E(5), Câu 2 nối A(1),..." 
      }
    },
    "required": ["pairs", "shuffled_answers", "answer_string"]
  };

  const responseSchema14 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "statement": { "type": "string", "description": "Câu tiếng Trung cần phán đoán (VD: 我昨天一件衣服都买了。)" },
            "is_correct": { "type": "integer", "description": "1 là Đúng, 0 là Sai" },
            "explanation": { "type": "string", "description": "Giải thích chi tiết lỗi sai hoặc tại sao đúng dựa vào ngữ pháp." },
            "corrected_sentence": { "type": "string", "description": "Nếu sai (0), đưa ra câu đã sửa đúng. Nếu đúng (1), để trống string rỗng." },
            "translation": { "type": "string", "description": "Bản dịch tiếng Việt của câu đúng." },
            "grammar_index": { "type": "integer", "description": "CHỈ ĐIỀN DUY NHẤT 1 SỐ NGUYÊN (VD: 1, 2, 3) tương ứng với thứ tự cấu trúc ngữ pháp dùng trong câu, tra cứu từ PDF." }
          },
          "required": ["statement", "is_correct", "explanation", "corrected_sentence", "translation", "grammar_index"]
        },
        "minItems": 5,
        "maxItems": 5
      }
    },
    "required": ["questions"]
  };

  const responseSchema15 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "scrambled_elements": { 
              "type": "string", 
              "description": "Chuỗi từ tiếng Trung bị xáo trộn, ngăn cách bởi dấu chấm phẩy (;). Số lượng thành phần TỪ 6 ĐẾN 7. KHÔNG để dấu câu ở cuối." 
            },
            "correct_order": { 
              "type": "integer", 
              "description": "Thứ tự sắp xếp đúng. CHỈ CHỨA CÁC CHỮ SỐ viết liền nhau (VD: '315246'). TUYỆT ĐỐI KHÔNG viết chữ Hán vào đây." 
            },
            "explanation": { 
              "type": "string", 
              "description": "Phần giải thích ngữ pháp. PHẢI CÓ giải nghĩa từng cụm từ được đặt trong ngoặc đơn, ví dụ: '那 (vậy, thế thì) dùng để nối ý,  一直 (luôn luôn, cứ) bổ nghĩa cho...'." 
            },
            "full_sentence": { "type": "string", "description": "Câu tiếng Trung hoàn chỉnh sau khi sắp xếp." },
            "translation": { "type": "string", "description": "Bản dịch tiếng Việt của câu hoàn chỉnh." },
            "grammar_index": { 
              "type": "integer", 
              "description": "Chỉ ghi SỐ NGUYÊN (VD: 1, 2, 3). Số thứ tự của cấu trúc ngữ pháp tương ứng trong PDF." 
            }
          },
          "required": ["scrambled_elements", "correct_order", "explanation", "full_sentence", "translation", "grammar_index"]
        },
        "minItems": 5,
        "maxItems": 5
      }
    },
    "required": ["questions"]
  };

  const responseSchema16 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "target_word": { "type": "string", "description": "Từ vựng ngữ pháp cần điền (VD: 好)" },
            "sentence_with_blanks": { "type": "string", "description": "Câu có chứa 4 khoảng trống đánh dấu (A), (B), (C), (D). Ví dụ: 她______(A) 准备______(B) 今天______(C)的饭______(D)了。 Không để các khoảng trống nằm liền kề nhau." },
            "answer_index": { "type": "integer", "description": "Số thứ tự của vị trí đúng (1 cho A, 2 cho B, 3 cho C, 4 cho D)" },
            "explanation": { "type": "string", "description": "Phần giải thích lý do điền từ vào vị trí đó dựa vào ngữ pháp." },
            "full_sentence": { "type": "string", "description": "PHẢI LÀ câu gốc sentence_with_blanks sau khi đã thay thế DUY NHẤT khoảng trống đúng bằng target_word, xóa các khoảng trống còn lại. CẤM rút gọn câu." },
            "translation": { "type": "string", "description": "Bản dịch tiếng Việt của câu hoàn chỉnh." },
            "grammar_index": { "type": "integer", "description": "Chỉ ghi SỐ NGUYÊN (VD: 1, 2, 3)." }
          },
          "required": ["target_word", "sentence_with_blanks", "answer_index", "explanation", "full_sentence", "translation", "grammar_index"]
        },
        "minItems": 5,
        "maxItems": 5
      }
    },
    "required": ["questions"]
  };

  // 1. Schema HDG cho Dạng 1 Từ vựng: Điền từ Dropdown
  const hsk4WordFillInBlankExpSchema = {
    "type": "object",
    "properties": {
      "subtitle": {
        "type": "object",
        "properties": {
          "dialogue_hanzi": { "type": "string", "description": "Cặp thoại hoàn chỉnh A: ...\\nB: ... (đã điền từ đúng)." },
          "target_word": { "type": "string", "description": "Từ vựng được chọn điền vào chỗ trống." },
          "translation": { "type": "string", "description": "Bản dịch tiếng Việt hoàn chỉnh của cặp thoại." }
        },
        "required": ["dialogue_hanzi", "target_word", "translation"]
      },
      "detailed_explanation": {
        "type": "object",
        "properties": {
          "keywords": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "word": { "type": "string" },
                "pinyin": { "type": "string" },
                "meaning": { "type": "string" }
              },
              "required": ["word", "pinyin", "meaning"]
            }
          },
          "content_comparison": { "type": "string", "description": "Giải thích ngắn gọn, đủ ý vì sao lại chọn điền từ đó." },
          "correct_answer": { "type": "string", "description": "Gồm chữ cái và từ đúng, ví dụ: 'D. 印象'." }
        },
        "required": ["keywords", "content_comparison", "correct_answer"]
      },
      "supplementary_vocab": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string" },
            "pinyin": { "type": "string" },
            "meaning": { "type": "string" }
          },
          "required": ["word", "pinyin", "meaning"]
        },
        "minItems": 1,
        "maxItems": 3
      },
      "grammar_points": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "structure_name": { "type": "string", "description": "Tên cấu trúc ngữ pháp bắt buộc, KHÔNG ĐƯỢC để trống (ví dụ: '根据 + danh từ/cụm danh từ + động từ' hoặc '不仅……而且……')." },
            "usage": { "type": "string", "description": "Giải thích ngắn gọn trọng tâm cách dùng bằng tiếng Việt. TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường này vì ví dụ đã có mảng examples riêng." },
            "examples": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "hanzi": { "type": "string" },
                  "pinyin": { "type": "string" },
                  "meaning": { "type": "string" }
                },
                "required": ["hanzi", "pinyin", "meaning"]
              },
              "minItems": 2,
              "maxItems": 2
            },
            "note": { "type": "string", "description": "Lưu ý nếu có (tùy chọn, không bắt buộc)." }
          },
          "required": ["structure_name", "usage", "examples"]
        },
        "minItems": 1
      }
    },
    "required": ["subtitle", "detailed_explanation", "supplementary_vocab", "grammar_points"]
  };

  // 2. Schema HDG cho Dạng 2 Từ vựng: Nghe và chọn đáp án đúng
  const hsk4WordListenExpSchema = {
    "type": "object",
    "properties": {
      "subtitle": {
        "type": "object",
        "properties": {
          "full_hanzi_script": { "type": "string", "description": "Nội dung đoạn thoại 4 lượt lời + câu hỏi 问: + 4 phương án A, B, C, D bằng chữ Hán." },
          "full_vietnamese_script": { "type": "string", "description": "Bản dịch tiếng Việt của toàn bộ đoạn thoại (Nam:, Nữ:), câu hỏi và 4 phương án." }
        },
        "required": ["full_hanzi_script", "full_vietnamese_script"]
      },
      "detailed_explanation": {
        "type": "object",
        "properties": {
          "keywords": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "word": { "type": "string" },
                "pinyin": { "type": "string" },
                "meaning": { "type": "string" }
              },
              "required": ["word", "pinyin", "meaning"]
            }
          },
          "content_comparison": { "type": "string", "description": "Phân tích rõ lượt lời người đàn ông và người phụ nữ, giải thích lý do chọn đáp án và loại trừ phương án nhiễu." },
          "correct_answer": { "type": "string", "description": "Gồm chữ cái và nội dung đáp án đúng, ví dụ: 'A. 国际贸易'." }
        },
        "required": ["keywords", "content_comparison", "correct_answer"]
      },
      "supplementary_vocab": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string" },
            "pinyin": { "type": "string" },
            "meaning": { "type": "string" }
          },
          "required": ["word", "pinyin", "meaning"]
        },
        "minItems": 1,
        "maxItems": 3
      },
      "grammar_points": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "structure_name": { "type": "string", "description": "Tên cấu trúc ngữ pháp bắt buộc, KHÔNG ĐƯỢC để trống (ví dụ: '根据 + danh từ', '除了……以外，还……')." },
            "usage": { "type": "string", "description": "Giải thích ngắn gọn trọng tâm cách dùng bằng tiếng Việt. TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường này vì ví dụ đã có mảng examples riêng." },
            "examples": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "hanzi": { "type": "string" },
                  "pinyin": { "type": "string" },
                  "meaning": { "type": "string" }
                },
                "required": ["hanzi", "pinyin", "meaning"]
              },
              "minItems": 2,
              "maxItems": 2
            },
            "note": { "type": "string", "description": "Lưu ý nếu có (tùy chọn, không bắt buộc)." }
          },
          "required": ["structure_name", "usage", "examples"]
        },
        "minItems": 1
      }
    },
    "required": ["subtitle", "detailed_explanation", "supplementary_vocab", "grammar_points"]
  };

  // 3. Schema HDG cho Dạng 1 Ngữ pháp: Phán đoán đúng sai
  const hsk4GrammarTrueFalseExpSchema = {
    "type": "object",
    "properties": {
      "subtitle": {
        "type": "object",
        "properties": {
          "statement_hanzi": { "type": "string", "description": "Câu chữ Hán cần phán đoán." },
          "translation": { "type": "string", "description": "Bản dịch tiếng Việt của câu." }
        },
        "required": ["statement_hanzi", "translation"]
      },
      "detailed_explanation": {
        "type": "object",
        "properties": {
          "keywords": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "word": { "type": "string" },
                "pinyin": { "type": "string" },
                "meaning": { "type": "string" }
              },
              "required": ["word", "pinyin", "meaning"]
            }
          },
          "content_comparison": { "type": "string", "description": "Giải thích ngắn gọn lý do đúng/sai theo ngữ pháp (nêu cách sửa nếu câu sai)." },
          "correct_answer": { "type": "string", "enum": ["Đúng", "Sai"], "description": "Chỉ ghi 'Đúng' hoặc 'Sai'." }
        },
        "required": ["keywords", "content_comparison", "correct_answer"]
      },
      "supplementary_vocab": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string" },
            "pinyin": { "type": "string" },
            "meaning": { "type": "string" }
          },
          "required": ["word", "pinyin", "meaning"]
        },
        "minItems": 1,
        "maxItems": 4
      },
      "grammar_points": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "structure_name": { "type": "string", "description": "Tên cấu trúc ngữ pháp bắt buộc, KHÔNG ĐƯỢC để trống (ví dụ: '根据 + danh từ', '除了……以外，还……')." },
            "usage": { "type": "string", "description": "Giải thích ngắn gọn trọng tâm cách dùng bằng tiếng Việt. TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường này vì ví dụ đã có mảng examples riêng." },
            "examples": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "hanzi": { "type": "string" },
                  "pinyin": { "type": "string" },
                  "meaning": { "type": "string" }
                },
                "required": ["hanzi", "pinyin", "meaning"]
              },
              "minItems": 2,
              "maxItems": 2
            },
            "note": { "type": "string", "description": "Lưu ý nếu có (tùy chọn, không bắt buộc)." }
          },
          "required": ["structure_name", "usage", "examples"]
        },
        "minItems": 1
      }
    },
    "required": ["subtitle", "detailed_explanation", "supplementary_vocab", "grammar_points"]
  };

  // 4. Schema HDG cho Dạng 2 Ngữ pháp: Sắp xếp thành câu hoàn chỉnh
  const hsk4GrammarArrangeExpSchema = {
    "type": "object",
    "properties": {
      "subtitle": {
        "type": "object",
        "properties": {
          "full_sentence_hanzi": { "type": "string", "description": "Câu chữ Hán hoàn chỉnh sau khi sắp xếp đúng." },
          "translation": { "type": "string", "description": "Bản dịch tiếng Việt của câu hoàn chỉnh." }
        },
        "required": ["full_sentence_hanzi", "translation"]
      },
      "detailed_explanation": {
        "type": "object",
        "properties": {
          "keywords": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "word": { "type": "string" },
                "pinyin": { "type": "string" },
                "meaning": { "type": "string" }
              },
              "required": ["word", "pinyin", "meaning"]
            }
          },
          "content_comparison": { "type": "string", "description": "Phân tích trật tự ngữ pháp các thành phần câu (vế điều kiện, vế kết quả, chủ ngữ, trạng ngữ...)." },
          "correct_answer": { "type": "string", "description": "Câu chữ Hán hoàn chỉnh sắp xếp đúng." }
        },
        "required": ["keywords", "content_comparison", "correct_answer"]
      },
      "supplementary_vocab": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string" },
            "pinyin": { "type": "string" },
            "meaning": { "type": "string" }
          },
          "required": ["word", "pinyin", "meaning"]
        },
        "minItems": 1,
        "maxItems": 4
      },
      "grammar_points": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "structure_name": { "type": "string", "description": "Tên cấu trúc ngữ pháp bắt buộc, KHÔNG ĐƯỢC để trống (ví dụ: '根据 + danh từ', '除了……以外，还……')." },
            "usage": { "type": "string", "description": "Giải thích ngắn gọn trọng tâm cách dùng bằng tiếng Việt. TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường này vì ví dụ đã có mảng examples riêng." },
            "examples": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "hanzi": { "type": "string" },
                  "pinyin": { "type": "string" },
                  "meaning": { "type": "string" }
                },
                "required": ["hanzi", "pinyin", "meaning"]
              },
              "minItems": 2,
              "maxItems": 2
            },
            "note": { "type": "string", "description": "Lưu ý nếu có (tùy chọn, không bắt buộc)." }
          },
          "required": ["structure_name", "usage", "examples"]
        },
        "minItems": 1
      }
    },
    "required": ["subtitle", "detailed_explanation", "supplementary_vocab", "grammar_points"]
  };

  // 5. Schema HDG cho Dạng 3 Ngữ pháp: Điền từ vào vị trí A, B, C, D
  const hsk4GrammarFillPositionExpSchema = {
    "type": "object",
    "properties": {
      "subtitle": {
        "type": "object",
        "properties": {
          "full_sentence_hanzi": { "type": "string", "description": "Câu tiếng Trung hoàn chỉnh sau khi điền từ." },
          "target_word": { "type": "string", "description": "Từ vựng được điền vào vị trí đúng." },
          "translation": { "type": "string", "description": "Bản dịch tiếng Việt của câu hoàn chỉnh." }
        },
        "required": ["full_sentence_hanzi", "target_word", "translation"]
      },
      "detailed_explanation": {
        "type": "object",
        "properties": {
          "keyword": {
            "type": "object",
            "properties": {
              "word": { "type": "string" },
              "pinyin": { "type": "string" },
              "pos": { "type": "string", "description": "Từ loại (phó từ, liên từ, giới từ...)" },
              "meaning": { "type": "string" }
            },
            "required": ["word", "pinyin", "pos", "meaning"]
          },
          "positions_analysis": {
            "type": "object",
            "properties": {
              "analysis_A": { "type": "string", "description": "Phân tích vị trí A bằng TIẾNG VIỆT (TUYỆT ĐỐI KHÔNG viết lời giải bằng tiếng Trung). Mở đầu bằng 'Phù hợp.' hoặc 'Không phù hợp.' và giải thích lý do ngữ pháp (chỉ trích dẫn chữ Hán khi nêu cụm từ minh họa)." },
              "analysis_B": { "type": "string", "description": "Phân tích vị trí B bằng TIẾNG VIỆT (TUYỆT ĐỐI KHÔNG viết lời giải bằng tiếng Trung). Mở đầu bằng 'Phù hợp.' hoặc 'Không phù hợp.' và giải thích lý do ngữ pháp (chỉ trích dẫn chữ Hán khi nêu cụm từ minh họa)." },
              "analysis_C": { "type": "string", "description": "Phân tích vị trí C bằng TIẾNG VIỆT (TUYỆT ĐỐI KHÔNG viết lời giải bằng tiếng Trung). Mở đầu bằng 'Phù hợp.' hoặc 'Không phù hợp.' và giải thích lý do ngữ pháp (chỉ trích dẫn chữ Hán khi nêu cụm từ minh họa)." },
              "analysis_D": { "type": "string", "description": "Phân tích vị trí D bằng TIẾNG VIỆT (TUYỆT ĐỐI KHÔNG viết lời giải bằng tiếng Trung). Mở đầu bằng 'Phù hợp.' hoặc 'Không phù hợp.' và giải thích lý do ngữ pháp (chỉ trích dẫn chữ Hán khi nêu cụm từ minh họa)." }
            },
            "required": ["analysis_A", "analysis_B", "analysis_C", "analysis_D"]
          },
          "correct_answer": { "type": "string", "enum": ["A", "B", "C", "D"], "description": "Chỉ ghi chữ cái của vị trí được chọn (A, B, C hoặc D)." }
        },
        "required": ["keyword", "positions_analysis", "correct_answer"]
      },
      "supplementary_vocab": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string" },
            "pinyin": { "type": "string" },
            "meaning": { "type": "string" }
          },
          "required": ["word", "pinyin", "meaning"]
        },
        "minItems": 4,
        "maxItems": 4
      },
      "grammar_points": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "structure_name": { "type": "string", "description": "Tên cấu trúc ngữ pháp bắt buộc, KHÔNG ĐƯỢC để trống (ví dụ: '另外 + phân câu/cụm từ', '不仅……而且……')." },
            "usage": { "type": "string", "description": "Giải thích ngắn gọn trọng tâm cách dùng bằng tiếng Việt. TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường này vì ví dụ đã có mảng examples riêng." },
            "examples": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "hanzi": { "type": "string" },
                  "pinyin": { "type": "string" },
                  "meaning": { "type": "string" }
                },
                "required": ["hanzi", "pinyin", "meaning"]
              },
              "minItems": 2,
              "maxItems": 2
            },
            "note": { "type": "string", "description": "Lưu ý nếu có (tùy chọn, không bắt buộc)." }
          },
          "required": ["structure_name", "usage", "examples"]
        },
        "minItems": 1
      }
    },
    "required": ["subtitle", "detailed_explanation", "supplementary_vocab", "grammar_points"]
  };

  const responseSchema17 = {
    "type": "object",
    "properties": {
      "hoc_lieu": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "label": { "type": "string", "enum": ["A", "B", "C", "D", "E", "F"] },
            "word": { "type": "string" },
            "meaning": { "type": "string", "description": "Nghĩa tiếng Việt ngắn gọn của từ vựng (không dùng dấu chấm cuối câu, không dùng ký tự markdown)." }
          },
          "required": ["label", "word", "meaning"]
        },
        "minItems": 6,
        "maxItems": 6
      },
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "dialogue": { "type": "string", "description": "Cặp thoại có chỗ trống chứa dấu ngoặc tròn ( ), ví dụ: 'A: 你女儿毕业了吗？\\nB: 她今年大学( )了，现在在找工作。'" },
            "answer_index": { "type": "integer", "description": "Vị trí số nguyên của đáp án đúng từ 1 đến 6 (1 cho A, 2 cho B, ..., 6 cho F)." },
            "correct_label": { "type": "string", "enum": ["A", "B", "C", "D", "E", "F"] },
            "correct_word": { "type": "string" },
            "explanation_data": hsk4WordFillInBlankExpSchema
          },
          "required": ["dialogue", "answer_index", "correct_label", "correct_word", "explanation_data"]
        },
        "minItems": 6,
        "maxItems": 6
      }
    },
    "required": ["hoc_lieu", "questions"]
  };

  // Schema 24: Sinh bổ sung đúng 1 câu hỏi còn thiếu (câu thứ 6) cho dạng Chọn từ cần điền (HSK4) (Word)
  const responseSchema24 = {
    "type": "object",
    "properties": {
      "dialogue": { "type": "string", "description": "Cặp thoại 2 lượt lời A: ... \\n B: ... có chỗ trống chứa dấu ngoặc tròn ( ), đầy đủ dấu kết thúc câu." },
      "answer_index": { "type": "integer", "description": "Vị trí số nguyên của đáp án đúng từ 1 đến 6 (1 cho A, ..., 6 cho F)." },
      "correct_label": { "type": "string", "enum": ["A", "B", "C", "D", "E", "F"] },
      "correct_word": { "type": "string" },
      "explanation_data": hsk4WordFillInBlankExpSchema
    },
    "required": ["dialogue", "answer_index", "correct_label", "correct_word", "explanation_data"]
  };

  const responseSchema18 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "script": { "type": "string", "description": "Script nghe 4 lượt lời (Nam-Nữ-Nam-Nữ hoặc Nữ-Nam-Nữ-Nam) kèm câu hỏi 问:. Dùng \\n xuống dòng." },
            "options": {
              "type": "array",
              "items": { "type": "string" },
              "description": "Đúng 4 phương án lựa chọn.",
              "minItems": 4,
              "maxItems": 4
            },
            "answer_index": { "type": "integer", "description": "Vị trí đáp án đúng (1, 2, 3, hoặc 4)." },
            "explanation_data": hsk4WordListenExpSchema
          },
          "required": ["script", "options", "answer_index", "explanation_data"]
        },
        "minItems": 5,
        "maxItems": 5
      }
    },
    "required": ["questions"]
  };

  const responseSchema19 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "statement": { "type": "string", "description": "Câu tiếng Trung cần phán đoán." },
            "is_correct": { "type": "integer", "description": "1 là Đúng, 0 là Sai." },
            "corrected_sentence": { "type": "string", "description": "Nếu sai thì ghi câu đã sửa đúng, nếu đúng thì để chuỗi rỗng." },
            "grammar_index": { "type": "integer", "description": "Số thứ tự điểm ngữ pháp tra cứu từ PDF." },
            "explanation_data": hsk4GrammarTrueFalseExpSchema
          },
          "required": ["statement", "is_correct", "grammar_index", "explanation_data"]
        },
        "minItems": 5,
        "maxItems": 5
      }
    },
    "required": ["questions"]
  };

  const responseSchema20 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "scrambled_elements": { "type": "string", "description": "Chuỗi từ bị xáo trộn ngăn cách bằng dấu chấm phẩy (;). TỔNG CỘNG TỐI ĐA 7 THÀNH PHẦN (gồm 4 - 6 cụm từ ngữ tự nhiên + đúng 1 thành phần dấu kết thúc câu 。 hoặc ? hoặc !). Các thành phần từ ngữ TUYỆT ĐỐI không chứa dấu chấm phẩy ; hoặc ； bên trong." },
            "correct_order": { "type": "integer", "description": "Chuỗi số thứ tự đúng liền nhau (VD: 315246)." },
            "full_sentence": { "type": "string", "description": "Câu hoàn chỉnh sau khi sắp xếp." },
            "grammar_index": { "type": "integer", "description": "Số thứ tự điểm ngữ pháp tra cứu từ PDF." },
            "explanation_data": hsk4GrammarArrangeExpSchema
          },
          "required": ["scrambled_elements", "correct_order", "full_sentence", "grammar_index", "explanation_data"]
        },
        "minItems": 5,
        "maxItems": 5
      }
    },
    "required": ["questions"]
  };

  const responseSchema21 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "target_word": { "type": "string", "description": "Từ vựng ngữ pháp cần điền (VD: 不仅)." },
            "sentence_with_blanks": { "type": "string", "description": "Câu hỏi BẮT BUỘC PHẢI CHỨA ĐẦY ĐỦ CẢ 4 KHOẢNG TRỐNG theo đúng thứ tự: ______(A), ______(B), ______(C), ______(D) (mỗi khoảng trống gồm 6 dấu gạch dưới và chữ cái trong ngoặc đơn). TUYỆT ĐỐI KHÔNG ĐƯỢC THIẾU B, C, D. TUYỆT ĐỐI KHÔNG chứa target_word bên trong câu hỏi này để tránh lộ đáp án." },
            "answer_index": { "type": "integer", "description": "Vị trí đúng (1 cho A, 2 cho B, 3 cho C, 4 cho D)." },
            "full_sentence": { "type": "string", "description": "Câu gốc đã thay thế khoảng trống đúng bằng target_word và xóa 3 khoảng trống còn lại." },
            "grammar_index": { "type": "integer", "description": "Số thứ tự điểm ngữ pháp tra cứu từ PDF." },
            "explanation_data": hsk4GrammarFillPositionExpSchema
          },
          "required": ["target_word", "sentence_with_blanks", "answer_index", "full_sentence", "grammar_index", "explanation_data"]
        },
        "minItems": 5,
        "maxItems": 5
      }
    },
    "required": ["questions"]
  };

  // 6. Schema HDG cho Dạng 3 Từ vựng HSK4: Sắp xếp 3 phân câu A, B, C
  const hsk4WordArrangeExpSchema = {
    "type": "object",
    "properties": {
      "subtitle": {
        "type": "object",
        "properties": {
          "full_sentence_hanzi": { "type": "string", "description": "Câu chữ Hán hoàn chỉnh sau khi sắp xếp đúng 3 phân câu theo thứ tự logic." },
          "translation": { "type": "string", "description": "Bản dịch tiếng Việt hoàn chỉnh của câu." }
        },
        "required": ["full_sentence_hanzi", "translation"]
      },
      "detailed_explanation": {
        "type": "object",
        "properties": {
          "keywords": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "word": { "type": "string" },
                "pinyin": { "type": "string" },
                "meaning": { "type": "string" }
              },
              "required": ["word", "pinyin", "meaning"]
            }
          },
          "content_comparison": { "type": "string", "description": "Phân tích logic ngữ nghĩa và trật tự liên kết giữa 3 phân câu A, B, C (ví dụ giải thích tại sao câu này đứng đầu làm nguyên nhân, câu tiếp theo là chuyển ý, câu cuối là kết quả)." },
          "correct_answer": { "type": "string", "description": "Thứ tự sắp xếp đúng, ví dụ: '[CBA]' hoặc 'CBA'." }
        },
        "required": ["keywords", "content_comparison", "correct_answer"]
      },
      "supplementary_vocab": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string" },
            "pinyin": { "type": "string" },
            "meaning": { "type": "string" }
          },
          "required": ["word", "pinyin", "meaning"]
        }
      },
      "grammar_points": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "structure_name": { "type": "string", "description": "Tên cấu trúc ngữ pháp liên kết câu xuất hiện trong bài." },
            "usage": { "type": "string", "description": "Giải thích ngắn gọn trọng tâm cách dùng bằng tiếng Việt. TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường này vì ví dụ đã có mảng examples riêng." },
            "examples": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "hanzi": { "type": "string" },
                  "pinyin": { "type": "string" },
                  "meaning": { "type": "string" }
                },
                "required": ["hanzi", "pinyin", "meaning"]
              }
            }
          },
          "required": ["structure_name", "usage", "examples"]
        }
      }
    },
    "required": ["subtitle", "detailed_explanation", "supplementary_vocab", "grammar_points"]
  };

  const responseSchema22 = {
    "type": "object",
    "properties": {
      "questions": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "sentence_A": { "type": "string", "description": "Nội dung phân câu A (không bao gồm nhãn 'A. ')." },
            "sentence_B": { "type": "string", "description": "Nội dung phân câu B (không bao gồm nhãn 'B. ')." },
            "sentence_C": { "type": "string", "description": "Nội dung phân câu C (không bao gồm nhãn 'C. ')." },
            "correct_order": { "type": "string", "description": "Thứ tự sắp xếp đúng gồm 3 chữ cái A, B, C viết liền (ví dụ: 'CBA', 'BAC', 'BCA', 'ACB', 'CAB'). TUYỆT ĐỐI KHÔNG phải là 'ABC'." },
            "full_sentence": { "type": "string", "description": "Câu hoàn chỉnh ghép theo thứ tự logic đúng." },
            "explanation_data": hsk4WordArrangeExpSchema
          },
          "required": ["sentence_A", "sentence_B", "sentence_C", "correct_order", "full_sentence", "explanation_data"]
        },
        "minItems": 5,
        "maxItems": 5
      }
    },
    "required": ["questions"]
  };

  // 7. Schema HDG cho Dạng 4 Từ vựng HSK4: Nối câu tạo hội thoại hoàn chỉnh
  const hsk4WordConnectExpSchema = {
    "type": "object",
    "properties": {
      "subtitle": {
        "type": "object",
        "properties": {
          "dialogues_hanzi": { "type": "string", "description": "5 cặp thoại câu hỏi - câu trả lời hoàn chỉnh đã ghép nối theo thứ tự đúng." },
          "translation": { "type": "string", "description": "Bản dịch tiếng Việt tương ứng của 5 cặp thoại." }
        },
        "required": ["dialogues_hanzi", "translation"]
      },
      "detailed_explanation": {
        "type": "object",
        "properties": {
          "keywords": {
            "type": "array",
            "items": {
              "type": "object",
              "properties": {
                "word": { "type": "string" },
                "pinyin": { "type": "string" },
                "meaning": { "type": "string" }
              },
              "required": ["word", "pinyin", "meaning"]
            }
          },
          "content_comparison": { "type": "string", "description": "5 khối phân tích tương ứng 5 cặp thoại (mỗi khối gồm: Câu hỏi chữ Hán \\n Câu trả lời chữ Hán \\n 1 câu giải thích đối chiếu bằng tiếng Việt; cách nhau 1 dòng trống). BẮT BUỘC trích dẫn trực tiếp các từ để hỏi/từ khóa/đại từ/cấu trúc chữ Hán tương ứng giữa hai câu, TUYỆT ĐỐI KHÔNG chỉ tóm tắt nội dung tiếng Việt chung chung." },
          "correct_answer": { "type": "string", "description": "Chuỗi đáp án nối, ví dụ: '15,24,33,42,51'." }
        },
        "required": ["keywords", "content_comparison", "correct_answer"]
      },
      "supplementary_vocab": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "word": { "type": "string" },
            "pinyin": { "type": "string" },
            "meaning": { "type": "string" }
          },
          "required": ["word", "pinyin", "meaning"]
        }
      },
      "grammar_points": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "structure_name": { "type": "string", "description": "Tên cấu trúc ngữ pháp xuất hiện trong các cặp thoại." },
            "usage": { "type": "string", "description": "Giải thích ngắn gọn trọng tâm cách dùng bằng tiếng Việt. TUYỆT ĐỐI KHÔNG viết kèm câu ví dụ, Pinyin hay Nghĩa vào trường này vì ví dụ đã có mảng examples riêng." },
            "examples": {
              "type": "array",
              "items": {
                "type": "object",
                "properties": {
                  "hanzi": { "type": "string" },
                  "pinyin": { "type": "string" },
                  "meaning": { "type": "string" }
                },
                "required": ["hanzi", "pinyin", "meaning"]
              }
            }
          },
          "required": ["structure_name", "usage", "examples"]
        }
      }
    },
    "required": ["subtitle", "detailed_explanation", "supplementary_vocab", "grammar_points"]
  };

  const responseSchema23 = {
    "type": "object",
    "properties": {
      "pairs": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "q_sentence": { "type": "string", "description": "Câu hỏi (A: ...)" },
            "q_translation": { "type": "string", "description": "Dịch nghĩa câu hỏi" },
            "a_sentence": { "type": "string", "description": "Câu trả lời tương ứng (B: ...)" },
            "a_translation": { "type": "string", "description": "Dịch nghĩa câu trả lời" }
          },
          "required": ["q_sentence", "q_translation", "a_sentence", "a_translation"]
        },
        "minItems": 5,
        "maxItems": 5
      },
      "shuffled_answers": {
        "type": "array",
        "items": { "type": "string" },
        "description": "5 câu trả lời a_sentence ở trên nhưng BẮT BUỘC ĐẢO LỘN thứ tự hoàn toàn ngẫu nhiên.",
        "minItems": 5,
        "maxItems": 5
      },
      "answer_string": {
        "type": "string",
        "description": "Chuỗi chỉ định quy tắc nối 5 cặp câu hỏi và câu trả lời xáo trộn, ví dụ: '15,24,33,42,51' (câu hỏi 1 nối câu trả lời thứ 5 trong shuffled_answers)."
      },
      "explanation_data": hsk4WordConnectExpSchema
    },
    "required": ["pairs", "shuffled_answers", "answer_string", "explanation_data"]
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
    case 13: schema = responseSchema13; break;
    case 14: schema = responseSchema14; break;
    case 15: schema = responseSchema15; break;
    case 16: schema = responseSchema16; break;
    case 17: schema = responseSchema17; break;
    case 18: schema = responseSchema18; break;
    case 19: schema = responseSchema19; break;
    case 20: schema = responseSchema20; break;
    case 21: schema = responseSchema21; break;
    case 22: schema = responseSchema22; break;
    case 23: schema = responseSchema23; break;
    case 24: schema = responseSchema24; break;
  }

  if (!schema) {
    throw new Error("Không tìm thấy schema phù hợp cho dạng bài số " + number + ".");
  }

  const result = callOpenAIWithOptionalSchema_(prompt, schema, pdfBlobs, jwtToken);
  if (result && result.error) {
    throw new Error(result.error + (result.details ? " | " + result.details : ""));
  }

  return result;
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