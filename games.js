/* =========================================================
   FILE CẤU HÌNH — bạn chỉ cần sửa file này để thêm game.
   - Link tải: dán link từ GitHub Releases (xem HUONG-DAN-DANG-WEB.md)
   - Bỏ trống ("") định dạng nào không có, nút tải sẽ tự ẩn.
   ========================================================= */

const SITE = {
  name: "Phong Vân Truyền Kỳ CMN",
  tagline: "Chính thống của NPH Game CMN",
  slogan: "Trang tải game chính thống của NPH Game CMN — JAR · APK · IPA miễn phí, kèm video hướng dẫn cài đặt",
  zeusUrl: "https://getzeus.app/vn/", // link tải / hướng dẫn Zeus bạn tin dùng (hiện ở trang huong-dan-ios.html)
  contact: "", // ví dụ: "https://facebook.com/tenban" hoặc "https://zalo.me/0123456789"
};

/* Nếu sau này bạn quay video thật và đăng YouTube, dán ID video vào đây
   (phần sau "watch?v=" trong link YouTube). Có ID thì trang sẽ hiện video
   YouTube thay cho video hoạt hình. */
/* Video MP4 có sẵn trên trang (ưu tiên sau YouTube) */
const VIDEO_FILES = {
  jar: "videos/huong-dan-cai-jar.mp4?v=2",
};

const YOUTUBE = {
  jar: "",
  apk: "",
  ipa: "",
};

/* jar / apk / ipa có thể là 1 link, hoặc danh sách nhiều bản: [{ label: "Bản 1", url: "..." }, ...] */
const GAMES = [
  {
    name: "Phong Vân Truyền Kỳ Bản 1 (Không Speed) — IPA iPhone",
    version: "Phiên bản 1.0 — Không Speed — 5 bản cài song song",
    desc: "Bản IPA Phong Vân Truyền Kỳ bản 1, KHÔNG có Speed, cho iPhone/iPad (iOS 10 trở lên), có sẵn tự động bấm và giữ game chạy nền. 5 bản khác Bundle ID, cài cùng lúc để chơi nhiều tài khoản. Cài bằng iLoader X, Zeus hoặc chứng chỉ Apple.",
    image: "",
    jar: "",
    apk: "",
    ipa: [
      { label: "Bản 1", url: "file-game/pvtk1-1.ipa" },
      { label: "Bản 2", url: "file-game/pvtk1-2.ipa" },
      { label: "Bản 3", url: "file-game/pvtk1-3.ipa" },
      { label: "Bản 4", url: "file-game/pvtk1-4.ipa" },
      { label: "Bản 5", url: "file-game/pvtk1-5.ipa" },
    ],
    size: { ipa: "36 MB / bản" },
  },
  {
    name: "Phong Vân Truyền Kỳ 2 (IPA iPhone)",
    version: "Phiên bản 2.0 — 5 bản cài song song",
    desc: "Bản IPA Phong Vân Truyền Kỳ 2 cho iPhone/iPad (iOS 15 trở lên), có sẵn tự động bấm và giữ game chạy nền. 5 bản khác Bundle ID, cài cùng lúc để chơi nhiều tài khoản. Cài bằng iLoader X, Zeus hoặc chứng chỉ Apple.",
    image: "",
    jar: "",
    apk: "",
    ipa: [
      { label: "Bản 1", url: "file-game/pvtk2-1.ipa" },
      { label: "Bản 2", url: "file-game/pvtk2-2.ipa" },
      { label: "Bản 3", url: "file-game/pvtk2-3.ipa" },
      { label: "Bản 4", url: "file-game/pvtk2-4.ipa" },
      { label: "Bản 5", url: "file-game/pvtk2-5.ipa" },
    ],
    size: { ipa: "52 MB / bản" },
  },
  {
    name: "Phong Vân Truyền Kỳ Speed (IPA iPhone)",
    version: "Speed + treo game + auto — 5 bản cài song song",
    desc: "Bản IPA cho iPhone/iPad (iOS 10 trở lên), có sẵn tự động bấm và giữ game chạy nền. 5 bản khác Bundle ID, cài cùng lúc để chơi nhiều tài khoản. Cài bằng iLoader X, Zeus hoặc chứng chỉ Apple.",
    image: "",
    jar: "",
    apk: "",
    ipa: [
      { label: "Bản 1", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/releases/download/ipa/pvtk-speed-1.ipa" },
      { label: "Bản 2", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/releases/download/ipa/pvtk-speed-2.ipa" },
      { label: "Bản 3", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/releases/download/ipa/pvtk-speed-3.ipa" },
      { label: "Bản 4", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/releases/download/ipa/pvtk-speed-4.ipa" },
      { label: "Bản 5", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/releases/download/ipa/pvtk-speed-5.ipa" },
    ],
    size: { ipa: "36 MB / bản" },
  },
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
    desc: "Bản JAR chơi trên iPhone (CoffeeCat / Manic EMU) và Android (giả lập J2ME trên CH Play). Nên để màn hình 480 x 800, dọc. Xem video hướng dẫn số 1.",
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
    name: "iLoader X",
    os: "iPhone",
    desc: "Cài IPA miễn phí bằng Apple ID, ngay trên iPhone (iOS 17.4+). Cài đủ 5 bản nhờ LiveContainer. Bấm để xem hướng dẫn tiếng Việt.",
    url: "huong-dan-ios.html#iloaderx",
    button: "Hướng dẫn iLoader X",
    home: "https://iamgasgass.github.io/iLoaderX/",
  },
  {
    name: "Zeus",
    os: "iPhone",
    desc: "Cài ứng dụng miễn phí, có kho IPA và zContainer (iOS 17+). Cài từ Safari hoặc a-Shell mini. zContainer: iOS 18 trở xuống dùng bản 1.1.1, iOS 26 trở lên dùng bản mới.",
    url: "huong-dan-ios.html#zeus",
    button: "Hướng dẫn Zeus",
    home: "https://getzeus.app/vn/",
  },
  {
    name: "Chứng chỉ Apple",
    os: "iPhone",
    desc: "Mua chứng chỉ để cài IPA dùng lâu dài, không phải làm mới 7 ngày. Bấm để xem cách mua và sử dụng.",
    url: "huong-dan-ios.html#chung-chi",
    button: "Hướng dẫn chứng chỉ",
  },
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
    name: "Giả lập J2ME (Android)",
    os: "Android",
    desc: "Lên CH Play tìm “J2ME”: có rất nhiều app giả lập file JAR (ví dụ J2ME Loader), tải 1 app bất kỳ. Để màn hình 480 x 800, dọc.",
    url: "huong-dan-jar.html#android",
    button: "Hướng dẫn cài JAR (Android)",
  },
  {
    name: "CoffeeCat / Manic EMU",
    os: "iPhone",
    desc: "Giả lập để chơi file JAR trên iPhone. Mở App Store, tìm và tải 1 trong 2 app. Để màn hình 480 x 800, dọc.",
    url: "huong-dan-jar.html#iphone",
    button: "Hướng dẫn cài JAR (iPhone)",
  },
];
