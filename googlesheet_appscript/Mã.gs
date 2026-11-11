// Biến toàn cục để lưu tên key trong PropertiesService
var SELECTION_PROPERTY_KEY = 'userSelectionData';

function onOpen() {
  var ui = SpreadsheetApp.getUi();
  ui.createMenu('Vocabulary Tool')
    .addItem('1. Show Dialog', 'runAndShowDialog')
    .addSeparator() // Thêm dòng kẻ phân cách cho rõ ràng
    .addItem('2. Tạo câu hỏi', 'generateQuestionsFromSavedSelection') // Thêm nút mới
    .addItem('3. Bổ sung HDG', 'generateSolutionFromSavedQuestions')
    .addSeparator()
    // HAI NÚT MỚI
    .addItem('4. Chạy Combo Từ vựng (Tự nhận diện HSK)', 'runComboVocabOnly')
    .addItem('5. Chạy Combo Ngữ pháp + Từ vựng (Tự nhận diện HSK)', 'runComboVocabAndPdf')
    .addItem('6. Tạo file audio', 'generateAudioFilesFromPromptedSheetUrl')
    .addToUi();
}

function generateAudioFilesFromPromptedSheetUrl() {
  var ui = SpreadsheetApp.getUi();

  try {
    var response = ui.prompt(
      'Tạo file audio',
      'Dán link Google Sheet chứa các sheet dạng nghe. Hệ thống sẽ lấy script ở cột F và tên file ở cột N.',
      ui.ButtonSet.OK_CANCEL
    );

    if (response.getSelectedButton() !== ui.Button.OK) {
      return;
    }

    var spreadsheetUrl = response.getResponseText().trim();
    if (!spreadsheetUrl) {
      ui.alert('Thiếu dữ liệu', 'Bạn chưa nhập link Google Sheet.', ui.ButtonSet.OK);
      return;
    }

    var result = TocuhitingTrung.generateAudioFilesFromSpreadsheetUrl(spreadsheetUrl);
    var html = HtmlService.createHtmlOutput(
      '<div style="font-family:Arial,sans-serif;padding:12px;white-space:pre-wrap;line-height:1.5">' +
      result.message.replace(/\n/g, '<br>') +
      '</div>'
    ).setWidth(520).setHeight(280);

    ui.showModalDialog(html, 'Kết quả tạo audio');
  } catch (e) {
    ui.alert('Lỗi tạo audio', e.message, ui.ButtonSet.OK);
  }
}

/**
 * HÀM MỚI: Chạy Combo cho HSK - Chỉ dùng từ vựng
 */
function runComboVocabOnly() {
  handleCombo(false); // false = không yêu cầu link PDF
}

/**
 * HÀM MỚI: Chạy Combo cho HSK - Từ vựng + Link Ngữ pháp
 */
function runComboVocabAndPdf() {
  handleCombo(true); // true = yêu cầu nhập link PDF
}

/**
 * Hàm xử lý chung cho HSK Combo
 */
