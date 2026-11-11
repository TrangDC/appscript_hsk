function onOpen() {
  const ui = SpreadsheetApp.getUi();

  ui.createMenu('ZNS Pull')
    .addItem('Bắt đầu tự động', 'startAutomaticZns')
    .addItem('Tắt tự động', 'stopAutomaticZns')
    .addItem('Chạy quét ngay bây giờ', 'processZnsNow')
    .addItem('Xử lý dòng cũ chưa đánh dấu', 'processExistingUnmarkedRows')
    .addItem('Xem dữ liệu dòng đang chọn', 'inspectCurrentRow')
    .addItem('Debug mốc dòng cuối', 'inspectLastDataRows')
    .addToUi();
}

