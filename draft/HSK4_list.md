Danh sách các dạng của HSK4

# Từ vựng:

## Dạng 1: Chọn từ cần điền vào chỗ trống

Dạng này cho 1 học liệu gồm 6 phương án, kèm list 6 câu hỏi, mỗi câu hỏi là 1 cặp thoại, trong đó cần điền đáp án vào 1 trong các câu hỏi đó (lưu ý mỗi phương án chỉ dùng 1 lần, tức là điền ở câu này rồi thì câu kia ko có nữa)

Tên sheet: `Chọn từ cần điền vào chỗ trống (HSK4) (Word)`

Nội dung render ví dụ:

Cột B merge:
VD:
```
A: 羡慕
B: 幸福
C: 亮
D. 印象
E. 幽默
F. 最好
```
Có 6 câu hỏi
Cột C, mỗi ô sau tiêu đề đặt là ```DD```
Cột D, mỗi ô sau tiêu đề đặt là ```TH```

Cột E, đặt data ở ô thứ 2 dưới tiêu đề là ```Chọn từ cần điền vào chỗ trống (mỗi 1 từ chỉ sử dụng 1 lần)```, ko cần điền cho các ô dưới.

Cột G render mỗi ô phương án câu hỏi theo ví dụ sau:
```
A: 你对小王的第一[D/A/B/C/E/F]怎么样？
B: 我觉得他很热情，也很聪明。
```
hoặc
```
A: 你和男朋友在一起很[B/A/C/D/E/F]吧？
B: 是的，他对我很好，我们在一起很开心。
```
trong đó: D, B là đáp án đúng, các đáp án ko đúng được đặt sau theo thứ tự chữ cái.

Cột I (hướng dẫn giải):
Ảnh ví dụ: D:\Edmicro\Toolv2\appscript\draft\từ vựng dạng 1.png

Phần HDG chia làm 4 mục nhỏ theo cấu trúc sau:
1. Tạm dịch (tô đậm)

Chữ Hán (tô đậm)
{nội dung cặp thoại đã được điền hoàn chỉnh, trong đó từ/cụm từ điền đúng được tô màu xanh lá cây}

Nghĩa tiếng Việt (tô đậm)
{nội dung cặp thoại được dịch sang tiếng Việt, in nghiêng}

2. Giải thích chi tiết (tô đậm)

- Từ khóa: (tô đậm)
{liệt kê các từ mới xuất hiện trong cặp thoại, lưu ý chỉ là các từ mới dựa chính xác vào các từ đã lấy ở bảng từ vựng}
Cấu trúc:
`
từ /pinyin/: dịch nghĩa (phần dịch nghĩa in nghiêng)
`
- Đối chiếu nội dung: (tô đậm) {đưa ra lời giải thích ngắn gọn, đủ ý rằng vì sao lại chọn điền đáp án đó}
VD:
```
Đề bài đã cho sẵn 你, từ cần điền phải là 好 để tạo thành cụm từ 你好. Đây là cách chào hỏi thông dụng trong tiếng Trung, có nghĩa là “Xin chào!”.
```
- Đáp án đúng: {label của đáp án đúng (A,B,C,D,E,DF)} (cả cụm này tô đậm)

3. Từ vựng bổ sung (in đậm)

liệt kê 1 - 3 từ vựng mới, ko có trong list từ vựng đưa vào để sinh câu hỏi.
Cấu trúc:
`
từ /pinyin/: dịch nghĩa (phần dịch nghĩa in nghiêng)
`

4. Ngữ pháp cần nhớ (in đậm)
đưa ra cấu trúc ngữ pháp sử dụng trong cặp thoại, cách dùng và ví dụ
đặt theo form sau

Cấu trúc {number}: Tên cấu trúc (cả cụm này in đậm)
Cách dùng: (in đậm) {ngắn gọn trọng tâm nội dung cách dùng}

Ví dụ: (in đậm) (đưa ra 2 câu ví dụ)
câu ví dụ /pinyin/: dịch nghĩa (in nghiêng)


