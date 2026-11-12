## Bug 1. Đang có pinyin không cần thiết ở phần phụ đề
Không cần pinyin ở phần 1. Phụ đề

Xem lại cấu trúc dưới đây

```
1. Phụ đề (đầy đủ script đề bài và đáp án lựa chọn)

Chữ Hán

Nghĩa tiếng Việt (in nghiêng phần nghĩa)


2. Giải thích chi tiết

- Từ khóa: 
Chữ hán /phiên âm/: nghĩa tiếng việt 

- Đối chiếu nội dung: Giải thích chi tiết lý do chọn đán án

- Đáp án đúng: In đậm đáp án (chỉ bao gồm ABCD kèm đáp án chữ hán hoặc chữ hán không)

3. Từ vựng bổ sung (chỉ liên quan đến đề chứ không lấy từ đề)

Chữ hán /phiên âm/: nghĩa tiếng việt 

4. Ngữ pháp cần nhớ (ở trên đề)

Cấu trúc: (in đậm cấu trúc)
Cách dùng:

Ví dụ:
Chữ hán /phiên âm/: nghĩa tiếng việt 
```
## Bug 2
Ở phần giải thích (Đối chiếu nội dung), AI vẫn sinh là người nữ, người nam, thay vì người phụ nữ/ người đàn ông

## Bug 3: Không liệt kê cấu trúc ngữ pháp cần nhớ

AI đang sinh ra như sau
```
Cấu trúc 1: 
Cách dùng: “任何” có nghĩa là “bất kỳ”, thường đứng trước danh từ hoặc cụm danh từ. Trong câu khẳng định, nó thường kết hợp với “都” để nhấn mạnh phạm vi bao quát.

Ví dụ:
- 任何学生都可以参加这个活动。 /Rènhé xuésheng dōu kěyǐ cānjiā zhège huódòng./: Bất kỳ sinh viên nào cũng có thể tham gia hoạt động này.
- 遇到任何问题，你都可以问老师。 /Yùdào rènhé wèntí, nǐ dōu kěyǐ wèn lǎoshī./: Gặp bất kỳ vấn đề nào, bạn đều có thể hỏi giáo viên.

Lưu ý: Cấu trúc thường gặp: “任何 + danh từ + 都……”。

```

Nhưng cấu trúc 1 là cái gì thì AI không sinh ra, vậy nên ko biết.
Yêu cầu về cấu trúc ở đây là bắt buộc phải có, chứ ko có chuyện để trống.

Ví dụ về phần 4. Ngữ pháp cần nhớ
```
4. Ngữ pháp cần nhớ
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

## Bug 4: Mục lưu ý ở chỗ 4. Ngữ pháp cần nhớ là tùy chọn, ko phải bắt buộc


## Bug 5: cách đặt data vào dạng Điền từ vào vị trí (HSK4) (Grammar)

Khi đặt data vào cột F, có chỗ câu đang bị tự xuống dòng.

VD sai:

```
任何
______(A)学生申请奖学金时，学校都要求他们提交材料；准备充分的人______(B)更容易通过审核，准备不够的人______(C)应该及时补交，______(D)可以询问老师。
```
nhẽ ra phải là
```
任何______(A)学生申请奖学金时，学校都要求他们提交材料；准备充分的人______(B)更容易通过审核，准备不够的人______(C)应该及时补交，______(D)可以询问老师。
```

## Bug 6: dạng sắp xếp câu đang chia thành phần chưa ổn

AI đang sinh ra các thành phần chưa ổn, cần tạo tối đa 7 thành phần thay vì 8.

VD sai
```
减轻经济压力；;良好的表现;能帮助你获得奖学金;一方面，;申请奖学金;可以;另一方面，;。
```