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
  function sg(v) { return Math.abs(v) < 0.05 ? "ثابت" : (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1) + "%"; }
  function times(n) { return n === 2 ? "مرتين" : "<bdi dir='ltr' class='n'>" + n + "</bdi> مرات"; }
  /* حكاية حركة السعر بأنواعها، والمتوقّع بعدها من نمط المطوّر نفسه */
  function moveStory(ms, p) {
    if (ms.length < 2) return "";
    var parts = [], ph = [], sl = [], pl = null, hold = 0;
    ms.slice(1).forEach(function (m) {
      if (m.type === "phase") ph.push(m); else if (m.type === "sales") sl.push(m);
      else if (m.type === "plan") pl = m; else if (m.type === "hold") hold++;
    });
    function rs(a) { return a.map(function (m) { return "<bdi dir='ltr' class='n dn'>" + sg(m.d) + "</bdi>"; }).join(" و"); }
    if (sl.length) parts.push((sl.length === 1 ? "رفع مرة مع المبيعات" : "رفع " + times(sl.length) + " مع المبيعات") + " (" + rs(sl) + ")");
    if (ph.length) parts.push((sl.length ? "" : "رفع ") + (ph.length === 1 ? "مرة مع الإنشاء" : times(ph.length) + " مع الإنشاء") + " (" + rs(ph) + ")");
    if (hold && !parts.length) parts.push("ثبّت السعر");
    var tot = (ms[ms.length - 1].ppm - ms[0].ppm) / ms[0].ppm * 100;
    var t = "من " + mon(ms[0].date) + ": " + (parts.length ? parts.join("، و") : "مفيش رفع") +
      "، والسعر المعلن " + (Math.abs(tot) < 0.5 ? "زي ما هو" : "طلع <bdi dir='ltr' class='n dn'>" + sg(tot) + "</bdi>") + ".";
    if (pl && pl.shift) {
      t += " وفي " + mon(pl.date) + " غيّر نظام السداد: على المقسّط <bdi dir='ltr' class='n " + (pl.shift.inst > 0 ? "dn" : "up") + "'>" + sg(pl.shift.inst) +
        "</bdi> بقيمة النهارده، وعلى الكاش <bdi dir='ltr' class='n " + (pl.shift.cash > 0 ? "dn" : "up") + "'>" + sg(pl.shift.cash) + "</bdi>" +
        (Math.abs(pl.d) < 0.5 ? " — من غير ما السعر المعلن يتحرك." : ".");
    }
    var next = [];
    if (ph.length && p.pct < 100) next.push("المطوّر ده بيرفع مع الإنشاء، والمشروع عند <bdi dir='ltr' class='n'>" + p.pct + "%</bdi> — الرفعة الجاية متوقّعة مع المرحلة الإنشائية الجاية");
    if (p.sold) next.push("اتباع <bdi dir='ltr' class='n'>" + p.sold[0] + "%</bdi> من " + esc((p.sold[2] || "المرحلة").split(" · ")[0]) +
      (sl.length && sl[sl.length - 1].x.sold ? "، وآخر رفع مع المبيعات جه عند <bdi dir='ltr' class='n'>" + sl[sl.length - 1].x.sold + "%</bdi>" : ""));
    if (pl && pl.shift && pl.shift.cash < -0.5) next.push("زيادة خصم الكاش معناها إن المطوّر بيجمع سيولة — اللي معاه كاش عنده مساحة تفاوض");
    if (next.length) t += '<span class="p3-next"><b>اللي ممكن يحصل بعد كده:</b> ' + next.join("، و") + ".</span>";
    return t;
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
      var ms = M.moves(p);
      $("histSay").innerHTML = moveStory(ms, p);
      $("tl").innerHTML = ms.slice().reverse().map(function (m) {
        var dl = "";
        if (m.type === "plan" && m.shift) {
          dl = '<small class="' + (m.shift.inst > 0.5 ? "dn" : m.shift.inst < -0.5 ? "up" : "mut") + '">مقسّط <bdi dir="ltr">' + sg(m.shift.inst) + '</bdi></small>' +
               '<small class="' + (m.shift.cash > 0.5 ? "dn" : m.shift.cash < -0.5 ? "up" : "mut") + '">كاش <bdi dir="ltr">' + sg(m.shift.cash) + '</bdi></small>';
        } else if (m.d) {
          dl = '<small class="' + (m.d > 0 ? "dn" : "up") + '">' + sg(m.d) + '</small>';
        }
        return '<li><span class="dt">' + esc(m.date) + '</span><span class="ev"><i class="p3-mv ' + m.type + '">' + M.MOVE[m.type][0] + '</i>' +
          M.bd(m.text) + '<small>' + M.bd(m.src) + '</small></span>' +
          '<span class="pv">' + f0(m.ppm) + dl + '</span></li>';
      }).join("");
    }

    /* خطط السداد — بالمجموع وبقيمتها النهارده */
    var C = M.CONFIG, pls = M.plansPV(p), cashRow = pls.filter(function (r) { return r.cash; })[0];
    $("plansSub").innerHTML = "زي ما المطوّر أعلنها، وجنب كل خطة: هتدفع كام في المجموع، وقيمة ده <b>النهارده</b>. " +
      "الفلوس اللي بتفضل معاك وانت بتقسّط كانت هتجيب عائد في أعلى شهادة بنك (<bdi dir='ltr' class='n'>" + C.bankRate +
      "%</bdi> بيتصرف شهري) — فالقسط اللي بتدفعه بعد سنين أرخص من نفس المبلغ النهارده.";
    $("plans").innerHTML = pls.map(function (r) {
      return '<div class="p3-plan' + (r.best ? " low" : "") + '"><div class="h"><span>' + esc(r.name) + '</span>' +
        (r.best ? '<small>الأوفر بقيمة النهارده</small>' : '') + '</div><dl>' +
        '<dt>المقدّم</dt><dd>' + r.down + '%</dd>' +
        (r.months ? '<dt>المدة</dt><dd><bdi dir="rtl">' + (r.months % 12 ? r.months + ' شهر' : r.months / 12 + ' سنين') + '</bdi></dd><dt>القسط الشهري</dt><dd>' + f0(r.inst) + '</dd>' : '') +
        (r.disc ? '<dt>الخصم</dt><dd class="up">' + r.disc + '%</dd>' : '') +
        '<dt>هتدفع في المجموع</dt><dd>' + f0(r.total) + '</dd>' +
        '<dt>قيمته النهارده</dt><dd style="color:var(--txt);font-weight:600">' + f0(r.pv) + '</dd>' +
        '<dt>المتر بقيمة النهارده</dt><dd class="sig">' + f0(r.ppm) + '</dd></dl></div>';
    }).join("");
    var bestRow = pls.filter(function (r) { return r.best; })[0];
    $("plansSay").innerHTML = bestRow && cashRow && !bestRow.cash
      ? "بعائد الشهادة النهارده، «" + esc(bestRow.name) + "» أوفر من الكاش بـ<bdi dir='ltr' class='n up'>" +
        f0(cashRow.pv - bestRow.pv) + "</bdi> جنيه — ده لو الفلوس اللي هتفضل معاك هتتحط فعلاً في شهادة."
      : bestRow && bestRow.cash
        ? "خصم الكاش هنا كبير لدرجة إنه أوفر من أي تقسيط، حتى بعد عائد الشهادة."
        : "";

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