## Dạng 2: Nghe và chọn đáp án đúng

Dạng này sinh ra 5 câu hỏi, mỗi câu hỏi có 1 script thoại gồm 4 lượt lời (nam nữ mỗi người 2 lần) kèm 1 câu hỏi liên quan đến thoại, rồi cho 4 phương án lựa chọn 1 đáp án đúng.

Ô cột C, điền mỗi ô là `TN`
Ô cột D, điền mỗi ô là `TH`

Ô cột E, điền mỗi ô là `Nghe và chọn đáp án đúng`

Ô cột F, điền mỗi ô là đoạn thoại 4 lượt lời (nam nữ) kèm 1 câu hỏi
VD:
```
男: 你这次出差去哪里？
女: 我要去上海，明天早上就出发。
男: 你坐飞机去吗？
女: 不，这次我乘坐高铁，既方便又省时间。
问: 女的这次怎么去上海？
```
Ô cột G điền 4 phương án:
VD:
```
乘坐飞机
乘坐高铁
乘坐出租车
自己开车
```
Ô cột H điền số thứ tự đáp án đúng. VD: 2

Cột I (hướng dẫn giải)
Theo cấu trúc sau:

1. Phụ đề (in đậm)
Chữ Hán: (in đậm)
{nội dung đoạn thoại tiếng trung kèm câu hỏi và đáp án}
VD:
```
男：你将来想研究什么方面？
女：我对国际贸易感兴趣，想根据自己的兴趣选专业。
男：除了课程以外，你还想参加什么活动？
女：我也想通过交流活动认识更多朋友，适应这里的生活。
问:女的想选什么专业？
A. 国际贸易
B. 教育
C. 经济
```

Nghĩa tiếng Việt: (in đậm)
{nội dung dịch thoại, câu hỏi và đáp án sang tiếng việt, in nghiêng cả cụm}
VD:
```
Nam: Sau này bạn muốn nghiên cứu về lĩnh vực nào?
Nữ: Tôi hứng thú với thương mại quốc tế, muốn chọn chuyên ngành dựa theo sở thích của mình.
Nam: Ngoài các khóa học, bạn còn muốn tham gia hoạt động gì?
Nữ: Tôi cũng muốn thông qua các hoạt động giao lưu để làm quen với nhiều bạn bè hơn và thích nghi với cuộc sống ở đây.
Câu hỏi: Người phụ nữ muốn chọn chuyên ngành nào?
A. Thương mại quốc tế
B. Giáo dục
C. Kinh tế
```

2. Giải thích chi tiết (in đậm)
- Từ khóa : (in đậm)
{liệt kê list từ khóa}

- Đối chiếu nội dung: (tô đậm) {đưa ra lời giải thích ngắn gọn, đủ ý rằng vì sao lại chọn điền đáp án đó}
VD:
```
Người đàn ông hỏi người phụ nữ muốn nghiên cứu lĩnh vực nào. Người phụ nữ nói mình hứng thú với thương mại quốc tế (国际贸易)，và muốn chọn chuyên ngành dựa theo sở thích. Vì vậy, lựa chọn phù hợp là thương mại quốc tế. Hội thoại không nói người phụ nữ muốn chọn ngành giáo dục hoặc kinh tế; đó là các lựa chọn nhiễu.
```
Lưu ý: Phải note là người đàn ông/người phụ nữ

- Đáp án đúng: {label và nội dung của đáp án đúng (A,B,C,D,E,DF)} (cả cụm này tô đậm)
VD: A. 国际贸易 

3. Từ vựng bổ sung (in đậm)

liệt kê 1 - 3 từ vựng mới, ko có trong list từ vựng đưa vào để sinh câu hỏi.
Cấu trúc:
`
từ /pinyin/: dịch nghĩa (phần dịch nghĩa in nghiêng)
`
VD:
```
研究 /yánjiū/: nghiên cứu
课程 /kèchéng/: khóa học, chương trình học
除了……以外 /chúle……yǐwài/: ngoài……ra
交流活动 /jiāoliú huódòng/: hoạt động giao lưu
适应 /shìyìng/: thích nghi
```

