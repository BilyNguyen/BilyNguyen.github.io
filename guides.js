/* Kịch bản 3 video hướng dẫn. Mỗi bước: title, text (phụ đề + thuyết minh), screen (màn hình điện thoại mô phỏng).
   tap: vị trí ngón tay bấm [trái%, trên%]. */

const sb = (os) => `<div class="sb"><span>9:41</span><span>${os === "ios" ? "●●● 🔋" : "▲ 📶 🔋"}</span></div>`;
const ico = (txt, color) => `<div class="ico" style="background:${color}">${txt}</div>`;
const site = (os, inner) => `${sb(os)}<div class="url">🔒 bilynguyen.github.io</div><div class="body">${inner}</div>`;
const gameRow = `<div class="row">${ico("G", "#6a4bd8")}<div><div class="ttl">Phong Vân Truyền Kỳ</div><div class="sub">PVTK</div></div></div>`;

const GUIDES = {
  /* ------------------------------------------------------------ JAR */
  jar: [
    /* ---------- iPhone ---------- */
    {
      title: "iPhone – Bước 1: Tải app giả lập",
      text: "Mở <b>App Store</b>, tìm <b>CoffeeCat</b> hoặc <b>Manic EMU</b>. Chỉ cần tải <b>một trong hai</b> app về máy.",
      screen: `${sb("ios")}<div class="appbar">🔍 App Store</div><div class="body">
        <div class="row">${ico("☕", "#8b5a2b")}<div><div class="ttl">CoffeeCat</div><div class="sub">Giả lập game Java</div></div><span class="hl" style="margin-left:auto;background:#e9ebf3;color:#3a6df0;border-radius:12px;padding:3px 10px;font-weight:800">NHẬN</span></div>
        <div class="row">${ico("ME", "#e0245e")}<div><div class="ttl">Manic EMU</div><div class="sub">Giả lập nhiều hệ máy</div></div><span style="margin-left:auto;background:#e9ebf3;color:#3a6df0;border-radius:12px;padding:3px 10px;font-weight:800">NHẬN</span></div>
        <div class="note">Chỉ cần cài 1 trong 2 app.</div></div>`,
      tap: [83, 18],
    },
    {
      title: "iPhone – Bước 2: Tải file JAR từ trang web",
      text: "Mở <b>Safari</b>, vào trang web, chọn game và bấm <b>Tải JAR</b>. Chọn <b>Tải về</b> để lưu file vào app <b>Tệp</b> trên máy.",
      screen: site("ios", `${gameRow}
        <span class="pbtn hl" style="background:#ff7a59">Tải JAR · 22 MB</span>
        <div class="dim"></div><div class="dialog"><div class="ttl">Bạn có muốn tải về “pvtk-v36.jar”?</div>
        <div class="dbtns"><span style="color:#999">Xem</span><span class="hl">Tải về</span></div></div>`),
      tap: [80, 50],
    },
    {
      title: "iPhone – Bước 3: Mở app giả lập để cài game",
      text: "Mở <b>CoffeeCat</b> hoặc <b>Manic EMU</b>, bấm <b>dấu cộng</b> để thêm game, vào <b>Tệp › Tải về</b> và chọn file <b>.jar</b> vừa tải.",
      screen: `${sb("ios")}<div class="appbar">CoffeeCat <span class="hl" style="margin-left:auto;font-size:18px;color:#3a6df0">＋</span></div><div class="body">
        <div class="row">${ico("📁", "#888")}<div><div class="ttl">Tệp › Tải về</div><div class="sub">Chọn file game</div></div></div>
        <div class="row hl">${ico("JAR", "#ff7a59")}<div><div class="ttl">pvtk-v36.jar</div><div class="sub">22 MB</div></div></div></div>`,
      tap: [86, 14],
    },
    {
      title: "iPhone – Bước 4: Chỉnh màn hình 480 x 800, màn hình dọc",
      text: "Vào cài đặt của game trong app giả lập. Chọn độ phân giải cao nhất <b>480 x 800</b> và để <b>màn hình dọc</b>.",
      screen: `${sb("ios")}<div class="appbar">Cài đặt game</div><div class="body">
        <div class="row hl"><div><div class="ttl">Độ phân giải</div><div class="sub">480 x 800 (cao nhất)</div></div></div>
        <div class="row"><div><div class="ttl">Hướng màn hình</div><div class="sub">Dọc</div></div></div>
        <span class="pbtn" style="background:#3a6df0">Lưu và chạy game</span></div>`,
      tap: [40, 18],
    },
    {
      title: "iPhone – Bước 5: Vào game và chơi",
      text: "Bấm vào game để chạy. Dùng bàn phím ảo trên màn hình để điều khiển, phím <b>5</b> thường là nút chọn.",
      screen: `<div class="gamescr"><div class="big">PVTK</div><div>480 x 800 · dọc</div>
        <div class="keypad"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span></div></div>`,
      tap: [50, 64],
    },
    /* ---------- Android ---------- */
    {
      title: "Android – Bước 1: Tải app giả lập J2ME",
      text: "Mở <b>CH Play</b>, gõ tìm <b>J2ME</b>. Có rất nhiều app giả lập file JAR, ví dụ <b>J2ME Loader</b>. Bạn tải và cài một app bất kỳ.",
      screen: `${sb("and")}<div class="appbar">🔍 J2ME</div><div class="body">
        <div class="row hl">${ico("J2", "#e8711c")}<div><div class="ttl">J2ME Loader</div><div class="sub">Giả lập Java ME</div></div></div>
        <div class="row">${ico("J", "#2b7de9")}<div><div class="ttl">Giả lập J2ME khác…</div><div class="sub">Nhiều lựa chọn</div></div></div>
        <span class="pbtn" style="background:#01875f">Cài đặt</span></div>`,
      tap: [40, 18],
    },
    {
      title: "Android – Bước 2: Tải file JAR từ trang web",
      text: "Mở <b>Chrome</b>, vào trang web, chọn game và bấm <b>Tải JAR</b>. File sẽ được lưu trong thư mục <b>Download</b>.",
      screen: site("and", `${gameRow}
        <span class="pbtn hl" style="background:#ff7a59">Tải JAR · 22 MB</span>`),
      tap: [50, 37],
    },
    {
      title: "Android – Bước 3: Mở app giả lập để cài game",
      text: "Mở app giả lập vừa cài, bấm <b>dấu cộng</b>, vào thư mục <b>Download</b> và chọn file <b>.jar</b>.",
      screen: `${sb("and")}<div class="appbar" style="background:#e8711c;color:#fff">J2ME Loader</div><div class="body">
        <div class="row">${ico("📁", "#888")}<div><div class="ttl">Download</div><div class="sub">Thư mục</div></div></div>
        <div class="row hl">${ico("JAR", "#ff7a59")}<div><div class="ttl">pvtk-v36.jar</div><div class="sub">22 MB</div></div></div>
        </div><div style="position:absolute;right:16px;bottom:18px;width:44px;height:44px;border-radius:50%;background:#e8711c;color:#fff;display:grid;place-items:center;font-size:24px;font-weight:700">+</div>`,
      tap: [42, 33],
    },
    {
      title: "Android – Bước 4: Chỉnh màn hình 480 x 800, màn hình dọc",
      text: "Trong cài đặt game, chọn độ phân giải cao nhất <b>480 x 800</b>, để <b>màn hình dọc</b> và bật <b>bàn phím ảo</b>.",
      screen: `${sb("and")}<div class="appbar">Cài đặt game</div><div class="body">
        <div class="row hl"><div><div class="ttl">Độ phân giải</div><div class="sub">480 x 800 (cao nhất)</div></div></div>
        <div class="row"><div><div class="ttl">Hướng màn hình</div><div class="sub">Dọc</div></div></div>
        <div class="row"><div class="ttl">Bàn phím ảo</div><div class="toggle"></div></div>
        <span class="pbtn" style="background:#e8711c">Chạy game</span></div>`,
      tap: [40, 18],
    },
    {
      title: "Android – Bước 5: Vào game và chơi",
      text: "Bấm vào game để chạy và bắt đầu chơi. Chúc bạn chơi vui!",
      screen: `<div class="gamescr"><div class="big">PVTK</div><div>480 x 800 · dọc</div>
        <div class="keypad"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span></div></div>`,
      tap: [50, 64],
    },
  ],

  /* ------------------------------------------------------------ APK */
  apk: [
    {
      title: "Tải file APK",
      text: "Vào trang web, chọn game, bấm nút <b>Tải APK</b> (bắt đầu với <b>Bản 1</b>). Khi Chrome hỏi, bấm <b>Vẫn tải xuống</b>.",
      screen: site("and", `${gameRow}
        <span class="pbtn" style="background:#ff7a59">Tải JAR</span>
        <span class="pbtn hl" style="background:#3ddc84;color:#0d1020">Tải APK · 25 MB</span>
        <span class="pbtn" style="background:#5b8cff">Tải IPA</span>`),
      tap: [50, 48],
    },
    {
      title: "Cho phép cài ứng dụng ngoài CH Play",
      text: "Mở file APK vừa tải. Nếu máy báo chặn, bấm <b>Cài đặt</b> rồi bật <b>Cho phép từ nguồn này</b>, sau đó quay lại.",
      screen: `${sb("and")}<div class="appbar">← Cài ứng dụng không rõ nguồn</div><div class="body">
        <div class="row">${ico("C", "#4285f4")}<div><div class="ttl">Chrome</div><div class="sub">Cho phép từ nguồn này</div></div><div class="toggle hl"></div></div>
        <div class="note">Máy cũ: Cài đặt › Bảo mật › Không rõ nguồn gốc.</div></div>`,
      tap: [84, 18],
    },
    {
      title: "Cài đặt game",
      text: "Bấm <b>Cài đặt</b> và chờ chạy xong. Nếu Play Protect cảnh báo, chọn <b>Chi tiết</b> rồi <b>Vẫn cài đặt</b>.",
      screen: `${sb("and")}<div class="body" style="padding-top:40px;text-align:center">
        <div class="ico" style="background:#6a4bd8;margin:0 auto;width:54px;height:54px;font-size:20px">G</div>
        <div class="ttl" style="margin-top:10px;font-size:14px">Tên Game Mẫu 1</div>
        <div class="sub">Bạn có muốn cài đặt ứng dụng này không?</div>
        <div class="prog"><i></i></div>
        <div class="dbtns" style="justify-content:center;margin-top:16px"><span style="color:#999">Huỷ</span><span class="hl">Cài đặt</span></div></div>`,
      tap: [58, 56],
    },
    {
      title: "Mở game",
      text: "Cài xong bấm <b>Mở</b>. Biểu tượng game cũng có ngoài màn hình chính. Máy chạy tốt thì bạn đã xong!",
      screen: `${sb("and")}<div class="home">
        <div class="app">${ico("📷", "#555")}Camera</div><div class="app">${ico("C", "#4285f4")}Chrome</div>
        <div class="app">${ico("▶", "#01875f")}CH Play</div><div class="app hl">${ico("G", "#6a4bd8")}Game</div></div>`,
      tap: [87, 14],
    },
    {
      title: "Chơi nhiều tài khoản: cài thêm bản 2–5",
      text: "Game có <b>5 bản APK</b> khác nhau, cài được cùng lúc trên một máy. Muốn treo nhiều tài khoản, bạn tải và cài thêm <b>Bản 2, Bản 3…</b> giống hệt cách trên.",
      screen: `${sb("and")}<div class="home">
        <div class="app">${ico("G1", "#6a4bd8")}Bản 1</div><div class="app hl">${ico("G2", "#8a4bd8")}Bản 2</div>
        <div class="app">${ico("G3", "#a04bd8")}Bản 3</div><div class="app">${ico("G4", "#b84bc0")}Bản 4</div><div class="app">${ico("G5", "#c84b98")}Bản 5</div></div>`,
      tap: [37, 14],
    },
    {
      title: "Cài Taskbar để chuyển game nhanh",
      text: "Tải <b>Taskbar</b> ở mục <b>Công cụ cần có</b> trên trang và cài như APK thường. Mở Taskbar, bật <b>Bật Taskbar</b> và cấp quyền <b>hiển thị trên ứng dụng khác</b>. Thanh Taskbar sẽ nằm ở cạnh màn hình, bấm vào để chuyển qua lại giữa các bản game.",
      screen: `${sb("and")}<div class="appbar">Taskbar</div><div class="body">
        <div class="row hl"><div class="ttl">Bật Taskbar</div><div class="toggle"></div></div>
        <div class="row"><div class="ttl">Hiển thị trên ứng dụng khác</div><div class="toggle"></div></div>
        <div class="note">Gợi ý: trong cài đặt Taskbar, ghim 5 bản game để chuyển bằng 1 chạm.</div></div>
        <div style="position:absolute;left:0;right:0;bottom:0;height:34px;background:#222;display:flex;gap:6px;align-items:center;padding:0 8px">
        ${ico("G1", "#6a4bd8")}${ico("G2", "#8a4bd8")}${ico("G3", "#a04bd8")}</div>`,
      tap: [84, 18],
    },
    {
      title: "Máy đời cao bị lỗi? Cài Virtual Master",
      text: "Máy Android đời mới đôi khi báo <b>không tương thích</b> hoặc văng game cũ. Khi đó hãy vào CH Play cài <b>Virtual Master</b>, một máy ảo Android chạy ngay trên điện thoại.",
      screen: `${sb("and")}<div class="appbar">🔍 Virtual Master</div><div class="body">
        <div class="row">${ico("VM", "#1f6feb")}<div><div class="ttl">Virtual Master - Android Clone</div><div class="sub">Máy ảo Android</div></div></div>
        <span class="pbtn hl" style="background:#01875f">Cài đặt</span>
        <div class="note">Cần máy còn trống khoảng 3–4 GB.</div></div>`,
      tap: [50, 32],
    },
    {
      title: "Tạo máy ảo Android 7.1.2",
      text: "Tải Virtual Master ở mục <b>Công cụ cần có</b>. Mở app, chọn tạo máy ảo với ROM <b>Android 7.1.2</b>, bấm tải về và <b>khởi động</b>. Lần đầu sẽ hơi lâu.",
      screen: `${sb("and")}<div class="appbar">Chọn ROM</div><div class="body">
        <div class="row hl"><div><div class="ttl">Android 7.1.2</div><div class="sub">Khuyên dùng cho game cũ</div></div></div>
        <div class="row"><div><div class="ttl">Android 9</div><div class="sub">—</div></div></div>
        <div class="prog"><i></i></div><span class="pbtn" style="background:#1f6feb">Khởi động</span></div>`,
      tap: [40, 18],
    },
    {
      title: "Đưa APK vào máy ảo và cài",
      text: "Trong máy ảo, bấm <b>nhập ứng dụng</b> (biểu tượng dấu cộng / Import), chọn file <b>APK</b> trong Download của máy thật. Cài xong, mở game <b>bên trong Virtual Master</b> để chơi.",
      screen: `${sb("and")}<div class="appbar" style="background:#1f6feb;color:#fff">Android 7.1.2 (máy ảo)</div><div class="body">
        <div class="row hl">${ico("APK", "#3ddc84")}<div><div class="ttl">game1.apk</div><div class="sub">Nhập từ máy thật</div></div></div>
        <div class="note">Luôn mở game từ trong Virtual Master, không mở ở ngoài.</div></div>`,
      tap: [40, 18],
    },
  ],

  /* ------------------------------------------------------------ IPA */
  ipa: [
    {
      title: "Tải file IPA bằng Safari",
      text: "Mở <b>Safari</b>, vào trang web, bấm <b>Tải IPA</b> rồi chọn <b>Tải về</b>. File sẽ nằm trong app <b>Tệp</b>, mục Tải về.",
      screen: site("ios", `${gameRow}
        <span class="pbtn" style="background:#ff7a59">Tải JAR</span>
        <span class="pbtn" style="background:#3ddc84;color:#0d1020">Tải APK</span>
        <span class="pbtn hl" style="background:#5b8cff">Tải IPA · 30 MB</span>`),
      tap: [50, 59],
    },
    {
      title: "Có 3 cách cài file IPA",
      text: "Cách 1: <b>SideStore</b>, miễn phí, làm mới mỗi 7 ngày, chỉ cài được 2 bản game. Cách 2 và 3: <b>Zeus + chứng chỉ</b>, dùng lâu và cài đủ <b>5 bản</b>. Hướng dẫn chi tiết từng cách có ở mục <b>Công cụ cần có</b>.",
      screen: `${sb("ios")}<div class="appbar">Chọn cách cài</div><div class="body">
        <div class="row">${ico("SS", "#7a4cff")}<div><div class="ttl">SideStore</div><div class="sub">Miễn phí · 7 ngày · tối đa 3 app</div></div></div>
        <div class="row">${ico("Z", "#111")}<div><div class="ttl">Zeus (app ký)</div><div class="sub">Ký và cài IPA trên máy</div></div></div>
        <div class="row">${ico("🔑", "#c98a00")}<div><div class="ttl">Chứng chỉ trả phí</div><div class="sub">Theo UDID · dùng ~1 năm</div></div></div></div>`,
    },
    {
      title: "Bật Chế độ nhà phát triển",
      text: "iOS 16 trở lên: vào <b>Cài đặt › Quyền riêng tư & Bảo mật › Chế độ nhà phát triển</b>, bật lên, máy khởi động lại rồi xác nhận <b>Bật</b>.",
      screen: `${sb("ios")}<div class="appbar">‹ Quyền riêng tư & Bảo mật</div><div class="body">
        <div class="row hl"><div class="ttl">Chế độ nhà phát triển</div><div class="toggle"></div></div>
        <div class="note">Mục này chỉ hiện sau khi bạn đã cài SideStore hoặc app ký lần đầu.</div></div>`,
      tap: [84, 17],
    },
    {
      title: "Cách 1 – SideStore: cài lần đầu bằng máy tính",
      text: "Lần đầu cần máy tính: dùng công cụ cài SideStore trên trang chính thức <b>sidestore.io</b>, cắm cáp iPhone, đăng nhập Apple ID để cài SideStore và file pairing.",
      screen: `${sb("ios")}<div class="body" style="padding-top:30px;text-align:center">
        <div style="font-size:40px">💻 ⇄ 📱</div><div class="ttl" style="font-size:13px;margin-top:8px">Cài SideStore qua máy tính</div>
        <div class="sub">Chỉ cần làm 1 lần</div><div class="prog"><i></i></div>
        <div class="note" style="text-align:left">Nên dùng Apple ID phụ, không dùng tài khoản chính.</div></div>`,
    },
    {
      title: "SideStore: thêm file IPA",
      text: "Mở SideStore, vào tab <b>My Apps</b>, bấm dấu <b>cộng</b> ở góc trên, chọn file IPA trong Tệp. Chờ ký và cài xong.",
      screen: `${sb("ios")}<div class="appbar">My Apps <span class="hl" style="margin-left:auto;font-size:18px;color:#7a4cff">＋</span></div><div class="body">
        <div class="row">${ico("SS", "#7a4cff")}<div><div class="ttl">SideStore</div><div class="sub">Hết hạn sau 7 ngày</div></div></div>
        <div class="row">${ico("G", "#6a4bd8")}<div><div class="ttl">Tên Game Mẫu 1</div><div class="sub">Đang cài…</div><div class="prog"><i></i></div></div></div></div>`,
      tap: [86, 14],
    },
    {
      title: "Cách 2 & 3 – Zeus hoặc chứng chỉ",
      text: "Mở app ký <b>Zeus</b>, nhập file IPA, chọn chứng chỉ đã mua (file <b>.p12</b> và <b>.mobileprovision</b>, kèm mật khẩu), bấm <b>Ký</b> rồi <b>Cài đặt</b>.",
      screen: `${sb("ios")}<div class="appbar" style="background:#111;color:#fff">Zeus</div><div class="body">
        <div class="row">${ico("IPA", "#5b8cff")}<div><div class="ttl">game1.ipa</div><div class="sub">Đã nhập</div></div></div>
        <div class="row">${ico("🔑", "#c98a00")}<div><div class="ttl">Chứng chỉ</div><div class="sub">cert.p12 · .mobileprovision</div></div></div>
        <span class="pbtn hl" style="background:#111">Ký & Cài đặt</span></div>`,
      tap: [50, 47],
    },
    {
      title: "Tin cậy nhà phát triển",
      text: "Nếu mở game báo <b>nhà phát triển không được tin cậy</b>: vào <b>Cài đặt › Cài đặt chung › Quản lý VPN & thiết bị</b>, chọn tên chứng chỉ và bấm <b>Tin cậy</b>.",
      screen: `${sb("ios")}<div class="appbar">‹ Quản lý VPN & thiết bị</div><div class="body">
        <div class="row"><div><div class="ttl">ỨNG DỤNG NHÀ PHÁT TRIỂN</div><div class="sub">Apple Development: ten@…</div></div></div>
        <span class="pbtn hl" style="background:#3a6df0">Tin cậy “Apple Development”</span></div>`,
      tap: [50, 30],
    },
    {
      title: "Xong! Nhớ làm mới",
      text: "Mở game từ màn hình chính để chơi. Dùng SideStore thì nhớ bấm <b>Refresh</b> trước 7 ngày. Chứng chỉ trả phí có thể bị Apple thu hồi, khi đó phải ký lại.",
      screen: `${sb("ios")}<div class="home">
        <div class="app">${ico("⚙", "#8e8e93")}Cài đặt</div><div class="app">${ico("S", "#1e90ff")}Safari</div>
        <div class="app">${ico("SS", "#7a4cff")}SideStore</div><div class="app hl">${ico("G", "#6a4bd8")}Game</div></div>`,
      tap: [87, 14],
    },
  ],
};
