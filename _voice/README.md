# PVTK Voice

Phòng thoại cho Phong Vân Truyền Kỳ 1 và 2. Hai game có không gian thoại độc lập.

| Thư mục | Nội dung |
| --- | --- |
| `web/` | Mã nguồn PWA (React, TypeScript). `npm run build` ghi ra `/voice/` |
| `supabase/migrations/` | Bảng, RLS và các hàm phân quyền |
| `supabase/functions/` | `voice-token` cấp token LiveKit, `voice-moderate` tắt quyền nói, cấm, xoá phòng |
| `docs/cai-dat.md` | Cách tạo dịch vụ và triển khai |

GitHub Pages chạy Jekyll nên bỏ qua thư mục bắt đầu bằng `_`. Không thêm `.nojekyll` vào repo, nếu thêm thì thư mục này sẽ bị đăng lên web.

## Phát triển

```
cd _voice/web
npm ci
npm test
npm run dev
npm run build
```

`npm test` chạy cả kiểm thử SQL và RLS trên Postgres (PGlite), không cần Docker.

## Quy tắc bảo mật

- Trình duyệt chỉ đọc bảng qua RLS. Mọi thao tác ghi đi qua hàm SQL có kiểm tra quyền.
- Edge Function gọi cơ sở dữ liệu bằng phiên của người dùng, không dùng khoá quản trị.
- LiveKit API secret chỉ nằm trong Supabase Secrets.
- Token LiveKit chỉ mở một phòng, chỉ phát được mic và có hạn 2 phút để kết nối.

Giới hạn đã biết: người vừa bị cấm có thể dùng lại token cũ bằng ứng dụng tự sửa cho đến khi token hết hạn. LiveKit cũng tự làm mới token cho người đang kết nối.
