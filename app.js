(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const LABEL = { jar: "Tải JAR", apk: "Tải APK", ipa: "Tải IPA" };

  /* ---------- thông tin trang ---------- */
  document.title = SITE.name + (SITE.tagline ? " — " + SITE.tagline : "");
  if (SITE.tagline && $("#heroTag")) $("#heroTag").textContent = "✔ " + SITE.tagline;
  $("#siteName").textContent = SITE.name;
  $("#heroTitle").textContent = SITE.name;
  $("#heroSlogan").textContent = SITE.slogan;
  if (SITE.contact) $("#contact").innerHTML = `Liên hệ / báo lỗi: <a href="${esc(SITE.contact)}" target="_blank" rel="noopener">${esc(SITE.contact)}</a>`;

  /* ---------- danh sách game ---------- */
  function renderGames(q = "", series = "", target = "") {
    q = q.trim().toLowerCase();
    const list = GAMES.filter((g) => (!q || g.name.toLowerCase().includes(q)) && (!series || String(g.series) === series));
    $(target).innerHTML = list.length
      ? list.map((g) => {
          const thumb = g.image
            ? `<img class="thumb" src="${esc(g.image)}" alt="">`
            : `<div class="thumb">${esc(g.name.charAt(0).toUpperCase())}</div>`;
          const has = (t) => Array.isArray(g[t]) ? g[t].length : g[t];
          const btns = ["jar", "apk", "ipa"].filter(has).map((t) => {
            const small = g.size && g.size[t] ? `<small>${esc(g.size[t])}</small>` : "";
            if (!Array.isArray(g[t])) return `<a class="btn ${t}" href="${esc(g[t])}" rel="nofollow">${LABEL[t]}${small}</a>`;
            return `<div class="multi"><div class="multi-h">${LABEL[t]} ${small}</div><div class="multi-row">${
              g[t].map((v) => `<a class="btn ${t}" href="${esc(v.url)}" rel="nofollow">${esc(v.label)}</a>`).join("")}</div></div>`;
          }).join("");
          return `<article class="game"><div class="game-top">${thumb}<div><h3>${esc(g.name)}</h3>
            <div class="ver">${g.version ? "Phiên bản " + esc(g.version) : ""}</div></div></div>
            <p>${esc(g.desc || "")}</p><div class="dl">${btns}</div>
            <div class="howto">Chưa biết cài? <a href="#guides" data-go="${g.ipa && !g.apk ? "ipa" : g.apk ? "apk" : "jar"}">Xem video hướng dẫn</a></div></article>`;
        }).join("")
      : `<p class="empty">Không tìm thấy game.</p>`;
  }
  const runAll = (q) => { renderGames(q, "1", "#gameList1"); renderGames(q, "2", "#gameList2"); };
  $("#search").addEventListener("input", (e) => runAll(e.target.value));
  runAll("");

  /* ---------- công cụ hỗ trợ ---------- */
  if (typeof TOOLS !== "undefined" && TOOLS.length) {
    $("#toolList").innerHTML = TOOLS.map((t) => `<article class="game"><div class="game-top">
      <div class="thumb">${esc(t.name.charAt(0))}</div><div><h3>${esc(t.name)}</h3><div class="ver">${esc(t.os)}</div></div></div>
      <p>${esc(t.desc)}</p>${t.links ? `<div class="dl">${t.links.map(l => `<a class="btn ${l.os === "iPhone" ? "ipa" : "apk"}" href="${esc(l.url)}" target="_blank" rel="noopener nofollow">${esc(l.label)}</a>`).join("")}</div>` : ""}${t.url ? `<div class="dl"><a class="btn ${t.os === "iPhone" ? "ipa" : "apk"}" href="${esc(t.url)}" target="_blank" rel="noopener nofollow">${esc(t.button || "Mở")}</a>${t.home ? `<a class="btn" style="background:#2a3260;color:#fff" href="${esc(t.home)}" target="_blank" rel="noopener">Trang chủ ↗</a>` : ""}</div>` : ""}</article>`).join("");
  } else $("#tools").hidden = true;

  /* ---------- trình phát video hướng dẫn ---------- */
  let tab = "jar", idx = 0, playing = false, timer = null, t0 = 0, dur = 0, raf = null;
  let viVoice = null;
  const synth = window.speechSynthesis;

  function pickVoice() {
    if (!synth) return;
    viVoice = synth.getVoices().find((v) => /^vi/i.test(v.lang)) || null;
    const box = $("#voice");
    box.disabled = !viVoice;
    box.parentElement.title = viVoice ? "" : "Máy/trình duyệt này chưa có giọng đọc tiếng Việt";
    if (!viVoice) box.checked = false;
  }
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; } else { $("#voice").disabled = true; $("#voice").checked = false; }

  const plain = (html) => { const d = document.createElement("div"); d.innerHTML = html; return d.textContent; };
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const stepDur = (st) => Math.max(5500, plain(st.text).length * 75);
  const total = () => GUIDES[tab].reduce((a, s) => a + stepDur(s), 0) / 1000;
  const elapsedBefore = (i) => GUIDES[tab].slice(0, i).reduce((a, s) => a + stepDur(s), 0) / 1000;

  function show(i) {
    const steps = GUIDES[tab];
    idx = Math.max(0, Math.min(i, steps.length - 1));
    const st = steps[idx];
    const scr = $("#screen");
    scr.classList.remove("anim"); void scr.offsetWidth; scr.classList.add("anim");
    scr.innerHTML = st.screen + (st.tap ? `<div class="tap" style="left:calc(${st.tap[0]}% - 17px);top:calc(${st.tap[1]}% - 17px)"></div>` : "");
    $("#stepNo").textContent = `Bước ${idx + 1} / ${steps.length}`;
    $("#capTitle").textContent = st.title;
    $("#capText").innerHTML = st.text;
    document.querySelectorAll("#steps li").forEach((li, k) => li.classList.toggle("on", k === idx));
    dur = stepDur(st); t0 = performance.now();
    clearTimeout(timer);
    if (synth) synth.cancel();
    if (playing) run();
    else paint(0);
  }

  function run() {
    const st = GUIDES[tab][idx];
    let spoke = false, timeUp = false;
    const advance = () => { if (spoke && timeUp) next(true); };
    if ($("#voice").checked && viVoice) {
      const u = new SpeechSynthesisUtterance(st.title + ". " + plain(st.text));
      u.voice = viVoice; u.lang = viVoice.lang; u.rate = 1;
      u.onend = u.onerror = () => { spoke = true; setTimeout(advance, 600); };
      synth.speak(u);
    } else spoke = true;
    timer = setTimeout(() => { timeUp = true; advance(); }, dur);
    tick();
  }

  function paint(frac) {
    const sec = elapsedBefore(idx) + frac * dur / 1000;
    $("#barFill").style.width = (sec / total()) * 100 + "%";
    $("#time").textContent = `${fmt(sec)} / ${fmt(total())}`;
  }
  function tick() {
    cancelAnimationFrame(raf);
    const loop = () => { if (!playing) return; paint(Math.min(1, (performance.now() - t0) / dur)); raf = requestAnimationFrame(loop); };
    loop();
  }

  function next(auto) {
    if (idx >= GUIDES[tab].length - 1) { if (auto) { setPlaying(false); paint(1); } return; }
    show(idx + 1);
  }
  function setPlaying(p) {
    playing = p;
    $("#play").textContent = p ? "⏸" : "▶";
    if (p) show(idx); else { clearTimeout(timer); cancelAnimationFrame(raf); if (synth) synth.cancel(); }
  }

  const TAB_NAME = { jar: "File JAR (iPhone & Android)", apk: "File APK (Android)", ipa: "File IPA (iPhone)" };
  const DETAIL = { jar: ["huong-dan-jar.html", "Xem trang hướng dẫn JAR chi tiết"], ipa: ["huong-dan-ios.html", "Xem trang hướng dẫn IPA chi tiết (iLoader X, Zeus, chứng chỉ)"] };
  function renderText(name, isVideo) {
    let part = "";
    const items = GUIDES[name].map((s, k) => {
      const m = s.title.match(/^(iPhone|Android)\s*[–-]\s*(.*)$/);
      let head = "";
      if (m && m[1] !== part) { part = m[1]; head = `<li class="tg-part">${part === "iPhone" ? "🍎 Trên iPhone / iPad" : "🤖 Trên Android"}</li>`; }
      const title = m ? m[2].replace(/^Bước \d+:\s*/, "") : s.title;
      return `${head}<li class="tg-step" data-i="${k}"><b>${esc(title)}</b><p>${s.text}</p></li>`;
    }).join("");
    const d = DETAIL[name];
    $("#textGuide").innerHTML = `<h3>📖 Hướng dẫn bằng văn bản: ${TAB_NAME[name]}</h3>
      <ol class="tg">${items}</ol>${d ? `<p class="tg-more"><a href="${d[0]}">${d[1]} →</a></p>` : ""}`;
    $("#textGuide").dataset.video = isVideo ? "1" : "";
  }
  $("#textGuide") && $("#textGuide").addEventListener("click", (e) => {
    const li = e.target.closest(".tg-step");
    if (li && !$("#textGuide").dataset.video) { show(+li.dataset.i); $("#player").scrollIntoView({ behavior: "smooth" }); }
  });

  function openTab(name, autoplay) {
    tab = name;
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
    $("#steps").innerHTML = GUIDES[name].map((s, k) => `<li data-i="${k}">${esc(s.title)}</li>`).join("");
    const mp4 = typeof VIDEO_FILES !== "undefined" ? VIDEO_FILES[name] : "";
    const yt = YOUTUBE[name] || mp4;
    $(".stage").hidden = !!yt; $(".bar").hidden = !!yt; $(".ctrl").hidden = !!yt; $("#steps").hidden = true;
    renderText(name, !!yt);
    $("#yt").hidden = !yt;
    $("#yt").innerHTML = YOUTUBE[name]
      ? `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(YOUTUBE[name])}" allowfullscreen title="Video hướng dẫn"></iframe>`
      : Array.isArray(mp4) ? `<div class="vsel">${mp4.map((v, k) => `<button type="button" class="tab${k ? "" : " on"}" data-v="${k}">${esc(v.label)}</button>`).join("")}</div>
          <video src="${esc(mp4[0].url)}" poster="${esc(mp4[0].poster || "")}" controls playsinline preload="metadata" title="Video hướng dẫn"></video>`
      : mp4 ? `<video src="${esc(mp4)}" controls playsinline preload="metadata" title="Video hướng dẫn"></video>` : "";
    $("#yt").classList.toggle("multi-v", Array.isArray(mp4) && !YOUTUBE[name]);
    if (Array.isArray(mp4)) $("#yt").querySelectorAll(".vsel button").forEach((b) => (b.onclick = () => {
      const v = mp4[+b.dataset.v], el = $("#yt video");
      $("#yt").querySelectorAll(".vsel button").forEach((x) => x.classList.toggle("on", x === b));
      el.poster = v.poster || ""; el.src = v.url; el.play().catch(() => {});
    }));
    setPlaying(false);
    idx = 0; show(0);
    if (autoplay && !yt) setPlaying(true);
  }

  $("#play").onclick = () => setPlaying(!playing);
  $("#prev").onclick = () => show(idx - 1);
  $("#next").onclick = () => show(idx + 1);
  $("#voice").onchange = () => { if (playing) show(idx); };
  $("#steps").onclick = (e) => { const li = e.target.closest("li"); if (li) show(+li.dataset.i); };
  document.querySelectorAll(".tab").forEach((b) => (b.onclick = () => openTab(b.dataset.tab)));
  document.addEventListener("click", (e) => {
    const go = e.target.closest("[data-go]");
    if (!go) return;
    e.preventDefault();
    openTab(go.dataset.go, true);
    $("#guides").scrollIntoView({ behavior: "smooth" });
  });

  const hash = location.hash.replace("#", "");
  openTab(GUIDES[hash] ? hash : "jar");
})();
