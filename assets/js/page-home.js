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
      '<span class="nm">' + esc(k) + '</span>' +
      '<span class="pp"><b>' + f0(R.ppm) + '</b> ج/م²</span>' +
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

  /* لو جاي بـ ?r=منطقة (من لينك قديم) افتحله أحياءها */
  var r = M.qs("r");
  if (r && D.REGIONS[r]) setTimeout(function () { M.districtSheet(r); }, 200);
})(window, document);