4. Ngữ pháp cần nhớ (in đậm)
đưa ra cấu trúc ngữ pháp sử dụng trong cặp thoại, cách dùng và ví dụ
đặt theo form sau

Cấu trúc {number}: Tên cấu trúc (cả cụm này in đậm)
Cách dùng: (in đậm) {ngắn gọn trọng tâm nội dung cách dùng}

Ví dụ: (in đậm) (đưa ra 2 câu ví dụ)
câu ví dụ /pinyin/: dịch nghĩa (in nghiêng)
VD:
```
Cấu trúc 1: 根据 + danh từ/cụm danh từ + động từ
Cách dùng: Diễn tả việc làm gì dựa theo hoặc căn cứ vào điều gì.

Ví dụ 1: 我想根据自己的兴趣选专业。
/Wǒ xiǎng gēnjù zìjǐ de xìngqù xuǎn zhuānyè./
Tôi muốn chọn chuyên ngành dựa theo sở thích của mình.

Cấu trúc 2: 除了……以外，还……
Cách dùng: Nêu thêm một nội dung bên cạnh nội dung đã nói; có thể dịch là “ngoài……ra, còn……”.

Ví dụ 2: 除了课程以外，你还想参加什么活动？
/Chúle kèchéng yǐwài, nǐ hái xiǎng cānjiā shénme huódòng?/
Ngoài các khóa học, bạn còn muốn tham gia hoạt động gì?
```


# Ngữ pháp

## Dạng 1: Phán đoán đúng sai
Cấu trúc: giống với dạng Phán đoán đúng sai đang dùng ở HSK3
ĐIểm khác
Cột I (Hướng dẫn giải)

Đặt data vào theo cấu trúc sau:

1. Tạm dịch (tô đậm)

Chữ Hán (tô đậm)
{nội dung câu cần phán đoán đúng sai}

Nghĩa tiếng Việt (tô đậm)
{nội dung dịch, in nghiêng}

2. Giải thích chi tiết

- Từ khóa: (tô đậm)
{list từ vựng - pinyin - nghĩa. Lưu ý các từ này xuất hiện ở list từ vựng đem vào để tạo câu hỏi}
VD:
学习好 /uéxí hào/: học giỏi. (in nghiêng phần dịch)
体育也很棒 /ǐyù yě hěn bàng/: thể thao cũng tốt.

- Đối chiếu nội dung: (tô đậm) {giải thích ngắn gọn lí do đúng} (ko cần tô đậm)
VD:
Câu này sử dụng đúng cấu trúc ngữ pháp "不仅……而且……" để liên kết hai vế có ý nghĩa bổ sung và tăng tiến. "不仅" đứng trước vế thứ nhất (学习好), và "而且" đứng trước vế thứ hai (体育也很棒), thể hiện rằng chủ ngữ không chỉ có ưu điểm này mà còn có ưu điểm khác. Đây là cách dùng chuẩn xác của cấu trúc này.

- Đáp án đúng: Đúng/Sai (tô đậm cả dòng)

3. Từ vựng bổ sung (tô đậm)

{list từ vựng - pinyin - dịch}
VD:
她 /tā/: cô ấy, chị ấy.
你 /nǐ/: bạn.
我 /wǒ/: tôi, mình.

4. Ngữ pháp cần nhớ (in đậm)
đưa ra cấu trúc ngữ pháp sử dụng trong cặp thoại, cách dùng và ví dụ
đặt theo form sau

Cấu trúc {number}: Tên cấu trúc (cả cụm này in đậm)
Cách dùng: (in đậm) {ngắn gọn trọng tâm nội dung cách dùng}

Ví dụ: (in đậm) (đưa ra 2 câu ví dụ)
câu ví dụ /pinyin/: dịch nghĩa (in nghiêng)

