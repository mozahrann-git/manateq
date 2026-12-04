/* مناطق · حساب التجاري والإداري
   سؤال واحد: الوحدة بتسدّد نفسها؟ يعني الإيجار الحقيقي — من عقود
   إيجار وحدات زيها، مش من وعد المطوّر — بيغطي كام من القسط الشهري.
   والعائد المضمون بيتحسب بقيمته النهارده، زي التقسيط بالظبط. */
(function (w) {
  "use strict";
  var M = w.MQ;
  if (!M) return;
  var C = M.CONFIG;

  /* x: { p, a, disc, down, months, delY, rentM | rentTotal, fee, vac, guar } */
  function calc(x) {
    var r = C.bankRate / 100 / 12;
    var net = x.p * (1 - (x.disc || 0) / 100);
    var months = x.down >= 100 ? 0 : (x.months || 0);
    var down = months ? net * (x.down || 0) / 100 : net;
    var inst = months ? (net - down) / months : 0;
    var delM = Math.max(0, Math.round((x.delY || 0) * 12));
    var vac = x.vac != null ? x.vac : C.comVacancy;
    var fee = (x.fee || 0) / 100;
    var gross = x.rentTotal != null ? x.rentTotal : (x.rentM || 0) * x.a;      // إيجار الوحدة كلها في الشهر
    var rent = gross * (1 - vac) * (1 - fee);                                  // صافي بعد الشواغر والإدارة

    /* العائد المضمون: كام في الشهر، ومن إمتى لإمتى */
    var g = null;
    if (x.guar && x.guar.pct && x.guar.years) {
      var base = x.guar.base === "down" ? down : net;
      var gM = base * x.guar.pct / 100 / 12;
      var gStart = x.guar.from === "signing" ? 0 : delM;
      var gEnd = gStart + x.guar.years * 12, pv = 0;
      for (var k = 1; k <= x.guar.years * 12; k++) pv += gM / Math.pow(1 + r, gStart + k);
      g = { monthly: gM, start: gStart, end: gEnd, pv: pv, pvPct: pv / net * 100,
            ofPrice: gM * 12 / net * 100, base: x.guar.base, pct: x.guar.pct, years: x.guar.years };
    }

    /* شهر بشهر لحد ما الأقساط تخلص وسنتين بعد التسليم */
    var H = Math.max(months, delM + 24, 12), rows = [], pocket = down, paid = down, inc = 0;
    var payPV = down, incPV = 0;
    for (var m = 1; m <= H; m++) {
      var pay = m <= months ? inst : 0;
      var income = 0;
      if (g && m > g.start && m <= g.end) income = g.monthly;
      else if (m > delM) income = rent;
      pocket += Math.max(0, pay - income);
      paid += pay; inc += income;
      payPV += pay / Math.pow(1 + r, m); incPV += income / Math.pow(1 + r, m);
      rows.push({ m: m, pay: pay, income: income });
    }
    /* سنة بسنة للرسمة */
    var years = [];
    for (var y = 0; y < Math.ceil(H / 12); y++) {
      var s = rows.slice(y * 12, y * 12 + 12), py = 0, iy = 0;
      s.forEach(function (q) { py += q.pay; iy += q.income; });
      if (y === 0) py += down;
      years.push({ y: y + 1, pay: py, income: iy, delivered: (y + 1) * 12 > delM });
    }
    /* قيمة الضمان الحقيقية = اللي بياخده فوق الإيجار اللي كان هييجي كده كده */
    if (g) {
      var ex = 0;
      for (var q = g.start + 1; q <= g.end; q++) ex += (g.monthly - (q > delM ? rent : 0)) / Math.pow(1 + r, q);
      g.extraPV = ex; g.extraPct = ex / net * 100;
      g.afterDeliveryBelowRent = g.end > delM && g.monthly < rent;
    }
    /* التغطية = اللي بيدخلك فعلاً ÷ القسط، في شهور الأقساط اللي بعد الاستلام.
       طول مدة الضمان المشغّل هو اللي بيأجّر وإنت بتاخد الضمان بس — مش الإيجار. */
    var instAfter = Math.max(0, months - delM), got = 0;
    for (var t = delM + 1; t <= months; t++) got += rows[t - 1].income;
    var avgIn = instAfter ? got / instAfter : 0;
    var cover = inst && instAfter ? avgIn / inst : null;
    var coverFree = inst && instAfter ? rent / inst : null;      // لو الوحدة اتأجرت بسعر السوق من غير ضمان
    var yieldNet = rent * 12 / net * 100;                         // العائد الصافي على اللي دفعته
    return {
      net: net, down: down, inst: inst, months: months, delM: delM, rentGross: gross, rent: rent,
      vac: vac, fee: fee, guar: g, cover: cover, coverFree: coverFree, avgIn: avgIn, yieldNet: yieldNet, bank: C.bankRate,
      pocket: pocket, paid: paid, years: years, instAfter: instAfter,
      /* لحد آخر قسط: الإيجار (أو الضمان) غطّى كام من الأقساط */
      coveredShare: paid ? Math.min(1, (paid - pocket) / paid) : 0
    };
  }

  /* الحكم في كلمة */
  function verdict(c) {
    if (c.cover == null) {
      return c.yieldNet >= c.bank ? ["بتكسب أكتر من البنك", "o"] : ["أقل من البنك", "b"];
    }
    if (c.cover >= 1) return ["بتسدّد نفسها", "o"];
    if (c.cover >= 0.6) return ["بتسدّد أغلب القسط", "n"];
    return ["من جيبك", "b"];
  }

  /* الجملة اللي تحت الرقم */
  function say(c, f0) {
    var pct = function (v) { return Math.round(v * 100) + "%"; };
    if (c.cover == null) {
      return "مفيش أقساط بعد الاستلام. الإيجار الصافي بيجيب <bdi dir='ltr' class='n'>" + c.yieldNet.toFixed(1) +
        "%</bdi> في السنة من اللي دفعته — وأعلى شهادة <bdi dir='ltr' class='n'>" + c.bank + "%</bdi>.";
    }
    var n = function (v) { return "<bdi dir='ltr' class='n'>" + v + "</bdi>"; };
    var mixed = Math.abs(c.avgIn - c.rent) > 1;                  // الضمان غيّر الدخل عن الإيجار
    var what = mixed ? "اللي بيدخلك في المتوسط بعد الاستلام (" + n(f0(c.avgIn)) + " في الشهر " + (c.guar && Math.abs(c.avgIn - c.guar.monthly) < 1 ? "من الضمان" : "بالضمان والإيجار") + ")"
      : "الإيجار الصافي (" + n(f0(c.rent)) + " في الشهر)";
    var t = c.cover >= 1
      ? what + " أكبر من القسط (" + n(f0(c.inst)) + ") — الوحدة بتدفع قسطها وبيفضل معاك."
      : what + " بيغطي " + n(pct(c.cover)) + " من القسط (" + n(f0(c.inst)) + ") — والباقي " + n(f0(c.inst - c.avgIn)) +
        " في الشهر في المتوسط من جيبك لحد آخر قسط.";
    if (mixed && c.coverFree != null && c.coverFree - c.cover > 0.04)
      t += " <b>من غير الضمان</b> — لو أجّرتها إنت بسعر السوق — كانت هتغطي " + n(pct(c.coverFree)) + ". يعني بعد الاستلام الضمان بيقلّل دخلك الشهري مش بيزوّده.";
    return t;
  }

  M.com = { calc: calc, verdict: verdict, say: say };
})(window);
