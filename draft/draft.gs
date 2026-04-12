// File: createSheets.gs

/**
 * Hàm trợ giúp lấy cấu hình danh sách tên sheet cần tạo dựa vào cấp độ và mode.
 */
function getTargetSheetNames(coreLevel, fullLevelName, mode) {
  // coreLevel: "HSK1", "HSK2", "HSK3"... (Đã chuẩn hóa, dùng để chia luồng)
  // fullLevelName: "HSK 1 (3.0)", "HSK3"... (Tên nguyên bản dùng để gắn vào tên Sheet)
  // mode: 1 (Vocab), 2 (Grammar)

  // Gom HSK1 và HSK2 dùng chung 1 bộ cấu hình
  const isLevel1or2 = coreLevel === "HSK1" || coreLevel === "HSK2";

  if (isLevel1or2 && mode === 1) {
    return [
      `Chọn từ cần điền vào chỗ trống (HL) (${fullLevelName})`,
      `Nối từ với phiên âm thích hợp (${fullLevelName})`,
      `Phán đoán đúng sai (${fullLevelName})`,
      `Nghe và điền từ vào chỗ trống (${fullLevelName})`,
      `Nghe và chọn đáp án đúng (${fullLevelName})`
    ];
  } else if (isLevel1or2 && mode === 2) {
    return [
      `Chọn đáp án phù hợp để hoàn thành hội thoại (HL) (${fullLevelName})`,
      `Phán đoán đúng sai (Grammar) (${fullLevelName})`,
      `Sắp xếp từ thành câu hoàn chỉnh (Grammar) (${fullLevelName})`,
      `Nghe và chọn đáp án đúng (Grammar) (${fullLevelName})`
    ];
  } else if (coreLevel === "HSK3" && mode === 1) {
    return [
      // ĐIỀN CÁC DẠNG BÀI TỪ VỰNG CỦA HSK3 VÀO ĐÂY (Sẽ bổ sung sau)
      `Chọn từ cần điền vào chỗ trống (HL) (${fullLevelName}) (Word)`,
      `Điền chữ Hán thích hợp (${fullLevelName}) (Word)`,
      `Nghe và chọn đáp án đúng (${fullLevelName}) (Word)`,
      `Nối câu tạo hội thoại hoàn chỉnh (${fullLevelName}) (Word)`
    ];
  } else if (coreLevel === "HSK3" && mode === 2) {
    return [
      // ĐIỀN CÁC DẠNG BÀI NGỮ PHÁP CỦA HSK3 VÀO ĐÂY (Sẽ bổ sung sau)
      `Phán đoán đúng sai (${fullLevelName}) (Grammar)`,
      `Sắp xếp thành câu hoàn chỉnh (${fullLevelName}) (Grammar)`,
      `Điền từ vào vị trí (${fullLevelName}) (Grammar)`
    ];
  } else if (coreLevel === "HSK5") {
    return [
      `Đọc (Chọn từ cần điền vào chỗ trống) (${fullLevelName})`,
      `Nối từ với từ đồng nghĩa (${fullLevelName})`,
      `Nối từ với từ trái nghĩa (${fullLevelName})`,
      `Đọc và chọn đáp án đúng để trả lời câu hỏi (${fullLevelName})`,
      `Nghe và chọn đáp án đúng (${fullLevelName})`
    ];
  }
  // Xử lý mặc định
  return [];
}

