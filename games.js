/* =========================================================
   FILE CẤU HÌNH — bạn chỉ cần sửa file này để thêm game.
   - Link tải: dán link từ GitHub Releases (xem HUONG-DAN-DANG-WEB.md)
   - Bỏ trống ("") định dạng nào không có, nút tải sẽ tự ẩn.
   ========================================================= */

const SITE = {
  name: "Kho Game Mobile",
  slogan: "Tải game JAR · APK · IPA miễn phí — kèm video hướng dẫn cài đặt",
  contact: "", // ví dụ: "https://facebook.com/tenban" hoặc "https://zalo.me/0123456789"
};

/* Nếu sau này bạn quay video thật và đăng YouTube, dán ID video vào đây
   (phần sau "watch?v=" trong link YouTube). Có ID thì trang sẽ hiện video
   YouTube thay cho video hoạt hình. */
const YOUTUBE = {
  jar: "",
  apk: "",
  ipa: "",
};

/* jar / apk / ipa có thể là 1 link, hoặc danh sách nhiều bản: [{ label: "Bản 1", url: "..." }, ...] */
const GAMES = [
  {
    name: "Phong Vân Truyền Kỳ V35 Speed (APK)",
    version: "V35 Speed — 5 bản cài song song",
    desc: "Bản APK cho Android. Có 5 bản khác tên gói, cài cùng lúc được để chơi nhiều tài khoản. Máy đời cao nên cài trong Virtual Master (Android 7.1.2) — xem video số 2.",
    image: "",
    jar: "",
    apk: [
      { label: "Bản 1", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/releases/download/apk/pvtk-v35-speed-1.apk" },
      { label: "Bản 2", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/releases/download/apk/pvtk-v35-speed-2.apk" },
      { label: "Bản 3", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/releases/download/apk/pvtk-v35-speed-3.apk" },
      { label: "Bản 4", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/releases/download/apk/pvtk-v35-speed-4.apk" },
      { label: "Bản 5", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/releases/download/apk/pvtk-v35-speed-5.apk" },
    ],
    ipa: "",
    size: { apk: "15 MB / bản" },
  },
  {
    name: "Phong Vân Truyền Kỳ V36",
    version: "V36 Online + Speed + BQ quái (mới)",
    desc: "Bản JAR chơi trên iPhone (CoffeeCat / Manic EMU) và Android (giả lập J2ME). Xem video hướng dẫn số 1.",
    image: "",
    jar: "file-game/pvtk-v36.jar",
    apk: "",
    ipa: "",
    size: { jar: "22 MB" },
  },
];

/* Công cụ hỗ trợ: hiện ở mục "Công cụ cần có" */
const TOOLS = [
  {
    name: "Taskbar",
    os: "Android",
    desc: "Tạo thanh chuyển game nhanh, mở nhiều cửa sổ game cùng lúc trên Android.",
    url: "https://github.com/BilyNguyen/BilyNguyen.github.io/releases/download/apk/taskbar-v6.1.1.apk",
    button: "Tải APK · 2.3 MB",
  },
  {
    name: "Virtual Master – Android Clone",
    os: "Android",
    desc: "Tạo máy ảo Android 7.1.2 để chạy game cũ trên máy đời cao.",
    url: "https://play.google.com/store/search?q=Virtual%20Master%20Android%20Clone&c=apps",
    button: "Mở CH Play",
  },
  {
    name: "J2ME Loader",
    os: "Android",
    desc: "Giả lập Java để chơi file JAR trên Android.",
    url: "https://play.google.com/store/search?q=J2ME%20Loader&c=apps",
    button: "Mở CH Play",
  },
  {
    name: "CoffeeCat / Manic EMU",
    os: "iPhone",
    desc: "Giả lập để chơi file JAR trên iPhone. Mở App Store và tìm theo tên.",
    url: "",
    button: "",
  },
];
