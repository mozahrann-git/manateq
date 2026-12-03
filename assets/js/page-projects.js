/* مناطق · المشاريع
   من غير مشروع: كل مشاريع المنطقة، كل واحد برسمته وإنجازه ومتره.
   بمشروع (?p=): المتر الحقيقي، وحركة السعر، وخطط السداد بتكلفتها
   الفعلية، والوحدات بحكمها، وآخر عرض معلن، والورق. */
(function (w, d) {
  "use strict";
  var M = w.MQ, D = M.D, R = M.CONFIG.rules, f0 = M.f0, esc = M.esc, L = M.LINK;
  M.buildHeader("projects.html");
  var $ = function (id) { return d.getElementById(id); };
  var AR = { Jan: "يناير", Feb: "فبراير", Mar: "مارس", Apr: "أبريل", May: "مايو", Jun: "يونيو",
             Jul: "يوليو", Aug: "أغسطس", Sep: "سبتمبر", Oct: "أكتوبر", Nov: "نوفمبر", Dec: "ديسمبر" };
  var WARN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4"/><path d="M12 17.5v.01"/></svg>';

  /* حسابات المشروع — نفس المعادلة اللي في كل الموقع */
  function trueCost(p, price) { return price + (p.garage || 0) + price * (p.maintPct / 100); }
  function realPpm(p, price, area) { return trueCost(p, price) / area; }
  function vsOf(region, p, ppm) { var b = M.districtPpm(region, p.dist); return (ppm - b) / b * 100; }
  function docsOk(p) { return p.docs.filter(function (x) { return x[1]; }).length >= 4; }
  function vdOf(p, v) {
    if (!docsOk(p)) return "انتظر";
    return v <= R.oppPct ? "فرصة" : v >= R.infPct ? "متضخّم" : "محايد";
  }
  function times(n, what) {
    return !n ? "مفيش " + what : n === 1 ? what + " مرة واحدة" : n === 2 ? what + " مرتين"
      : what + " <bdi dir='ltr' class='n'>" + n + "</bdi> مرات";
  }
  function mon(s) { return AR[(String(s).split(" ")[1] || "")] || s; }

  var hit = M.qs("p") ? M.projectById(M.qs("p")) : null;
  if (hit) project(hit.region, hit.p); else list();
  M.markSections(); M.reveal(); M.artGo();

  /* ---------------- كل مشاريع المنطقة ---------------- */
  function list() {
    var reg = M.qs("r");
    if (!D.PROJECTS[reg]) reg = Object.keys(D.PROJECTS)[0];
    $("pList").hidden = false;
    function draw() {
      $("lTitle").textContent = "المشاريع في " + reg;
      d.title = "المشاريع في " + reg + " · مناطق";
      $("lRegs").innerHTML = Object.keys(D.PROJECTS).map(function (k) {
        return '<button class="p3-chip" type="button" data-r="' + esc(k) + '" aria-pressed="' + (k === reg) + '">' + esc(k) +
          ' <bdi dir="ltr" class="n">' + D.PROJECTS[k].length + '</bdi></button>';
      }).join("");
      $("lGrid").innerHTML = D.PROJECTS[reg].map(function (p) { return card(reg, p); }).join("") ||
        '<p class="p3-empty">مفيش مشاريع مرصودة في ' + esc(reg) + ' دلوقتي.</p>';
      M.artGo($("lGrid"));
      try { w.history.replaceState(null, "", "projects.html?r=" + encodeURIComponent(reg)); } catch (e) {}
    }
    $("lRegs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-r]"); if (!b) return; reg = b.getAttribute("data-r"); draw();
    });
    draw();
  }
  function card(region, p) {
    var ppm = realPpm(p, p.base, p.area), v = vsOf(region, p, ppm), vd = vdOf(p, v), c = M.VDC[vd];
    return '<a class="p3-pcard" href="' + L.project(p.id) + '">' +
      '<span class="p3-art">' + M.art.project(p, { h: 200 }) + '</span>' +
      '<span class="bd"><span class="t"><span>' + M.bd(p.nm) + '</span><span class="v ' + c + '" style="font-family:var(--mono);direction:ltr">' + M.pct0(v) + '</span></span>' +
      '<span class="s"><bdi>' + esc(p.dev) + '</bdi> · ' + esc(p.dist) + ' · المتر ' + M.qty(f0(ppm)) + '</span>' +
      '<span class="pr"><span>الإنجاز</span><i><b style="width:' + p.pct + '%"></b></i><bdi dir="ltr" class="n">' + p.pct + '%</bdi></span>' +
      '</span></a>';
  }

  /* ---------------- المشروع ---------------- */
  function project(region, p) {
    $("pView").hidden = false;
    var base = M.districtPpm(region, p.dist), ppm = realPpm(p, p.base, p.area), v = (ppm - base) / base * 100;
    var vd = vdOf(p, v), h = p.hist || [];
    d.title = p.nm + " · مناطق";
    $("cReg").textContent = region;
    $("cReg").onclick = function () { M.districtSheet(region); };
    $("cDist").textContent = p.dist;
    $("cDist").href = L.district(p.dist);
    $("pArt").innerHTML = M.art.project(p) + '<span class="cap">الأدوار المنوّرة = الإنجاز المرصود <bdi dir="ltr">' + p.pct + '%</bdi> · ' + esc(p.visit) + '</span>';
    $("pName").innerHTML = M.bd(p.nm);
    $("pSub").innerHTML = '<a class="p3-lnk" href="' + L.developer(p.dev) + '"><bdi>' + esc(p.dev) + '</bdi></a> · ' + esc(p.stT) + ' · التسليم ' + esc(p.del);
    $("pReview").textContent = p.review || "";

    M.countIn($("kPpm"), ppm, f0);
    $("kVd").className = "p3-vd " + M.VDC[vd];
    $("kVd").textContent = vd;
    var gap = Math.round(Math.abs(v));
    $("kSay").innerHTML = (gap < 1 ? "زي متوسط " + esc(p.dist) + " تقريباً"
      : (v < 0 ? "أقل" : "أعلى") + " من متوسط " + esc(p.dist) + " (<bdi dir='ltr' class='n'>" + f0(base) + "</bdi>) بـ<bdi dir='ltr' class='n'>" + gap + "%</bdi>") +
      " — محسوب على " + M.qty(f0(trueCost(p, p.base)), "ج") + " لـ" + M.qty(p.area, "م²") + " بعد الصيانة والجراج." +
      (vd === "انتظر" ? " بس الورق لسه ناقص، فمناطق مستنية قبل ما تحكم." : "");

    var insts = p.plans.filter(function (x) { return x[5] === "inst"; });
    var minD = insts.length ? Math.min.apply(null, insts.map(function (x) { return x[1]; })) : 100;
    var maxM = Math.max.apply(null, p.plans.map(function (x) { return x[2]; }));
    $("mini").innerHTML =
      '<div><b>' + p.pct + '%</b><span>الإنجاز اللي شفناه بنفسنا · ' + esc(p.visit) + '</span></div>' +
      '<div><b>' + minD + '%</b><span>أقل مقدّم · وأطول تقسيط ' + Math.round(maxM / 12) + ' سنين</span></div>';

    /* حركة السعر */
    if (h.length > 1) {
      var hh = h.slice(-6), vals = hh.map(function (x) { return x[1]; });
      var mn = Math.min.apply(null, vals) * 0.96, mx = Math.max.apply(null, vals);
      $("hist").setAttribute("aria-label", "سعر المتر: " + hh.map(function (x) { return x[0] + " " + f0(x[1]); }).join("، "));
      $("hist").innerHTML = hh.map(function (x, i) {
        var ht = 24 + (x[1] - mn) / ((mx - mn) || 1) * 76;
        return '<div class="' + (i === hh.length - 1 ? "now" : "") + '"><b>' + f0(x[1]) + '</b><i style="height:' + ht.toFixed(0) +
          'px"></i><span>' + esc(x[0].split(" ").slice(0, 2).join(" ")) + '</span></div>';
      }).join("");
      var ups = 0, downs = 0;
      for (var i = 1; i < h.length; i++) {
        var dv = (h[i][1] - h[i - 1][1]) / h[i - 1][1] * 100;
        if (dv > 0.5) ups++; if (dv < -0.5) downs++;
      }
      var tot = (h[h.length - 1][1] - h[0][1]) / h[0][1] * 100;
      $("histSay").innerHTML = "من " + mon(h[0][0]) + " لحد النهارده: " +
        times(ups, "رفع") + " و" + times(downs, "تخفيض") +
        "، والصافي <bdi dir='ltr' class='n " + (tot > 0 ? "dn" : "up") + "'>" + M.pct0(tot) + "</bdi>." +
        (downs >= 2 ? " المطوّر بينزّل — فيه مجال تفاوض." : ups >= 2 ? " اللي بيستنى بيدفع أكتر." : "");
      $("tl").innerHTML = h.slice().reverse().map(function (e, j, arr) {
        var prev = arr[j + 1], dl = "";
        if (prev) {
          var q = (e[1] - prev[1]) / prev[1] * 100;
          dl = '<small class="' + (q > 0 ? "dn" : q < 0 ? "up" : "mut") + '">' + (Math.abs(q) < 0.05 ? "ثابت" : (q > 0 ? "+" : "−") + Math.abs(q).toFixed(1) + "%") + '</small>';
        }
        return '<li><span class="dt">' + esc(e[0]) + '</span><span class="ev">' + M.bd(e[2]) + '<small>' + M.bd(e[3]) + '</small></span>' +
          '<span class="pv">' + f0(e[1]) + dl + '</span></li>';
      }).join("");
    }

    /* خطط السداد */
    var costs = p.plans.map(function (pl) { return p.base * (1 - pl[4] / 100) + (p.garage || 0) + p.base * (p.maintPct / 100); });
    var best = Math.min.apply(null, costs);
    $("plans").innerHTML = p.plans.map(function (pl, i) {
      var c = costs[i], inst = pl[5] === "cash" ? 0 : (p.base * (1 - pl[4] / 100) * (1 - pl[1] / 100)) / pl[2];
      return '<div class="p3-plan' + (c === best ? " low" : "") + '"><div class="h"><span>' + esc(pl[0]) + '</span>' +
        (c === best ? '<small>أقل تكلفة</small>' : '') + '</div><dl>' +
        '<dt>المقدّم</dt><dd>' + pl[1] + '%</dd>' +
        (pl[2] ? '<dt>المدة</dt><dd>' + pl[2] + ' شهر</dd><dt>القسط الشهري</dt><dd>' + f0(inst) + '</dd>' : '') +
        (pl[4] ? '<dt>الخصم</dt><dd class="up">' + pl[4] + '%</dd>' : '') +
        '<dt>هتدفع فعلاً</dt><dd style="color:var(--txt);font-weight:600">' + f0(c) + '</dd>' +
        '<dt>المتر الفعلي</dt><dd class="sig">' + f0(c / p.area) + '</dd></dl></div>';
    }).join("");

    /* الوحدات */
    $("uNote").innerHTML = "كل وحدة متقاسة على متوسط " + esc(p.dist) + " (<bdi dir='ltr' class='n'>" + f0(base) + "</bdi>) — مش على متوسط " + esc(region) + " كلها.";
    var us = p.units.slice().sort(function (a, b) { return realPpm(p, a[2], a[1]) - realPpm(p, b[2], b[1]); });
    $("units").innerHTML = us.map(function (u) {
      var r = realPpm(p, u[2], u[1]), uv = (r - base) / base * 100, uvd = vdOf(p, uv), c = M.VDC[uvd];
      var match = D.UNITS.filter(function (x) { return x.proj === p.id && x.a === u[1] && x.p === u[2]; })[0];
      var tag = match ? "a" : "div";
      return '<' + tag + ' class="p3-row"' + (match ? ' href="' + L.unit(match.id) + '"' : '') + '>' +
        '<span class="p3-m"><span class="t"><span class="p3-vd ' + c + '">' + uvd + '</span><span>' + M.bd(u[0]) + '</span></span>' +
        '<span class="s">' + M.qty(u[1], "م²") + ' · ' + M.qty(f0(u[2]), "ج") + ' · المتر الحقيقي ' + M.qty(f0(r)) + ' · ' +
          (u[3] === "فوري" ? "استلام فوري" : "تسليم " + esc(u[3])) + '</span></span>' +
        '<span class="v ' + c + '">' + M.pct0(uv) + '</span></' + tag + '>';
    }).join("");

    /* آخر عرض */
    $("msgMeta").innerHTML = "زي ما أعلنه المطوّر · " + M.bd(p.msg.at);
    $("raw").textContent = p.msg.raw;
    $("ext").innerHTML = p.msg.ext.map(function (e) { return '<span>' + M.bd(e[0]) + '</span><b>' + esc(e[1]) + '</b>'; }).join("");
    if (p.msg.flag) $("flag").innerHTML = WARN + '<p>' + p.msg.flag + '</p>';
    else $("flag").hidden = true;

    /* الورق */
    $("docs").innerHTML = p.docs.map(function (x) {
      return '<li class="' + (x[1] ? "y" : "x") + '"><b>' + (x[1] ? "✓" : "!") + '</b><span>' + M.bd(x[0]) +
        '<small>' + M.bd(x[2]) + '</small></span></li>';
    }).join("");
    if (p.analyst) $("analyst").innerHTML = '<small>قراءة مناطق</small><p>' + esc(p.analyst) + '</p>';
    else $("analyst").hidden = true;

    M.countView(p.id);
  }
})(window, document);