function createSheets(name, words, options = {}) {
  storeApiKeys();
  var getName = name || "HSK1 - 1 - No HSK topic";
  var getWords = words || ["呆","断断续续","多亏","仿佛","好奇","何必","何况","连忙","启发","气氛","一再","幼儿园","筐","桃"];
  var now = new Date();
  var dateTime = Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyyMMdd_HHmmss");
  var spreadsheetName = getName + "_" + dateTime;
  var spreadsheet = SpreadsheetApp.create(spreadsheetName);
  Logger.log("Created Spreadsheet: ID=" + spreadsheet.getId() + ", Name=" + spreadsheetName);

  // Lấy cấp độ HSK từ tên. Ví dụ "HSK2 (3.0) - 1 - Gia đình" -> "HSK2 (3.0)"
  var level = getName.split(" - ")[0].trim();
  
  // Tách riêng phần chữ HSK cốt lõi (HSK1, HSK2, HSK3) để logic IF/ELSE hoạt động đúng
  // Dùng Regex tìm chữ HSK kèm 1 số (vd: HSK1, HSK 1, HSK3) và loại bỏ khoảng trắng dư
  var coreLevelMatch = level.match(/HSK\s*\d/i); 
  var coreLevel = coreLevelMatch ? coreLevelMatch[0].replace(/\s+/g, '').toUpperCase() : "HSK1"; // Ép về dạng "HSK1", "HSK2", "HSK3"

  // Xác định bộ Sheet cần tạo
  // Vẫn truyền 'level' (chứa cả (3.0)) vào để đặt tên sheet, nhưng IF/ELSE trong hàm dùng 'coreLevel'
  var targetSheetNames = getTargetSheetNames(coreLevel, level, options.comboMode);

  var spreadsheetUrl = spreadsheet.getUrl();
  // --- Hiển thị TOAST với URL (sau khi populate đã chạy) ---
  try {
     // Tăng thời gian hiển thị để người dùng kịp đọc/copy URL
     const toastMessage = `Đã tạo sheet '${spreadsheetName}`;
     const toastTitle = 'Tạo Sheet Thành Công';
     SpreadsheetApp.getActiveSpreadsheet().toast(toastMessage, toastTitle, 15); // Hiển thị trong 15 giây
     Logger.log(`Đã hiển thị toast thông báo thành công với URL.`);
  } catch (toastError) {
     Logger.log("Không thể hiển thị toast thông báo. Error: " + toastError);
     // Có thể hiển thị alert dự phòng nếu toast lỗi? (Nhưng alert lại chặn)
     // SpreadsheetApp.getUi().alert(toastMessage); // Chỉ làm nếu thực sự cần
  }

  var boldStyle = SpreadsheetApp.newTextStyle().setBold(true).build();
  var italicStyle = SpreadsheetApp.newTextStyle().setItalic(true).build();
  var colorBlue = "#c9daf8";
  var colorRed = "#f4cccc";
  var colorGreen = "#d9ead3";

  targetSheetNames.forEach(function(sheetName) {
    var sheet;
    try {
      sheet = spreadsheet.insertSheet(sheetName);
      Logger.log("Inserted sheet: " + sheetName);

      // --- Apply Global Font Settings ---
      var fullSheetRange = sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns());
      fullSheetRange.setFontSize(11);
      fullSheetRange.setFontFamily("Arial");

      // --- Adjust Column Widths ---
      var widerColumnWidth = 150;
      sheet.setColumnWidths(2, 6, widerColumnWidth); // B-G
      sheet.setColumnWidths(9, 2, widerColumnWidth); // I-J

      // --- Add Header Formatting Logic for A1:J1 ---
      var headerRange = sheet.getRange("A1:J1");
      headerRange.setVerticalAlignment("bottom");
      headerRange.setHorizontalAlignment("center");
      headerRange.setWrapStrategy(SpreadsheetApp.WrapStrategy.WRAP);

      sheet.getRange("A1:D1").setBackground(colorBlue);
      sheet.getRange("E1:H1").setBackground(colorRed);
      sheet.getRange("I1").setBackground(colorBlue);
      sheet.getRange("J1").setBackground(colorGreen);

      function createHeaderRichText(line1, line2) { /* ... implementation as before ... */
        var fullText = line1 + (line2 ? "\n" + line2 : "");
        var builder = SpreadsheetApp.newRichTextValue().setText(fullText);
        builder.setTextStyle(0, line1.length, boldStyle);
        if (line2) {
           builder.setTextStyle(line1.length + 1, fullText.length, italicStyle);
        }
        return builder.build();
      }

      sheet.getRange("A1").setRichTextValue(createHeaderRichText("Đơn vị kiến thức", "<Mã ĐVKT>/<Dạng bài>"));
      sheet.getRange("B1").setRichTextValue(createHeaderRichText("Học liệu", "<nhập nội dung dạng HTML>"));
      sheet.getRange("C1").setRichTextValue(createHeaderRichText("Dạng câu hỏi", "{TN = Trắc Nghiệm\nDT = Điền Từ\nDD = Dropdown\nSX = Sắp Xếp\nN = Nối\nKT = Kéo Thả\nTL = Tự Luận \nS = Speaking\nDS = Đúng Sai}"));
      sheet.getRange("D1").setRichTextValue(createHeaderRichText("Cấp độ nhận biết", "{NB = Nhận biết\nTH = Thông hiểu\nVD = Vận dụng\nVDC = Vận dụng cao}"));
      sheet.getRange("E1").setRichTextValue(createHeaderRichText("Đề bài câu hỏi", ""));
      sheet.getRange("F1").setRichTextValue(createHeaderRichText("Nội dung câu hỏi", "{Ảnh: <tên hình ảnh>\nURL: https://mathplay-library.s3.amazonaws.com/TIENGTRUNG/%C4%90%E1%BB%81%20HSK/S%C3%A1ch/<tên audio>\nImage: = Ảnh:\nAudio, ảnh: = Audio, image:}"));
      sheet.getRange("G1").setRichTextValue(createHeaderRichText("Phương án câu hỏi", ""));
      sheet.getRange("H1").setRichTextValue(createHeaderRichText("Đáp án đúng", ""));
      sheet.getRange("I1").setRichTextValue(createHeaderRichText("Hướng dẫn giải", "{URL: <link audio>\nFlashcardVideo: <idFlashcard>}"));
      sheet.getRange("J1").setRichTextValue(createHeaderRichText("XML Nhập liệu", "<Lưu ý: Phần này hệ thống sẽ tự động điền nên không viết vào cột này>"));

    } catch (e) {
       Logger.log("Failed to insert or format sheet: " + sheetName + ". Error: " + e + "\nStack: " + e.stack);
    }
  });

  // --- Call the MASTER function to populate ALL sheet data --- <<< MODIFIED
  var spreadsheetId = spreadsheet.getId();
  Logger.log("Calling master population function populateAllSheets for spreadsheet ID: " + spreadsheetId);
  populateAllSheets(spreadsheetId, words, name, options.pdfLink, options.maDVKT);
  // NẾU LÀ COMBO MODE: TỰ ĐỘNG GỌI LUÔN BƯỚC 3: TẠO LỜI GIẢI
  if (options.comboMode === 1 || options.comboMode === 2) {
    Logger.log("Tự động tạo lời giải cho Combo mode...");
    generateSolutions(spreadsheetId, options.pdfLink);
  }
  // --- End of call ---
  Logger.log("Spreadsheet URL: " + spreadsheetUrl);

  return spreadsheetUrl;
}

