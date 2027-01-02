/* =========================================================
   FILE CẤU HÌNH — bạn chỉ cần sửa file này để thêm game.
   - Bỏ trống ("") định dạng nào không có, nút tải sẽ tự ẩn.
   ========================================================= */

const SITE = {
  name: "Hướng dẫn tải game PVTK của NPH CMN",
  tagline: "Chính thống của NPH Game CMN",
  slogan: "Chỗ tải chính thức Phong Vân Truyền Kỳ 1 và 2 — IPA · APK · JAR, kèm video hướng dẫn cài đặt",
  zeusUrl: "https://getzeus.app/vn/", // link tải / hướng dẫn Zeus bạn tin dùng (hiện ở trang huong-dan-ios.html)
  contact: "", // ví dụ: "https://facebook.com/tenban" hoặc "https://zalo.me/0123456789"
};

/* Nếu sau này bạn quay video thật và đăng YouTube, dán ID video vào đây
   (phần sau "watch?v=" trong link YouTube). Có ID thì trang sẽ hiện video
   YouTube thay cho video hoạt hình. */
/* Video MP4 có sẵn trên trang (ưu tiên sau YouTube) */
const VIDEO_FILES = {
  jar: [
    { label: "🍎 iPhone (iOS)", url: "videos/cai-game-jar-ios.mp4", poster: "img/cai-game-jar-ios.jpg" },
    { label: "🤖 Android", url: "videos/cai-game-jar-android.mp4", poster: "img/cai-game-jar-android.jpg" },
  ],
};

const YOUTUBE = {
  jar: "",
  apk: "",
  ipa: "",
};

