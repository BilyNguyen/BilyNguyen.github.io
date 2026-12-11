# Hướng dẫn đăng web miễn phí vĩnh viễn (GitHub Pages + GitHub Releases)

**Vì sao chọn GitHub?** Miễn phí, không quảng cáo, không hết hạn, không cần mua tên miền.
- **GitHub Pages**: chứa trang web → địa chỉ dạng `https://ten-ban.github.io/game`
- **GitHub Releases**: chứa file game `.jar / .apk / .ipa`, **mỗi file tối đa 2 GB**, tải tốc độ cao.

> ⚠️ Đừng bỏ file game trực tiếp vào kho code (giới hạn 100 MB/file). Luôn đưa file game lên **Releases**.

---

## Bước 1 — Tạo tài khoản và kho chứa
1. Vào **github.com** → **Sign up** tạo tài khoản (ví dụ tên `ten-ban`).
2. Bấm **+** (góc trên phải) → **New repository**.
3. Repository name: `game` · chọn **Public** · bấm **Create repository**.

## Bước 2 — Tải trang web lên
1. Trong kho vừa tạo, bấm **uploading an existing file**.
2. Kéo thả 5 file: `index.html`, `style.css`, `games.js`, `guides.js`, `app.js` (**không** kéo thư mục `file-game`).
3. Bấm **Commit changes**.

## Bước 3 — Bật GitHub Pages
1. Vào **Settings** → **Pages** (menu trái).
2. Source: **Deploy from a branch** · Branch: **main** · thư mục **/ (root)** → **Save**.
3. Chờ 1–2 phút, trang sẽ có ở: `https://ten-ban.github.io/game/`

## Bước 4 — Đưa file game lên Releases
1. Ở trang kho, cột phải bấm **Releases** → **Create a new release** (hoặc *Draft a new release*).
2. **Choose a tag** → gõ `v1` → **Create new tag**. Title: `Game v1`.
3. Kéo thả file game (ví dụ `file-game/pvtk-v36.jar`) vào ô **Attach binaries** → chờ tải lên xong → **Publish release**.
4. Bấm chuột phải vào tên từng file trong release → **Sao chép địa chỉ liên kết**. Link có dạng:
   `https://github.com/ten-ban/game/releases/download/v1/ten-file.apk`

> Mẹo: đặt tên file **không dấu, không khoảng trắng**, ví dụ `ninja-school.jar`.

## Bước 5 — Thêm game vào trang
1. Trong kho, mở file **games.js** → bấm biểu tượng ✏️ (Edit).
2. Sửa `SITE.name`, `SITE.contact`, và danh sách `GAMES`: dán link vừa sao chép vào `jar`, `apk`, `ipa`. Định dạng nào không có thì để `""`.
3. Muốn có ảnh game: tải ảnh lên kho (Add file → Upload), rồi ghi `image: "ten-anh.png"`.
4. Bấm **Commit changes**. Khoảng 1 phút sau trang tự cập nhật.

Mỗi game là một khối như sau (nhớ dấu phẩy giữa các khối):
```js
{
  name: "Tên game",
  version: "1.0",
  desc: "Mô tả ngắn",
  image: "",
  jar: "https://github.com/ten-ban/game/releases/download/v1/game.jar",
  apk: "https://github.com/ten-ban/game/releases/download/v1/game.apk",
  ipa: "",
  size: { jar: "1 MB", apk: "25 MB" },
},
```

---

## Làm video thật để đăng YouTube / TikTok
Trang đã có sẵn 3 video hoạt hình có phụ đề (và thuyết minh tiếng Việt nếu máy có giọng đọc tiếng Việt — Chrome/Edge trên Windows thường có giọng "Microsoft An/HoaiMy").

Muốn biến thành file video:
1. Mở trang, kéo tới phần **Video hướng dẫn**, chọn tab cần quay.
2. Bấm **Win + Alt + R** (Xbox Game Bar) hoặc dùng **OBS Studio** để quay màn hình.
3. Bấm ▶ trên trang, chờ chạy hết rồi dừng quay → được file `.mp4`.
4. Đăng lên YouTube → lấy ID video (phần sau `watch?v=`) → dán vào `YOUTUBE` trong `games.js`. Trang sẽ tự hiện video YouTube thay cho bản hoạt hình.

Tốt nhất là kết hợp: quay **màn hình điện thoại thật** của bạn khi cài (iPhone: Trung tâm điều khiển → Ghi màn hình; Android: thanh thông báo → Quay màn hình), làm theo đúng các bước trong video hoạt hình.

## Lưu ý
- Chỉ đăng game bạn có quyền chia sẻ; GitHub có thể gỡ kho nếu bị khiếu nại bản quyền.
- Không đăng file chứng chỉ (`.p12`, `.mobileprovision`) hay mật khẩu lên GitHub.
