/* مناطق · إزاي بنحكم؟
   الأرقام هنا مش مكتوبة باليد: بتتحسب من نفس الإعدادات ونفس
   المشروع اللي في الموقع، فلو القاعدة اتغيّرت الصفحة بتتغيّر معاها. */
(function (w, d) {
  "use strict";
  var M = w.MQ, D = M.D, C = M.CONFIG, R = C.rules, f0 = M.f0, esc = M.esc;
  M.buildHeader("method.html");
  var $ = function (id) { return d.getElementById(id); };

  $("bk").textContent = C.bankRate + "%";
  $("gd").textContent = C.goldRate + "%";

  /* مثال حقيقي من الموقع */
  var hit = M.projectById("VRN") || (function () {
    var r = Object.keys(D.PROJECTS)[0]; return { region: r, p: D.PROJECTS[r][0] };
  })();
  var p = hit.p, maint = p.base * p.maintPct / 100, tot = p.base + maint + (p.garage || 0);
  var ppm = tot / p.area, listPpm = p.base / p.area, base = M.districtPpm(hit.region, p.dist);
  var v = (ppm - base) / base * 100;
  function line(op, k, val, cls) {
    return '<div' + (cls ? ' class="' + cls + '"' : '') + '><span><i>' + op + '</i>' + k + '</span><b>' + val + '</b></div>';
  }
  $("rc").innerHTML =
    '<p class="hd">' + M.bd(p.nm) + ' · ' + M.qty(p.area, "م²") + '</p>' +
    line("", "السعر المعلن", f0(p.base)) +
    line("+", "وديعة الصيانة " + p.maintPct + "%", f0(maint)) +
    line("+", "الجراج", p.garage ? f0(p.garage) : "0") +
    line("+", "النادي", "0") +
    line("=", "التكلفة الحقيقية", f0(tot), "tot") +
    line("÷", "المساحة", '<bdi dir="ltr">' + p.area + '</bdi> م²') +
    line("=", "المتر الحقيقي", f0(ppm), "tot sig");
  $("rcSay").innerHTML = "المتر على السعر المعلن كان <bdi dir='ltr' class='n'>" + f0(listPpm) +
    "</bdi> — بس اللي هتدفعه فعلاً <bdi dir='ltr' class='n'><b>" + f0(ppm) + "</b></bdi> للمتر.";
  $("cmpSay").innerHTML = "متوسط " + esc(p.dist) + " <bdi dir='ltr' class='n'>" + f0(base) + "</bdi>. يبقى المتر هنا " +
    (v < 0 ? "أقل" : "أعلى") + " بـ<bdi dir='ltr' class='n " + (v < 0 ? "up" : "dn") + "'>" + Math.abs(Math.round(v)) + "%</bdi>" +
    " — وده اللي بيتحكم عليه، مش المتر المعلن.";

  /* التقسيط ليه تمن — نفس المشروع، أطول خطة بأقل مقدّم */
  $("bkAt").innerHTML = esc(C.bankNote || "") + " · " + M.bd(C.bankAsOf || "");
  var inst = p.plans.filter(function (x) { return x[5] !== "cash"; }).sort(function (a, b) { return a[1] - b[1]; })[0];
  var cashP = p.plans.filter(function (x) { return x[5] === "cash"; })[0];
  if (inst) {
    var x = M.pvPlan(p.base, inst[1], inst[2], inst[4]);
    var yrs = inst[2] % 12 ? inst[2] + " شهر" : inst[2] / 12 + " سنين";
    $("pv").innerHTML =
      '<p class="hd">' + M.bd(p.nm) + ' · ' + inst[1] + '% مقدّم على ' + yrs + '</p>' +
      line("", "المقدّم", f0(x.down)) +
      line("+", '<bdi dir="ltr">' + inst[2] + '</bdi> قسط × ' + f0(x.inst), f0(x.inst * inst[2])) +
      line("=", "هتدفع في المجموع", f0(x.net), "tot") +
      line("", "قيمتهم النهارده بعائد <bdi dir='ltr'>" + C.bankRate + "%</bdi>", f0(x.pv), "tot sig");
    $("pvSay").innerHTML = "يعني الـ<bdi dir='ltr' class='n'>" + f0(x.net) + "</bdi> اللي هتدفعهم على " + yrs + " قيمتهم النهارده <bdi dir='ltr' class='n'><b>" +
      f0(x.pv) + "</b></bdi> بس" + (cashP ? " — والكاش بعد خصم <bdi dir='ltr' class='n'>" + cashP[4] + "%</bdi> بـ<bdi dir='ltr' class='n'>" +
      f0(p.base * (1 - cashP[4] / 100)) + "</bdi>." : ".") + " ده لو الفلوس اللي هتفضل معاك هتتحط فعلاً في شهادة.";
  }
  var pm = M.moves(p).filter(function (m) { return m.type === "plan" && m.shift; }).pop();
  var AR = { Jan: "يناير", Feb: "فبراير", Mar: "مارس", Apr: "أبريل", May: "مايو", Jun: "يونيو",
             Jul: "يوليو", Aug: "أغسطس", Sep: "سبتمبر", Oct: "أكتوبر", Nov: "نوفمبر", Dec: "ديسمبر" };
  if (pm) $("pvShift").innerHTML = "زي " + M.bd(p.nm) + " في " + (AR[pm.date.split(" ")[1]] || M.bd(pm.date)) + ": " + M.bd(pm.text) +
    " — على المقسّط <bdi dir='ltr' class='n'>" + (pm.shift.inst > 0 ? "+" : "−") + Math.abs(pm.shift.inst).toFixed(1) + "%</bdi> بقيمة النهارده.";

  /* جرّب بنفسك */
  var tr = $("tr"), pt;
  tr.min = Math.round(base * 0.7 / 100) * 100;
  tr.max = Math.round(base * 1.3 / 100) * 100;
  tr.value = Math.round(ppm / 100) * 100;
  $("trL").innerHTML = "المتر الحقيقي — ومتوسط الحي <bdi dir='ltr' class='n'>" + f0(base) + "</bdi>";
  $("trM").innerHTML =
    '<div class="tr" aria-hidden="true"><i class="o"></i><i class="n"></i><i class="b"></i></div>' +
    '<div class="pt" aria-hidden="true"><b></b><i></i></div>' +
    '<div class="lb" aria-hidden="true"><span>فرصة</span><span>محايد</span><span>متضخّم</span></div>';
  pt = $("trM").querySelector(".pt");
  function draw() {
    var x = +tr.value, q = (x - base) / base * 100;
    var vd = q <= R.oppPct ? "فرصة" : q >= R.infPct ? "متضخّم" : "محايد";
    tr.setAttribute("aria-valuetext", f0(x) + " جنيه للمتر، " + M.pct0(q) + "، " + vd);
    $("trW").innerHTML = '<b class="' + M.VDC[vd] + '">' + vd + '</b><span><bdi dir="ltr" class="n">' + f0(x) +
      '</bdi> للمتر · <bdi dir="ltr" class="n">' + M.pct0(q) + '</bdi> عن الحي</span>';
    $("trM").setAttribute("aria-label", "مؤشر الحكم: " + vd + " عند " + M.pct0(q));
    pt.querySelector("b").textContent = M.pct0(q);
    pt.style.right = M.meterPos(q) + "%";
  }
  tr.addEventListener("input", draw);
  draw();

  M.markSections(); M.reveal();
})(window, document);