function handleCombo(isGrammarMode) {
  var ui = SpreadsheetApp.getUi();
  try {
    // 1. Lấy dữ liệu lựa chọn đã lưu từ Bước 1
    var savedSelectionJson = PropertiesService.getScriptProperties().getProperty(SELECTION_PROPERTY_KEY);
    if (!savedSelectionJson) {
      ui.alert("Chưa có lựa chọn", "Vui lòng mở '1. Show Dialog' và chọn bài trước.", ui.ButtonSet.OK);
      return;
    }
    var selectionData = JSON.parse(savedSelectionJson);

    // Kiểm tra xem có đúng là HSK1 không
    if (selectionData.cap.indexOf("HSK") === -1) {
      ui.alert("Lưu ý", "Chức năng này chỉ dành cho các sheet HSK.", ui.ButtonSet.OK);
      return;
    }

    var pdfLink = "";
    var referenceSheetUrl = "";

    // 2. Nếu là chế độ ngữ pháp, yêu cầu nhập link
    if (isGrammarMode) {
      var response = ui.prompt(
        "Nhập tài liệu ngữ pháp",
        "Dán link PDF hoặc nội dung quy tắc ngữ pháp vào đây để AI tham khảo:",
        ui.ButtonSet.OK_CANCEL
      );
      
      if (response.getSelectedButton() == ui.Button.OK) {
        pdfLink = response.getResponseText().trim();
      } else {
        return; // Người dùng nhấn Cancel
      }
    }

    // 3. Tùy chọn nhập link file sheet bài tập cũ để dùng cho chống trùng ở bước sau.
    var legacySheetResponse = ui.prompt(
      "Nhập file sheet bài tập cũ (tùy chọn)",
      "Dán link Google Sheet bài tập cũ vào đây nếu muốn dùng làm dữ liệu tham chiếu chống trùng. Có thể để trống nếu chưa dùng.",
      ui.ButtonSet.OK_CANCEL
    );

    if (legacySheetResponse.getSelectedButton() == ui.Button.OK) {
      referenceSheetUrl = legacySheetResponse.getResponseText().trim();
    } else {
      return; // Người dùng nhấn Cancel
    }

    // 4. Gắn thêm thông tin mode vào selectionData để thư viện biết đường xử lý
    // comboMode: 1 = Vocab Only, 2 = Grammar + PDF
    selectionData.comboMode = isGrammarMode ? 2 : 1;
    selectionData.pdfLink = pdfLink;
    selectionData.referenceSheetUrl = referenceSheetUrl;

    // 5. Gọi thư viện xử lý (Hàm processSelections sẽ nhận thêm referenceSheetUrl ở bước sau)
    // Lưu ý: Chúng ta sẽ sửa hàm này trong thư viện ở bước tiếp theo để nhận thêm mode và pdfLink
    ui.showModalDialog(
      HtmlService.createHtmlOutput("<p>Đang khởi tạo file và gọi AI xử lý... Vui lòng đợi trong giây lát.</p>").setWidth(350).setHeight(100),
      "Đang xử lý HSK Combo"
    );

    var result = TocuhitingTrung.processSelections(SpreadsheetApp.getActiveSpreadsheet().getId(), selectionData);

    if (result && result.success) {
      var message = 'Xử lý hoàn tất! File đã có đầy đủ câu hỏi và lời giải.<br><br>Link file: <a href="' + result.data.newSheetUrl + '" target="_blank">Mở tại đây</a>';
      ui.showModalDialog(
        HtmlService.createHtmlOutput(message).setWidth(450).setHeight(150),
        'Thành công'
      );
    } else {
      ui.alert("Lỗi", result.message || "Không rõ lỗi khi tạo HSK Combo.", ui.ButtonSet.OK);
    }

  } catch (e) {
    ui.alert("Lỗi hệ thống", e.message, ui.ButtonSet.OK);
  }
}

// Hàm lưu lựa chọn vào ScriptProperties
function saveSelectionData(selectionData) {
  try {
    if (!selectionData || !selectionData.cap || !selectionData.bai || !selectionData.chuDe) {
       throw new Error("Dữ liệu lựa chọn không hợp lệ.");
    }
    // Chuyển object thành chuỗi JSON để lưu
    var selectionJson = JSON.stringify(selectionData);
    PropertiesService.getScriptProperties().setProperty(SELECTION_PROPERTY_KEY, selectionJson);
    Logger.log("Đã lưu lựa chọn: " + selectionJson);
    return { success: true }; // Trả về tín hiệu thành công cho client
  } catch (e) {
    Logger.log("Lỗi khi lưu lựa chọn: " + e.message);
    // Trả về thông tin lỗi cho client để hàm showError xử lý
    // Quan trọng: Ném lỗi ở đây sẽ kích hoạt withFailureHandler
    throw new Error("Không thể lưu lựa chọn: " + e.message);
  }
}