/* jar / apk / ipa có thể là 1 link, hoặc danh sách nhiều bản: [{ label: "Bản 1", url: "..." }, ...] */
const GAMES = [
  {
    name: "Phong Vân Truyền Kỳ V35 Speed + bỏ qua quái nhanh (JAR)",
    series: 1,
    version: "V35 — Speed + bỏ qua quái nhanh — chạy 5 acc trong 1 app",
    desc: "Bản nên tải: JAR Speed + bỏ qua quái nhanh, chơi bằng app “Chơi Game Tuổi Thơ” (App Store và CH Play). Chạy 5 acc trong 1 app, treo được game. Có bảng nhỏ hiện tên phó bản, thời gian đi, số hiệp hạ boss và dame to nhất. Trong Cài Đặt Game nhớ tắt “Hiện Bàn Phím” và chỉnh kích thước 360 x 640. Xem video cài trên iOS và Android ở đầu mục này.",
    image: "",
    jar: "file-game/pvtk-v35.jar?v=12",
    apk: "",
    ipa: "",
    size: { jar: "23 MB" },
  },
  {
    name: "Phong Vân Truyền Kỳ Bản 1 (Không Speed) — IPA iPhone",
    series: 1,
    version: "1.0 — Không Speed — 5 bản cài song song",
    desc: "Bản IPA Phong Vân Truyền Kỳ bản 1, KHÔNG có Speed, cho iPhone/iPad (iOS 10 trở lên), có sẵn tự động bấm và giữ game chạy nền. Có bảng nhỏ hiện tên phó bản, thời gian đi, số hiệp hạ boss và dame to nhất. 5 bản khác Bundle ID, cài cùng lúc để chơi nhiều tài khoản. Cài bằng iLoader X, Zeus hoặc chứng chỉ Apple.",
    image: "",
    jar: "",
    apk: "",
    ipa: [
      { label: "Bản 1", url: "file-game/pvtk1-1.ipa?v=3" },
      { label: "Bản 2", url: "file-game/pvtk1-2.ipa?v=3" },
      { label: "Bản 3", url: "file-game/pvtk1-3.ipa?v=3" },
      { label: "Bản 4", url: "file-game/pvtk1-4.ipa?v=3" },
      { label: "Bản 5", url: "file-game/pvtk1-5.ipa?v=3" },
    ],
    size: { ipa: "36 MB / bản" },
  },
  {
    name: "Phong Vân Truyền Kỳ 2 (IPA iPhone)",
    series: 2,
    version: "2.0 — 5 bản cài song song",
    desc: "Bản IPA Phong Vân Truyền Kỳ 2 cho iPhone/iPad (iOS 15 trở lên), có sẵn tự động bấm và giữ game chạy nền. 5 bản khác Bundle ID, cài cùng lúc để chơi nhiều tài khoản. Cài bằng iLoader X, Zeus hoặc chứng chỉ Apple.",
    image: "",
    jar: "",
    apk: "",
    ipa: [
      { label: "Bản 1", url: "file-game/pvtk2-1.ipa?v=3" },
      { label: "Bản 2", url: "file-game/pvtk2-2.ipa?v=3" },
      { label: "Bản 3", url: "file-game/pvtk2-3.ipa?v=3" },
      { label: "Bản 4", url: "file-game/pvtk2-4.ipa?v=3" },
      { label: "Bản 5", url: "file-game/pvtk2-5.ipa?v=3" },
    ],
    size: { ipa: "52 MB / bản" },
  },
  {
    name: "Phong Vân Truyền Kỳ Speed (IPA iPhone)",
    series: 1,
    version: "Speed + treo game + auto — 5 bản cài song song",
    desc: "Bản IPA cho iPhone/iPad (iOS 10 trở lên), có sẵn tự động bấm và giữ game chạy nền. Có bảng nhỏ hiện tên phó bản, thời gian đi, số hiệp hạ boss và dame to nhất. 5 bản khác Bundle ID, cài cùng lúc để chơi nhiều tài khoản. Cài bằng iLoader X, Zeus hoặc chứng chỉ Apple.",
    image: "",
    jar: "",
    apk: "",
    ipa: [
      { label: "Bản 1", url: "file-game/pvtk-speed-1.ipa?v=3" },
      { label: "Bản 2", url: "file-game/pvtk-speed-2.ipa?v=3" },
      { label: "Bản 3", url: "file-game/pvtk-speed-3.ipa?v=3" },
      { label: "Bản 4", url: "file-game/pvtk-speed-4.ipa?v=3" },
      { label: "Bản 5", url: "file-game/pvtk-speed-5.ipa?v=3" },
    ],
    size: { ipa: "36 MB / bản" },
  },
  {
    name: "Phong Vân Truyền Kỳ V35 Speed (APK)",
    series: 1,
    version: "V35 Speed — 5 bản cài song song",
    desc: "Bản APK cho Android. Có bảng nhỏ hiện tên phó bản, thời gian đi, số hiệp hạ boss và dame to nhất. Cài đè lên bản cũ được, không cần gỡ. Có 5 bản khác tên gói, cài cùng lúc được để chơi nhiều tài khoản. Máy đời cao nên cài trong Virtual Master (Android 7.1.2) — xem video số 2.",
    image: "",
    jar: "",
    apk: [
      { label: "Bản 1", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/raw/file-apk/pvtk-v35-speed-phoban-1.apk" },
      { label: "Bản 2", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/raw/file-apk/pvtk-v35-speed-phoban-2.apk" },
      { label: "Bản 3", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/raw/file-apk/pvtk-v35-speed-phoban-3.apk" },
      { label: "Bản 4", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/raw/file-apk/pvtk-v35-speed-phoban-4.apk" },
      { label: "Bản 5", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/raw/file-apk/pvtk-v35-speed-phoban-5.apk" },
    ],
    ipa: "",
    size: { apk: "16 MB / bản" },
  },
  {
    name: "Phong Vân Truyền Kỳ V35 Không Speed (JAR)",
    series: 1,
    version: "V35 — Không Speed",
    desc: "Bản JAR, chơi bằng ứng dụng “Chơi Game Tuổi Thơ” (có trên App Store và CH Play). Có bảng nhỏ hiện tên phó bản, thời gian đi, số hiệp hạ boss và dame to nhất. Nên tắt “Hiện Bàn Phím” và chỉnh kích thước 360 x 640. Xem video hướng dẫn số 1.",
    image: "",
    jar: "file-game/pvtk-v35-khong-speed.jar?v=12",
    apk: "",
    ipa: "",
    size: { jar: "23 MB" },
  },
  {
    name: "Phong Vân Truyền Kỳ 2 (APK Android)",
    series: 2,
    version: "1.2.0 · 60 FPS — 5 bản cài song song",
    desc: "Bản APK mới 1.2.0 cho Android 6 trở lên, đã mở 60 khung hình/giây (game chạy nhanh hơn bản gốc). Có 5 bản khác tên gói, cài cùng lúc được để chơi nhiều tài khoản. Nếu máy đang có bản cũ, gỡ bản cũ trước rồi mới cài bản mới. Nếu máy báo không cài được, thử cài trong Virtual Master (Android 7.1.2) — xem video số 2.",
    image: "",
    jar: "",
    apk: [
      { label: "Bản 1", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/raw/file-apk/pvtk2-apk-1.apk" },
      { label: "Bản 2", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/raw/file-apk/pvtk2-apk-2.apk" },
      { label: "Bản 3", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/raw/file-apk/pvtk2-apk-3.apk" },
      { label: "Bản 4", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/raw/file-apk/pvtk2-apk-4.apk" },
      { label: "Bản 5", url: "https://github.com/BilyNguyen/BilyNguyen.github.io/raw/file-apk/pvtk2-apk-5.apk" },
    ],
    ipa: "",
    size: { apk: "56 MB / bản" },
  },
];

/* Công cụ hỗ trợ: hiện ở mục "Công cụ cần có" */
const TOOLS = [
  {
    name: "iLoader X",
    os: "iPhone",
    desc: "Cài IPA miễn phí bằng Apple ID, ngay trên iPhone (iOS 17.4+). Cài đủ 5 bản nhờ LiveContainer. Bấm để xem hướng dẫn tiếng Việt. Hãy dùng ChatGPT, Claude AI hoặc YouTube để có hướng dẫn chi tiết nhất.",
    url: "huong-dan-ios.html#iloaderx",
    button: "Hướng dẫn iLoader X",
    home: "https://iamgasgass.github.io/iLoaderX/",
  },
  {
    name: "Zeus",
    os: "iPhone",
    desc: "Cài ứng dụng miễn phí, có kho IPA và zContainer (iOS 17+). Cài từ Safari hoặc a-Shell mini. zContainer: iOS 18 trở xuống dùng bản 1.1.1, iOS 26 trở lên dùng bản mới. Hãy dùng ChatGPT, Claude AI hoặc YouTube để có hướng dẫn chi tiết nhất.",
    url: "huong-dan-ios.html#zeus",
    button: "Hướng dẫn Zeus",
    home: "https://getzeus.app/vn/",
  },
  {
    name: "Chứng chỉ Apple",
    os: "iPhone",
    desc: "Mua chứng chỉ để cài IPA dùng lâu dài, không phải làm mới 7 ngày. Bấm để xem cách mua và sử dụng. Tải chứng chỉ cài Free ở khoindvn.io.vn. Chưa hiểu? Lên YouTube gõ “cài chứng chỉ free khoindvn”. Hãy dùng ChatGPT, Claude AI hoặc YouTube để có hướng dẫn chi tiết nhất.",
    url: "huong-dan-ios.html#chung-chi",
    button: "Hướng dẫn chứng chỉ",
  },
  {
    name: "Taskbar",
    os: "Android",
    desc: "Tạo thanh chuyển game nhanh, mở nhiều cửa sổ game cùng lúc trên Android.",
    url: "https://github.com/BilyNguyen/BilyNguyen.github.io/raw/file-apk/taskbar-v6.1.1.apk",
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
    name: "Chơi Game Tuổi Thơ",
    os: "iPhone & Android",
    desc: "Giả lập Game Java J2ME để chơi file JAR, có trên App Store (iPhone) và CH Play (Android). Chơi 1 lúc 5 nhân vật trên app, có thể treo game. Tắt “Hiện Bàn Phím”, chỉnh kích thước 360 x 640. Xem video cài đặt bên dưới.",
    links: [
      { os: "iPhone", label: "App Store (iPhone)", url: "https://apps.apple.com/vn/app/id6834292145" },
      { os: "Android", label: "CH Play (Android)", url: "https://play.google.com/store/apps/details?id=com.tuoitho.choigame" },
    ],
  },
];
