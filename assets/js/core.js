/* ============================================================
   مناطق · المحرك
   الحسابات وقواعد الحكم والحركة. مفيش صفحة بتحسب لوحدها —
   كله بيمرّ من هنا، فالرقم واحد في كل مكان في الموقع.
   ============================================================ */
(function (w, d) {
  "use strict";
  var D = w.MQ_DATA, C = D.CONFIG;

  /* ---------- تنسيق ---------- */
  function f0(n) { return Math.round(n).toLocaleString("en-US"); }
  function pc(n) { return (n > 0 ? "+" : "") + n.toFixed(1) + "%"; }

  /* ---------- حسابات أساسية ---------- */
  // التكلفة الحقيقية = المعلن + وديعة الصيانة + الجراج + النادي
  function maintOf(u) { return u.maint ? u.p * u.maint / 100 : 0; }
  function known(u) { return { maint: u.maint !== null, club: u.club !== null, garage: u.garage !== null }; }
  function unknownCount(u) {
    var k = known(u);
    return (k.maint ? 0 : 1) + (k.club ? 0 : 1) + (k.garage ? 0 : 1);
  }
  function cost(u) { return u.p + maintOf(u) + (u.club || 0) + (u.garage || 0); }
  function realPpm(u) { return cost(u) / u.a; }
  function listedPpm(u) { return u.p / u.a; }

  // متوسط متر الحي — الأساس اللي بنقارن بيه، مش متوسط المنطقة
  function districtPpm(region, district) {
    var R = D.REGIONS[region];
    if (!R) return 30000;
    var row = R.districts.filter(function (x) { return x[0] === district; })[0];
    return row ? row[1] : R.ppm;
  }
  function vsDistrict(u) {
    var b = districtPpm(u.r, u.d);
    return (realPpm(u) - b) / b * 100;
  }
  // العائد الصافي = (الإيجار السنوي − إدارة وشواغر) ÷ التكلفة الحقيقية
  function capRate(u) {
    return u.rent ? (u.rent * 12 * (1 - C.vacancyMgmt)) / cost(u) * 100 : 0;
  }
  function liquidity(u) { return D.LIQUIDITY[u.d] || [null, 0]; }
  function growth(u) { return D.GROWTH[u.d] || 9; }

  // درجة المخاطرة من الأدلة وبنود التكلفة الناقصة
  function riskGrade(u) {
    var ok = 0, tot = u.docs.length;
    u.docs.forEach(function (x) { if (x[1]) ok++; });
    var unk = unknownCount(u);
    if (u.k === "resale" && ok === tot && unk === 0) return ["أ", "up", 92];
    if (ok === tot && unk <= 1) return ["ب", "wrn", 68];
    if (ok < tot) return ["ج", "dn", 34];
    return ["ب", "wrn", 60];
  }

  /* ---------- حكم مناطق · قواعد منشورة ----------
     فرصة  = أقل من متوسط الحي بـ5%+ (ولو التسليم مش فوري بيتكتب جنب الحكم)
     محايد  = بين −5% و+8%
     متضخّم = أعلى من متوسط الحي بـ8%+
     انتظر  = ورقة ناقصة أو إنجاز غير مرصود
  */
  function verdict(u) {
    var v = vsDistrict(u), r = riskGrade(u);
    if (r[0] === "ج") return ["انتظر", "n", "في ورقة ناقصة — الرقم مش المشكلة، الورق هو المشكلة."];
    if (v <= C.rules.oppPct && u.del === "فوري")
      return ["فرصة", "o", "أقل من متوسط " + u.d + " بـ" + Math.abs(v).toFixed(0) + "% واستلام فوري."];
    if (v <= C.rules.oppPct)
      return ["فرصة", "o", "أقل من متوسط " + u.d + " بـ" + Math.abs(v).toFixed(0) + "%، بس التسليم " + u.del + "."];
    if (v >= C.rules.infPct)
      return ["متضخّم", "b", "أعلى من متوسط " + u.d + " بـ" + v.toFixed(0) + "% من غير مبرر في الورق."];
    return ["محايد", "n", "قريب من متوسط " + u.d + " (" + pc(v) + ") — سعر سوق عادل، مش لقطة."];
  }

  /* ---------- سيناريو الاحتفاظ ---------- */
  /* سيناريو الاحتفاظ.
     الوحدة بتطلع من قيمتها في السوق (مساحتها × متوسط متر الحي)، مش من
     اللي دفعته فيها: الفرصة اللي أرخص من جيرانها بتكسب الفرق من يوم
     الشراء، والمتضخّمة بتخسره. والشهادة عائدها بيتصرف كل شهر، فمش
     بيتراكم — عائد بسيط. */
  function marketValue(u) { return u.a * districtPpm(u.r, u.d); }
  function scenario(u, years) {
    var y = years || C.holdYears, c = cost(u), g = growth(u);
    var mv = marketValue(u) || c;
    var rentTot = capRate(u) ? u.rent * 12 * (1 - C.vacancyMgmt) * y : 0;
    var endVal = mv * Math.pow(1 + g / 100, y);
    var gain = endVal - c;
    var holdCost = u.k === "resale" ? c * 0.01 * y : 0;
    var net = rentTot + gain - holdCost;
    return {
      years: y, cost: c, market: mv, edge: mv - c, growth: g, rentTot: rentTot, endVal: endVal, gain: gain,
      holdCost: holdCost, net: net, totalPct: net / c * 100,
      bankPct: C.bankRate * y,
      goldPct: (Math.pow(1 + C.goldRate / 100, y) - 1) * 100
    };
  }

  /* ---------- قيمة الفلوس النهارده ----------
     التقسيط ليه تمن: الفلوس اللي بتفضل معاك كانت هتجيب عائد في الشهادة.
     فكل قسط بيرجع لقيمته النهارده بعائد أعلى شهادة (بيتصرف شهري).
     الأقساط محسوبة شهرية ومتساوية بعد المقدّم. */
  function pvPlan(price, downPct, months, discPct, rate) {
    var r = (rate == null ? C.bankRate : rate) / 100 / 12;
    var net = price * (1 - (discPct || 0) / 100), dp = net * (downPct || 0) / 100;
    if (!months) return { net: net, pv: net, down: net, inst: 0 };
    var inst = (net - dp) / months, f = r ? (1 - Math.pow(1 + r, -months)) / r : months;
    return { net: net, pv: dp + inst * f, down: dp, inst: inst };
  }
  /* كل خطط المشروع: المجموع، وقيمته النهارده، والمتر بقيمة النهارده.
     الصيانة على سعر العقد بعد الخصم، والجراج زي ما هو. */
  function plansPV(p, price, area) {
    price = price || p.base; area = area || p.area;
    var rows = (p.plans || []).map(function (pl) {
      var x = pvPlan(price, pl[1], pl[2], pl[4]);
      var extra = (p.garage || 0) + x.net * (p.maintPct || 0) / 100;
      return { name: pl[0], down: pl[1], months: pl[2], disc: pl[4], cash: pl[5] === "cash",
        inst: x.inst, total: x.net + extra, pv: x.pv + extra, ppm: (x.pv + extra) / area, totalPpm: (x.net + extra) / area };
    });
    var best = rows.length ? Math.min.apply(null, rows.map(function (r) { return r.pv; })) : 0;
    rows.forEach(function (r) { r.best = r.pv === best; });
    return rows;
  }
  /* تغيير نظام السداد بسعر متر قديم وجديد: المقسّط والكاش كل واحد اتأثر بكام */
  function planShift(ppm0, ppm1, was, now) {
    var a = pvPlan(ppm0, was[0], was[1], 0).pv, b = pvPlan(ppm1, now[0], now[1], 0).pv;
    var c0 = ppm0 * (1 - (was[2] || 0) / 100), c1 = ppm1 * (1 - (now[2] || 0) / 100);
    return { inst: (b - a) / a * 100, cash: (c1 - c0) / c0 * 100 };
  }

  /* ---------- حركات المطوّر ----------
     المطوّر المصري مبينزّلش السعر — بيتحرك بأربع طرق، وكل حركة بنوعها. */
  var MOVE = {
    launch: ["إطلاق", "إطلاق مرحلة"],
    sales: ["مع المبيعات", "رفع مع المبيعات"],
    phase: ["مع الإنشاء", "رفع مع الإنشاء"],
    plan: ["نظام السداد", "تغيير نظام السداد"],
    hold: ["تثبيت", "تثبيت"]
  };
  function moves(p) {
    var h = p.hist || [];
    return h.map(function (e, i) {
      var prev = h[i - 1], ty = e[4] || (i === 0 ? "launch" : prev && e[1] > prev[1] ? "phase" : "hold");
      var m = { date: e[0], ppm: e[1], text: e[2], src: e[3], type: ty, x: e[5] || {},
        d: prev ? (e[1] - prev[1]) / prev[1] * 100 : 0 };
      if (ty === "plan" && m.x.was && m.x.now) m.shift = planShift(prev ? prev[1] : e[1], e[1], m.x.was, m.x.now);
      return m;
    });
  }

  /* ---------- المطابقة العكسية مع طلبات العملاء ----------
     5 شروط بأوزان معلنة. كل شرط بيرجع سببه — مفيش نسبة من غير سبب.
  */
  var W = { budget: 35, district: 25, area: 20, delivery: 10, need: 10 };
  function matchRequest(u, q) {
    var c = cost(u), rs = [], s = 0;
    var inB = c >= q.bmin * 0.95 && c <= q.bmax * 1.05;
    rs.push([inB, "الميزانية", inB ? f0(c) + " داخل المدى" : f0(c) + " بره مدى " + f0(q.bmin) + "–" + f0(q.bmax)]);
    if (inB) s += W.budget;

    var inD = q.dist.indexOf(u.d) >= 0;
    rs.push([inD, "الحي", inD ? u.d : "طلب " + q.dist.join(" أو ")]);
    if (inD) s += W.district;

    var inA = u.a >= q.amin && u.a <= q.amax;
    rs.push([inA, "المساحة", inA ? u.a + " م²" : u.a + " م² مقابل " + q.amin + "–" + q.amax]);
    if (inA) s += W.area;

    var inDel = q.del === "فوري" ? u.del === "فوري" : true;
    rs.push([inDel, "التسليم", inDel ? u.del : "طلب استلام فوري"]);
    if (inDel) s += W.delivery;

    var cr = capRate(u), nd = q.need === "عائد" ? cr >= 8 : true;
    rs.push([nd, q.need === "عائد" ? "العائد" : "الغرض",
      q.need === "عائد" ? (cr ? cr.toFixed(1) + "%" : "مفيش إيجار قبل التسليم") : "سكن"]);
    if (nd) s += W.need;

    return { score: s, reasons: rs };
  }
  function matchesFor(u, min) {
    return D.POOL.map(function (q) { return { q: q, m: matchRequest(u, q) }; })
      .filter(function (x) { return x.m.score >= (min || 45); })
      .sort(function (a, b) { return b.m.score - a.m.score; });
  }

  /* ---------- قوائم جاهزة ---------- */
  function unitsOf(region) {
    return D.UNITS.filter(function (u) { return !region || region === "الكل" || u.r === region; });
  }
  function rankByValue(list) {
    return list.slice().sort(function (a, b) { return vsDistrict(a) - vsDistrict(b); });
  }
  function opportunities(region) {
    return rankByValue(unitsOf(region)).filter(function (u) { return verdict(u)[0] === "فرصة"; });
  }
  function unitById(id) { return D.UNITS.filter(function (u) { return u.id === id; })[0]; }
  function projectById(id) {
    var out = null;
    Object.keys(D.PROJECTS).forEach(function (r) {
      D.PROJECTS[r].forEach(function (p) { if (p.id === id) out = { region: r, p: p }; });
    });
    return out;
  }


  /* ---------- قوائم حسب الحي والمطوّر ---------- */
  function unitsInDistrict(dist) {
    return D.UNITS.filter(function (u) { return u.d === dist; });
  }
  function projectsInDistrict(dist) {
    var out = [];
    Object.keys(D.PROJECTS).forEach(function (r) {
      D.PROJECTS[r].forEach(function (p) { if (p.dist === dist) out.push({ region: r, p: p }); });
    });
    return out;
  }
  function developerByName(nm) {
    var out = null;
    Object.keys(D.DEVS).forEach(function (r) {
      D.DEVS[r].forEach(function (x) { if (x.nm === nm) out = { region: r, dev: x }; });
    });
    return out;
  }
  function projectsOfDeveloper(nm) {
    var out = [];
    Object.keys(D.PROJECTS).forEach(function (r) {
      D.PROJECTS[r].forEach(function (p) { if (p.dev === nm) out.push({ region: r, p: p }); });
    });
    return out;
  }
  function unitsOfDeveloper(nm) {
    var short = nm.split(" ")[0];
    return D.UNITS.filter(function (u) { return u.dev === nm || (u.dev && nm.indexOf(u.dev) === 0) || u.dev === short; });
  }
  /* سلوك المطوّر السعري: بيرفع إمتى، وبكام، وبيلعب في نظام السداد ولا لأ */
  function priceBehaviour(nm) {
    var out = { launch: 0, sales: 0, phase: 0, plan: 0, hold: 0, raises: [], plans: [], span: [], moves: 0, last: null };
    projectsOfDeveloper(nm).forEach(function (x) {
      var ms = moves(x.p);
      ms.forEach(function (m, i) {
        if (i === 0) return;
        out.moves++;
        out[m.type] = (out[m.type] || 0) + 1;
        if ((m.type === "sales" || m.type === "phase") && m.d > 0) out.raises.push(m.d);
        if (m.type === "plan" && m.shift) out.plans.push({ p: x.p, m: m });
        if (!out.last || m.date > out.last.date) out.last = { p: x.p, m: m };
      });
      if (ms.length > 1) out.span.push((ms[ms.length - 1].ppm - ms[0].ppm) / ms[0].ppm * 100);
    });
    out.avgRaise = out.raises.length ? out.raises.reduce(function (a, b) { return a + b; }, 0) / out.raises.length : 0;
    out.avgSpan = out.span.length ? out.span.reduce(function (a, b) { return a + b; }, 0) / out.span.length : 0;
    return out;
  }
  /* الأحياء المجاورة في نفس المنطقة */
  function siblingDistricts(region, dist) {
    var R = D.REGIONS[region];
    if (!R) return [];
    return R.districts.filter(function (x) { return x[0] !== dist; });
  }
  function regionOfDistrict(dist) {
    var info = D.DISTRICT_INFO && D.DISTRICT_INFO[dist];
    if (info) return info.region;
    var found = null;
    Object.keys(D.REGIONS).forEach(function (r) {
      D.REGIONS[r].districts.forEach(function (x) { if (x[0] === dist) found = r; });
    });
    return found;
  }
  function districtRow(region, dist) {
    var R = D.REGIONS[region];
    if (!R) return null;
    return R.districts.filter(function (x) { return x[0] === dist; })[0] || null;
  }
  /* لينكات موحّدة — عشان مفيش صفحة تخترع مسار بنفسها */
  var LINK = {
    district: function (dist) { return "district.html?d=" + encodeURIComponent(dist); },
    developer: function (nm) { return "developer.html?dev=" + encodeURIComponent(nm); },
    project: function (id) { return "projects.html?p=" + encodeURIComponent(id); },
    unit: function (id) { return "units.html?u=" + encodeURIComponent(id); }
  };
  function qs(name) { return new URLSearchParams(w.location.search).get(name); }


  /* ============================================================
     طبقات الوصول
     ------------------------------------------------------------
     مفتوح للكل : صورة السوق، الخريطة، كلمة الحكم وسببها، المنهجية
     بعد تسجيل : الأرقام اللي بتخليك تتحرك — التكلفة، المتر، العائد، السيناريو، الأدلة
     اشتراك    : أدوات البروكر — الجروبات مترجمة، سجل الأسعار، مطابقة عملائه

     القاعدة: مبنخبّيش حكم ولا سبب. بنخبّي الرقم اللي بتتصرف بيه.
     ============================================================ */
  var TIERS = { guest: 0, member: 1, pro: 2, admin: 3 };
  function tier() {
    try { return localStorage.getItem("mq_tier") || "guest"; } catch (e) { return "guest"; }
  }
  function setTier(t) {
    try { localStorage.setItem("mq_tier", t); } catch (e) {}
    try { d.body.setAttribute("data-tier", t); } catch (e) {}
  }
  function can(need) { return TIERS[tier()] >= TIERS[need || "member"]; }

  /* الأرقام كلها مفتوحة للكل.
     مناطق بتنشر الحساب ومصدره — وتخبية الرقم اللي الزائر هيتصرف بيه
     بتناقض ده. الدخول بقى مطلوب في مكانين بس: سيناريو 5 سنين،
     وأدوات البروكر. الدالة سايبة عشان الصفحات متتغيّرش. */
  function val(text) { return String(text); }

  /* نافذة التسجيل */
  /* ============================================================
     شاشة الدخول
     مفيش عروض ولا أسعار هنا — ده دخول وبس. البروكر بيدخل بحسابه.
     ============================================================ */
  function gateModal(need) {
    if (d.querySelector(".gate.lgate")) return;
    need = need || "member";
    var role = need === "pro" ? "pro" : "member";
    var el = d.createElement("div");
    el.className = "gate lgate";
    el.innerHTML =
      '<div class="gbox lbox" role="dialog" aria-modal="true" aria-label="تسجيل الدخول">' +
      '<button class="gx" type="button" aria-label="إغلاق">✕</button>' +
      '<p class="lbl">MANATEQ · دخول</p>' +
      '<h2 id="gH">' + (role === "pro" ? "دخول البروكرز" : "سجّل دخولك") + '</h2>' +
      '<p class="gnote" id="gN">' + gnote(role) + '</p>' +
      '<div class="seg lseg" id="gRole">' +
        '<button type="button" data-v="member" aria-pressed="' + (role === "member") + '">مستثمر أو مشتري</button>' +
        '<button type="button" data-v="pro" aria-pressed="' + (role === "pro") + '">بروكر</button>' +
      '</div>' +
      '<label class="glab" for="gphone">رقم الواتساب</label>' +
      '<input id="gphone" class="ginp" type="tel" inputmode="numeric" placeholder="01xxxxxxxxx" autocomplete="tel">' +
      '<button class="b1 gbtn" type="button">دخول</button>' +
      '<p class="gfine">مبنبعتش إعلانات. بنبعت لما تنزل وحدة مطابقة لطلبك بس.</p>' +
      '</div>';
    d.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("in"); });

    function close() { el.classList.remove("in"); d.removeEventListener("keydown", esc); setTimeout(function () { el.remove(); }, 220); }
    function esc(e) { if (e.key === "Escape") close(); }
    el.querySelector(".gx").onclick = close;
    el.onclick = function (e) { if (e.target === el) close(); };
    d.addEventListener("keydown", esc);

    el.querySelector("#gRole").addEventListener("click", function (e) {
      var b = e.target.closest("[data-v]"); if (!b) return;
      role = b.dataset.v;
      this.querySelectorAll("button").forEach(function (x) {
        x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      el.querySelector("#gH").textContent = role === "pro" ? "دخول البروكرز" : "سجّل دخولك";
      el.querySelector("#gN").textContent = gnote(role);
    });

    var inp = el.querySelector(".ginp");
    setTimeout(function () { inp.focus(); }, 120);
    el.querySelector(".gbtn").onclick = function () {
      if (!/^0?1[0-9]{9}$/.test(inp.value.replace(/\s/g, ""))) {
        inp.classList.add("bad"); inp.focus();
        setTimeout(function () { inp.classList.remove("bad"); }, 900);
        return;
      }
      setTier(role);
      close();
      setTimeout(function () { w.location.reload(); }, 240);
    };
  }
  function gnote(role) {
    return role === "pro"
      ? "أدوات البروكر: مطابقة عملائك بالوحدات أول ما تنزل، والفيد مترجم للعميل."
      : "كل الأرقام والأحكام مفتوحة من غير دخول. الدخول بيفتح سيناريو 5 سنين ويخلّينا نبلّغك لما تنزل وحدة مطابقة لطلبك.";
  }

  /* ============================================================
     البلوكات المطويّة — عنوان بس، وبيكبر ناحيتك لما تضغط
     الصفحة تبقى فهرس يختار منه الزائر، مش حيطة بيعدّي عليها.
     ============================================================ */
  /* ----- أثر الزائر -----
     بنفتكر هو فتح إيه على جهازه هو، عشان نعلّم على اللي بعده.
     قاعدة واحدة: علامة واحدة بس في الصفحة في أي لحظة — أكتر من كده
     بتبقى ضوضاء مش إرشاد. ومش بترجع لحاجة فتحها قبل كده أبداً. */
  /* المفتاح بإسم الصفحة — كل صفحة رحلتها لوحدها، ومينفعش بلوك
     في الرئيسية يتحسب مفتوح في صفحة الحي لمجرد إن اسمه زيه */
  var PG = (w.location.pathname.split("/").pop() || "index.html").replace(".html", "");
  var SEEN = "mq_seen_" + PG, LASTZ = "mq_lastz_" + PG;
  function seen() { try { return JSON.parse(w.localStorage.getItem(SEEN) || "[]") || []; } catch (e) { return []; } }
  function seenAdd(id) {
    try {
      var a = seen();
      if (a.indexOf(id) < 0) { a.push(id); w.localStorage.setItem(SEEN, JSON.stringify(a)); }
      w.localStorage.setItem(LASTZ, id);
    } catch (e) {}
  }
  function lastZ() { try { return w.localStorage.getItem(LASTZ) || ""; } catch (e) { return ""; } }

  function trail(root) {
    var cards = (root || d).querySelectorAll(".zc");
    if (!cards.length) return;
    var done = seen(), last = lastZ(), li = -1, i, open = [];
    for (i = 0; i < cards.length; i++) {
      cards[i].classList.remove("hint");
      if (cards[i].id === last) li = i;
      if (cards[i].hidden) continue;
      if (done.indexOf(cards[i].id) < 0) open.push(i);
    }
    if (!open.length) return;                 /* شاف كل حاجة — خلاص، مفيش علامات تاني */
    var next = -1;
    for (i = 0; i < open.length; i++) if (open[i] > li) { next = open[i]; break; }
    if (next < 0) next = open[0];             /* وصل لآخر الصفحة؟ نرجّعه لأول حاجة فاتته */
    cards[next].classList.add("hint");
  }

  function zoomInit(root) {
    /* بلوك معلّم data-hide مبيظهرش خالص لغير أهله — مش بيظهر مقفول
       ولا بيعرض اشتراك. اللي مش ليه، مش موجود. */
    var hid = (root || d).querySelectorAll(".zc[data-need][data-hide]");
    for (var k = 0; k < hid.length; k++) {
      hid[k].hidden = !can(hid[k].getAttribute("data-need"));
    }
    var hs = (root || d).querySelectorAll(".zch:not([data-zb])");
    for (var i = 0; i < hs.length; i++) bindZoom(hs[i]);
    trail(root);
  }
  function bindZoom(h) {
    h.setAttribute("data-zb", "1");
    var card = h.closest(".zc");
    h.addEventListener("click", function () { toggleZoom(card, h); });
  }
  var ZBAR = 62;   /* ارتفاع الشريط اللاصق */

  /* بيثبّت العنوان تحت عين القارئ طول مدة الطي/الفتح — عشان الصفحة
     متهربش من تحته لما ارتفاعها يتغيّر. */
  function pinHead(h, ms) {
    var target = h.getBoundingClientRect().top, t0 = Date.now();
    (function step() {
      var dy = h.getBoundingClientRect().top - target;
      if (Math.abs(dy) > .5) w.scrollBy(0, dy);
      if (Date.now() - t0 < ms) requestAnimationFrame(step);
    })();
  }

  function toggleZoom(card, h) {
    var need = card.getAttribute("data-need");
    if (need && !can(need) && !card.classList.contains("open")) {
      gateModal(need);                 /* طلب يفتحها؟ يبقى وقت الدخول */
      return;
    }
    var open = card.classList.contains("open");

    function flip() {
      if (open) {
        /* البلوكات اللي في آخر الصفحة: لما تتقفل الصفحة بتقصر فجأة
           والمتصفح بيشد السكرول لفوق غصب. بنقفل ارتفاع الصفحة مؤقتاً
           عشان العنوان يفضل مكانه، وبعدين ننزل للمكان الصح بهدوء. */
        var lock = d.documentElement.scrollHeight;
        var hOpen = card.getBoundingClientRect().height;
        d.body.style.minHeight = lock + "px";
        card.classList.remove("open");
        h.setAttribute("aria-expanded", "false");
        setTimeout(function () {
          /* بنحسب الارتفاع الطبيعي حسابياً — ممنوع نقيسه بفك القفل،
             لأن المتصفح بيشد السكرول في نفس اللحظة اللي بيعيد فيها الحساب */
          var nat = lock - (hOpen - card.getBoundingClientRect().height);
          if (RM || nat >= lock - 1) { d.body.style.minHeight = ""; return; }
          /* الصفحة بتقصر بالتدريج بدل ما تقصر فجأة — فالمتصفح بيسحب
             السكرول بهدوء مع الحركة، والقارئ مبيتنططش */
          void d.body.offsetHeight;
          d.body.classList.add("zshrink");
          d.body.style.minHeight = nat + "px";
          setTimeout(function () {
            d.body.classList.remove("zshrink");
            d.body.style.minHeight = "";
          }, 560);
        }, RM ? 10 : 660);
      } else {
        card.classList.add("open");
        h.setAttribute("aria-expanded", "true");
        card.classList.remove("hint");
        if (card.id) { seenAdd(card.id); trail(); }
        reveal(card);
        /* الخريطة وأي حاجة بتتقاس لازم تتقاس من تاني بعد ما المكان يفتح */
        setTimeout(function () { w.dispatchEvent(new Event("resize")); }, 70);
        setTimeout(function () { w.dispatchEvent(new Event("resize")); }, 500);
        /* بعد ما الحركة تهدى: لو البلوك طالع برّه الشاشة، نرفع العنوان
           تحت الشريط عشان يبان أكبر قدر منه — حركة واحدة هادية مش نطة */
        if (!RM) setTimeout(function () {
          var hr = h.getBoundingClientRect(), cr = card.getBoundingClientRect();
          if (cr.bottom > w.innerHeight && hr.top > ZBAR + 20) {
            w.scrollBy({ top: hr.top - (ZBAR + 14), behavior: "smooth" });
          }
        }, 700);
      }
      if (!RM) pinHead(h, 640);
    }

    if (RM) { flip(); return; }
    /* العنوان بره الشاشة أو ملزوق في الشريط؟ نوديه مكان مريح الأول */
    var top = h.getBoundingClientRect().top;
    if (top < ZBAR + 10 || top > w.innerHeight - 120) {
      w.scrollBy({ top: top - (ZBAR + 14), behavior: "smooth" });
      setTimeout(flip, 340);
    } else flip();
  }

  /* ============================================================
     منتقي المنطقة المنبثق
     المناطق والمشاريع والوحدات كلهم بيبدأوا من نفس السؤال: أنهي منطقة؟
     فبدل ما الزائر يدخل الصفحة ويدوّر على المنتقي، بيختار الأول.
     ============================================================ */
  var REGPAGES = { "index.html": "المناطق", "projects.html": "المشاريع", "units.html": "الوحدات" };

  function regionModal(page) {
    if (d.querySelector(".gate.rgate")) return;
    var label = REGPAGES[page] || "المناطق";
    var here = (w.location.pathname.split("/").pop() || "index.html") === page;
    var now = qs("r");

    var el = d.createElement("div");
    el.className = "gate rgate";
    el.innerHTML =
      '<div class="gbox rbox" role="dialog" aria-modal="true" aria-label="اختار المنطقة">' +
      '<button class="gx" type="button" aria-label="إغلاق">✕</button>' +
      '<p class="lbl">MANATEQ · ' + label + '</p>' +
      '<h2>أنهي منطقة؟</h2>' +
      '<p class="gnote">' +
        (page === "index.html" ? "هتشوف أحياءها، والمتر في كل حي، وفين الفرص دلوقتي."
         : page === "projects.html" ? "هتشوف مشاريع المنطقة دي بس — كل مشروع بسعر متره الحقيقي مقابل حيّه."
         : "هتشوف الوحدات المرصودة في المنطقة دي بس — كل وحدة بحكمها وسبب حكمها.") +
      '</p>' +
      '<div class="picker rpick">' + Object.keys(D.REGIONS).map(function (k) {
        var z = D.REGIONS[k];
        return '<button class="pk" type="button" data-r="' + k + '" aria-pressed="' +
          (here && now === k) + '">' +
          '<span class="nm">' + k + '</span><span class="pp">' + f0(z.ppm) + '</span>' +
          '<span class="mt"><span>ج.م/م²</span><span class="' + (z.g30 >= 0 ? "up" : "dn") + '">' +
          pc(z.g30) + ' · 30ي</span></span></button>';
      }).join("") + '</div>' +
      '<p class="gfine">كل رقم هنا متوسط المنطقة. المقارنة الحقيقية بتحصل على مستوى الحي جوه.</p>' +
      '</div>';
    d.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("in"); });

    function close() {
      el.classList.remove("in");
      d.removeEventListener("keydown", esc);
      setTimeout(function () { el.remove(); }, 220);
    }
    function esc(e) { if (e.key === "Escape") close(); }
    el.querySelector(".gx").onclick = close;
    el.onclick = function (e) { if (e.target === el) close(); };
    d.addEventListener("keydown", esc);
    setTimeout(function () { var f = el.querySelector(".pk"); if (f) f.focus(); }, 120);

    el.querySelector(".rpick").addEventListener("click", function (e) {
      var b = e.target.closest("[data-r]");
      if (!b) return;
      var r = b.dataset.r;
      /* نفس الصفحة ونفس المنطقة؟ مفيش داعي نعيد التحميل */
      if (page === "index.html") { close(); setTimeout(function () { districtSheet(r); }, 230); return; }
      if (here && now === r) { close(); return; }
      w.location.href = page + "?r=" + encodeURIComponent(r);
    });
  }

  /* بيمسك ضغطة التبويب قبل ما ينتقل — وبيسيب الـ ctrl/⌘ click يفتح تاب جديد زي ما هو */
  function bindRegionTabs(host) {
    if (!host) return;
    host.addEventListener("click", function (e) {
      var a = e.target.closest(".tabs a");
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      var page = (a.getAttribute("href") || "").split("?")[0];
      if (!REGPAGES[page]) return;
      e.preventDefault();
      regionModal(page);
    });
  }

  /* الدخول في مكان واحد: الشريط العلوي. مفيش بانر ولا عروض. */
  function authBtn() {
    var t = tier();
    if (t === "guest") return '<button class="au" type="button" data-gate="member">دخول</button>';
    var lab = t === "pro" ? "بروكر" : t === "admin" ? "أدمن" : "مسجّل";
    return '<span class="au on"><b>' + lab + '</b>' +
      '<button type="button" data-signout aria-label="خروج">خروج</button></span>';
  }

  /* أي ضغطة على رقم مقفول أو زر بوابة بتفتح النافذة */
  function bindGate() {
    d.addEventListener("click", function (e) {
      var g = e.target.closest("[data-gate]");
      if (g) { e.preventDefault(); gateModal(g.getAttribute("data-gate")); return; }
      var l = e.target.closest(".lk");
      if (l) { e.preventDefault(); gateModal(l.getAttribute("data-need") || "member"); return; }
      if (e.target.closest("[data-signout]")) { setTier("guest"); w.location.reload(); }
      if (e.target.closest("[data-hidebar]")) {
        var bar = d.querySelector("[data-tierbar]");
        if (bar) bar.hidden = true;
        try { localStorage.setItem("mq_barhid", "1"); } catch (e2) {}
      }
    });
    d.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var l = e.target.closest && e.target.closest(".lk");
      if (l) { e.preventDefault(); gateModal(l.getAttribute("data-need") || "member"); }
    });
  }

  /* ---------- الحركة ---------- */
  var RM = w.matchMedia && w.matchMedia("(prefers-reduced-motion:reduce)").matches;
  var ease = function (t) { return 1 - Math.pow(1 - t, 3); };

  function count(el, to, fmt, ms) {
    if (!el) return;
    if (RM) { el.textContent = fmt(to); return; }
    var from = el._v || 0; el._v = to;
    var t0 = null, dur = ms || 900;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      el.textContent = fmt(from + (to - from) * ease(k));
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var IO = ("IntersectionObserver" in w) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      if (e.target.dataset && e.target.dataset.count) {
        count(e.target, +e.target.dataset.count, f0, 1100);
      }
      IO.unobserve(e.target);
    });
  }, { threshold: 0, rootMargin: "0px 0px -24px 0px" }) : null;

  /* أي حاجة قريبة من الشاشة بتتفتح على طول — ومفيش حاجة بتفضل مخفية
     لو المتصفح اتأخر أو المراقب مشتغلش. الحركة زينة، والمحتوى أهم. */
  function showNow(el) { el.classList.add("in"); if (IO) { try { IO.unobserve(el); } catch (e) {} } }
  function reveal(root) {
    var ns = (root || d).querySelectorAll("[data-rv]:not(.in)");
    for (var i = 0; i < ns.length; i++) {
      var el = ns[i];
      if (RM || !IO) { el.classList.add("in"); continue; }
      var r = el.getBoundingClientRect();
      if (r.top < w.innerHeight * 1.35) showNow(el);   // في الشاشة أو قريب منها
      else IO.observe(el);
    }
    clearTimeout(reveal._t);
    reveal._t = setTimeout(function () {               // شبكة أمان
      var rest = (root || d).querySelectorAll("[data-rv]:not(.in)");
      for (var j = 0; j < rest.length; j++) {
        if (rest[j].getBoundingClientRect().top < w.innerHeight * 2.2) showNow(rest[j]);
      }
    }, 1400);
  }
  /* ولو المستخدم سكرول بسرعة، نلحق اللي فات */
  w.addEventListener("scroll", function () {
    if (reveal._s) return;                              /* كل 90ms أثناء السكرول، مش بعد ما يقف بس */
    reveal._s = setTimeout(function () {
      reveal._s = 0;
      var ns = d.querySelectorAll("[data-rv]:not(.in)");
      for (var i = 0; i < ns.length; i++) {
        if (ns[i].getBoundingClientRect().top < w.innerHeight * 1.2) showNow(ns[i]);
      }
    }, 90);
  }, { passive: true });
  function onSeen(el, fn) {
    if (RM || !IO || !el) { fn(); return; }
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { fn(); o.disconnect(); } });
    }, { threshold: 0.3 });
    o.observe(el);
  }
  function stagger(host) {
    if (!host) return;
    var c = host.children;
    for (var i = 0; i < c.length; i++) c[i].style.setProperty("--i", i);
  }
  function growBars(root) {
    requestAnimationFrame(function () {
      var b = (root || d).querySelectorAll("[data-w]");
      for (var i = 0; i < b.length; i++) b[i].style.width = b[i].dataset.w + "%";
    });
  }
  function swap(el) { if (!el) return; el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); }

  function sparkPath(a, w2, h, p) {
    var mn = Math.min.apply(null, a), mx = Math.max.apply(null, a), rg = (mx - mn) || 1;
    return a.map(function (v, i) {
      var x = (i / ((a.length - 1) || 1)) * w2, y = h - p - ((v - mn) / rg) * (h - p * 2);
      return (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    }).join(" ");
  }
  function sparkPoints(a, w2, h, p) {
    var mn = Math.min.apply(null, a), mx = Math.max.apply(null, a), rg = (mx - mn) || 1;
    return a.map(function (v, i) {
      return { x: (i / ((a.length - 1) || 1)) * w2, y: h - p - ((v - mn) / rg) * (h - p * 2) };
    });
  }
  function drawSpark(svg, series, w2, h, pad, withPoints) {
    if (!svg) return;
    var dPath = sparkPath(series, w2, h, pad);
    var html = '<path class="fl" d="' + dPath + ' L' + w2 + ' ' + h + ' L0 ' + h + ' Z" fill="rgba(255,122,26,.10)"/>' +
      '<path class="ln" d="' + dPath + '" fill="none" stroke="#FF7A1A" stroke-width="1.8" vector-effect="non-scaling-stroke"/>';
    if (withPoints) {
      html += sparkPoints(series, w2, h, pad).map(function (q, i) {
        return '<circle class="pt" cx="' + q.x.toFixed(1) + '" cy="' + q.y.toFixed(1) +
          '" r="2.6" fill="#07090C" stroke="#FF7A1A" stroke-width="1.6" vector-effect="non-scaling-stroke"' +
          ' style="animation-delay:' + (0.35 + i * 0.13) + 's"/>';
      }).join("");
    }
    svg.innerHTML = html;
    try {
      var ln = svg.querySelector(".ln");
      ln.style.setProperty("--L", ln.getTotalLength() + "px");
    } catch (e) { /* بعض المتصفحات القديمة */ }
  }


  /* ============================================================
     الطبقات — تقليل النص بالنقر
     ------------------------------------------------------------
     كل مربع بيبان بعنوانه ورقمه بس. كل نقرة بتفتح طبقة زيادة،
     وعدد الطبقات بييجي من محتوى المربع نفسه مش من رقم ثابت —
     عشان مفيش نقرة تطلع فاضية. وفي آخر طبقة بيظهر شريط
     «فتح بالكامل» بعرض المربع.
     ============================================================ */
  function peelInit(root) {
    var boxes = (root || d).querySelectorAll(".peel:not([data-ready])");
    for (var i = 0; i < boxes.length; i++) (function (box) {
      var ls = box.querySelectorAll("[data-l]");
      var max = 0;
      for (var j = 0; j < ls.length; j++) max = Math.max(max, +ls[j].getAttribute("data-l"));
      box.setAttribute("data-max", max);
      box.setAttribute("data-lv", "0");
      box.setAttribute("data-ready", "1");
      if (max > 0) {
        box.setAttribute("tabindex", "0");
        box.setAttribute("role", "button");
        box.setAttribute("aria-expanded", "false");
        var h = d.createElement("span");
        h.className = "peelhint";
        h.innerHTML = '<i class="pdots"><b></b>' + (max > 1 ? '<b></b>' : '') + (max > 2 ? '<b></b>' : '') + '</i>' +
          '<span>اضغط للتفاصيل</span>';
        box.appendChild(h);
      }
      function open(n) {
        var lv = Math.min(max, n);
        box.setAttribute("data-lv", lv);
        box.setAttribute("aria-expanded", lv > 0 ? "true" : "false");
        var dots = box.querySelectorAll(".pdots b");
        for (var k = 0; k < dots.length; k++) dots[k].classList.toggle("on", k < lv);
        var hint = box.querySelector(".peelhint span");
        if (hint) hint.textContent = lv >= max ? "" : (lv ? "كمّل" : "اضغط للتفاصيل");
      }
      box._peel = open;
      box.addEventListener("click", function (e) {
        if (e.target.closest("a,button,input,.peelgo")) return;
        open((+box.getAttribute("data-lv")) + 1 > max ? 0 : (+box.getAttribute("data-lv")) + 1);
      });
      box.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== " ") return;
        if (e.target.closest("a,button")) return;
        e.preventDefault();
        open((+box.getAttribute("data-lv")) + 1 > max ? 0 : (+box.getAttribute("data-lv")) + 1);
      });
    })(boxes[i]);
  }
  /* زرار افتح الكل / اقفل الكل */
  function peelAll(btn, root) {
    if (!btn) return;
    var open = false;
    btn.addEventListener("click", function () {
      open = !open;
      var boxes = (root || d).querySelectorAll(".peel[data-ready]");
      for (var i = 0; i < boxes.length; i++) {
        if (boxes[i]._peel) boxes[i]._peel(open ? +boxes[i].getAttribute("data-max") : 0);
      }
      btn.textContent = open ? "اقفل الكل" : "افتح الكل";
      btn.setAttribute("aria-pressed", open);
    });
  }

  /* ---------- الهيكل المشترك ---------- */
  var NAV = [
    ["المناطق", "index.html"],
    ["المشاريع", "projects.html"],
    ["الوحدات", "units.html"],
    ["تجاري", "commercial.html"],
    ["نبض السوق", "pulse.html"]
  ];
  function buildHeader(active) {
    var host = d.querySelector("[data-header]");
    if (!host) return;
    host.className = "bar";
    host.innerHTML =
      '<div class="wrap">' +
      '<button class="thm" id="mqTheme" type="button" aria-label="تغيير الثيم"></button>' +
      authBtn() +
      '<nav class="tabs" aria-label="أقسام الموقع">' + NAV.map(function (x) {
        return '<a href="' + x[1] + '"' + (x[1] === active ? ' class="on" aria-current="page"' : '') +
          '>' + x[0] + '</a>';
      }).join("") + '</nav>' +
      '<a class="brand" href="index.html" aria-label="مناطق — الرئيسية">' +
      '<span class="mk" aria-hidden="true"></span>' +
      '<span class="bn">Manateq<i>investment</i></span></a>' +
      '</div>';
    bindTheme();
    tickClock();
    focusTab(host);
    bindRegionTabs(host);
    d.body.setAttribute("data-tier", tier());
    bindGate();
  }
  var SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  /* الثيم بيتبع إعداد الجهاز. أول ما المستخدم يضغط الزرار بنفسه،
     اختياره بيفضل محفوظ ومبنغلبوش على رأيه بعد كده. */
  function sysTheme() {
    try { return w.matchMedia && w.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"; }
    catch (e) { return "dark"; }
  }
  function paint(t) {
    d.documentElement.setAttribute("data-theme", t);
    var b = d.getElementById("mqTheme");
    if (b) b.innerHTML = t === "light" ? MOON : SUN;
  }
  function setTheme(t) {
    paint(t);
    try { w.localStorage.setItem("mqTheme", t); } catch (e) {}
  }
  function bindTheme() {
    var saved = null;
    try { saved = w.localStorage.getItem("mqTheme"); } catch (e) {}
    paint(saved || sysTheme());
    if (!saved && w.matchMedia) {
      var mq = w.matchMedia("(prefers-color-scheme: light)");
      var onSys = function () {
        var still = null;
        try { still = w.localStorage.getItem("mqTheme"); } catch (e) {}
        if (!still) paint(sysTheme());          /* الجهاز بدّل والمستخدم لسه مختارش */
      };
      if (mq.addEventListener) mq.addEventListener("change", onSys);
      else if (mq.addListener) mq.addListener(onSys);
    }
    var b = d.getElementById("mqTheme");
    if (b) b.addEventListener("click", function () {
      setTheme(d.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light");
    });
  }
  /* رقم + وحدته. الرقم بس هو اللي بيتعزل شمال-ليمين؛ الوحدة («م²»، «ج»)
     بتفضل في سطر العربي. لو السطر كله اتعمل ltr، الوحدات بتلزق في
     الرقم الغلط وتتقرا بالعكس. */
  function qty(v, unit) {
    return '<span class="a3-q"><bdi dir="ltr" class="n">' + v + "</bdi>" + (unit ? " " + unit : "") + "</span>";
  }

  /* عدّاد المشاهدات: بنقول لخط الاستقبال إن ملف المشروع ده اتفتح.
     مفيش هوية ولا كوكي — عدّاد لكل مشروع في اليوم وبس. السيلز
     بيشوف الرقم ده في بوابته، وهو اللي بيخلّيه يفضل يبعت. */
  function countView(project) {
    var api = (w.MQ_API || "").replace(/\/+$/, "");
    if (!api || !project) return;
    try {
      var body = JSON.stringify({ project: project });
      if (w.navigator && w.navigator.sendBeacon) {
        w.navigator.sendBeacon(api + "/api/portal/view",
          new Blob([body], { type: "application/json" }));
      } else if (w.fetch) {
        w.fetch(api + "/api/portal/view",
          { method: "POST", headers: { "content-type": "application/json" },
            body: body, keepalive: true }).catch(function () {});
      }
    } catch (e) {}      /* العدّاد عمره ما يوقّع صفحة */
  }

  function tickClock() {
    var el = d.getElementById("mqClock");
    if (!el) return;
    function go() {
      var t = new Date(), p = function (x) { return String(x).padStart(2, "0"); };
      el.textContent = p(t.getHours()) + ":" + p(t.getMinutes()) + ":" + p(t.getSeconds());
    }
    go(); setInterval(go, 1000);
  }
  function markSections() {
    var ns = d.querySelectorAll("main section, [data-reveal]");
    for (var i = 0; i < ns.length; i++) ns[i].setAttribute("data-rv", "");
  }


  /* ---------- شريط لوحة التشغيل ---------- */
  /* الإدارة 3 أماكن بس. كل حاجة تانية يا إما جوه واحدة منهم،
     يا إما اتشالت لأنها كانت بتحلّل بيانات لسه مش موجودة. */
  var ANAV = [
    ["الوارد",  "admin.html"],
    ["السيلز",  "admin-reps.html"],
    ["المنشور", "admin-live.html"]
  ];
  /* على الموبايل القائمة بتتزحلق — نودّي التبويب الحالي قدام عين المستخدم */
  function focusTab(host) {
    var on = host && host.querySelector(".tabs .on");
    if (!on) return;
    var nav = on.parentNode;
    setTimeout(function () {
      if (nav.scrollWidth <= nav.clientWidth + 4) return;
      nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
    }, 30);
  }

  function buildAdminHeader(active) {
    var host = d.querySelector("[data-adminhead]");
    if (!host) return;
    host.className = "bar admin";
    host.innerHTML = '<div class="wrap">' +
      '<a href="index.html" class="a3-back">الموقع ←</a>' +
      '<nav class="tabs a3-tabs">' + ANAV.map(function (x) {
        return '<a href="' + x[1] + '"' + (x[1] === active ? ' class="on" aria-current="page"' : '') +
          '>' + x[0] + '</a>';
      }).join("") + '</nav>' +
      '<a class="brand" href="admin.html"><svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M3 21V8l9-5 9 5v13" stroke="#FF7A1A" stroke-width="2.6" fill="none"/>' +
      '<path d="M9 21v-7h6v7" stroke="#FF7A1A" stroke-width="2.6" fill="none"/></svg>' +
      '<span class="bn">Manateq<i>operations</i></span></a>' +
      '</div>';
    focusTab(host);
  }

  /* ---------- بلوك البرهان (بيتكرر في أكتر من صفحة) ---------- */
  var READS = [
    ["السعر المعلن ÷ المساحة<br><span class='mut' style='font-size:10.5px'>اللي السوق كله بيقارن بيه</span>",
      58348, "var(--down)", 100, "7,585,301 ÷ 130 م²"],
    ["+ الجراج + وديعة الصيانة<br><span class='mut' style='font-size:10.5px'>التكلفة الحقيقية للتملك</span>",
      62420, "var(--warn)", 100, "8,114,566 ÷ 130 م²"],
    ["سعر الكاش بعد خصم 35%<br><span class='mut' style='font-size:10.5px'>الرقم الوحيد اللي يتقارن</span>",
      41998, "var(--up)", 67, "5,459,711 ÷ 130 م²"]
  ];
  function renderProof(hostId) {
    var host = d.getElementById(hostId);
    if (!host) return;
    host.innerHTML = READS.map(function (x) {
      return '<article class="rd"><p class="k">' + x[0] + '</p>' +
        '<p class="v" style="color:' + x[2] + '">0</p>' +
        '<span class="t"><i data-w="' + x[3] + '" style="background:' + x[2] + '"></i></span>' +
        '<p class="s">' + x[4] + '</p></article>';
    }).join("");
    stagger(host);
    onSeen(host, function () {
      var vs = host.querySelectorAll(".v");
      for (var i = 0; i < vs.length; i++) count(vs[i], READS[i][1], f0, 1100 + i * 140);
      growBars(host);
    });
  }

  /* ============================================================
     الواجهة الجديدة: منطقة ← حي ← وحدة
     ============================================================ */
  function esc(t) {
    return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function oppCount(region, dist) {
    return D.UNITS.filter(function (u) {
      return (!region || u.r === region) && (!dist || u.d === dist) && verdict(u)[0] === "فرصة";
    }).length;
  }
  function oppWord(n) {
    if (!n) return "مفيش فرص دلوقتي";
    if (n === 1) return "فرصة واحدة";
    if (n === 2) return "فرصتين";
    return n + (n <= 10 ? " فرص" : " فرصة");
  }
  /* خصم الكاش من خطط المشروع — نفس الوحدة ليها سعرين، ومحدش بيقولها */
  /* أوفر طريقة دفع لوحدة في مشروع، بقيمة الفلوس النهارده */
  function bestPlanOf(u) {
    var pr = u.proj ? projectById(u.proj) : null;
    if (!pr || !pr.p.plans) return null;
    var rows = plansPV(pr.p, u.p, u.a).map(function (r) {
      r.total = r.total - (pr.p.garage || 0) + (u.club || 0) + (u.garage || 0);
      r.pv = r.pv - (pr.p.garage || 0) + (u.club || 0) + (u.garage || 0);
      return r;
    });
    var best = rows.slice().sort(function (a, b) { return a.pv - b.pv; })[0];
    var cash = rows.filter(function (r) { return r.cash; })[0];
    return { best: best, cash: cash, rows: rows };
  }
  function cashOf(u) {
    var pr = u.proj ? projectById(u.proj) : null;
    var plan = pr && (pr.p.plans || []).filter(function (x) { return x[5] === "cash" && x[4] > 0; })[0];
    if (!plan) return null;
    var price = u.p * (1 - plan[4] / 100);
    var c = price + (u.maint ? price * u.maint / 100 : 0) + (u.club || 0) + (u.garage || 0);
    var b = districtPpm(u.r, u.d);
    return { disc: plan[4], price: price, cost: c, ppm: c / u.a, vs: (c / u.a - b) / b * 100 };
  }
  /* مكان الرقم على مؤشر الحكم: من −30% (يمين) لـ +30% (شمال) */
  /* نسبة مقرّبة بعلامة سالب حقيقية: «−32%» و«+19%» */
  function pct0(v) {
    var r = Math.round(v);
    return (r > 0 ? "+" : r < 0 ? "−" : "") + Math.abs(r) + "%";
  }
  /* العنوان بالرقم بتاعه ملوّن ومعزول عن اتجاه الجملة */
  /* الإنجليزي والتواريخ جوّه جملة عربي: كل حتة معزولة عشان متتقلبش.
     «Verona · 3 غرف» من غيرها بتتقري «3 · Verona غرف»، و«12 Aug 2026»
     بتبقى «Aug 2026 12». */
  var LATIN = /(\d{1,2} [A-Z][a-z]{2}(?: \d{4})?|[A-Za-z][A-Za-z0-9.&'\-]*(?: [A-Za-z0-9][A-Za-z0-9.&'\-]*)*)/g;
  function bd(t) {
    return String(t == null ? "" : t).split(LATIN).map(function (p, i) {
      return i % 2 ? '<bdi dir="ltr">' + esc(p) + '</bdi>' : esc(p);
    }).join("");
  }
  function headline(e) {
    var h = String(e.h || ""), bare = String(e.fig || "").replace(/^[+−-]/, "");
    var at = bare ? h.indexOf(bare) : -1;
    if (at < 0) return bd(h);
    return bd(h.slice(0, at)) + '<bdi dir="ltr" class="n">' + esc(bare) + '</bdi>' + bd(h.slice(at + bare.length));
  }
  function meterPos(v) { return Math.max(2, Math.min(98, (v + 30) / 60 * 100)); }
  var VDC = { "فرصة": "o", "متضخّم": "b", "محايد": "n", "انتظر": "n" };

  /* نافذة أحياء المنطقة: كل حي بسعر متره وعدد فرصه */
  function districtSheet(region) {
    var R = D.REGIONS[region];
    if (!R || d.querySelector(".gate.p3s")) return;
    var el = d.createElement("div");
    el.className = "gate p3s";
    var n = oppCount(region);
    el.innerHTML =
      '<div class="p3-sheet" role="dialog" aria-modal="true" aria-labelledby="p3sT">' +
      '<div class="p3-hdl" aria-hidden="true"></div>' +
      '<div class="top"><h2 id="p3sT">' + esc(region) + '</h2>' +
      '<button class="p3-x" type="button" aria-label="قفل"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button></div>' +
      '<p class="p3-sub" style="margin:0">متوسط <bdi dir="ltr" class="n">' + f0(R.ppm) + '</bdi> ج/م² · ' +
        (n ? '<b class="up">' + oppWord(n) + '</b> دلوقتي' : 'مفيش فرص دلوقتي') + ' · اختار الحي</p>' +
      '<div class="p3-dlist">' + R.districts.map(function (x) {
        var k = oppCount(region, x[0]);
        return '<a class="p3-drow" href="' + LINK.district(x[0]) + '">' +
          '<span class="nm">' + esc(x[0]) + (x[4] ? ' <small class="mut">تقديري</small>' : '') + '</span>' +
          '<span class="oc' + (k ? '' : ' no') + '">' + (k ? (k === 1 ? "فرصة" : k + " فرصة") : "مفيش دلوقتي") + '</span>' +
          '<bdi dir="ltr" class="pp">' + f0(x[1]) + '</bdi>' +
          '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></a>';
      }).join("") + '</div>' +
      '<div class="links"><a class="p3-sm" href="projects.html?r=' + encodeURIComponent(region) + '">مشاريع ' + esc(region) + '</a>' +
      '<a class="p3-sm" href="units.html?r=' + encodeURIComponent(region) + '">كل وحدات ' + esc(region) + '</a></div>' +
      '<p class="p3-stamp">المتر بالجنيه · متوسط الحي · فرصة = أقل من المتوسط بـ<bdi dir="ltr" class="n">' +
        Math.abs(C.rules.oppPct) + '%</bdi> أو أكتر</p>' +
      '</div>';
    d.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("in"); });
    function close() { el.classList.remove("in"); d.removeEventListener("keydown", kd); setTimeout(function () { el.remove(); }, 240); }
    function kd(e) { if (e.key === "Escape") close(); }
    el.querySelector(".p3-x").onclick = close;
    el.onclick = function (e) { if (e.target === el) close(); };
    d.addEventListener("keydown", kd);
    setTimeout(function () { var f = el.querySelector(".p3-drow"); if (f) f.focus(); }, 140);
  }

  /* ---------- المسارات: الزائر بيقول عايز إيه، والموقع يوديه ---------- */
  var GOALS = [
    ["all", "كله", "كل وحدة بحكمها"],
    ["opp", "الفرص بس", "أقل من متوسط حيّها"],
    ["income", "عائد إيجار", "بتأجّر من أول يوم"],
    ["live", "سكن واستلام فوري", "تسكن على طول"],
    ["growth", "نمو 5 سنين", "الحي بيطلع أكتر"]
  ];
  var BUDGETS = [[0, "أي ميزانية"], [2500000, "لحد 2.5 مليون"], [4000000, "لحد 4 مليون"], [6000000, "لحد 6 مليون"]];
  function goalList(units, goal, budget) {
    var l = units.filter(function (u) { return !budget || cost(u) <= budget; });
    var byVs = function (a, b) { return vsDistrict(a) - vsDistrict(b); };
    if (goal === "income") return l.filter(function (u) { return capRate(u) > 0; })
      .sort(function (a, b) { return capRate(b) - capRate(a); });
    if (goal === "live") return l.filter(function (u) { return u.del === "فوري" && verdict(u)[0] !== "متضخّم"; }).sort(byVs);
    if (goal === "growth") return l.filter(function (u) { return verdict(u)[0] !== "متضخّم"; })
      .sort(function (a, b) { return growth(b) - growth(a) || vsDistrict(a) - vsDistrict(b); });
    if (goal === "opp") return l.filter(function (u) { return verdict(u)[0] === "فرصة"; }).sort(byVs);
    return l.sort(byVs);
  }
  function goalMetric(u, goal) {
    if (goal === "income") return "الإيجار بيرجعلك " + capRate(u).toFixed(1) + "% في السنة";
    if (goal === "growth") return esc(u.d) + " بيطلع " + growth(u).toFixed(1) + "% في السنة";
    return "";
  }

  /* الرسومات بتتحرّك لما تبان، مش قبلها */
  function artGo(root) {
    var ns = (root || d).querySelectorAll(".p3-art:not(.go)");
    for (var i = 0; i < ns.length; i++) (function (el) { onSeen(el, function () { el.classList.add("go"); }); })(ns[i]);
  }
  /* الرقم بيعدّ لحد قيمته أول ما يبان */
  function countIn(el, v, fmt) {
    if (!el) return;
    el.textContent = fmt(v);          /* الرقم الصح موجود من الأول، والعدّ زينة فوقه */
    if (RM) return;
    onSeen(el, function () { el._v = 0; count(el, v, fmt, 1000); });
  }

  /* رسالة صغيرة تحت */
  function toast(text) {
    var old = d.querySelector(".toast"); if (old) old.remove();
    var el = d.createElement("div"); el.className = "toast"; el.textContent = text;
    d.body.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("in"); });
    setTimeout(function () { el.classList.remove("in"); setTimeout(function () { el.remove(); }, 300); }, 3400);
  }

  w.MQ = {
    D: D, CONFIG: C,
    f0: f0, pc: pc,
    maintOf: maintOf, known: known, unknownCount: unknownCount,
    cost: cost, realPpm: realPpm, listedPpm: listedPpm,
    districtPpm: districtPpm, vsDistrict: vsDistrict, capRate: capRate,
    liquidity: liquidity, growth: growth, riskGrade: riskGrade, verdict: verdict,
    scenario: scenario, matchRequest: matchRequest, matchesFor: matchesFor,
    unitsOf: unitsOf, rankByValue: rankByValue, opportunities: opportunities,
    unitById: unitById, projectById: projectById,
    unitsInDistrict: unitsInDistrict, projectsInDistrict: projectsInDistrict,
    developerByName: developerByName, projectsOfDeveloper: projectsOfDeveloper,
    unitsOfDeveloper: unitsOfDeveloper, priceBehaviour: priceBehaviour,
    marketValue: marketValue, pvPlan: pvPlan, plansPV: plansPV, planShift: planShift, moves: moves, MOVE: MOVE,
    bestPlanOf: bestPlanOf,
    siblingDistricts: siblingDistricts, regionOfDistrict: regionOfDistrict,
    districtRow: districtRow, LINK: LINK, qs: qs,
    RM: RM, count: count, reveal: reveal, onSeen: onSeen, stagger: stagger,
    growBars: growBars, swap: swap, drawSpark: drawSpark,
    peelInit: peelInit, peelAll: peelAll,
    buildHeader: buildHeader, buildAdminHeader: buildAdminHeader, markSections: markSections, renderProof: renderProof,
    tier: tier, setTier: setTier, can: can, val: val, gateModal: gateModal,
    regionModal: regionModal, REGPAGES: REGPAGES, zoomInit: zoomInit, trail: trail,
    countView: countView, qty: qty,
    esc: esc, bd: bd, pct0: pct0, headline: headline, oppCount: oppCount, oppWord: oppWord, cashOf: cashOf, meterPos: meterPos, VDC: VDC,
    districtSheet: districtSheet, toast: toast,
    GOALS: GOALS, BUDGETS: BUDGETS, goalList: goalList, goalMetric: goalMetric, artGo: artGo, countIn: countIn
  };
})(window, document);
