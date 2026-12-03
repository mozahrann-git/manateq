/* مناطق · نبض السوق
   سؤال واحد: إيه اللي اتغيّر؟ وكل خبر ليه كارت جاهز يتبعت —
   البروكر بيبعته لعميله كحجة، والمستثمر بيبعته لصاحبه، وعلى كل
   كارت اسم مناطق. ده اللي بيخلّيها تنتشر. */
(function (w, d) {
  "use strict";
  var M = w.MQ, D = M.D, f0 = M.f0, esc = M.esc;
  M.buildHeader("pulse.html");
  var $ = function (id) { return d.getElementById(id); };
  var reg = "الكل";
  var PRO = M.can("pro");

  $("regs").innerHTML = ["الكل"].concat(Object.keys(D.REGIONS)).map(function (r) {
    return '<button class="p3-chip" type="button" data-g="' + esc(r) + '" aria-pressed="' + (r === reg) + '">' + esc(r) + '</button>';
  }).join("");
  $("regs").addEventListener("click", function (e) {
    var b = e.target.closest("[data-g]"); if (!b) return;
    reg = b.getAttribute("data-g");
    this.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    feed();
  });

  var LIST = D.EVENTS.filter(function (e) { return e.h; });
  function feed() {
    var list = LIST.filter(function (e) { return reg === "الكل" || e.r === reg; });
    if (!list.length) { $("feed").innerHTML = '<p class="p3-empty" style="margin-top:24px">مفيش جديد في ' + esc(reg) + ' دلوقتي.</p>'; return; }
    var html = "", day = null;
    list.forEach(function (e) {
      var i = LIST.indexOf(e);
      if (e.d !== day) { day = e.d; html += '<p class="p3-day">' + esc(day) + '</p>'; }
      html += '<article class="p3-evt">' +
        '<div class="hd"><span class="p3-tag">' + esc(e.kT) + '</span>' + esc(e.r) +
          (e.t ? ' · <bdi dir="ltr" class="n">' + esc(e.t) + '</bdi>' : '') + (e.exp ? ' · ' + esc(e.exp) : '') + '</div>' +
        '<h3>' + M.headline(e) + '</h3>' +
        '<p>' + (e.buy || "") + '</p>' +
        (PRO && e.brk ? '<p class="brk"><b>حجتك مع العميل:</b> ' + e.brk + '</p>' : '') +
        '<div class="p3-acts"><button class="p3-sm" type="button" data-share="' + i + '">' +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>' +
          'ابعت الخبر</button>' +
          (e.proj && M.projectById(e.proj) ? '<a class="p3-lnk" href="' + M.LINK.project(e.proj) + '">افتح المشروع</a>' : '') +
        '</div></article>';
    });
    $("feed").innerHTML = html;
  }
  feed();

  $("feed").addEventListener("click", function (e) {
    var b = e.target.closest("[data-share]");
    if (b) shareEvent(LIST[+b.getAttribute("data-share")], b);
  });

  /* ============================================================
     كارت الخبر: صورة 1080×1350 بهوية مناطق، جاهزة لواتساب
     ============================================================ */
  var LOGO = null;
  function logo() {
    return new Promise(function (ok) {
      if (LOGO) return ok(LOGO);
      var im = new Image();
      im.onload = function () { LOGO = im; ok(im); };
      im.onerror = function () { ok(null); };
      im.src = "assets/img/manateq-logo.png";
    });
  }
  function fonts() {
    if (!d.fonts || !d.fonts.load) return Promise.resolve();
    return Promise.all([
      d.fonts.load('700 66px "Readex Pro"'), d.fonts.load('400 36px "IBM Plex Sans Arabic"'),
      d.fonts.load('600 150px "IBM Plex Mono"')
    ]).catch(function () {});
  }
  /* الكانفاس مش بيعزل الأرقام لوحده جوّه سطر عربي: «3.4%» بتطلع «%3.4» */
  function iso(t) { return String(t).replace(/[+−-]?\d[\d.,]*%?/g, function (m) { return "\u2066" + m + "\u2069"; }); }
  function plain(html) { var t = d.createElement("div"); t.innerHTML = html || ""; return t.textContent.replace(/\s+/g, " ").trim(); }
  function wrap(ctx, text, maxW, maxLines) {
    var words = text.split(" "), lines = [], cur = "";
    words.forEach(function (wd) {
      var t = cur ? cur + " " + wd : wd;
      if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = t;
    });
    if (cur) lines.push(cur);
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] += "…"; }
    return lines;
  }
  function siteLink() {
    var p = w.location.pathname.replace(/[^/]*$/, "");
    return w.location.host + p.replace(/\/$/, "");
  }

  function draw(e) {
    var W = 1080, H = 1350, P = 80;
    var cv = d.createElement("canvas"); cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    ctx.fillStyle = "#07090C"; ctx.fillRect(0, 0, W, H);
    ctx.direction = "rtl"; ctx.textBaseline = "alphabetic";

    if (LOGO) ctx.drawImage(LOGO, W - P - 400, P - 10, 400, 400 * LOGO.height / LOGO.width);
    ctx.direction = "ltr"; ctx.textAlign = "left"; ctx.fillStyle = "#94A0AF"; ctx.font = '400 30px "IBM Plex Mono"';
    ctx.fillText(new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }), P, P + 60);
    ctx.direction = "rtl"; ctx.textAlign = "right";

    var y = 300;
    /* النوع والمكان */
    ctx.font = '600 30px "IBM Plex Sans Arabic"';
    var tag = e.kT || "خبر", tw = ctx.measureText(tag).width + 40;
    ctx.strokeStyle = "#2A3644"; ctx.lineWidth = 2;
    roundRect(ctx, W - P - tw, y - 40, tw, 56, 10); ctx.stroke();
    ctx.fillStyle = "#E9EDF2"; ctx.fillText(tag, W - P - 20, y);
    var pr = e.proj ? M.projectById(e.proj) : null;
    ctx.fillStyle = "#94A0AF"; ctx.font = '400 30px "IBM Plex Sans Arabic"';
    ctx.fillText(e.r + (pr ? " · " + pr.p.dist : ""), W - P - tw - 20, y);

    /* العنوان */
    y += 110;
    ctx.fillStyle = "#E9EDF2"; ctx.font = '700 66px "Readex Pro"';
    wrap(ctx, iso(e.h), W - P * 2, 3).forEach(function (ln) { ctx.fillText(ln, W - P, y); y += 88; });

    /* الرقم */
    if (e.fig) {
      y += 70;
      ctx.direction = "ltr"; ctx.textAlign = "right";
      ctx.fillStyle = "#FF7A1A"; ctx.font = '600 150px "IBM Plex Mono"';
      ctx.fillText(e.fig, W - P, y);
      ctx.direction = "rtl";
      y += 30;
    }

    /* الشرح */
    y += 60;
    ctx.fillStyle = "#94A0AF"; ctx.font = '400 36px "IBM Plex Sans Arabic"';
    wrap(ctx, iso(plain(e.buy)), W - P * 2, 3).forEach(function (ln) { ctx.fillText(ln, W - P, y); y += 58; });

    /* سجل السعر لو فيه */
    var h = pr && pr.p.hist && pr.p.hist.length > 1 ? pr.p.hist.slice(-4) : null;
    var by = H - 262;
    if (h && y < by - 190) {
      var vals = h.map(function (x) { return x[1]; }), mn = Math.min.apply(null, vals) * 0.96, mx = Math.max.apply(null, vals);
      var cw = (W - P * 2 - (h.length - 1) * 24) / h.length;
      h.forEach(function (x, i) {
        var bh = 26 + (x[1] - mn) / ((mx - mn) || 1) * 84, cx = W - P - i * (cw + 24) - cw;
        var now = i === h.length - 1;
        ctx.fillStyle = now ? "#FF7A1A" : "#2A3644";
        roundRect(ctx, cx, by - 40 - bh, cw, bh, 8); ctx.fill();
        ctx.textAlign = "center"; ctx.direction = "ltr";
        ctx.fillStyle = now ? "#FF7A1A" : "#94A0AF"; ctx.font = '500 28px "IBM Plex Mono"';
        ctx.fillText(f0(x[1]), cx + cw / 2, by - 56 - bh);
        ctx.fillStyle = "#94A0AF"; ctx.font = '400 24px "IBM Plex Mono"';
        ctx.fillText(x[0].split(" ").slice(0, 2).join(" "), cx + cw / 2, by - 8);
      });
      ctx.textAlign = "right"; ctx.direction = "rtl";
    }

    /* الذيل */
    ctx.fillStyle = "#1E2731"; ctx.fillRect(P, H - 230, W - P * 2, 2);
    ctx.fillStyle = "#E9EDF2"; ctx.font = '600 44px "Readex Pro"';
    ctx.fillText("أسعار المطوّرين أول بأول", W - P, H - 160);
    ctx.fillStyle = "#94A0AF"; ctx.font = '400 30px "IBM Plex Sans Arabic"';
    ctx.fillText("على مناطق", W - P, H - 112);
    ctx.direction = "ltr"; ctx.textAlign = "left"; ctx.font = '400 26px "IBM Plex Mono"';
    ctx.fillText(siteLink(), P, H - 112);
    ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.font = '400 22px "IBM Plex Sans Arabic"'; ctx.fillStyle = "#6B7684";
    ctx.fillText("مرصود من أسعار المطوّر المعلنة. الأسعار بتتغيّر وبتتراجع قبل التعاقد.", W - P, H - 64);
    return cv;
  }
  function roundRect(ctx, x, y, w2, h2, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w2 - r, y); ctx.quadraticCurveTo(x + w2, y, x + w2, y + r);
    ctx.lineTo(x + w2, y + h2 - r); ctx.quadraticCurveTo(x + w2, y + h2, x + w2 - r, y + h2);
    ctx.lineTo(x + r, y + h2); ctx.quadraticCurveTo(x, y + h2, x, y + h2 - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  function shareEvent(e, btn) {
    if (!e) return;
    btn.disabled = true;
    var text = e.h + " — " + w.location.href.split("#")[0].split("?")[0];
    Promise.all([logo(), fonts()]).then(function () {
      var cv = draw(e);
      cv.toBlob(function (blob) {
        btn.disabled = false;
        if (!blob) { M.toast("معرفناش نعمل الصورة — جرّب تاني"); return; }
        var file = null;
        try { file = new File([blob], "manateq-" + (e.proj || "news").toLowerCase() + ".png", { type: "image/png" }); } catch (x) {}
        if (file && w.navigator.canShare && w.navigator.canShare({ files: [file] })) {
          w.navigator.share({ files: [file], text: text }).catch(function () {});
        } else preview(blob, text, file ? file.name : "manateq.png");
      }, "image/png");
    });
  }

  /* لو الجهاز مش بيشارك صور مباشرة: نوريها، وننزّلها، أو نبعت النص على واتساب */
  function preview(blob, text, name) {
    var url = URL.createObjectURL(blob);
    var el = d.createElement("div");
    el.className = "gate p3s";
    el.innerHTML = '<div class="p3-sheet" role="dialog" aria-modal="true" aria-label="كارت الخبر">' +
      '<div class="p3-hdl" aria-hidden="true"></div>' +
      '<div class="top"><h2 style="font-size:20px">كارت الخبر</h2><button class="p3-x" type="button" aria-label="قفل">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button></div>' +
      '<img class="p3-shareimg" alt="كارت الخبر بهوية مناطق" src="' + url + '">' +
      '<a class="p3-btn go" href="' + url + '" download="' + esc(name) + '">نزّل الصورة</a>' +
      '<a class="p3-btn" href="https://wa.me/?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener">ابعت الخبر على واتساب</a>' +
      '<p class="p3-stamp" style="text-align:center">نزّل الصورة وابعتها مع الرسالة، أو حطها ستوري.</p></div>';
    d.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("in"); });
    function close() { el.classList.remove("in"); d.removeEventListener("keydown", kd); setTimeout(function () { el.remove(); URL.revokeObjectURL(url); }, 260); }
    function kd(ev) { if (ev.key === "Escape") close(); }
    el.querySelector(".p3-x").onclick = close;
    el.onclick = function (ev) { if (ev.target === el) close(); };
    d.addEventListener("keydown", kd);
  }
})(window, document);
