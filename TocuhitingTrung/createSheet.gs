// File: createSheets.gs

function createSheets(name, words, options = {}) {
  storeApiKeys();
  var getName = name || "HSK1 - 1 - No HSK topic";
  var getWords = words || ["呆","断断续续","多亏","仿佛","好奇","何必","何况","连忙","启发","气氛","一再","幼儿园","筐","桃"];
  var now = new Date();
  var dateTime = Utilities.formatDate(now, Session.getScriptTimeZone(), "yyyyMMdd_HHmmss");
  var spreadsheetName = getName + "_" + dateTime;
  var spreadsheet = SpreadsheetApp.create(spreadsheetName);
  Logger.log("Created Spreadsheet: ID=" + spreadsheet.getId() + ", Name=" + spreadsheetName);

  // Xác định bộ Sheet cần tạo
  var targetSheetNames = [];
  if (name.includes("HSK5")) {
    targetSheetNames = [
      "Đọc (Chọn từ cần điền vào chỗ trống) (HSK5)",
      "Nối từ với từ đồng nghĩa (HSK5)",
      "Nối từ với từ trái nghĩa (HSK5)",
      "Đọc và chọn đáp án đúng để trả lời câu hỏi (HSK5)",
      "Nghe và chọn đáp án đúng (HSK5)"
    ];
  } else if (options.hsk1Mode === 1) { // HSK1 Chỉ từ vựng
    targetSheetNames = [
      "Chọn từ cần điền vào chỗ trống (HL) (HSK1)",
      "Nối từ với phiên âm thích hợp (HSK1)",
      "Phán đoán đúng sai (HSK1)",
      "Nghe và điền từ vào chỗ trống (HSK1)",
      "Nghe và chọn đáp án đúng (HSK1)"
    ];
  } else if (options.hsk1Mode === 2) { // HSK1 Ngữ pháp + PDF
    targetSheetNames = [
      "Chọn đáp án phù hợp để hoàn thành hội thoại (HL) (HSK1)",
      "Phán đoán đúng sai (Grammar) (HSK1)",
      "Sắp xếp từ thành câu hoàn chỉnh (Grammar) (HSK1)",
      "Nghe và chọn đáp án đúng (Grammar) (HSK1)"
    ];
  }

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
  // NẾU LÀ HSK1: TỰ ĐỘNG GỌI LUÔN BƯỚC 3: TẠO LỜI GIẢI
  if (options.hsk1Mode === 1 || options.hsk1Mode === 2) {
    Logger.log("Tự động tạo lời giải cho HSK1...");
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