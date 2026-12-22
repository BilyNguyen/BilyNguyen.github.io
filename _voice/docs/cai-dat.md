# Cài đặt PVTK Voice

Chọn gói miễn phí ở cả hai dịch vụ. Không dán API secret vào chat, email hoặc GitHub.

## 1. LiveKit Cloud

1. Tạo tài khoản tại https://cloud.livekit.io và tạo một project, gói **Build**.
2. Vào **Settings > API keys**, tạo khoá. Giữ lại ba giá trị: URL (`wss://...livekit.cloud`), API key, API secret.

## 2. Supabase

Project `pvtk-voice` (mã `oplkwvxjghtdlzxogcvw`, Singapore, gói Free) đã được tạo, đã cài cơ sở dữ liệu và hai Edge Function ngày 2026-12-23. Chỉ còn bước 3 là nhập secret. Bước 1 và 2 dùng khi cài lại từ đầu.

1. Tạo tài khoản tại https://supabase.com và tạo một project, gói **Free**.
2. Triển khai cơ sở dữ liệu và Edge Function từ máy có Node.js:

```
cd _voice
npx supabase login
npx supabase link --project-ref <mã project>
npx supabase db push
npx supabase functions deploy voice-token voice-moderate
```

3. Vào **Edge Functions > Secrets**, thêm:

| Tên | Giá trị |
| --- | --- |
| `LIVEKIT_URL` | URL `wss://` ở bước 1 |
| `LIVEKIT_API_KEY` | API key |
| `LIVEKIT_API_SECRET` | API secret |
| `ALLOWED_ORIGINS` | Không bắt buộc. Mặc định là `https://bilynguyen.github.io` |

## 3. Đăng nhập Google

1. Trong Google Cloud Console, tạo OAuth client loại **Web application**.
   - Authorized JavaScript origins: `https://bilynguyen.github.io`
   - Authorized redirect URIs: địa chỉ callback hiện trong Supabase, mục **Authentication > Providers > Google**
2. Dán Client ID và Client Secret vào chính mục đó trong Supabase.
3. Vào **Authentication > URL Configuration**, đặt Site URL và Redirect URLs là `https://bilynguyen.github.io/voice/`.

## 4. Nối PWA với Supabase

Điền `_voice/web/public/config.json`:

```
{ "supabaseUrl": "https://<mã project>.supabase.co", "supabaseKey": "<publishable key>" }
```

Hai giá trị này được phép công khai. Ứng dụng từ chối chạy nếu nhầm sang khoá `sb_secret_` hoặc `service_role`. Sau đó chạy `npm run build` trong `_voice/web`.

## 5. Kiểm tra trên điện thoại thật

- Hai máy vào cùng một phòng, nói và nghe được nhau.
- Mở game PVTK1, PVTK2 trong lúc thoại, ghi lại mic còn hoạt động không (Android và iPhone).
- Mã mời PVTK1 không dùng được ở PVTK2.
- Trang tải game vẫn mở và tải được như cũ.

## Gỡ bỏ

PVTK Voice chỉ gồm `/voice/` và `/_voice/`. Hoàn tác commit đã thêm hai thư mục này là web trở về như cũ.
