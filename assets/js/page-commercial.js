/* مناطق · التجاري والإداري
   من غير وحدة: كل الوحدات مترتبة بـ«بتسدّد نفسها؟» + تفكيك العائد
   المضمون + حاسبة لأي عرض. بوحدة (?u=): الرقم، وسنة بسنة، والضمان
   بقيمته الحقيقية، والحسبة مبنية على إيه. */
(function (w, d) {
  "use strict";
  var M = w.MQ, D = M.D, C = M.CONFIG, f0 = M.f0, esc = M.esc;
  M.buildHeader("commercial.html");
  var $ = function (id) { return d.getElementById(id); };
  var LIST = D.COMMERCIAL || [];
  var USES = ["الكل", "إداري", "تجاري", "طبي", "فندقي"];
  var pc = function (v) { return Math.round(v * 100) + "%"; };
  var n = function (v, k) { return "<bdi dir='ltr' class='n" + (k ? " " + k : "") + "'>" + v + "</bdi>"; };
  $("fVac").textContent = Math.round(C.comVacancy * 100) + "%";

  var id = M.qs("u"), u = null;
  LIST.forEach(function (x) { if (x.id === id) u = x; });
  if (u) unit(u); else list();
  M.markSections(); M.reveal();

  /* ---------------- القايمة ---------------- */
  function list() {
    $("cList").hidden = false;
    var use = M.qs("use") || "الكل";
    if (USES.indexOf(use) < 0) use = "الكل";
    $("lUse").innerHTML = USES.map(function (k) {
      return '<button class="p3-chip" type="button" data-u="' + k + '" aria-pressed="' + (k === use) + '">' + k + '</button>';
    }).join("");
    function draw() {
      var xs = LIST.filter(function (x) { return use === "الكل" || x.use === use; })
        .map(function (x) { return { x: x, c: M.com.calc(x) }; })
        .sort(function (a, b) { return rank(b.c) - rank(a.c); });
      $("lCount").innerHTML = n(xs.length) + " " + (xs.length === 1 ? "وحدة" : "وحدات") + " — مترتبة من اللي بتسدّد نفسها للي من جيبك";
      $("lList").innerHTML = xs.map(card).join("") || '<p class="p3-empty">مفيش وحدات ' + esc(use) + ' دلوقتي.</p>';
      M.reveal();
      try { w.history.replaceState(null, "", "commercial.html" + (use !== "الكل" ? "?use=" + encodeURIComponent(use) : "")); } catch (e) {}
    }
    $("lUse").addEventListener("click", function (e) {
      var b = e.target.closest("[data-u]"); if (!b) return;
      use = b.getAttribute("data-u");
      this.querySelectorAll("[data-u]").forEach(function (q) { q.setAttribute("aria-pressed", q.getAttribute("data-u") === use ? "true" : "false"); });
      draw();
    });
    draw();

    /* مثال التفكيك من أول وحدة ضمانها على المقدّم */
    var ex = LIST.filter(function (x) { return x.guar && x.guar.base === "down"; })[0];
    if (ex) {
      var c = M.com.calc(ex), g = c.guar;
      $("lDecode").innerHTML = '<p><b>' + esc(ex.proj) + ':</b> «عائد ' + n(g.pct + "%") + ' على المقدّم» والمقدّم ' + n(ex.down + "%") +
        ' — يعني ' + n(g.ofPrice.toFixed(1) + "%") + ' بس من سعر الوحدة في السنة. قيمته كلها النهارده ' + n(g.pvPct.toFixed(0) + "%") +
        ' من السعر، بس ' + (g.afterDeliveryBelowRent
          ? 'بعد الاستلام هو <b>أقل من الإيجار الحقيقي</b> للمحلات اللي زيه — يعني الضمان بيقيّدك بدل ما يكسّبك.'
          : 'فوق الإيجار اللي كان هييجي كده كده ' + n(g.extraPct.toFixed(1) + "%") + ' بس.') + '</p>';
    } else $("lDecode").hidden = true;

    calcBind();
  }
  function rank(c) { return c.cover == null ? c.yieldNet / c.bank : c.cover; }
  function card(o) {
    var x = o.x, c = o.c, v = M.com.verdict(c);
    var big = c.cover == null ? c.yieldNet.toFixed(1) + "%" : pc(c.cover);
    var cap = c.cover == null ? "صافي في السنة · الشهادة " + C.bankRate + "%" : "من القسط بيغطيه " + (o.x.guar ? "دخل الوحدة" : "الإيجار");
    var g = c.guar;
    return '<a class="p3-ccard" href="commercial.html?u=' + x.id + '">' +
      '<span class="top"><span class="use">' + esc(x.use) + '</span><span class="p3-vd ' + v[1] + '">' + v[0] + '</span></span>' +
      '<span class="t">' + M.bd(x.t) + '</span>' +
      '<span class="s">' + M.bd(x.proj) + ' · ' + esc(x.d) + ' · ' + M.qty(x.a, "م²") + ' · ' + M.qty(f0(x.p), "ج") + '</span>' +
      '<span class="big"><b class="' + v[1] + '">' + big + '</b><small>' + cap + '</small></span>' +
      (c.cover != null ? '<span class="cb"><i class="' + v[1] + '" style="width:' + Math.min(100, c.cover * 100).toFixed(0) + '%"></i></span>' : '') +
      '<span class="s2">' + (c.cover != null
        ? (g ? "بيدخلك " + n(f0(c.avgIn)) : "الإيجار الصافي " + n(f0(c.rent))) + " · القسط " + n(f0(c.inst))
        : "الإيجار الصافي " + n(f0(c.rent)) + " في الشهر") +
        (g ? " · <span class='gd'>ضمان " + n(g.pct + "%") + (g.base === "down" ? " على المقدّم = " + n(g.ofPrice.toFixed(1) + "%") + " من السعر" : " لمدة " + n(g.years) + " سنين") + "</span>" : "") +
      '</span>' +
      (x.demo ? '<span class="demo">مثال توضيحي</span>' : '') + '</a>';
  }

  /* ---------------- الوحدة ---------------- */
  function unit(x) {
    $("cView").hidden = false;
    var c = M.com.calc(x), v = M.com.verdict(c), g = c.guar;
    d.title = x.t + " · " + x.proj + " · مناطق";
    $("cCrumb").innerHTML = esc(x.r) + " · " + esc(x.d);
    $("cUse").textContent = x.use + (x.demo ? " · مثال توضيحي" : "");
    $("cName").innerHTML = M.bd(x.t) + ' <span style="color:var(--muted);font-weight:500">· ' + M.bd(x.proj) + '</span>';
    $("cMeta").innerHTML = M.qty(x.a, "م²") + " · " + M.qty(f0(x.p), "ج") + " (" + n(f0(x.p / x.a)) + " للمتر) · " +
      (c.months ? x.down + "% مقدّم على " + (c.months / 12) + " سنين" : "كاش") + " · " +
      (x.del === "فوري" ? "استلام فوري" : "الاستلام " + esc(x.del));

    if (c.cover == null) {
      $("cQ").textContent = "الوحدة دي بتجيب كام؟";
      $("cBig").textContent = c.yieldNet.toFixed(1) + "%";
      $("cBigU").textContent = "صافي في السنة";
      $("cCov").hidden = true;
    } else {
      M.countIn($("cBig"), c.cover * 100, function (q) { return Math.round(q) + "%"; });
      $("cBigU").textContent = g ? "من القسط بيغطيه دخل الوحدة" : "من القسط بيغطيه الإيجار";
      $("cCov").setAttribute("aria-label", "الإيجار بيغطي " + pc(c.cover) + " من القسط");
      $("cCov").innerHTML = '<div class="tr"><i class="' + v[1] + '" style="width:' + Math.min(100, c.cover * 100).toFixed(1) + '%"></i>' +
        '<span class="mk" style="right:100%"></span></div>' +
        '<div class="lb"><span>القسط ' + n(f0(c.inst)) + '</span><span>' + (g ? 'بيدخلك في المتوسط ' + n(f0(c.avgIn)) : 'الإيجار الصافي ' + n(f0(c.rent))) + '</span></div>';
    }
    $("cVd").className = "p3-vd " + v[1];
    $("cVd").textContent = v[0];
    $("cSay").innerHTML = M.com.say(c, f0) +
      (c.yieldNet < C.bankRate ? " والإيجار الصافي بيجيب " + n(c.yieldNet.toFixed(1) + "%") + " في السنة — أقل من أعلى شهادة (" + n(C.bankRate + "%") +
        ")، فالمكسب الباقي لازم ييجي من ارتفاع سعر الوحدة نفسها." : "");
    $("cMini").innerHTML =
      '<div><b>' + f0(c.pocket) + '</b><span>هتدفعه من جيبك لحد آخر قسط (المقدّم + اللي الإيجار مغطّاش)</span></div>' +
      '<div><b>' + pc(c.coveredShare) + '</b><span>من الأقساط كلها الوحدة دفعتها بنفسها' + (g ? ' (بالضمان والإيجار)' : '') + '</span></div>';

    /* سنة بسنة */
    var ys = c.years.filter(function (q) { return q.pay > 0 || q.income > 0; }).slice(0, 12);
    var mx = Math.max.apply(null, ys.map(function (q) { return Math.max(q.pay, q.income); })) || 1;
    $("cYrs").innerHTML = ys.map(function (q) {
      var inG = g && (q.y * 12 > g.start) && ((q.y - 1) * 12 < g.end);
      return '<div class="yr"><span class="y">سنة ' + n(q.y) + (q.y * 12 > c.delM && (q.y - 1) * 12 <= c.delM && c.delM ? ' <small>الاستلام</small>' : '') + '</span>' +
        '<span class="bs"><i class="pay" style="width:' + (q.pay / mx * 100).toFixed(1) + '%"></i>' +
        '<i class="inc' + (inG ? ' g' : '') + '" style="width:' + (q.income / mx * 100).toFixed(1) + '%"></i></span>' +
        '<span class="vs">' + n(f0(q.pay)) + '<small class="up">' + (q.income ? n(f0(q.income)) + (inG ? ' ضمان' : '') : '—') + '</small></span></div>';
    }).join("");

    /* الضمان */
    if (g) {
      $("gSec").hidden = false;
      $("gSub").innerHTML = "المعلن: " + n(g.pct + "%") + " في السنة على " + (g.base === "down" ? "المقدّم بس" : "سعر الوحدة") +
        "، لمدة " + n(g.years) + " سنين، من " + (x.guar.from === "signing" ? "التعاقد" : "الاستلام") + (x.op ? " — " + esc(x.op) : "") + ".";
      var line = function (op, k, val, cls) { return '<div' + (cls ? ' class="' + cls + '"' : '') + '><span><i>' + op + '</i>' + k + '</span><b>' + val + '</b></div>'; };
      $("gR").innerHTML =
        line("", "الضمان في الشهر", f0(g.monthly)) +
        line("", "يعني من سعر الوحدة في السنة", g.ofPrice.toFixed(1) + "%") +
        line("", "قيمته كلها النهارده", f0(g.pv) + " <small>(" + g.pvPct.toFixed(1) + "%)</small>", "tot") +
        line("−", "الإيجار اللي كان هييجي كده كده", f0(g.pv - g.extraPV)) +
        line("=", "قيمة الضمان الحقيقية", f0(g.extraPV) + " <small>(" + g.extraPct.toFixed(1) + "%)</small>", "tot sig");
      $("gSay").innerHTML = '<p>' + (g.extraPct < 0
        ? "<b>الضمان ده بيقيّدك.</b> الضمان بعد الاستلام (" + n(f0(g.monthly)) + ") أقل من الإيجار الحقيقي (" + n(f0(c.rent)) + ") — يعني لو الوحدة اتأجرت بسعر السوق كنت هتاخد أكتر."
        : g.afterDeliveryBelowRent
          ? "<b>نصه ميزة ونصه قيد.</b> قبل الاستلام الضمان فلوس زيادة، بس بعد الاستلام هو أقل من الإيجار الحقيقي (" + n(f0(c.rent)) + ")."
          : "<b>ميزة حقيقية، بس أصغر من المعلن.</b> من ال" + n(g.pvPct.toFixed(1) + "%") + " اللي شكلها خصم، " + n(g.extraPct.toFixed(1) + "%") +
            " بس هي اللي فوق الإيجار اللي كنت هتاخده كده كده. قارنها بخصم الكاش قبل ما تختار.") + '</p>';
    }

    /* الافتراضات */
    var li = function (k, s) { return '<li class="y"><b>·</b><span>' + k + '<small>' + s + '</small></span></li>'; };
    $("cAs").innerHTML =
      li("إيجار المتر " + n(f0(x.rentM)) + " في الشهر", "متوسط " + n(x.rentN) + " عقود إيجار لوحدات " + esc(x.use) + " قريبة في " + esc(x.d) + (x.demo ? " — مثال توضيحي لحد ما توصل العقود الحقيقية" : "")) +
      li("شواغر " + n(Math.round(c.vac * 100) + "%"), "شهرين تقريباً من كل سنة من غير مستأجر") +
      (g ? li("طول مدة الضمان بتاخد الضمان بس", "المشغّل هو اللي بيأجّر الوحدة — فالإيجار الحقيقي بيرجعلك بعد ما الضمان يخلص") : "") +
      (x.fee ? li("رسوم إدارة " + n(x.fee + "%"), x.op ? esc(x.op) : "من الإيجار") : "") +
      li("أعلى شهادة " + n(C.bankRate + "%"), "بيها بنحسب قيمة الضمان والأقساط النهارده");
  }

  /* ---------------- الحاسبة ---------------- */
  function calcBind() {
    var ids = ["kP", "kA", "kD", "kY", "kDel", "kR", "kF", "kG", "kGY", "kGB", "kGF"];
    var num = function (k) { var v = parseFloat(String($(k).value).replace(/[^\d.]/g, "")); return isNaN(v) ? 0 : v; };
    function run() {
      var x = { p: num("kP"), a: num("kA"), down: num("kD"), months: Math.round(num("kY") * 12), delY: num("kDel"),
        rentM: num("kR"), fee: num("kF"), disc: 0,
        guar: num("kG") && num("kGY") ? { pct: num("kG"), years: num("kGY"), base: $("kGB").value, from: $("kGF").value } : null };
      if (!x.p || !x.a) { $("kOut").innerHTML = '<p class="p3-empty">اكتب السعر والمساحة الأول.</p>'; return; }
      var c = M.com.calc(x), v = M.com.verdict(c), g = c.guar;
      $("kOut").innerHTML =
        '<div class="hd"><b class="' + v[1] + '">' + (c.cover == null ? c.yieldNet.toFixed(1) + "%" : pc(c.cover)) + '</b><span class="p3-vd ' + v[1] + '">' + v[0] + '</span></div>' +
        '<p>' + M.com.say(c, f0) + '</p>' +
        '<p>من جيبك لحد آخر قسط: ' + n(f0(c.pocket)) + ' · العائد الصافي ' + n(c.yieldNet.toFixed(1) + "%") + ' مقابل شهادة ' + n(C.bankRate + "%") + '</p>' +
        (g ? '<p>الضمان = ' + n(g.ofPrice.toFixed(1) + "%") + ' من السعر في السنة · قيمته الحقيقية فوق الإيجار: ' + n(f0(g.extraPV)) + ' (' + n(g.extraPct.toFixed(1) + "%") + ')</p>' : '');
    }
    ids.forEach(function (k) { $(k).addEventListener("input", run); $(k).addEventListener("change", run); });
    run();
  }
})(window, document);
