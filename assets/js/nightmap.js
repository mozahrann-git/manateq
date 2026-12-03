/* ============================================================
   مناطق · خريطة الليل
   ------------------------------------------------------------
   شوارع حقيقية بلون الليل، وفوقها مناطق:
     • كل حي متلوّن على قد سعر متره، وفوقه اسمه ورقمه وعدد فرصه
     • كل وحدة نقطة بلون حكمها، والفرصة بتنبض
     • المسار اللي الزائر اختاره (عائد، سكن، نمو، ميزانية) بينوّر
       الوحدات اللي بتناسبه ويطفّي الباقي
   لو مكتبة الخريطة متحمّلتش، بنرسم الأحياء بنفسنا — فالخريطة
   بتفضل بتقول نفس الكلام.
   ============================================================ */
(function (w, d) {
  "use strict";
  var VD = { "فرصة": "#3AD483", "محايد": "#F2B233", "متضخّم": "#FF5E55", "انتظر": "#94A0AF" };

  function NightMap(hostId, opts) {
    var M = w.MQ, D = M.D;
    var host = d.getElementById(hostId);
    if (!host) return null;
    opts = opts || {};
    var region = opts.region || Object.keys(D.REGIONS)[0];
    var focus = opts.focus || null;
    var lit = null;                       /* null = كله منوّر */
    var map = null, layers = [], live = !!(w.L && w.L.map), lastB = null, touched = false;

    function dists() {
      return D.REGIONS[region].districts.filter(function (x) { return D.DISTRICT_GEO[x[0]]; });
    }
    /* لون الحي: أرخص حي في المنطقة باهت، وأغلاها أوضح */
    function heat(ppm) {
      var ps = D.REGIONS[region].districts.map(function (x) { return x[1]; });
      var lo = Math.min.apply(null, ps), hi = Math.max.apply(null, ps);
      var t = hi > lo ? (ppm - lo) / (hi - lo) : 0.5;
      return { fill: 0.08 + t * 0.30, line: 0.45 + t * 0.45 };
    }
    function centroid(poly) {
      var a = 0, b = 0;
      poly.forEach(function (p) { a += p[0]; b += p[1]; });
      return [a / poly.length, b / poly.length];
    }
    /* اسم الحي بيدوّر لنفسه على مكان فاضي جوّه الحي، بعيد عن نقط الوحدات */
    function labelPt(poly) {
      var c = centroid(poly), pts = [];
      M.unitsOf(region).forEach(function (u) { if (D.POINTS[u.id]) pts.push(D.POINTS[u.id]); });
      if (!pts.length) return c;
      var k = 0.86;
      function dist(a, b) { var dy = a[0] - b[0], dx = (a[1] - b[1]) * k; return Math.sqrt(dx * dx + dy * dy); }
      var cand = [c];
      poly.forEach(function (v) { cand.push([c[0] + (v[0] - c[0]) * 0.5, c[1] + (v[1] - c[1]) * 0.5]); });
      for (var i = 0; i < poly.length; i++) {
        var v1 = poly[i], v2 = poly[(i + 1) % poly.length];
        cand.push([c[0] + ((v1[0] + v2[0]) / 2 - c[0]) * 0.45, c[1] + ((v1[1] + v2[1]) / 2 - c[1]) * 0.45]);
      }
      var best = c, bs = -1;
      cand.forEach(function (q) {
        var m = Infinity;
        pts.forEach(function (p) { m = Math.min(m, dist(q, p)); });
        var sc = m - 0.12 * dist(q, c);
        if (sc > bs) { bs = sc; best = q; }
      });
      return best;
    }
    function label(x) {
      var n = M.oppCount(region, x[0]);
      return '<span class="nm">' + M.esc(x[0]) + '</span><span class="ln2"><bdi dir="ltr" class="pp">' + M.f0(x[1]) + '</bdi>' +
        (n ? '<span class="op">' + n + '</span>' : '') + '</span>';
    }
    function popup(u) {
      var vd = M.verdict(u);
      return '<div class="nm-pop"><span class="p3-vd ' + M.VDC[vd[0]] + '">' + vd[0] + '</span>' +
        '<b>' + M.bd(u.t) + '</b>' +
        '<span>' + M.esc(u.d) + ' · <bdi dir="ltr">' + M.pct0(M.vsDistrict(u)) + '</bdi> عن متوسط الحي</span>' +
        '<a href="' + M.LINK.unit(u.id) + '">افتح الوحدة</a></div>';
    }

    /* ---------------- Leaflet ---------------- */
    var TILES = [
      { url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", attr: "&copy; OpenStreetMap", max: 19, cls: "mqnight", sub: "abc" },
      { url: "https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        attr: "&copy; Esri", max: 16, cls: "mqnight2" }
    ];
    /* الشوارع بتنوّر: نفس البلاطة مرتين — مرة غامقة للأرض، ومرة
       بتسيب الشوارع بس وبتلوّنها كهرماني، وبتتدمج فوق الأولى */
    function tiles(i) {
      var t = TILES[i]; if (!t) return;
      var errs = 0, ok = false, o = { attribution: t.attr, maxZoom: t.max, className: t.cls };
      if (t.sub) o.subdomains = t.sub;
      var tl = w.L.tileLayer(t.url, o), glow = null;
      if (i === 0) {
        var g = { maxZoom: t.max, className: "mqglow" };
        if (t.sub) g.subdomains = t.sub;
        glow = w.L.tileLayer(t.url, g);
      }
      tl.on("tileerror", function () {
        if (++errs >= 4 && !ok) { ok = true; map.removeLayer(tl); if (glow) map.removeLayer(glow); tiles(i + 1); }
      });
      tl.on("load", function () { ok = true; host.classList.add("tiles-ok"); });
      tl.addTo(map);
      if (glow) glow.addTo(map);
    }
    function buildLeaflet() {
      var g = D.REGION_GEO[region], touch = ("ontouchstart" in w) || (w.navigator.maxTouchPoints > 0);
      map = w.L.map(host, {
        center: g.center, zoom: g.zoom, zoomControl: false, scrollWheelZoom: false, zoomSnap: 0.25, zoomDelta: 0.5,
        dragging: !touch, tap: false, attributionControl: true
      });
      w.L.control.zoom({ position: "bottomleft", zoomInTitle: "قرّب", zoomOutTitle: "بعّد" }).addTo(map);
      /* الوحدات فوق أسماء الأحياء، عشان الاسم ميغطّيش نقطة */
      map.createPane("nmPins").style.zIndex = 650;
      tiles(0);
      draw(true);
      /* الحاوية ممكن مقاسها يتغيّر بعد البنا (خطوط، ظهور القسم) — نعيد
         الضبط على الأحياء طول ما الزائر لسه ملمسش الخريطة */
      ["pointerdown", "wheel", "touchstart"].forEach(function (ev) {
        host.addEventListener(ev, function () { touched = true; }, { passive: true });
      });
      function fix() {
        try { map.invalidateSize(false); if (lastB && !touched) map.fitBounds(lastB, { animate: false }); } catch (e) {}
      }
      if (w.ResizeObserver) new w.ResizeObserver(fix).observe(host);
      [80, 400, 1200].forEach(function (ms) { setTimeout(fix, ms); });
    }
    function draw(fit) {
      layers.forEach(function (l) { map.removeLayer(l); });
      layers = [];
      var bounds = [], focusPoly = null;
      dists().forEach(function (x) {
        var poly = D.DISTRICT_GEO[x[0]], h = heat(x[1]), on = focus === x[0];
        poly.forEach(function (p) { bounds.push(p); });
        var pg = w.L.polygon(poly, {
          color: "#FF7A1A", opacity: on ? 1 : h.line, weight: on ? 2.6 : 1.2,
          fillColor: "#FF7A1A", fillOpacity: on ? 0.32 : h.fill,
          dashArray: x[4] ? "4 5" : null, className: "nm-d" + (on ? " on" : "")
        }).addTo(map);
        pg.on("click", function () { if (opts.onDistrict) opts.onDistrict(x[0]); });
        layers.push(pg);
        if (on) focusPoly = pg;
        var c = labelPt(poly);
        var lb = w.L.marker(c, { icon: w.L.divIcon({ className: "nm-lblw", html: '<div class="nm-lbl' + (on ? " on" : "") + '">' + label(x) + '</div>', iconSize: [0, 0] }),
          interactive: true, keyboard: false }).addTo(map);
        lb.on("click", function () { if (opts.onDistrict) opts.onDistrict(x[0]); });
        layers.push(lb);
      });
      M.unitsOf(region).forEach(function (u) {
        var pt = D.POINTS[u.id]; if (!pt) return;
        var vd = M.verdict(u)[0], on = !lit || lit.indexOf(u.id) > -1;
        if (vd === "فرصة" && on) {
          layers.push(w.L.marker(pt, { icon: w.L.divIcon({ className: "nm-pulsew", html: '<i class="nm-pulse"></i>', iconSize: [0, 0] }),
            interactive: false, keyboard: false, pane: "nmPins" }).addTo(map));
        }
        var mk = w.L.circleMarker(pt, {
          radius: on ? 7 : 5, color: VD[vd], weight: on ? 3 : 2, opacity: on ? 1 : 0.35,
          fillColor: "#07090C", fillOpacity: on ? 1 : 0.6, className: "nm-u", pane: "nmPins"
        }).addTo(map);
        mk.bindPopup(popup(u), { className: "nm-popw", closeButton: false, offset: [0, -4] });
        layers.push(mk);
      });
      if (fit) try {
        lastB = focusPoly ? focusPoly.getBounds().pad(0.9) : bounds.length ? w.L.latLngBounds(bounds).pad(0.08) : null;
        touched = false;
        if (lastB) map.fitBounds(lastB, { animate: false });
      } catch (e) {}
    }

    /* ---------------- البديل: رسم بنفسنا ---------------- */
    function buildSvg() {
      host.classList.add("svgmode");
      var all = [];
      dists().forEach(function (x) { D.DISTRICT_GEO[x[0]].forEach(function (p) { all.push(p); }); });
      if (!all.length) { host.innerHTML = '<p class="p3-empty">مفيش حدود مرسومة للمنطقة دي.</p>'; return; }
      var la = all.map(function (p) { return p[0]; }), ln = all.map(function (p) { return p[1]; });
      var a0 = Math.min.apply(null, la), a1 = Math.max.apply(null, la), o0 = Math.min.apply(null, ln), o1 = Math.max.apply(null, ln);
      var pa = (a1 - a0) * 0.14 || 0.01, po = (o1 - o0) * 0.14 || 0.01;
      a0 -= pa; a1 += pa; o0 -= po; o1 += po;
      var W = 1000, H = 640;
      function X(v) { return (v - o0) / (o1 - o0) * W; }
      function Y(v) { return H - (v - a0) / (a1 - a0) * H; }
      var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="خريطة ' + M.esc(region) + '">' +
        '<defs><pattern id="nmgrid" width="38" height="38" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">' +
        '<path d="M0 0H38M0 0V38" class="nm-st"/></pattern></defs><rect width="' + W + '" height="' + H + '" fill="url(#nmgrid)"/>';
      dists().forEach(function (x) {
        var h = heat(x[1]), on = focus === x[0], poly = D.DISTRICT_GEO[x[0]];
        var pts = poly.map(function (p) { return X(p[1]).toFixed(1) + "," + Y(p[0]).toFixed(1); }).join(" ");
        var c = labelPt(poly);
        s += '<polygon class="nm-sd' + (on ? " on" : "") + '" data-d="' + M.esc(x[0]) + '" points="' + pts + '" style="fill-opacity:' +
          (on ? 0.32 : h.fill).toFixed(2) + ';stroke-opacity:' + (on ? 1 : h.line).toFixed(2) + '"' + (x[4] ? ' stroke-dasharray="5 5"' : '') + '/>' +
          '<text class="nm-st1" x="' + X(c[1]).toFixed(0) + '" y="' + Y(c[0]).toFixed(0) + '">' + M.esc(x[0]) + '</text>' +
          '<text class="nm-st2" x="' + X(c[1]).toFixed(0) + '" y="' + (Y(c[0]) + 20).toFixed(0) + '">' + M.f0(x[1]) + '</text>';
      });
      M.unitsOf(region).forEach(function (u) {
        var pt = D.POINTS[u.id]; if (!pt) return;
        var vd = M.verdict(u)[0], on = !lit || lit.indexOf(u.id) > -1;
        if (vd === "فرصة" && on) s += '<circle class="nm-sp" cx="' + X(pt[1]).toFixed(1) + '" cy="' + Y(pt[0]).toFixed(1) + '" r="9"/>';
        s += '<a href="' + M.LINK.unit(u.id) + '"><circle class="nm-su" cx="' + X(pt[1]).toFixed(1) + '" cy="' + Y(pt[0]).toFixed(1) +
          '" r="' + (on ? 8 : 6) + '" style="stroke:' + VD[vd] + ';opacity:' + (on ? 1 : 0.35) + '"><title>' + M.esc(u.t) + ' · ' + vd + '</title></circle></a>';
      });
      host.innerHTML = s + '</svg>';
      host.querySelectorAll("[data-d]").forEach(function (el) {
        el.addEventListener("click", function () { if (opts.onDistrict) opts.onDistrict(el.getAttribute("data-d")); });
      });
    }

    if (live) { try { buildLeaflet(); } catch (e) { live = false; try { if (map) map.remove(); } catch (e2) {} host.innerHTML = ""; } }
    if (!live) buildSvg();

    return {
      setRegion: function (r) { region = r; lit = null; if (live) draw(true); else buildSvg(); },
      light: function (ids) { lit = ids; if (live) draw(); else buildSvg(); },
      isLive: function () { return live; }
    };
  }
  w.NightMap = NightMap;
})(window, document);
