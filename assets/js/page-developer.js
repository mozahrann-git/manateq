/* مناطق · ملف المطوّر
   أوراقه، وبيتعامل إزاي مع أسعاره، ومشاريعه برسمتها وإنجازها،
   ووحداته بحكم مناطق. كله من السجل — مفيش رأي من غير دليل. */
(function (w, d) {
  "use strict";
  var M = w.MQ, D = M.D, R = M.CONFIG.rules, f0 = M.f0, esc = M.esc, L = M.LINK;
  M.buildHeader("projects.html");
  var $ = function (id) { return d.getElementById(id); };

  var name = M.qs("dev") || "Xland Developments";
  var hit = M.developerByName(name);
  if (!hit) { name = "Xland Developments"; hit = M.developerByName(name); }
  var dev = hit.dev, region = hit.region;
  var projs = M.projectsOfDeveloper(name), units = M.unitsOfDeveloper(name), beh = M.priceBehaviour(name);
  var evOk = dev.ev.filter(function (x) { return x[1]; }).length;

  d.title = name + " · مناطق";
  $("cReg").textContent = region;
  $("cReg").onclick = function () { M.districtSheet(region); };
  $("cDev").innerHTML = M.bd(name);
  $("vName").innerHTML = M.bd(name);
  var gc = dev.grade === "أ" ? "a" : dev.grade === "ب" ? "b" : "c";
  $("vGrade").className = "p3-grade " + gc;
  $("vGrade").textContent = "فئة " + dev.grade;
  $("vNote").textContent = dev.note;

  var avgPct = projs.length ? projs.reduce(function (a, x) { return a + x.p.pct; }, 0) / projs.length : 0;
  $("mini").innerHTML =
    '<div><b id="mEv">' + evOk + '<small> من ' + dev.ev.length + '</small></b><span>بنود الورق المتأكد منها</span></div>' +
    '<div><b id="mPct">' + Math.round(avgPct) + '%</b><span>متوسط الإنجاز اللي شفناه في مشاريعه</span></div>';
  M.countIn($("mPct"), avgPct, function (v) { return Math.round(v) + "%"; });

  /* بيتعامل إزاي مع أسعاره */
  var read;
  if (beh.downs >= 2) {
    read = "<b>بينزّل.</b> خفّض السعر <bdi dir='ltr' class='n'>" + beh.downs + "</bdi> مرات في الفترة اللي رصدناها. " +
      "ده بيفتح باب تفاوض حقيقي، وفي نفس الوقت بيقول إن البيع بطيء — اللي بيشتري النهارده ممكن يلاقي أرخص بعد شهر.";
  } else if (beh.ups >= 2) {
    read = "<b>بيرفع بانتظام.</b> رفع <bdi dir='ltr' class='n'>" + beh.ups + "</bdi> مرات، والصافي <bdi dir='ltr' class='n dn'>" +
      M.pct0(beh.avgSpan) + "</bdi>. اللي بيحجز بدري بيكسب الفرق، واللي بيستنى بيدفعه.";
  } else if (beh.moves <= 1) {
    read = "<b>ثابت.</b> تحديث واحد بس في الفترة اللي رصدناها — المطوّر ده بيبيع بالقيمة مش بالضغط.";
  } else {
    read = "<b>مستقر.</b> <bdi dir='ltr' class='n'>" + beh.moves + "</bdi> تحديثات بصافي <bdi dir='ltr' class='n'>" +
      M.pct0(beh.avgSpan) + "</bdi> — مفيش قفزات ولا ضغط بيع واضح.";
  }
  $("behRead").innerHTML = '<p>' + read + '</p>';
  $("beh").innerHTML = '<div class="p3-mini" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:0">' +
    '<div><b class="' + (beh.ups > 2 ? "dn" : "") + '">' + beh.ups + '</b><span>مرات رفع</span></div>' +
    '<div><b class="' + (beh.downs ? "up" : "") + '">' + beh.downs + '</b><span>مرات تخفيض</span></div>' +
    '<div><b>' + beh.moves + '</b><span>كل التحديثات</span></div></div>';

  /* خط سعر كل مشروع */
  $("curves").innerHTML = projs.map(function (x) {
    var h = x.p.hist, vals = h.map(function (q) { return q[1]; });
    if (vals.length < 2) return "";
    var chg = (vals[vals.length - 1] - vals[0]) / vals[0] * 100;
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals), W = 300, H = 44;
    var pts = vals.map(function (v, i) {
      return (6 + i * (W - 12) / (vals.length - 1)).toFixed(1) + "," + (H - 6 - (v - mn) / ((mx - mn) || 1) * (H - 12)).toFixed(1);
    });
    var col = chg > 0.5 ? "var(--down)" : chg < -0.5 ? "var(--up)" : "var(--warn)";
    return '<a class="p3-curve" href="' + L.project(x.p.id) + '">' +
      '<span class="t"><span>' + M.bd(x.p.nm) + '</span><bdi dir="ltr" class="n" style="color:' + col + '">' + M.pct0(chg) + '</bdi></span>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">' +
        '<polyline class="ln" points="' + pts.join(" ") + '" fill="none" stroke="' + col + '" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>' +
        '<circle cx="' + pts[pts.length - 1].split(",")[0] + '" cy="' + pts[pts.length - 1].split(",")[1] + '" r="3.5" fill="' + col + '"/></svg>' +
      '<span class="s">' + M.bd(h[0][0]) + ' ← ' + M.bd(h[h.length - 1][0]) + ' · <bdi dir="ltr">' + h.length + '</bdi> تحديثات</span></a>';
  }).join("") || '<p class="p3-empty">مفيش سجل أسعار كفاية لحد دلوقتي.</p>';

  /* مشاريعه */
  $("projs").innerHTML = projs.length ? projs.map(function (x) {
    var p = x.p, ppm = (p.base + (p.garage || 0) + p.base * p.maintPct / 100) / p.area;
    var b = M.districtPpm(x.region, p.dist), v = (ppm - b) / b * 100;
    var okDocs = p.docs.filter(function (q) { return q[1]; }).length >= 4;
    var vd = !okDocs ? "انتظر" : v <= R.oppPct ? "فرصة" : v >= R.infPct ? "متضخّم" : "محايد", c = M.VDC[vd];
    return '<a class="p3-pcard" href="' + L.project(p.id) + '">' +
      '<span class="p3-art">' + M.art.project(p, { h: 200 }) + '</span>' +
      '<span class="bd"><span class="t"><span>' + M.bd(p.nm) + '</span><span class="v ' + c + '" style="font-family:var(--mono);direction:ltr">' + M.pct0(v) + '</span></span>' +
      '<span class="s">' + esc(p.dist) + ' · ' + esc(p.stT) + ' · المتر ' + M.qty(f0(ppm)) + '</span>' +
      '<span class="pr"><span>الإنجاز</span><i><b style="width:' + p.pct + '%"></b></i><bdi dir="ltr" class="n">' + p.pct + '%</bdi></span>' +
      '</span></a>';
  }).join("") : '<p class="p3-empty">مفيش مشاريع مرصودة للمطوّر ده دلوقتي.</p>';

  /* وحداته */
  $("uNote").textContent = units.length
    ? "كل وحدة متقاسة على متوسط حيّها هي، مش على متوسط المنطقة كلها."
    : "مفيش وحدات معروضة للمطوّر ده دلوقتي.";
  $("units").innerHTML = units.slice().sort(function (a, b) { return M.vsDistrict(a) - M.vsDistrict(b); }).map(function (x) {
    var vd = M.verdict(x), c = M.VDC[vd[0]];
    return '<a class="p3-row" href="' + L.unit(x.id) + '">' +
      '<span class="p3-m"><span class="t"><span class="p3-vd ' + c + '">' + vd[0] + '</span><span>' + M.bd(x.t) + '</span></span>' +
      '<span class="s">' + esc(x.d) + ' · ' + M.qty(x.a, "م²") + ' · ' + M.qty(f0(x.p), "ج") + ' · ' +
        (x.del === "فوري" ? "استلام فوري" : "تسليم " + esc(x.del)) + '</span></span>' +
      '<span class="v ' + c + '">' + M.pct0(M.vsDistrict(x)) + '</span></a>';
  }).join("");

  /* الورق */
  $("ev").innerHTML = dev.ev.map(function (x) {
    return '<li class="' + (x[1] ? "y" : "x") + '"><b>' + (x[1] ? "✓" : "!") + '</b><span>' + M.bd(x[0]) +
      '<small>' + M.bd(x[2]) + '</small></span></li>';
  }).join("");

  M.markSections(); M.reveal(); M.artGo();
})(window, document);
