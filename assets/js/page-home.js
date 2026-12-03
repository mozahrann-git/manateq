/* مناطق · الرئيسية
   سؤال واحد: عايز تستثمر فين؟ المنطقة بتفتح أحياءها، والحي بيفتح
   وحداته. الشريط اللي فوق بيقول من أول ثانية إن الأسعار هنا عايشة. */
(function (w, d) {
  "use strict";
  var M = w.MQ, D = M.D, f0 = M.f0, esc = M.esc;
  M.buildHeader("index.html");
  var $ = function (id) { return d.getElementById(id); };

  /* آخر حركة: أحدث خبر سعر من النهاردة */
  var hot = D.EVENTS.filter(function (e) {
    return e.d === "النهاردة" && /up2|disc|launch/.test(e.k) && e.h;
  })[0] || D.EVENTS[0];
  if (hot) {
    var live = $("live");
    live.innerHTML = '<span class="p3-dot" aria-hidden="true"></span>' +
      '<span class="tx">' + M.headline(hot) + '</span>' +
      (hot.t ? '<span class="tm">' + esc(hot.t) + '</span>' : '') +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="color:var(--muted)"><path d="M15 18l-6-6 6-6"/></svg>';
    live.setAttribute("aria-label", "آخر حركة في السوق: " + (hot.h || ""));
    live.hidden = false;
  }
  /* المناطق */
  $("regs").innerHTML = Object.keys(D.REGIONS).map(function (k) {
    var R = D.REGIONS[k], n = M.oppCount(k);
    return '<button class="p3-reg" type="button" data-r="' + esc(k) + '">' +
      '<span class="p3-art" style="margin:-14px -14px 8px;border:0;border-radius:13px 13px 0 0">' + M.art.region(k, { h: 130 }) + '</span>' +
      '<span class="nm">' + esc(k) + '</span>' +
      '<span class="pp"><b data-n="' + R.ppm + '">' + f0(R.ppm) + '</b> ج/م²</span>' +
      '<span class="ch"><bdi dir="ltr" class="n">' + M.pc(R.g30) + '</bdi> في 30 يوم</span>' +
      '<span class="p3-oc">' + (n ? '<b>' + M.oppWord(n) + '</b> دلوقتي' : 'مفيش فرص دلوقتي') + '</span>' +
      '</button>';
  }).join("");
  $("regs").addEventListener("click", function (e) {
    var b = e.target.closest("[data-r]");
    if (b) M.districtSheet(b.getAttribute("data-r"));
  });

  /* فرص الأسبوع: أكبر فرق تحت متوسط الحي، من كل المناطق */
  var opps = M.rankByValue(D.UNITS).filter(function (u) { return M.verdict(u)[0] === "فرصة"; });
  $("oppNote").innerHTML = "المتر فيها أقل من متوسط حيّها بـ<bdi dir='ltr' class='n'>" +
    Math.abs(M.CONFIG.rules.oppPct) + "%</bdi> أو أكتر، وورقها متراجع.";
  $("opps").innerHTML = opps.length ? opps.slice(0, 3).map(function (u) {
    var v = M.vsDistrict(u);
    return '<a class="p3-row" href="' + M.LINK.unit(u.id) + '">' +
      '<span class="p3-m"><span class="t"><span class="p3-vd o">فرصة</span><span>' + M.bd(u.t) + '</span></span>' +
      '<span class="s">' + esc(u.d) + ' · ' + M.qty(u.a, "م²") + ' · ' + M.qty(f0(u.p), "ج") +
        (u.del === "فوري" ? " · استلام فوري" : " · تسليم " + esc(u.del)) + '</span></span>' +
      '<span class="v o">' + M.pct0(v) + '</span></a>';
  }).join("") : '<p class="p3-empty">مفيش وحدة عدّت القاعدة الأسبوع ده. مناطق مبتعرضش فرصة من غير دليل.</p>';

  /* ---------------- الخريطة والمسارات ---------------- */
  var mReg = Object.keys(D.REGIONS)[0], goal = "all", budget = 0;
  $("mReg").innerHTML = Object.keys(D.REGIONS).map(function (k) {
    return '<button class="p3-chip" type="button" data-r="' + esc(k) + '" aria-pressed="' + (k === mReg) + '">' + esc(k) + '</button>';
  }).join("");
  $("goals").innerHTML = M.GOALS.map(function (g) {
    return '<button class="p3-goal" type="button" data-g="' + g[0] + '" aria-pressed="' + (g[0] === goal) + '"><b>' + g[1] +
      '</b><small>' + g[2] + '</small></button>';
  }).join("");
  $("budget").innerHTML = M.BUDGETS.map(function (b) { return '<option value="' + b[0] + '">' + b[1] + '</option>'; }).join("");
  var nm = w.NightMap("map", { region: mReg, onDistrict: function (x) { w.location.href = M.LINK.district(x); } });

  function press(host, attr, val) {
    host.querySelectorAll("[" + attr + "]").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute(attr) === val ? "true" : "false"); });
  }
  function render() {
    var list = M.goalList(M.unitsOf(mReg), goal, budget), all = goal === "all" && !budget;
    if (nm) nm.light(all ? null : list.map(function (u) { return u.id; }));
    var g = M.GOALS.filter(function (x) { return x[0] === goal; })[0];
    $("gCount").innerHTML = list.length
      ? "<b>" + list.length + "</b> " + (list.length === 1 ? "وحدة" : "وحدات") + " في " + esc(mReg) + (all ? "" : " بتناسب «" + g[1] + "»" + (budget ? " · " + M.BUDGETS.filter(function (b) { return b[0] === budget; })[0][1] : ""))
      : "مفيش وحدة في " + esc(mReg) + " بتناسب ده دلوقتي. جرّب ميزانية أكبر أو هدف تاني.";
    $("gList").innerHTML = list.slice(0, 4).map(function (u) {
      var vd = M.verdict(u), c = M.VDC[vd[0]], mt = M.goalMetric(u, goal);
      return '<a class="p3-row" href="' + M.LINK.unit(u.id) + '">' +
        '<span class="p3-m"><span class="t"><span class="p3-vd ' + c + '">' + vd[0] + '</span><span>' + M.bd(u.t) + '</span></span>' +
        '<span class="s">' + esc(u.d) + ' · ' + M.qty(u.a, "م²") + ' · ' + M.qty(f0(M.cost(u)), "ج") + '</span>' +
        (mt ? '<span class="mt">' + mt + '</span>' : '') + '</span>' +
        '<span class="v ' + c + '">' + M.pct0(M.vsDistrict(u)) + '</span></a>';
    }).join("");
    $("gAll").hidden = list.length <= 4;
    $("gAll").href = "units.html?r=" + encodeURIComponent(mReg) + (goal !== "all" ? "&goal=" + goal : "") + (budget ? "&b=" + budget : "");
    $("gAll").textContent = "شوف الـ" + list.length + " كلهم";
  }
  $("mReg").addEventListener("click", function (e) {
    var b = e.target.closest("[data-r]"); if (!b) return;
    mReg = b.getAttribute("data-r"); press(this, "data-r", mReg);
    if (nm) nm.setRegion(mReg);
    render();
  });
  $("goals").addEventListener("click", function (e) {
    var b = e.target.closest("[data-g]"); if (!b) return;
    goal = b.getAttribute("data-g"); press(this, "data-g", goal); render();
  });
  $("budget").addEventListener("change", function () { budget = +this.value; render(); });
  render();

  /* حركة: الأرقام بتعدّ، والأقسام بتظهر، والرسومات بتتبني */
  d.querySelectorAll(".p3-reg [data-n]").forEach(function (el) { M.countIn(el, +el.getAttribute("data-n"), f0); });
  M.markSections(); M.reveal(); M.artGo();

  /* لو جاي بـ ?r=منطقة (من لينك قديم) افتحله أحياءها */
  var r = M.qs("r");
  if (r && D.REGIONS[r]) setTimeout(function () { M.districtSheet(r); }, 200);
})(window, document);