VD:
Cấu trúc 1: 不仅……而且……
Cách dùng: Dùng để diễn tả “không những… mà còn…”, bổ sung thông tin và nhấn mạnh rằng một người hoặc sự vật có từ hai đặc điểm, hành động trở lên. 不仅 thường đứng trước thành phần thứ nhất, 而且 đứng trước thành phần bổ sung.

Ví dụ:
- 她不仅会唱歌，而且会跳舞。 / Tā bùjǐn huì chànggē, érqiě huì tiàowǔ./: Cô ấy không những biết hát mà còn biết nhảy.
- 这家餐厅不仅环境好，而且价格也合理。 / Zhè jiā cāntīng bùjǐn huánjìng hǎo, érqiě jiàgé yě hélǐ./: Nhà hàng này không những có không gian đẹp mà giá cả còn hợp lý.

## Dạng 2: Sắp xếp thành câu hoàn chỉnh
Cấu trúc câu hỏi: giống với dạng sắp xếp câu ở HSK3
Khác ở phần hướng dẫn giải mới ở cột I

VD:
1. Tạm dịch
Chữ Hán: (tô đậm)
要是你根据自己的表现申请奖学金，学校就会研究你的材料。

Nghĩa tiếng Việt: (tô đậm)
Nếu bạn xin học bổng dựa trên biểu hiện của mình, nhà trường sẽ xem xét hồ sơ của bạn. (in nghiêng)

2. Giải thích chi tiết (tô đậm)
- Từ khóa: (tô đậm)
要是 /yàoshi/: nếu (in nghiêng phần dịch)
根据 /gēnjù/: dựa theo
表现 /biǎoxiàn/: biểu hiện, thành tích
申请奖学金 /shēnqǐng jiǎngxuéjīn/: xin học bổng
研究 /yánjiū/: xem xét, nghiên cứu
材料 /cáiliào/: tài liệu, hồ sơ

- Đối chiếu nội dung:
    Để giải thích việc sắp xếp câu này, chúng ta dựa vào cấu trúc giả thuyết 要是……就…… (Nếu…… thì……) trong tiếng Trung. Vế đầu tiên mang tính điều kiện là "要是你根据自己的表现申请奖学金", trong đó liên từ "要是" (nếu) kết hợp với chủ ngữ "你" (bạn) để mở đầu, tiếp theo là cụm giới từ "根据自己的表现" (dựa vào biểu hiện của bản thân) đóng vai trò làm trạng ngữ chỉ căn cứ, bắt buộc phải đứng trước cụm động từ - tân ngữ "申请奖学金" (xin học bổng) để làm rõ cách thức thực hiện hành động. Vế thứ hai mang tính kết quả là "学校就会研究你的材料", với chủ ngữ mới là "学校" (nhà trường), theo sau là phó từ "就" đi kèm động từ "会" (sẽ) để biểu thị kết quả logic xảy ra ngay sau điều kiện ở vế một, và cuối cùng hành động "研究" (nghiên cứu) sẽ tác động lên tân ngữ "你的材料" (hồ sơ của bạn) đặt ở cuối câu. Sự kết hợp mạch lạc này tuân thủ nghiêm ngặt quy tắc ngữ pháp: liên từ giả thuyết đứng đầu, trạng ngữ đứng trước động từ, và phó từ "就" phải đứng sau chủ ngữ của vế câu chứa nó.

Lưu ý: các phần (Nếu…… thì……), (dựa vào biểu hiện của bản thân), (xin học bổng), (nhà trường), (sẽ),  (nghiên cứu) ,  (hồ sơ của bạn), user mong muốn chúng in nghiêng.

- Đáp án đúng: 要是你根据自己的表现申请奖学金，学校就会研究你的材料。(tô đậm cả cụm)