/**
 * Lưu danh sách API key vào Script Properties dưới dạng chuỗi JSON.
 * CHỈ CHẠY HÀM NÀY MỘT LẦN ĐỂ CẤU HÌNH.
 */
function storeApiKeys() {
  // !!! THAY THẾ VỚI DANH SÁCH KEY THỰC TẾ CỦA BẠN !!!
  const apiKeysList = [
                "AIzaSyCkHzm4Iw4LRTgL6qs-dqbo-Ex0xkNwJEk",
                "AIzaSyCIzLrOG4zuchAKmM_PcvITbVRfWb-zIeU",
                "AIzaSyAXa-GNOsKu-D1AjGHEL0GDQu4rTcopoxU"
            ];
  // Kiểm tra nếu danh sách rỗng
  if (!apiKeysList || apiKeysList.length === 0) {
    Logger.log("Lỗi: Danh sách API keys không được để trống.");
    return;
  }
  // Tên thuộc tính để lưu trữ
  const propertyKey = "GEMINI_API_KEYS_JSON";
  try {
    // Chuyển mảng thành chuỗi JSON
    const keysJsonString = JSON.stringify(apiKeysList);
    // Lưu vào Script Properties
    PropertiesService.getScriptProperties().setProperty(propertyKey, keysJsonString);
    Logger.log("Đã lưu thành công " + apiKeysList.length + " API keys vào Script Properties dưới key: " + propertyKey);
    Logger.log("Nội dung đã lưu (kiểm tra): " + PropertiesService.getScriptProperties().getProperty(propertyKey));
  } catch (e) {
    Logger.log("Lỗi khi lưu API keys: " + e);
  }
}



Chọn từ cần điền vào chỗ trống (HL) (HSK3) (Word),
Điền chữ Hán thích hợp (HSK3) (Word)`,
Nghe và chọn đáp án đúng (HSK3) (Word),
Nối câu tạo hội thoại hoàn chỉnh (HSK3) (Word)

Ngữ pháp
Phán đoán đúng sai (HSK3) (Grammar),
Sắp xếp thành câu hoàn chỉnh (HSK3) (Grammar),
Điền từ vào vị trí (HSK3) (Grammar)