// Hàm chạy khi người dùng nhấn nút "Tạo câu hỏi" từ menu
function generateQuestionsFromSavedSelection() {
  var ui = SpreadsheetApp.getUi();
  try {
    Logger.log("Bắt đầu tạo câu hỏi từ lựa chọn đã lưu...");
    // Lấy chuỗi JSON từ PropertiesService
    var savedSelectionJson = PropertiesService.getScriptProperties().getProperty(SELECTION_PROPERTY_KEY);
    if (!savedSelectionJson) {
      Logger.log("Chưa có lựa chọn nào được lưu.");
      ui.alert("Chưa có lựa chọn", "Vui lòng mở Dialog và chọn Cấp/Bài/Chủ đề trước.", ui.ButtonSet.OK);
      return; // Dừng nếu chưa có gì được lưu
    }
    Logger.log("Lựa chọn đã lưu (JSON): " + savedSelectionJson);
    // Chuyển chuỗi JSON về lại object
    var selectionData = JSON.parse(savedSelectionJson);
    // Gọi hàm xử lý chính với dữ liệu đã lấy được
    var result = processSelectionsFromDialog(selectionData); // Gọi hàm gốc
    // Xử lý kết quả trả về từ processSelectionsFromDialog (hoặc thư viện)
    if (result && result.success) {
      var message = 'Xử lý thành công! Link file sheet chứa câu hỏi ở <a href="' + result.data.newSheetUrl + '" target="_blank">đây nhé</a>.';
      ui.showModalDialog(
        HtmlService.createHtmlOutput(message).setWidth(400).setHeight(100),
        'Hoàn thành'
      );
      // ui.alert("Hoàn thành", message, ui.ButtonSet.OK);
    } else {
      var errorMessage = (result && result.message) ? result.message : "Không rõ lỗi.";
      Logger.log("Lỗi khi xử lý lựa chọn đã lưu: " + errorMessage);
      ui.alert("Lỗi", "Không thể tạo câu hỏi: " + errorMessage, ui.ButtonSet.OK);
    }
  } catch (e) {
    Logger.log("Lỗi trong generateQuestionsFromSavedSelection: " + e.message);
    ui.alert("Lỗi hệ thống", "Đã xảy ra lỗi không mong muốn: " + e.message, ui.ButtonSet.OK);
  }
}

// Hàm chính để chạy và hiển thị dialog
function runAndShowDialog() {
  try {
    var spreadsheetId = SpreadsheetApp.getActiveSpreadsheet().getId();
    Logger.log("Bắt đầu tạo file JSON từ Google Sheet ID: " + spreadsheetId);

    // Gọi hàm từ library
    var result = TocuhitingTrung.loadExcelDataAndSaveToJson(spreadsheetId);

    if (!result.error) {
      Logger.log("Tạo JSON thành công, hiển thị dialog...");
      // Xóa cache cũ nếu có
      PropertiesService.getScriptProperties().deleteProperty('latestJsonContent');
      showDialog();
    } else {
      Logger.log("Lỗi khi tạo JSON: " + result.error);
      SpreadsheetApp.getUi().alert("Lỗi", "Không thể tạo file JSON: " + result.error, SpreadsheetApp.getUi().ButtonSet.OK);
    }
  } catch (e) {
    Logger.log("Lỗi trong runAndShowDialog: " + e.message);
    SpreadsheetApp.getUi().alert("Lỗi", "Đã xảy ra lỗi: " + e.message, SpreadsheetApp.getUi().ButtonSet.OK);
  }
}

// Hàm MỚI: Được gọi từ client để hiển thị dialog xác nhận LƯU thành công
function showSaveSuccessDialog() {
  try {
    // Sử dụng alert đơn giản của Google Apps Script
    SpreadsheetApp.getUi().alert(
        "Thành công",                       // Tiêu đề dialog
        "Đã lấy thông tin từ vựng!",      // Nội dung thông báo
        SpreadsheetApp.getUi().ButtonSet.OK // Chỉ có nút OK
    );
    Logger.log("Đã hiển thị dialog xác nhận lưu.");
  } catch (e) {
    // Ghi log nếu có lỗi khi cố gắng hiển thị UI (hiếm khi xảy ra)
    Logger.log("Không thể hiển thị dialog xác nhận lưu: " + e.message);
    // Không thể trực tiếp báo lỗi cho người dùng ở đây nếu getUi() bị lỗi.
  }
}

// Hàm hiển thị dialog HTML
function showDialog() {
  var html = HtmlService.createHtmlOutputFromFile('Dialog')
      .setWidth(400)
      .setHeight(300);
  SpreadsheetApp.getUi().showModalDialog(html, 'Chọn Cấp, Bài, Chủ đề');
}

