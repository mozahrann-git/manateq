/* مناطق · الحي
   سؤال واحد: المتر هنا بكام، وليه؟ وتحته اللي بيتباع في الحي دلوقتي.
   دي كمان الصفحة اللي جوجل هيجيب الناس عليها. */
(function (w, d) {
  "use strict";
  var M = w.MQ, D = M.D, f0 = M.f0, esc = M.esc, L = M.LINK;
  M.buildHeader("index.html");
  var $ = function (id) { return d.getElementById(id); };

  var dist = M.qs("d") || "الهضبة الوسطى";
  var region = M.regionOfDistrict(dist);
  if (!region) { dist = "الهضبة الوسطى"; region = M.regionOfDistrict(dist); }
  var info = (D.DISTRICT_INFO && D.DISTRICT_INFO[dist]) || {};
  var row = M.districtRow(region, dist) || [dist, D.REGIONS[region].ppm, null, 0, 0];
  var ppm = row[1];

  d.title = "سعر المتر في " + dist + " · مناطق";
  $("cReg").textContent = region;
  $("cReg").onclick = function () { M.districtSheet(region); };
  $("cDist").textContent = dist;
  $("dName").textContent = dist;
  M.countIn($("kPpm"), ppm, f0);
  $("dArt").innerHTML = M.art.district(dist) + '<span class="cap">الأبراج على قد سعر المتر · الشبابيك على قد الطلب · كل نقطة خضرا فرصة</span>';
  $("kStamp").textContent = "متوسط الحي · محسوب من العقود والأسعار المرصودة" +
    (row[4] ? " · تقديري، العيّنة لسه صغيرة" : "");

  /* رقمين بلغة الناس */
  var mini = [];
  var allY = [];
  Object.keys(D.REGIONS).forEach(function (r) { D.REGIONS[r].districts.forEach(function (x) { if (x[2]) allY.push(x[2]); }); });
  if (row[2]) {
    var top = row[2] >= Math.max.apply(null, allY);
    mini.push('<div><b>' + row[2].toFixed(1) + '%</b><span>الإيجار بيرجعلك كده من تمن الشقة كل سنة' +
      (top ? " — الأعلى في الأربع مناطق" : "") + '</span></div>');
  }
  var liq = D.LIQUIDITY[dist];
  if (liq && liq[0]) {
    mini.push('<div><b>' + liq[0] + ' <small>يوم</small></b><span>متوسط الوقت اللي الشقة بتتباع فيه هنا</span></div>');
  }
  if (mini.length < 2) {
    mini.push('<div><b>' + (D.GROWTH[dist] || 9).toFixed(1) + '%</b><span>المتر بيطلع كده في السنة — المسجّل في الحي نفسه</span></div>');
  }
  $("mini").innerHTML = mini.slice(0, 2).join("");
  $("brief").textContent = info.brief || "";

  /* ليه السعر كده */
  $("why").innerHTML = (info.why || []).map(function (x, i) {
    return '<div class="p3-why"><i>' + (i < 9 ? "0" : "") + (i + 1) + '</i>' +
      '<p><b>' + esc(x[0]) + '.</b> <span>' + x[1] + '</span></p></div>';
  }).join("");
  if (info.watch) {
    $("watch").innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4"/><path d="M12 17.5v.01"/></svg>' +
      '<p><span class="k">خد بالك:</span> ' + esc(info.watch) + '</p>';
  } else $("watch").hidden = true;
  if (info.best) $("best").innerHTML = '<small>مناسب لمين؟</small><p>' + esc(info.best) + '</p>';
  else $("best").hidden = true;

  /* اللي بيتباع هنا */
  var us = M.rankByValue(M.unitsInDistrict(dist));
  $("uNote").innerHTML = "كل وحدة وحكمها، مقارنة بالـ<bdi dir='ltr' class='n'>" + f0(ppm) + "</bdi>.";
  $("units").innerHTML = us.length ? us.map(function (u) {
    var vd = M.verdict(u), c = M.VDC[vd[0]];
    return '<a class="p3-row" href="' + L.unit(u.id) + '">' +
      '<span class="p3-m"><span class="t"><span class="p3-vd ' + c + '">' + vd[0] + '</span><span>' + M.bd(u.t) + '</span></span>' +
      '<span class="s">' + M.qty(u.a, "م²") + ' · ' + M.qty(f0(u.p), "ج") + ' · ' +
        (u.k === "resale" ? "ريسيل" : "من المطوّر") + ' · ' +
        (u.del === "فوري" ? "استلام فوري" : "تسليم " + esc(u.del)) + '</span></span>' +
      '<span class="v ' + c + '">' + M.pct0(M.vsDistrict(u)) + '</span></a>';
  }).join("") : '<p class="p3-empty">مفيش وحدات مرصودة في ' + esc(dist) + ' دلوقتي.</p>';

  $("notify").onclick = function () {
    if (!M.can("member")) { M.gateModal("member"); return; }
    try {
      var f = JSON.parse(w.localStorage.getItem("mq_follow") || "[]");
      if (f.indexOf(dist) < 0) f.push(dist);
      w.localStorage.setItem("mq_follow", JSON.stringify(f));
    } catch (e) {}
    M.toast("تمام — هنبعتلك على واتساب أول ما تنزل فرصة في " + dist);
    this.querySelector("span").textContent = "هنبلّغك لما تنزل فرصة هنا ✓";
  };

  /* المشاريع */
  var projs = M.projectsInDistrict(dist);
  if (projs.length) {
    $("projSec").hidden = false;
    $("projs").innerHTML = projs.map(function (x) {
      var p = x.p, rp = (p.base + (p.garage || 0) + p.base * p.maintPct / 100) / p.area;
      var v = (rp - ppm) / ppm * 100;
      var c = v <= M.CONFIG.rules.oppPct ? "o" : v >= M.CONFIG.rules.infPct ? "b" : "n";
      return '<a class="p3-pcard" href="' + L.project(p.id) + '">' +
        '<span class="p3-art">' + M.art.project(p, { h: 200 }) + '</span>' +
        '<span class="bd"><span class="t"><span>' + M.bd(p.nm) + '</span><span class="v ' + c + '" style="font-family:var(--mono);direction:ltr">' + M.pct0(v) + '</span></span>' +
        '<span class="s"><bdi>' + esc(p.dev) + '</bdi> · المتر الحقيقي ' + M.qty(f0(rp)) + '</span>' +
        '<span class="pr"><span>الإنجاز</span><i><b style="width:' + p.pct + '%"></b></i><bdi dir="ltr" class="n">' + p.pct + '%</bdi></span>' +
        '</span></a>';
    }).join("");
  }

  /* آخر حركة: أخبار مشاريع الحي */
  var ids = projs.map(function (x) { return x.p.id; });
  var evs = D.EVENTS.filter(function (e) {
    return e.h && ((e.proj && ids.indexOf(e.proj) > -1) || (e.r === region && String(e.buy || "").indexOf(dist) > -1));
  }).slice(0, 3);
  if (evs.length) {
    $("evSec").hidden = false;
    $("evs").innerHTML = evs.map(function (e) {
      return '<a class="p3-evt" href="pulse.html" style="display:block;text-decoration:none;color:inherit">' +
        '<span class="hd"><span class="p3-tag">' + esc(e.kT) + '</span>' + esc(e.d) + (e.t ? ' · <bdi dir="ltr" class="n">' + esc(e.t) + '</bdi>' : '') + '</span>' +
        '<h3>' + M.headline(e) + '</h3></a>';
    }).join("");
  }

  /* الخريطة */
  if (w.NightMap) w.NightMap("map", { region: region, focus: dist,
    onDistrict: function (x) { if (x !== dist) w.location.href = L.district(x); } });

  /* الجيران */
  $("sibs").innerHTML = M.siblingDistricts(region, dist).map(function (x) {
    return '<a class="p3-chip" href="' + L.district(x[0]) + '">' + esc(x[0]) + ' <bdi dir="ltr" class="n">' + f0(x[1]) + '</bdi></a>';
  }).join("");
  M.markSections(); M.reveal(); M.artGo();
})(window, document);
