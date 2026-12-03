/* مناطق · الوحدة
   سؤال واحد: أشتريها ولا لأ؟
   الحكم والمتر الحقيقي وحركة السعر مفتوحين للكل. سيناريو 5 سنين
   بس اللي محتاج دخول — وبيتحسب جنب البنك والدهب والفرص المشابهة
   في نفس الحي، في ترتيب واحد بلغة «كل مليون يبقى كام». */
(function (w, d) {
  "use strict";
  var M = w.MQ, D = M.D, C = M.CONFIG, f0 = M.f0, esc = M.esc, L = M.LINK;
  M.buildHeader("units.html");
  var $ = function (id) { return d.getElementById(id); };
  var R = C.rules;
  var AR = { Jan: "يناير", Feb: "فبراير", Mar: "مارس", Apr: "أبريل", May: "مايو", Jun: "يونيو",
             Jul: "يوليو", Aug: "أغسطس", Sep: "سبتمبر", Oct: "أكتوبر", Nov: "نوفمبر", Dec: "ديسمبر" };
  var WARN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4"/><path d="M12 17.5v.01"/></svg>';

  $("footRule").innerHTML = "الحكم بقاعدة منشورة: المتر الحقيقي (السعر + الصيانة + الجراج + النادي) مقابل متوسط الحي. " +
    "فرصة = أقل بـ<bdi dir='ltr' class='n'>" + Math.abs(R.oppPct) + "%</bdi> أو أكتر · متضخّم = أعلى بـ<bdi dir='ltr' class='n'>" + R.infPct +
    "%</bdi> أو أكتر. الأسعار بتتغيّر وبتتراجع قبل التعاقد.";

  var u = M.qs("u") ? M.unitById(M.qs("u")) : null;
  if (!u) listView(); else unitView(u);
  M.markSections(); M.reveal(); M.artGo();

  /* ---------------- كل وحدات المنطقة ---------------- */
  function listView() {
    var reg = M.qs("r");
    if (!D.REGIONS[reg]) reg = Object.keys(D.REGIONS)[0];
    var goal = M.qs("goal") || "all", budget = +(M.qs("b") || 0);
    if (!M.GOALS.some(function (g) { return g[0] === goal; })) goal = "all";
    $("listView").hidden = false;
    $("lRegs").innerHTML = Object.keys(D.REGIONS).map(function (k) {
      return '<button class="p3-chip" type="button" data-r="' + esc(k) + '" aria-pressed="' + (k === reg) + '">' + esc(k) + '</button>';
    }).join("");
    $("lGoals").innerHTML = M.GOALS.map(function (g) {
      return '<button class="p3-goal" type="button" data-g="' + g[0] + '" aria-pressed="' + (g[0] === goal) + '"><b>' + g[1] +
        '</b><small>' + g[2] + '</small></button>';
    }).join("");
    $("lBudget").innerHTML = M.BUDGETS.map(function (b) {
      return '<option value="' + b[0] + '"' + (b[0] === budget ? " selected" : "") + '>' + b[1] + '</option>';
    }).join("");
    function draw() {
      $("lTitle").textContent = "الوحدات في " + reg;
      d.title = "الوحدات في " + reg + " · مناطق";
      var list = M.goalList(M.unitsOf(reg), goal, budget);
      $("lCount").innerHTML = "<b>" + list.length + "</b> " + (list.length === 1 ? "وحدة" : "وحدات") +
        (goal !== "all" ? " بتناسب «" + M.GOALS.filter(function (g) { return g[0] === goal; })[0][1] + "»" : "") +
        (budget ? " · " + M.BUDGETS.filter(function (b) { return b[0] === budget; })[0][1] : "");
      $("lList").innerHTML = list.map(function (x) { return row(x, false, goal); }).join("") ||
        '<p class="p3-empty">مفيش وحدة في ' + esc(reg) + ' بتناسب ده دلوقتي. جرّب ميزانية أكبر أو هدف تاني.</p>';
      try {
        var q = "?r=" + encodeURIComponent(reg) + (goal !== "all" ? "&goal=" + goal : "") + (budget ? "&b=" + budget : "");
        w.history.replaceState(null, "", "units.html" + q);
      } catch (e) {}
    }
    function press(host, attr, val) {
      host.querySelectorAll("[" + attr + "]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute(attr) === val ? "true" : "false"); });
    }
    $("lRegs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-r]"); if (!b) return; reg = b.getAttribute("data-r"); press(this, "data-r", reg); draw();
    });
    $("lGoals").addEventListener("click", function (e) {
      var b = e.target.closest("[data-g]"); if (!b) return; goal = b.getAttribute("data-g"); press(this, "data-g", goal); draw();
    });
    $("lBudget").addEventListener("change", function () { budget = +this.value; draw(); });
    draw();
  }
  function row(x, me, goal) {
    var vd = M.verdict(x), c = M.VDC[vd[0]];
    return '<a class="p3-row' + (me ? " me" : "") + '" href="' + L.unit(x.id) + '">' +
      '<span class="p3-m"><span class="t"><span class="p3-vd ' + c + '">' + vd[0] + '</span><span>' + M.bd(x.t) + '</span></span>' +
      '<span class="s">' + esc(x.d) + ' · ' + M.qty(x.a, "م²") + ' · ' + M.qty(f0(x.p), "ج") + ' · ' +
        (x.del === "فوري" ? "استلام فوري" : "تسليم " + esc(x.del)) + '</span>' +
        (goal && M.goalMetric(x, goal) ? '<span class="mt">' + M.goalMetric(x, goal) + '</span>' : '') + '</span>' +
      '<span class="v ' + c + '">' + M.pct0(M.vsDistrict(x)) + '</span></a>';
  }

  /* ---------------- الوحدة ---------------- */
  function unitView(u) {
    $("unitView").hidden = false;
    var base = M.districtPpm(u.r, u.d), c = M.cost(u), ppm = M.realPpm(u), v = M.vsDistrict(u);
    var vd = M.verdict(u), vc = M.VDC[vd[0]], cash = M.cashOf(u);
    var pr = u.proj ? M.projectById(u.proj) : null;

    d.title = u.t + " · مناطق";
    $("cReg").textContent = u.r;
    $("cReg").onclick = function () { M.districtSheet(u.r); };
    $("cDist").textContent = u.d;
    $("cDist").href = L.district(u.d);
    $("uName").innerHTML = M.bd(u.t);
    $("uSub").innerHTML = u.k === "resale" ? "ريسيل من المالك مباشرة"
      : "من المطوّر" + (u.dev ? ' <bdi>' + esc(u.dev) + '</bdi>' : "") +
        (pr ? ' · <a class="p3-lnk" href="' + L.project(pr.p.id) + '">ملف المشروع</a>' : "");
    $("uMeta").innerHTML = M.qty(u.a, "م²") + ' · ' + M.qty(f0(u.p), "ج") + ' · ' +
      (u.del === "فوري" ? "استلام فوري" : "تسليم " + esc(u.del));
    $("uArt").innerHTML = pr
      ? M.art.project(pr.p) + '<span class="cap">الأدوار المنوّرة = الإنجاز المرصود <bdi dir="ltr">' + pr.p.pct + '%</bdi></span>'
      : M.art.district(u.d) + '<span class="cap">' + esc(u.d) + '</span>';

    /* الحكم */
    var cashVd = null;
    if (cash) {
      cashVd = M.riskGrade(u)[0] === "ج" ? "انتظر"
        : cash.vs <= R.oppPct ? "فرصة" : cash.vs >= R.infPct ? "متضخّم" : "محايد";
    }
    var split = cash && cashVd !== vd[0];
    $("vWord").innerHTML = '<b class="' + vc + '">' + vd[0] + '</b>' + (split ? '<span>لو هتقسّط</span>' : '');
    var pos = M.meterPos(v);
    $("meter").setAttribute("aria-label", "مؤشر الحكم: " + vd[0] + " عند " + M.pct0(v) + " عن متوسط الحي" +
      (cash ? "، وبالكاش " + M.pct0(cash.vs) : ""));
    $("meter").innerHTML =
      '<div class="tr" aria-hidden="true"><i class="o"></i><i class="n"></i><i class="b"></i></div>' +
      '<div class="pt" aria-hidden="true"><b>' + M.pct0(v) + '</b><i></i></div>' +
      (cash ? '<span class="cs" aria-hidden="true" style="right:' + M.meterPos(cash.vs) + '%"></span>' +
              '<span class="csl" aria-hidden="true" style="right:' + M.meterPos(cash.vs) + '%">كاش <bdi dir="ltr" class="n">' + M.pct0(cash.vs) + '</bdi></span>' : '') +
      '<div class="lb" aria-hidden="true"><span>فرصة</span><span>محايد</span><span>متضخّم</span></div>';
    var pt = $("meter").querySelector(".pt");
    if (M.RM) pt.style.right = pos + "%";
    else requestAnimationFrame(function () { requestAnimationFrame(function () { pt.style.right = pos + "%"; }); });

    var gap = Math.round(Math.abs(v));
    var say = "المتر الحقيقي <bdi dir='ltr' class='n'><b>" + f0(ppm) + "</b></bdi> ج — " +
      (gap < 1 ? "زي متوسط " + esc(u.d) + " تقريباً"
        : (v < 0 ? "أقل" : "أعلى") + " من متوسط " + esc(u.d) + " (<bdi dir='ltr' class='n'>" + f0(base) + "</bdi>) بـ<bdi dir='ltr' class='n'>" + gap + "%</bdi>") + ".";
    if (vd[0] === "انتظر") say += " " + esc(vd[2]);
    else if (vd[0] === "فرصة" && u.del !== "فوري") say += " بس التسليم " + esc(u.del) + ".";
    $("vWhy").innerHTML = say;

    if (cash) {
      var cv = Math.round(Math.abs(cash.vs));
      $("vCash").hidden = false;
      $("vCash").innerHTML = '<span class="p3-vd ' + M.VDC[cashVd] + '" style="margin-top:2px">' + cashVd + '</span>' +
        '<p>لو دفعت كاش بخصم <bdi dir="ltr" class="n">' + cash.disc + '%</bdi> (<bdi dir="ltr" class="n">' + f0(cash.price) + '</bdi>)، المتر بيبقى <bdi dir="ltr" class="n">' +
        f0(cash.ppm) + '</bdi> — ' + (cashVd === "محايد" ? "سعر سوق عادي" :
          cashVd === "فرصة" ? "أقل من متوسط الحي بـ<bdi dir='ltr' class='n'>" + cv + "%</bdi>" :
          cashVd === "متضخّم" ? "لسه أعلى من المتوسط بـ<bdi dir='ltr' class='n'>" + cv + "%</bdi>" : "بس الورق لسه ناقص") + '.</p>';
    }

    /* هتدفع كام فعلاً */
    var inst = pr && (pr.p.plans || []).filter(function (x) { return x[5] === "inst"; })[0];
    $("planNote").innerHTML = inst
      ? "بالتقسيط: <bdi dir='ltr' class='n'>" + inst[1] + "%</bdi> مقدّم على <bdi dir='ltr' class='n'>" + inst[2] + "</bdi> شهر."
      : u.k === "resale" ? "سعر المالك، وكل البنود معروفة." : "السعر المعلن وكل اللي بيتضاف عليه.";
    var k = M.known(u), rows = [];
    rows.push(["السعر المعلن", f0(u.p), u.k === "resale" ? "من المالك" : "من إعلان المطوّر", "ok"]);
    if (!k.maint) rows.push(["وديعة الصيانة", "—", "مش محددة من المطوّر — اسأل عليها", ""]);
    else if (u.maint) rows.push(["+ وديعة صيانة <bdi dir='ltr' class='n'>" + u.maint + "%</bdi>", f0(M.maintOf(u)), "", ""]);
    if (!k.garage) rows.push(["الجراج", "—", "مش محدد من المطوّر", ""]);
    else if (u.garage) rows.push(["+ جراج", f0(u.garage), "", ""]);
    if (!k.club) rows.push(["اشتراك النادي", "—", "مش محدد من المطوّر", ""]);
    else if (u.club) rows.push(["+ اشتراك النادي", f0(u.club), "", ""]);
    $("cost").innerHTML = rows.map(function (x) {
      return '<div class="p3-cr"><span>' + x[0] + (x[2] ? '<small class="' + x[3] + '">' + x[2] + '</small>' : '') +
        '</span><b>' + x[1] + '</b></div>';
    }).join("");
    $("tot").innerHTML = '<small>الإجمالي الفعلي</small>' +
      '<div class="big"><b id="totN">' + f0(c) + '</b><span>ج</span></div>' +
      '<p>المتر الحقيقي <b>' + f0(ppm) + '</b> ج/م² · متوسط الحي <b>' + f0(base) + '</b></p>';
    M.countIn($("totN"), c, f0);
    var notes = [];
    if (cash) notes.push("لو حد قالك الوحدة بـ<bdi dir='ltr' class='n'>" + f0(cash.price) + "</bdi>، ده سعر الكاش بخصم <bdi dir='ltr' class='n'>" +
      cash.disc + "%</bdi> بس. بالتقسيط رقمك <bdi dir='ltr' class='n'>" + f0(u.p) + "</bdi> + المصاريف.");
    var unk = M.unknownCount(u);
    if (unk) notes.push(unk + (unk === 1 ? " بند" : " بنود") + " لسه مش محددة من المطوّر، فالرقم ده الحد الأدنى — مش النهائي.");
    var bp = M.bestPlanOf(u), plNote = "";
    if (bp && bp.best && bp.cash && !bp.best.cash && bp.cash.pv - bp.best.pv > 1000) {
      plNote = '<div class="p3-box"><p><span class="k">أوفر طريقة تدفع بيها:</span> «' + esc(bp.best.name) + '». هتدفع <bdi dir="ltr" class="n">' +
        f0(bp.best.total) + '</bdi> في المجموع، بس قيمتهم النهارده <bdi dir="ltr" class="n"><b>' + f0(bp.best.pv) + '</b></bdi> — أوفر من الكاش بـ<bdi dir="ltr" class="n up">' +
        f0(bp.cash.pv - bp.best.pv) + '</bdi>، لأن الفلوس اللي هتفضل معاك بتجيب <bdi dir="ltr" class="n">' + C.bankRate + '%</bdi> في الشهادة.</p></div>';
    }
    $("costNotes").innerHTML = notes.map(function (t) {
      return '<div class="p3-box warn">' + WARN + '<p><span class="k">خد بالك:</span> ' + t + '</p></div>';
    }).join("") + plNote + (!notes.length && !plNote && c === u.p
      ? '<div class="p3-box"><p>مفيش بنود مخفية: السعر المعلن هو اللي هتدفعه.</p></div>' : "");

    /* حركة السعر */
    if (pr && pr.p.hist && pr.p.hist.length > 1) {
      var h = pr.p.hist.slice(-6), vals = h.map(function (x) { return x[1]; });
      var mn = Math.min.apply(null, vals) * 0.96, mx = Math.max.apply(null, vals);
      $("histSec").hidden = false;
      $("hist").setAttribute("aria-label", "سعر المتر: " + h.map(function (x) { return x[0] + " " + f0(x[1]); }).join("، "));
      $("hist").innerHTML = h.map(function (x, i) {
        var hh = 24 + (x[1] - mn) / ((mx - mn) || 1) * 76;
        return '<div class="' + (i === h.length - 1 ? "now" : "") + '"><b>' + f0(x[1]) + '</b>' +
          '<i style="height:' + hh.toFixed(0) + 'px"></i><span>' + esc(x[0].split(" ").slice(0, 2).join(" ")) + '</span></div>';
      }).join("");
      var ms = M.moves(pr.p), lm = ms[ms.length - 1];
      var mon = function (s) { return AR[(s.split(" ")[1] || "")] || s; };
      var sg = function (v) { return (v > 0 ? "+" : "−") + Math.abs(v).toFixed(1) + "%"; };
      var rz = ms.filter(function (m) { return (m.type === "sales" || m.type === "phase") && m.d > 0; });
      var how = [];
      if (rz.some(function (m) { return m.type === "sales"; })) how.push("المبيعات");
      if (rz.some(function (m) { return m.type === "phase"; })) how.push("الإنشاء");
      var tot = (lm.ppm - ms[0].ppm) / ms[0].ppm * 100;
      var say = rz.length
        ? "المطوّر رفع " + (rz.length === 1 ? "مرة" : rz.length === 2 ? "مرتين" : "<bdi dir='ltr' class='n'>" + rz.length + "</bdi> مرات") +
          " من " + mon(ms[0].date) + " مع " + how.join(" و") + "، والسعر المعلن طلع <bdi dir='ltr' class='n dn'>" + sg(tot) + "</bdi>."
        : "السعر المعلن ثابت تقريباً من " + mon(ms[0].date) + ".";
      if (lm.type === "plan" && lm.shift) {
        say += " وآخر حركة كانت في نظام السداد: " + M.bd(lm.text) + " — على المقسّط <bdi dir='ltr' class='n " + (lm.shift.inst > 0 ? "dn" : "up") + "'>" +
          sg(lm.shift.inst) + "</bdi> بقيمة النهارده، وعلى الكاش <bdi dir='ltr' class='n " + (lm.shift.cash > 0 ? "dn" : "up") + "'>" + sg(lm.shift.cash) + "</bdi>.";
      } else if (rz.length && (lm.type === "sales" || lm.type === "phase")) {
        say += " اللي بيستنى المرحلة الجاية بيدفع أكتر.";
      }
      $("histSay").innerHTML = say;
      $("histStamp").innerHTML = "مرصود من أسعار المطوّر المعلنة · آخر تحديث " + M.bd(h[h.length - 1][0]);
    }

    /* الورق والإيجار */
    var cr = M.capRate(u), liq = M.liquidity(u), docs = u.docs.map(function (x) {
      return '<li class="' + (x[1] ? "y" : "x") + '"><b>' + (x[1] ? "✓" : "!") + '</b><span>' + M.bd(x[0]) +
        '<small>' + M.bd(x[2]) + '</small></span></li>';
    });
    docs.push(cr
      ? '<li class="y"><b>✓</b><span>الإيجار المتوقع <bdi dir="ltr" class="n">' + f0(u.rent) + '</bdi> في الشهر' +
        '<small>بيرجعلك <bdi dir="ltr" class="n">' + cr.toFixed(1) + '%</bdi> في السنة بعد 10% إدارة وشواغر</small></span></li>'
      : '<li class="x"><b>–</b><span>مفيش إيجار محسوب<small>' + (u.k === "resale" ? "مفيش إيجار مرصود للوحدة دي" : "مناطق مبتفترضش إيجار قبل ما يبقى مرصود") + '</small></span></li>');
    if (liq[0]) docs.push('<li class="y"><b>✓</b><span>الشقق في ' + esc(u.d) + ' بتتباع في متوسط <bdi dir="ltr" class="n">' + liq[0] +
      '</bdi> يوم<small>من <bdi dir="ltr" class="n">' + liq[1] + '</bdi> عملية مسجّلة' + (liq[1] < 5 ? " — عيّنة صغيرة" : "") + '</small></span></li>');
    $("docs").innerHTML = docs.join("");
    $("photos").textContent = u.locked
      ? "الصور مقفولة بطلب المالك. " + (u.lockWhy || "") + " بتتفتح بعد تأكيد ميعاد المعاينة."
      : "الصور بتتفتح بعد تأكيد ميعاد المعاينة.";

    scenario(u);
    alternatives(u, ppm);
    matches(u);
  }

  /* ---------------- سيناريو 5 سنين ---------------- */
  function scenario(u) {
    var y = C.holdYears;
    $("scenSub").innerHTML = "كل مليون جنيه تحطه فيها، يبقى كام بعد <bdi dir='ltr' class='n'>" + y +
      "</bdi> سنين؟ جنب البنك والدهب والفرص المشابهة في نفس الحي.";
    var same = D.UNITS.filter(function (x) { return x.d === u.d && x.id !== u.id; });
    var sim = same.filter(function (x) { return M.verdict(x)[0] === "فرصة"; });
    if (!sim.length) sim = same;
    sim = sim.sort(function (a, b) { return M.scenario(b).totalPct - M.scenario(a).totalPct; }).slice(0, 3);

    var s = M.scenario(u);
    var items = [
      { lb: "أعلى شهادة بنك <small><bdi dir='ltr' class='n'>" + C.bankRate + "%</bdi></small>", v: 1 + s.bankPct / 100, cls: "" },
      { lb: "الدهب", v: 1 + s.goldPct / 100, cls: "" },
      { lb: "الوحدة دي", v: 1 + s.totalPct / 100, cls: "me" }
    ].concat(sim.map(function (x) {
      var xv = M.verdict(x)[0];
      return { lb: M.bd(x.t) + " · <span class='" + (M.VDC[xv] === "o" ? "up" : M.VDC[xv] === "b" ? "dn" : "wrn") + "'>" + xv +
        "</span> في نفس الحي", v: 1 + M.scenario(x).totalPct / 100, cls: "alt", u: x };
    }));
    items.sort(function (a, b) { return b.v - a.v; });
    var mx = items[0].v;

    if (!M.can("member")) {
      $("bars").className = "p3-bars p3-lock";
      $("bars").setAttribute("aria-hidden", "true");
      $("bars").innerHTML = items.map(function (it) {
        return '<div class="p3-bar ' + it.cls + '"><div class="t"><span>' + it.lb + '</span><b>•••</b></div><div class="k"></div></div>';
      }).join("");
      $("scenMore").innerHTML =
        '<button class="p3-btn go" type="button" data-gate="member" style="margin-top:18px">' +
          '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>' +
          'ادخل عشان تشوف الحساب — مجاني</button>' +
        '<p class="p3-stamp" style="text-align:center">برقم الواتساب بس. مبنبعتش إعلانات.</p>';
      return;
    }

    $("bars").innerHTML = items.map(function (it) {
      return '<div class="p3-bar ' + it.cls + '"><div class="t"><span>' + it.lb + '</span>' +
        '<span><b>' + it.v.toFixed(2) + '</b> <small>مليون</small></span></div>' +
        '<div class="k"><i data-w="' + (it.v / mx * 100).toFixed(1) + '"></i></div></div>';
    }).join("");
    M.growBars($("bars"));

    var me = 1 + s.totalPct / 100;
    var better = items.filter(function (it) { return it.u && it.v > me; })[0];
    var say = better
      ? "في " + esc(u.d) + "، " + M.bd(better.u.t) + " بتعمل أكتر من الوحدة دي في " + y + " سنين" +
        (better.u.rent && !u.rent ? "، لأنها أرخص في المتر وبتأجّر من أول يوم." : ".")
      : sim.length ? "الوحدة دي بتعمل أكتر من الوحدات المشابهة في " + esc(u.d) + " على " + y + " سنين." : "";
    var bank = 1 + s.bankPct / 100;
    var say2 = bank > me ? "وشهادة البنك بسعرها الحالي بتعمل أكتر من " + (better ? "الاتنين" : "الوحدة دي") + "."
                         : "وبتكسب شهادة البنك بسعرها الحالي.";

    var rows = [
      ["هتدفع النهارده", f0(s.cost), ""],
      ["قيمتها في السوق النهارده", f0(s.market), Math.abs(s.edge) < s.cost * 0.01
        ? "مساحتها × متوسط متر " + esc(u.d) + " — زي اللي دفعته تقريباً"
        : s.edge > 0 ? "أرخص من جيرانها بـ<bdi dir='ltr' class='n'>" + f0(s.edge) + "</bdi> — مكسب من يوم الشراء"
                     : "دافع فوق السوق بـ<bdi dir='ltr' class='n'>" + f0(-s.edge) + "</bdi> — بيتخصم من مكسبك"],
      ["قيمتها بعد " + y + " سنين", f0(s.endVal), "من قيمتها في السوق، لو الحي فضل يطلع <bdi dir='ltr' class='n'>" + s.growth.toFixed(1) + "%</bdi> في السنة"],
      ["الإيجار اللي هتاخده", s.rentTot ? f0(s.rentTot) : "مش محسوب",
        s.rentTot ? "بعد 10% إدارة وشواغر، من غير زيادة" : "مفيش إيجار مرصود للوحدة دي لسه"]
    ];
    if (s.holdCost) rows.push(["مصاريف الاحتفاظ", "−" + f0(s.holdCost), "1% في السنة صيانة وضرايب تقديرية"]);
    $("scenMore").innerHTML =
      '<div class="p3-box" style="margin-top:22px"><p style="font-size:15px;line-height:26px">' + say + '</p>' +
        '<p style="margin-top:6px;color:var(--muted)">' + say2 + '</p></div>' +
      '<h3 style="margin:28px 0 4px;font-family:var(--disp);font-size:18px;font-weight:600">الحساب خطوة خطوة</h3>' +
      rows.map(function (x) {
        return '<div class="p3-cr"><span>' + x[0] + (x[2] ? '<small class="ok">' + x[2] + '</small>' : '') + '</span><b>' + x[1] + '</b></div>';
      }).join("") +
      '<div class="p3-cr" style="border:0;align-items:baseline"><span style="font-weight:700">مكسبك</span>' +
        '<b style="font-size:22px;color:var(--sig)">' + f0(s.net) + ' <small style="font-size:13px;color:var(--muted)">' + M.pct0(s.totalPct) + '</small></b></div>' +
      '<p class="p3-stamp" style="margin-top:12px;font-size:12.5px;line-height:21px">النمو ده المسجّل في ' + esc(u.d) +
        ' نفسه، مش متوسط عام. الإيجار ثابت من غير زيادة. الشهادة <bdi dir="ltr" class="n">' + C.bankRate + '%</bdi> ' + esc(C.bankNote || "") +
        ' (' + M.bd(C.bankAsOf || "") + ') — بيتصرف كل شهر، فمحسوب من غير تراكم. والدهب <bdi dir="ltr" class="n">' +
        C.goldRate + '%</bdi> للمقارنة بس. ده حساب، مش وعد — والسوق ممكن يمشي عكسه.</p>';
  }

  /* ---------------- البدائل ---------------- */
  function alternatives(u, ppm) {
    var alts = D.UNITS.filter(function (x) { return x.d === u.d && x.id !== u.id && M.realPpm(x) < ppm; })
      .sort(function (a, b) { return M.realPpm(a) - M.realPpm(b); }).slice(0, 3);
    $("altNote").textContent = alts.length ? "بنفس القاعدة، في " + u.d + "، النهارده." : "";
    $("alts").innerHTML = alts.length ? alts.map(function (x) { return row(x); }).join("")
      : '<p class="p3-empty">دي أرخص وحدة مرصودة في ' + esc(u.d) + ' دلوقتي.</p>';
  }

  /* ---------------- مطابقة العملاء — للبروكر والأدمن بس ---------------- */
  function matches(u) {
    if (!M.can("pro")) return;
    var ms = M.matchesFor(u);
    $("matchSec").hidden = false;
    $("matchNote").textContent = ms.length
      ? ms.length + " عميل سجّل طلبه قبل ما الوحدة دي تنزل. كل شرط مكتوب اتحقق ولا لأ."
      : "مفيش طلب مسجّل بينطبق عليها دلوقتي. المطابقة بتتعاد مع كل تحديث.";
    $("match").innerHTML = ms.map(function (x) {
      return '<div class="p3-row" style="align-items:flex-start"><span class="p3-m"><span class="t">' + esc(x.q.who) +
        ' <span class="p3-tag">' + esc(x.q.tag) + '</span></span>' +
        '<span class="s">' + x.m.reasons.map(function (r) {
          return '<span class="' + (r[0] ? "up" : "dn") + '">' + (r[0] ? "✓" : "✕") + '</span> ' + esc(r[1]);
        }).join(" · ") + '</span></span><span class="v">' + x.m.score + '%</span></div>';
    }).join("");
  }
})(window, document);
