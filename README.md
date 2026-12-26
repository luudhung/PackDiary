# PackDiary

Ứng dụng quay video đóng hàng, đọc mã vận đơn, QR và mã vạch ngay trên máy.
Phát triển bởi @luudhung.

[Tải PackDiary chạy local (.zip)](https://github.com/luudhung/PackDiary/releases/latest)

Bản chạy trong trình duyệt được phát triển trên [nhánh vercel](https://github.com/luudhung/PackDiary/tree/vercel) và triển khai tại [PackDiary Web](https://camdonghang.vercel.app).

## Chạy trên Windows

Giải nén toàn bộ vào một thư mục có quyền ghi, rồi bấm đúp
`run_PackDiary-win.bat`. Dùng Windows 10/11 64-bit Intel/AMD và Chrome/Edge.
Lần đầu tự chuẩn bị Python riêng trong `.runtime`, lần sau dùng lại.
Không cần Python hệ thống, pip, Node.js, npm hoặc quyền quản trị.

## Chạy trên macOS

Giải nén toàn bộ, rồi mở `run_PackDiary-mac.command`. File này dành cho
Mac Intel và Apple Silicon; tự chọn và chuẩn bị Python đúng kiến trúc.
Nếu file tải từ GitHub chưa có quyền chạy, mở Terminal tại thư mục ứng dụng:

```sh
chmod +x run_PackDiary-mac.command
./run_PackDiary-mac.command
```

Nếu macOS yêu cầu xác nhận ứng dụng tải từ Internet, xem và cho phép file
trong System Settings → Privacy & Security. Dùng Chrome/Edge và cấp quyền
Camera cho trình duyệt. Bộ khởi động macOS đã được kiểm tra cú pháp và luồng
thiết lập bằng môi trường giả lập; chưa chạy thử trên máy Mac thật.

## Chọn nơi lưu video lần đầu

Khi mở PackDiary lần đầu, chọn ổ đĩa hoặc thư mục mẹ trong hộp thoại của hệ điều hành.
Nếu chọn ổ D, PackDiary tạo đường dẫn như `D:\PackDiary Video\25-12-2026\`.
Mỗi ngày có thư mục riêng theo định dạng `DD-MM-YYYY`, được tạo khi lưu video đầu
tiên trong ngày. Nếu chọn ngay thư mục `PackDiary Video` có sẵn, ứng dụng dùng lại
thư mục đó. Xem đường dẫn đang dùng trong **Cài đặt**.

PackDiary nhớ lựa chọn trong `camera_config.json`. Với bản đã dùng từ trước,
PackDiary đọc thư mục đã cấu hình hoặc thư mục `Videos` có bản ghi cũ.
Để đổi nơi lưu, đóng PackDiary rồi chạy một trong hai lệnh sau. Sau khi đổi,
thư viện hiển thị video trong thư mục mới chọn, các video đã lưu vẫn nằm ở thư mục cũ.

```powershell
.\run_PackDiary-win.bat -ChooseFolder
```

```sh
./run_PackDiary-mac.command --choose-folder
```

Có thể chỉ định sẵn thư mục mẹ bằng `-VideosParent "D:\Kho đóng hàng"` trên Windows
hoặc `--videos-parent "/Volumes/Kho"` trên macOS.

## Camera và ghi hình

Một server ở `http://localhost:8080` quản lý tất cả camera thật được trình duyệt
nhận diện. Gắn 2 camera thì có 2 thiết bị, gắn 4 thì có 4; không cần các file
CAMERA12/CAMERA34. Camera laptop tích hợp cũng nằm trong danh sách.
Camera phụ được ghép PiP có thể được ẩn khỏi lưới để hiển thị chung với camera chính.

Khi cắm/rút camera, ứng dụng tự cập nhật danh sách. Nếu đang quay, ứng dụng chờ
tất cả phiên quay dừng rồi mới cập nhật để tránh ngắt bản ghi đang chạy.
Rút chính camera đang quay vẫn làm mất nguồn hình của camera đó.
Số camera quay đồng thời phụ thuộc thiết bị, băng thông USB và cấu hình máy.

Khi dừng quay, PackDiary đưa video vào hàng đợi trong trình duyệt, sau đó lưu
tệp trong thư mục theo ngày. Nếu chưa nhận được xác nhận lưu, ứng dụng hiển thị
**Thử lưu lại** và **Tải bản dự phòng**. Hàng đợi được thử lại khi mở ứng dụng và
khi có kết nối trở lại. Một lần quay có một mã riêng để thử lại mà không sinh tệp trùng.

**Tự tải video sau khi lưu** bật sẵn trong Cài đặt. Nếu trình duyệt chặn nhiều
lượt tải tự động, tải lại từ liên kết **Đã lưu** hoặc mở thư viện **Video**.
Nếu trình duyệt hết bộ nhớ lưu trữ, giữ trang mở để tải bản dự phòng.
WhatsApp đã tắt ở cả hai launcher, không cài thêm thư viện bot.
Dòng tác giả chỉ xuất hiện ở cuối Cài đặt, không chèn vào video.

## Dữ liệu và bộ cài

Giữ nguyên thư mục `public` và `installer` cùng các file khởi động.
Bộ cài có sẵn các archive Python thì chuẩn bị lần đầu không cần Internet.
Nếu thiếu archive đúng hệ điều hành, launcher tải đúng bản đã ghim và kiểm tra SHA-256.
Nguồn và giấy phép có trong `installer/PYTHON-SOURCE.txt`, `public/vendor/zxing/UPSTREAM.md` và `public/fonts/OFL.txt`.

`camera_config.json`, video, runtime, tài khoản và API key không được đưa lên GitHub.
Có thể dùng `camera_config.example.json` để xem các tham số cấu hình.

Tham số kiểm tra mà không mở server:

```powershell
.\run_PackDiary-win.bat -CheckOnly
```

```sh
./run_PackDiary-mac.command --check-only
```

## Kéo thả ghép camera

Giữ chuột trái trên hình camera muốn làm cam phụ, kéo vào hình cam chính rồi thả.
Camera được kéo vào trở thành cam phụ PiP; camera nhận vẫn là cam chính.
Có thể kéo cả hình PiP nhỏ sang cam chính khác. Mỗi cam chính ghép một cam phụ;
4 camera có thể ghép thành 2 cặp. Kéo cam phụ mới vào một cặp sẽ trả cam phụ cũ
về ô riêng. Vẫn có thể chọn qua menu “Cam phụ”.

Bấm **Đặt lại bố cục** để tách toàn bộ camera thành các ô riêng (2 cam → 2 ô,
4 cam → 4 ô). Đặt lại bố cục chỉ xóa cách ghép đã nhớ, giữ nguyên độ phân giải và nhân viên;
không xin lại quyền camera hoặc mở lại luồng. Làm mới cập nhật danh sách thiết bị
và giữ cách ghép đã lưu. Dừng quay trước khi đổi bố cục hoặc Reset.

### Đổi vị trí các ô camera

Giữ chuột trên **nhãn “⠿ Camera 1”** rồi kéo thả lên ô camera khác để đổi vị trí
trái/phải. Cặp chính–phụ được giữ nguyên: ví dụ cặp 1–2 đổi chỗ với cặp 3–4.
Kéo trên phần hình (không kéo nhãn) vẫn dùng để ghép camera phụ. Có thể chọn
nhãn bằng Tab rồi nhấn mũi tên trái/phải. Ứng dụng nhớ thứ tự hiển thị; Đặt lại
bố cục tách các cặp và đưa camera về thứ tự ban đầu. Dừng quay các camera
liên quan trước khi đổi vị trí.

### Kiểm tra bộ đọc mã

Bộ đọc [ZXing WASM 3.1.9](https://github.com/Sec-ant/zxing-wasm) chạy ngay trên
máy trong Web Worker. Bộ đọc mở toàn bộ định dạng của bản WASM này, gồm QR
(Model 1, Model 2, Micro QR, rMQR), Code 128/GS1‑128, Code 39, Code 93, ITF,
DataBar, EAN/UPC, Codabar, Telepen, PDF417, Data Matrix, Aztec và MaxiCode.
Với MaxiCode, ảnh cần đủ nét và gần như thẳng. Bộ đọc thử tách vùng hình vuông
trên nhãn có nhiều mã. Giải mã ký hiệu và nhận dạng chính xác số theo dõi là hai
việc khác nhau, vì một nhãn có thể chứa cả mã tuyến, mã bưu phí và mã vận đơn.

Chọn **Kiểm tra nhãn** để đọc ảnh cục bộ và xem từng mã. Trên ảnh USPS đã gửi,
PDF417 phía trên chứa dữ liệu bưu phí dạng nhị phân. GS1‑128 phía dưới có mã vùng
và số theo dõi. PackDiary bỏ phần mã vùng khi dùng số theo dõi để ghi video.
Ảnh UPS mẫu đọc được cả MaxiCode và Code 128. Ảnh FedEx Express đọc được PDF417.
Ảnh ghép FedEx có độ phân giải thấp nên chưa đọc được trong thử nghiệm. Ảnh DHL
đọc được Code 39 và Code 128.

Trên camera, PackDiary xen kẽ khung rộng với vùng giữa, tăng cường xử lý theo
nhịp và giãn quét lúc đang mã hóa video. Mã vạch đọc được từ một dòng duy nhất
cần khớp trên hai khung hình. Bấm **Nhập mã**, gõ mã vận đơn và nhấn Enter để
quay thủ công. Với đơn hoàn, chọn **Hàng hoàn** trước khi quét hoặc nhập mã.

### Hướng dẫn setup cho người mới

Nút **Hướng dẫn** mở 7 bước có hình vector: bố trí cam trên cao/cam cận mã, kết nối, ghép cam, thẻ QR LEAVEIT, bắt đầu quay, lấy đơn ra và lưu video. Mở hướng dẫn khi không quay.

Trong bước **Đặt thẻ LEAVEIT**, mở mẫu để in hoặc tải QR SVG. Thẻ chứa đúng chuỗi `LEAVEIT`: đặt dưới vùng để đơn để đơn che kín QR khi quay, lấy đơn ra để lộ QR và tự dừng. Chữ LEAVEIT in thường không thay thế được QR.


## Đề xuất sau khi rà soát

1. Thêm chế độ nhận mã từ đầu đọc USB/Bluetooth theo từng bàn đóng hàng. Tham
   khảo lịch sử quét, quét liên tục và chuyển kết quả qua Bluetooth của
   [Binary Eye](https://github.com/markusfisch/BinaryEye).
2. Nhập danh sách đơn Shopee, TikTok Shop và các hãng qua CSV để đối chiếu mã
   trước khi quay. Ưu tiên tập nhãn in thật từ từng sàn, kể cả nhãn in nhiệt mờ.
3. Theo dõi dung lượng ổ và thời gian lưu. Ghi từng phần video xuống đĩa khi
   quay để cải thiện khả năng cứu clip nếu trình duyệt bị đóng đột ngột.
4. Sau khi lưu cục bộ ổn định, thêm sao lưu tùy chọn lên NAS hoặc đám mây và gói
   bằng chứng gồm video, mã đơn, thời điểm đóng gói và tên nhân viên.