// Hàm xử lý lựa chọn từ giao diện
function processSelectionsFromDialog(selectionData) {
  try {
    var spreadsheetId = SpreadsheetApp.getActiveSpreadsheet().getId();
    // Gọi hàm từ library
    var result = TocuhitingTrung.processSelections(spreadsheetId, selectionData);
    var newSpreadsheet = SpreadsheetApp.openByUrl(result.data.newSheetUrl);
    var spreadsheetId = newSpreadsheet.getId(); // Get the ID
    // --- ADD THIS LINE TO SAVE THE ID ---
    PropertiesService.getScriptProperties().setProperty("LAST_CREATED_SPREADSHEET_ID", spreadsheetId);
    Logger.log("Saved spreadsheet ID '" + spreadsheetId + "' to Script Properties under key 'LAST_CREATED_SPREADSHEET_ID'.");
    return result;
  } catch (e) {
    Logger.log("Lỗi khi xử lý lựa chọn: " + e.message);
    return { success: false, data: null, message: "Lỗi: " + e.message };
  }
}

/**
 * Generates solutions for the questions in the most recently created spreadsheet.
 * It retrieves the spreadsheet ID from Script Properties and calls a library function.
 */
function generateSolutionFromSavedQuestions() {
  var ui = SpreadsheetApp.getUi();
  try {
    Logger.log("Bắt đầu tạo lời giải...");
    // 1. Lấy ID của sheet đã tạo gần nhất từ Script Properties
    var spreadsheetId = PropertiesService.getScriptProperties().getProperty("LAST_CREATED_SPREADSHEET_ID");
    // 2. Kiểm tra xem có tìm thấy ID không
    if (!spreadsheetId) {
      Logger.log("Không tìm thấy ID của sheet đã tạo gần nhất.");
      ui.alert(
          "Lỗi",
          "Không tìm thấy thông tin về sheet câu hỏi đã tạo gần nhất. Vui lòng tạo câu hỏi trước.",
          ui.ButtonSet.OK
      );
      return; // Dừng nếu không có ID
    }
    Logger.log("Tìm thấy ID sheet đã lưu: " + spreadsheetId);
    // 3. Gọi hàm generateSolutions từ thư viện TocuhitingTrung
    var result = TocuhitingTrung.generateSolutions(spreadsheetId);
    // 4. Xử lý kết quả từ hàm generateSolutions
    if (result && result.success) {
      // Thành công
      Logger.log("Tạo lời giải thành công.");
      // Có thể thêm chi tiết vào thông báo nếu result.data chứa thông tin số lượng chẳng hạn
      var successMessage = "Đã tạo lời giải thành công!";
      // if (result.data && result.data.count) { // Ví dụ: nếu library trả về số lượng đã xử lý
      //    successMessage = `Đã tạo lời giải cho ${result.data.count} câu hỏi.`;
      // }
      ui.alert(
          "Hoàn thành",
          successMessage,
          ui.ButtonSet.OK
      );
    } else {
      // Xử lý lỗi từ thư viện hoặc kết quả không mong muốn
      var errorMessage = (result && result.message) ? result.message : "Lỗi không xác định khi tạo lời giải.";
      Logger.log("Lỗi khi gọi generateSolutions: " + errorMessage);
      ui.alert(
          "Lỗi",
          "Không thể tạo lời giải: " + errorMessage,
          ui.ButtonSet.OK
      );
    }
  } catch (e) {
    // Xử lý bất kỳ lỗi nào khác xảy ra trong quá trình chạy hàm này
    Logger.log("Lỗi trong generateSolutionFromSavedQuestions: " + e.message);
    ui.alert(
        "Lỗi hệ thống",
        "Đã xảy ra lỗi không mong muốn khi tạo lời giải: " + e.message,
        ui.ButtonSet.OK
    );
  }
}

// Wrapper function to call the library's getJsonData
function getJsonData() {
  try {
    var spreadsheetId = SpreadsheetApp.getActiveSpreadsheet().getId();
    return TocuhitingTrung.getJsonData(spreadsheetId);
  } catch (e) {
    Logger.log("Error in getJsonData: " + e.message);
    throw new Error("Không thể tải dữ liệu JSON: " + e.message);
  }
}