3. Từ vựng bổ sung (tô đậm)
奖学金 /jiǎngxuéjīn/: học bổng (in nghiêng phần dịch)
材料 /cáiliào/: tài liệu, hồ sơ
表现 /biǎoxiàn/: biểu hiện, thành tích

4. Ngữ pháp cần nhớ (tô đậm)
Cấu trúc 1 (tô đậm): 要是……，就……
Cách dùng (tô đậm): Dùng để diễn đạt quan hệ điều kiện – kết quả; 要是 nêu điều kiện, còn 就 dẫn vào kết quả.

Ví dụ 1: (tô đậm) 要是你根据自己的表现申请奖学金，学校就会研究你的材料。
/Yàoshi nǐ gēnjù zìjǐ de biǎoxiàn shēnqǐng jiǎngxuéjīn, xuéxiào jiù huì yánjiū nǐ de cáiliào./
Nếu bạn xin học bổng dựa trên biểu hiện của mình, nhà trường sẽ xem xét hồ sơ của bạn. (in nghiêng)

## Dạng 3: Điền từ vào vị trí A,B,C,D.
Cấu trúc đề bài giống với dạng điền từ vào vị trí của HSK
VD về hướng dẫn giải mới:
1. Tạm dịch

Chữ Hán
他不仅学习努力，而且工作也很认真，总是第一个完成任务。

Lưu ý phần từ điền vào vị trí sẽ tô xanh lá cây

Nghĩa tiếng Việt
Anh ấy không những học tập chăm chỉ mà còn làm việc rất nghiêm túc, luôn là người đầu tiên hoàn thành nhiệm vụ.

2. Giải thích chi tiết

- Từ khóa: 
不仅 / bùjǐn / phó từ: không những, không chỉ.
- Đối chiếu nội dung:
Vị trí A: Phù hợp. 不仅 đứng trước cụm 学习努力, nhấn mạnh rằng anh ấy không chỉ học tập chăm chỉ mà còn có những ưu điểm khác.
Vị trí B: Không phù hợp với cấu trúc dự kiến. Nếu điền vào đây sẽ thành 不仅而且工作也很认真, khiến hai từ nối đặt sát nhau và không đúng cách kết hợp thông thường.
Vị trí C: Không phù hợp với cấu trúc dự kiến của câu. Điền vào đây sẽ thành 而且工作也很认真，不仅总是第一个完成任务. Cách diễn đạt này không tạo được quan hệ tương ứng rõ ràng theo cấu trúc 不仅……而且…… như vị trí A.
Vị trí D: Không phù hợp. 不仅 đứng sau 任务 ở cuối câu sẽ không liên kết tự nhiên với nội dung phía trước và không hoàn thành cấu trúc cần dùng.
- Đáp án đúng: A

3. Từ vựng bổ sung

表现 / biǎoxiàn/: thể hiện, biểu hiện
勤奋 / qínfèn/: chăm chỉ, cần cù
负责 / fùzé/: có trách nhiệm, phụ trách
效率 / xiàolǜ/: hiệu suất, hiệu quả

4. Ngữ pháp cần nhớ

Cấu trúc 1: 不仅……而且……
Cách dùng: Dùng để diễn tả “không những… mà còn…”, bổ sung thông tin và nhấn mạnh rằng một người hoặc sự vật có từ hai đặc điểm, hành động trở lên. 不仅 thường đứng trước thành phần thứ nhất, 而且 đứng trước thành phần bổ sung.

Ví dụ:
- 她不仅会唱歌，而且会跳舞。 / Tā bùjǐn huì chànggē, érqiě huì tiàowǔ./: Cô ấy không những biết hát mà còn biết nhảy.
- 这家餐厅不仅环境好，而且价格也合理。 / Zhè jiā cāntīng bùjǐn huánjìng hǎo, érqiě jiàgé yě hélǐ./: Nhà hàng này không những có không gian đẹp mà giá cả còn hợp lý.


Các phân tô đậm các mục, in nghiêng các phần dịch sẽ giống với các dạng ở trên nên tôi ko liệt kê lại vì dài.