/* ============================================================
   مناطق · محرك القراءة
   ------------------------------------------------------------
   كل سيلز بيكتب بطريقته. فالمحرك بيقرا على تلات مستويات:
     1. نموذج المرسل   — قواعد اتعلّمها من تصحيحات سابقة لنفس الشخص
     2. القواعد العامة  — بتمسك أغلب الرسائل
     3. مراجعة بشرية   — اللي الثقة فيه ضعيفة
   وكل تصحيح بشري بيتحوّل لقاعدة في نموذج المرسل، فالنظام بيبقى
   أذكى كل يوم من غير ما حد يبرمج.

   كل حقل بيرجع معاه: القيمة · الثقة · السطر اللي اتاخد منه · القاعدة اللي مسكته
   ============================================================ */
(function (w) {
  "use strict";

  /* ---------- 1. التطبيع ---------- */
  var AR_DIGITS = { "٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9",
                    "۰":"0","۱":"1","۲":"2","۳":"3","۴":"4","۵":"5","۶":"6","۷":"7","۸":"8","۹":"9" };
  function norm(t) {
    if (!t) return "";
    return String(t)
      .replace(/[٠-٩۰-۹]/g, function (c) { return AR_DIGITS[c]; })
      .replace(/[ؗ-ًؚ-ْـ]/g, "")   // تشكيل وتطويل
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/[,٬ ]/g, "")                       // فواصل الآلاف
      .replace(/[‏‎]/g, "")
      .replace(/[ \t]+/g, " ");
  }
  function lines(t) {
    return norm(t).split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
  }

  /* ---------- 2. القواعد العامة ----------
     كل قاعدة: مفتاح الحقل، كلمات دالة، أقل قيمة مقبولة، ونوع الالتقاط */
  var RULES = [
    { f: "price",    label: "السعر",          kw: ["سعر الوحده","سعر الوحدة","السعر الاجمالي","اجمالي السعر","الاجمالي","السعر","total price","price","سعر الشقه","بسعر"], min: 300000, pick: "last" },
    { f: "area",     label: "المساحة",        kw: ["المساحه","مساحه","م2","م²","متر","sqm","bua"], min: 15, max: 2000, pick: "first" },
    { f: "garage",   label: "الجراج",          kw: ["جراج","الجراج","garage","parking","موقف"], min: 20000, pick: "last" },
    { f: "maint",    label: "وديعة الصيانة",   kw: ["وديعه الصيانه","الصيانه","maintenance","وديعه"], min: 1, pick: "last" },
    { f: "club",     label: "اشتراك النادي",   kw: ["النادي","اشتراك","club"], min: 1000, pick: "last" },
    { f: "downPct",  label: "نسبة المقدّم",    kw: ["مقدم","المقدم","دفعه اولي","بدايه","down payment","dp","د.م"], min: 1, max: 100, pct: true, pick: "first",
      not: /زياده|رفع|increase|تم بيع|عائد|ايجار/ },
    { f: "down",     label: "قيمة المقدّم",    kw: ["مقدم","المقدم","دفعه اولي","down payment","dp"], min: 50000, pick: "last" },
    { f: "months",   label: "عدد الشهور",      kw: ["شهر","شهور","اقساط","قسط","months"], min: 6, max: 180, pick: "last", not: /عائد|ضمان|ايجار/ },
    { f: "years",    label: "عدد السنين",      kw: ["سنه","سنين","سنوات","years"], min: 1, max: 15, pick: "last", not: /عائد|ضمان|ايجار/ },
    { f: "inst",     label: "القسط",           kw: ["القسط","قسط شهري","installment","قسط ربع"], min: 5000, pick: "last" },
    { f: "cashDisc", label: "خصم الكاش",       kw: ["كاش","cash","خصم"], min: 1, max: 60, pct: true, pick: "first" },
    { f: "rooms",    label: "عدد الغرف",       kw: ["غرف","غرفه","rooms","bedrooms"], min: 1, max: 8, pick: "first" },
    { f: "guarPct",  label: "العائد المضمون",  kw: ["عائد","ايجار مضمون","تفويض ايجار","guaranteed","roi","return"], min: 1, max: 60, pct: true, pick: "first" },
    { f: "rentExp",  label: "الإيجار المتوقع", kw: ["ايجار متوقع","الايجار المتوقع","قيمه ايجاريه","ايجار شهري","expected rent"], min: 1000, max: 5000000, pick: "first" },
    { f: "fee",      label: "رسوم الإدارة",    kw: ["رسوم اداره","رسوم الاداره","service charge","نسبه المشغل","نسبه الاداره","رسوم تشغيل"], min: 1, max: 50, pct: true, pick: "first" },
    { f: "sold",     label: "نسبة المبيعات",   kw: ["تم بيع","اتباع","نسبه المبيعات","نسبه البيع","sold","مبيعات","بيع"], min: 1, max: 100, pct: true, pick: "first" }
  ];

  var DELIVERY = [
    /* السنة الأول — عشان «Delivery 2029» ميتقراش «فوري» */
    [/(?:تسليم|استلام|delivery|handover)[^\d]{0,14}(20\d{2})/i, "$1"],
    [/استلام\s*فور|تسليم\s*فور|جاهز\s*للمعاين|ready\s*to\s*move|\brtm\b|\bready\b/i, "فوري"]
  ];

  /* رقم من سطر فيه كلمة دالة */
  function numsIn(line) {
    var m = line.match(/\d+(?:\.\d+)?/g);
    return m ? m.map(Number) : [];
  }
  /* نفس الأرقام ومعاها مكانها في السطر — عشان نعرف مين بعد الكلمة الدالة */
  function numsAt(line) {
    var re = /\d+(?:\.\d+)?/g, m, out = [];
    while ((m = re.exec(line))) out.push({ v: Number(m[0]), i: m.index });
    return out;
  }
  function hasKw(line, kws) {
    var l = line.toLowerCase();
    for (var i = 0; i < kws.length; i++) if (l.indexOf(kws[i].toLowerCase()) > -1) return kws[i];
    return null;
  }

  /* ---------- 3. القراءة ---------- */
  function read(raw, profile) {
    profile = profile || { rules: {} };
    var L = lines(raw), out = {}, used = {};

    /* (أ) نموذج المرسل الأول — قواعده أقوى من القواعد العامة */
    Object.keys(profile.rules || {}).forEach(function (f) {
      var r = profile.rules[f];                       // { kw, pick, min }
      for (var i = 0; i < L.length; i++) {
        if (L[i].toLowerCase().indexOf(String(r.kw).toLowerCase()) === -1) continue;
        var ns = numsIn(L[i]).filter(function (n) { return n >= (r.min || 0); });
        if (!ns.length) continue;
        out[f] = {
          v: r.pick === "first" ? ns[0] : ns[ns.length - 1],
          c: 0.97, line: L[i], rule: "نموذج المرسل · «" + r.kw + "»", learned: true
        };
        used[i] = true;
        break;
      }
    });

    /* (ب) القواعد العامة */
    RULES.forEach(function (R) {
      if (out[R.f]) return;
      var best = null;
      for (var i = 0; i < L.length; i++) {
        var kw = hasKw(L[i], R.kw);
        if (!kw || (R.not && R.not.test(L[i]))) continue;
        var all = numsAt(L[i]).filter(function (n) {
          return n.v >= (R.min || 0) && (!R.max || n.v <= R.max);
        });
        if (!all.length) continue;
        /* النسب لازم يبقى جنبها % — والرقم اللي لازق فيه الـ% هو النسبة:
           «10% مقدم على 60 شهر» المقدّم 10 مش 60 */
        if (R.pct) {
          if (L[i].indexOf("%") === -1) continue;
          var li = L[i];
          var tagged = all.filter(function (n) {
            var end = n.i + String(n.v).length, pre = li.slice(Math.max(0, n.i - 2), n.i);
            return /^\s?%/.test(li.slice(end, end + 2)) || /%\s?$/.test(pre);
          });
          if (tagged.length) all = tagged;
        }
        /* الرقم اللي بعد الكلمة الدالة هو المقصود — «Point 90 — مساحه 120 م»
           مساحتها 120 مش 90. لو مفيش رقم بعدها، نرجع لكل أرقام السطر. */
        var ki = L[i].indexOf(kw);
        var after = all.filter(function (n) { return n.i > ki; });
        var pool = after.length ? after : all;
        var ns = pool.map(function (n) { return n.v; });
        var v = R.pick === "first" ? ns[0] : ns[ns.length - 1];
        /* الثقة: أعلى لو السطر فيه رقم واحد بس، وأقل لو فيه أرقام كتير */
        var conf = ns.length === 1 ? 0.92 : (ns.length === 2 ? 0.78 : 0.6);
        if (used[i]) conf -= 0.15;                     // السطر اتاخد منه حقل تاني
        if (!best || conf > best.c) best = { v: v, c: conf, line: L[i], rule: "قاعدة عامة · «" + kw + "»" };
      }
      if (best) out[R.f] = best;
    });

    /* (ج) حقول نصّية */
    for (var i = 0; i < L.length; i++) {
      for (var j = 0; j < DELIVERY.length; j++) {
        var m = L[i].match(DELIVERY[j][0]);
        if (m) {
          out.delivery = { v: DELIVERY[j][1] === "$1" ? m[1] : DELIVERY[j][1],
                           c: 0.9, line: L[i], rule: "قاعدة التسليم" };
          break;
        }
      }
      if (out.delivery) break;
    }
    /* كود الوحدة لو موجود */
    var code = norm(raw).match(/\b([A-Z]{1,4}\d{0,2}[-–]\d{1,4})\b/);
    if (code) out.code = { v: code[1], c: 0.85, line: code[0], rule: "نمط كود وحدة" };

    /* السعر بعد الخصم لو مكتوب صريح */
    for (var k = 0; k < L.length; k++) {
      if (/✅|بعد الخصم|after discount/i.test(L[k])) {
        var ns2 = numsIn(L[k]).filter(function (n) { return n >= 300000; });
        if (ns2.length) { out.cashPrice = { v: ns2[ns2.length - 1], c: 0.9, line: L[k], rule: "سعر بعد الخصم" }; break; }
      }
    }
    /* لو مفيش سعر كاش صريح بس فيه نسبة خصم */
    if (!out.cashPrice && out.price && out.cashDisc) {
      out.cashPrice = { v: out.price.v * (1 - out.cashDisc.v / 100), c: 0.8,
                        line: "—", rule: "محسوب: السعر × (1 − الخصم)" };
    }
    /* التجاري: نوع الوحدة، وتفاصيل العائد المضمون، والمشغّل */
    var all = L.join("\n").toLowerCase();
    var use = /عياد|طبي|clinic|medical/.test(all) ? "طبي" : /فندقي|hotel/.test(all) ? "فندقي"
      : /اداري|مكتب|office/.test(all) ? "إداري" : /تجاري|محل|retail|shop/.test(all) ? "تجاري" : null;
    /* «كمبوند فيه مول تجاري» مش وحدة تجارية: لو الرسالة عن شقق أو فيلات نسيبها سكني */
    if (use && /شق[ةه]|شقق|فيلا|فلل|دوبلكس|تاون ?هاوس|توين|بنتهاوس|شاليه|apartment|villa/.test(all)) use = null;
    if (use) out.use = { v: use, c: 0.8, line: "", rule: "نوع الوحدة" };
    else delete out.guarPct;
    if (out.guarPct) {
      var gl = out.guarPct.line, gn = norm(gl).toLowerCase();
      var gy = gn.match(/(?:لمده|مده|عل[يى]|for)\s*(\d{1,2})\s*(?:سنوات|سنين|سنه|years?)/);
      if (gy) out.guarYears = { v: Number(gy[1]), c: 0.85, line: gl, rule: "مدة الضمان" };
      out.guarBase = { v: /(?:عل[يى]|من) ?(?:ال)?مقدم|down ?payment/.test(gn) ? "down" : "price", c: 0.85, line: gl, rule: "الضمان محسوب على" };
      var gf = /(?:من|بعد) (?:ال)?استلام|from delivery/.test(gn) ? "delivery" : /(?:من|بعد) (?:ال)?تعاقد|فوري|من اول شهر|from signing/.test(gn) ? "signing" : null;
      if (gf) out.guarFrom = { v: gf, c: 0.8, line: gl, rule: "الضمان بيبدأ من" };
    }
    /* المشغّل من النص الأصلي عشان الاسم يفضل مكتوب زي ما هو */
    var RAW = String(raw || "").split(/\r?\n/);
    for (var o = 0; use && o < RAW.length; o++) {
      var om = RAW[o].match(/(?:ال)?مش[غ]ّ?ل|operator|[إا]دار[ةه] فندقي[ةه]/i);
      if (!om) continue;
      var on = RAW[o].slice(om.index + om[0].length).replace(/^\s*(?:هو|هي)?\s*[:：\-–—]?\s*/, "").trim();
      if (on.length >= 2) { out.op = { v: on.slice(0, 40), c: 0.7, line: RAW[o].trim(), rule: "المشغّل" }; break; }
    }
    /* الوحدات المتبقية: «باقي 4 وحدات» / «آخر 3 شقق» */
    for (var q = 0; q < L.length; q++) {
      var lm = L[q].match(/(?:باقي|متبقي|اخر)\s*(\d{1,3})\s*(?:وحد|شق|units?)/i);
      if (lm) { out.left = { v: Number(lm[1]), c: 0.85, line: L[q], rule: "الوحدات المتبقية" }; break; }
    }
    /* سنين ← شهور */
    if (!out.months && out.years) {
      out.months = { v: out.years.v * 12, c: out.years.c - 0.05, line: out.years.line, rule: "محوّل من السنين" };
    }
    return { fields: out, lines: L };
  }

  /* ---------- 4. جودة القراءة ---------- */
  var CORE = ["price", "area", "delivery"];
  var PLUS = ["downPct", "months", "cashDisc", "garage", "maint", "rooms", "inst"];
  function quality(fields) {
    var s = 0, missing = [], weak = [];
    CORE.forEach(function (f) {
      if (fields[f] && fields[f].c >= 0.7) s += 2.5;
      else if (fields[f]) { s += 1.2; weak.push(f); }
      else missing.push(f);
    });
    PLUS.forEach(function (f) { if (fields[f]) s += 0.36; });
    return { score: Math.min(10, Math.round(s * 10) / 10), missing: missing, weak: weak };
  }

  /* ---------- 5. نوع حركة المطوّر ----------
     المطوّر المصري مبينزّلش السعر. بيتحرك بأربع طرق: بيطلق مرحلة،
     أو بيرفع مع المبيعات، أو بيرفع مع مراحل الإنشاء، أو بيغيّر نظام
     السداد (المدة، المقدّم، خصم الكاش). وتغيير النظام بنفس السعر رفع
     أو خصم مستخبي — بنحسبه بقيمة الأقساط النهارده على عائد الشهادة. */
  var RX = {
    launch: /اطلاق|launch|new phase|مرحله جديده|طرح جديد|\beoi\b|فتح باب الحجز/,
    hold: /تثبيت|ثبات الاسعار|بدون زياده|نفس الاسعار/,
    raise: /زياده|رفع|increase|تحديث (?:ال)?اسعار|اسعار جديده|price update/,
    sales: /تم بيع|بعد بيع|اتباع|نفاد|نفذ|sold|مبيعات|(?:باقي|اخر) \d+ ?(?:وحد|شق)/,
    phase: /انشاء|خرسان|هيكل|تشطيب|نسبه (?:ال)?(?:تنفيذ|انجاز)|construction|صب السقف|(?:بدء|بدايه) الاعمال/,
    plan: /نظام (?:ال)?سداد|انظمه (?:ال)?سداد|خط(?:ه|ط) (?:ال)?سداد|payment plan|تقسيط|خصم (?:ال)?كاش|cash discount/,
    change: /جديد|تعديل|تغيير|بقي|بقت|اصبح|بدل|new|updated|اعتبارا من/
  };
  function pv(price, down, months, rate) {
    var r = rate / 100 / 12, dp = price * down / 100;
    if (!months) return price;
    var inst = (price - dp) / months;
    return dp + inst * (r ? (1 - Math.pow(1 + r, -months)) / r : months);
  }
  function rateNow() {
    return (w.MQ_DATA && w.MQ_DATA.CONFIG && w.MQ_DATA.CONFIG.bankRate) || 19;
  }
  var MOVE_T = { launch: "إطلاق", sales: "رفع مع المبيعات", phase: "رفع مع الإنشاء", raise: "رفع سعر",
                 plan: "تغيير نظام السداد", hold: "تثبيت" };
  function move(raw, fields, prev) {
    var t = norm(raw).toLowerCase(), f = fields || {};
    var now = { d: f.downPct ? f.downPct.v : null, m: f.months ? f.months.v : null, c: f.cashDisc ? f.cashDisc.v : null };
    var was = prev ? { d: prev.downPct, m: prev.months, c: prev.cashDisc } : null, ch = [];
    if (was) {
      if (now.d != null && was.d != null && now.d !== was.d) ch.push("المقدّم " + was.d + "% ← " + now.d + "%");
      if (now.m && was.m && Math.abs(now.m - was.m) >= 6) ch.push("المدة " + was.m + " ← " + now.m + " شهر");
      if (now.c != null && was.c != null && Math.abs(now.c - was.c) >= 2) ch.push("خصم الكاش " + was.c + "% ← " + now.c + "%");
    }
    var up = prev && prev.price && f.price ? (f.price.v - prev.price) / prev.price * 100 : 0;
    var type = null, why = "";
    if (RX.launch.test(t)) { type = "launch"; why = "إطلاق مرحلة أو مشروع"; }
    else if (RX.hold.test(t) && !RX.raise.test(t)) { type = "hold"; why = "تثبيت الأسعار"; }
    else if (ch.length) { type = "plan"; why = ch.join(" · "); }
    else if (RX.raise.test(t) || up >= 1) {
      /* السبب اللي في سطر الزيادة نفسه أولى من أي حاجة تانية في الرسالة */
      var rls = t.split(/\n/).filter(function (x) { return RX.raise.test(x); });
      var rl = rls.filter(function (x) { return /\d\s*%/.test(x); })[0] || rls[0] || "";
      type = RX.phase.test(rl) ? "phase" : RX.sales.test(rl) ? "sales"
        : RX.sales.test(t) ? "sales" : RX.phase.test(t) ? "phase" : "raise";
      why = type === "sales" ? "رفع مرتبط بالمبيعات" : type === "phase" ? "رفع مرتبط بمرحلة إنشائية"
        : "رفع من غير سبب مكتوب في الرسالة — حدّد: مبيعات ولا إنشاء";
    }
    else if (RX.plan.test(t) && RX.change.test(t)) { type = "plan"; why = "الرسالة بتقول إن نظام السداد اتغيّر"; }
    var out = { type: type, label: type ? MOVE_T[type] : "", why: why, up: up };
    if (type === "plan" && was && was.m && now.m) {
      var r = rateNow(), k = 1 + up / 100;
      var a = pv(100, was.d || 0, was.m, r), b = pv(100 * k, now.d != null ? now.d : (was.d || 0), now.m, r);
      out.inst = (b - a) / a * 100;
    }
    if (type === "plan" && was && was.c != null && now.c != null) {
      out.cash = ((1 + up / 100) * (1 - now.c / 100) - (1 - was.c / 100)) / (1 - was.c / 100) * 100;
    }
    return out;
  }

  /* ---------- 6. التصنيف ---------- */
  function classify(raw, fields, prev) {
    var t = norm(raw).toLowerCase(), type = "عرض", tag = "resale";
    var mv = move(raw, fields, prev);
    if (mv.type) {
      type = mv.label;
      tag = mv.type === "launch" ? "launch" : mv.type === "plan" ? "plan" : mv.type === "hold" ? "hold" : "up2";
    }
    else if (/خصم|offer|عرض|discount/.test(t)) { type = "عرض"; tag = "disc"; }
    else if (/انشاء|اعمال|نسبه تنفيذ|construction|تشطيب/.test(t)) { type = "إنشاءات"; tag = "cons"; }

    /* الأهمية: فرق السعر عن آخر تسجيل هو الفيصل */
    var imp = "low", why = "تحديث روتيني";
    if (prev && fields.price && prev.price) {
      var dv = (fields.price.v - prev.price) / prev.price * 100;
      if (Math.abs(dv) >= 5) { imp = "hot"; why = (dv < 0 ? "نزول" : "رفع") + " " + Math.abs(dv).toFixed(1) + "% عن آخر سعر مسجّل"; }
      else if (Math.abs(dv) >= 1.5) { imp = "mid"; why = "تغيّر " + dv.toFixed(1) + "% عن آخر سعر"; }
      else { imp = "low"; why = "نفس السعر المسجّل — تكرار"; }
    } else if (tag === "launch") { imp = "hot"; why = "إطلاق جديد"; }
    else if (fields.cashDisc && fields.cashDisc.v >= 25) { imp = "hot"; why = "خصم كاش " + fields.cashDisc.v + "%"; }
    else if (!prev) { imp = "mid"; why = "أول تسجيل للوحدة دي"; }
    if (mv.type === "plan" && mv.inst != null && Math.abs(mv.inst) >= 3) {
      imp = "hot"; why = (mv.inst > 0 ? "رفع مستخبي " : "خصم مستخبي ") + Math.abs(mv.inst).toFixed(1) + "% على المقسّط · " + mv.why;
    }

    return { type: type, tag: tag, importance: imp, why: why, move: mv };
  }

  /* ---------- 7. كواشف الفرص ----------
     كل كاشف بيرجع سببه. مفيش تنبيه من غير سبب. */
  function detect(ctx) {
    /* ctx = { fields, prev, districtPpm, pool, dupCount, trueCost, realPpm } */
    var hits = [];
    var f = ctx.fields;

    if (ctx.prev && f.price && ctx.prev.price) {
      var dv = (f.price.v - ctx.prev.price) / ctx.prev.price * 100;
      if (dv <= -3) hits.push({ k: "drop", t: "نزول سعر", c: "up",
        why: "أقل من آخر سعر مسجّل بـ" + Math.abs(dv).toFixed(1) + "% (" + ctx.prev.date + ")" });
      if (dv >= 4) hits.push({ k: "rise", t: "رفع سعر", c: "dn",
        why: "أعلى من آخر سعر مسجّل بـ" + dv.toFixed(1) + "% — حجة إغلاق للسيلز" });
    }
    if (ctx.realPpm && ctx.districtPpm) {
      var v = (ctx.realPpm - ctx.districtPpm) / ctx.districtPpm * 100;
      if (v <= -5) hits.push({ k: "under", t: "تحت متوسط الحي", c: "up",
        why: "المتر الحقيقي أقل من متوسط الحي بـ" + Math.abs(v).toFixed(0) + "%" });
      if (v >= 8) hits.push({ k: "over", t: "فوق متوسط الحي", c: "dn",
        why: "أعلى من متوسط الحي بـ" + v.toFixed(0) + "% — يتراجع قبل النشر" });
    }
    if (f.cashDisc && f.cashDisc.v >= 25) hits.push({ k: "disc", t: "خصم استثنائي", c: "up",
      why: "خصم كاش " + f.cashDisc.v + "% — السعر المعلن بقى مرجع غير صالح" });
    var mv = move(ctx.raw || "", f, ctx.prev);
    if (mv.type === "plan") hits.push({ k: "plan", t: "تغيير نظام السداد", c: mv.inst > 0.5 ? "dn" : "up",
      why: mv.why + (mv.inst != null ? " — على المقسّط " + (mv.inst > 0 ? "+" : "−") + Math.abs(mv.inst).toFixed(1) + "% بقيمة النهارده" : "") +
        (mv.cash != null ? "، وعلى الكاش " + (mv.cash > 0 ? "+" : "−") + Math.abs(mv.cash).toFixed(1) + "%" : "") });
    if (f.guarPct) {
      var gp = f.guarPct.v, onDown = f.guarBase && f.guarBase.v === "down";
      var ofPrice = onDown && f.downPct ? gp * f.downPct.v / 100 : onDown ? null : gp;
      if (onDown) hits.push({ k: "guar", t: "العائد على المقدّم", c: "wrn",
        why: "«" + gp + "% على المقدّم»" + (ofPrice != null ? " = " + ofPrice.toFixed(1) + "% بس من سعر الوحدة في السنة" : " — محتاج نسبة المقدّم عشان نعرف يساوي كام من السعر") });
      if (ofPrice != null && ofPrice >= rateNow()) hits.push({ k: "guar", t: "ضمان أعلى من الشهادة", c: "wrn",
        why: "ضمان " + ofPrice + "% في السنة — أعلى من أعلى شهادة بنك. اسأل مين بيدفعه، ومن إمتى، ومحسوب في السعر ولا لأ" });
      if (!f.guarYears) hits.push({ k: "guar", t: "ضمان من غير مدة", c: "wrn", why: "الرسالة مقالتش الضمان لمدة قد إيه" });
    }
    if (f.sold && f.sold.v >= 70) hits.push({ k: "sold", t: "قرب رفع", c: "wrn",
      why: "اتباع " + f.sold.v + "% من المرحلة — الرفع مع المبيعات بييجي غالباً هنا" });
    if (f.left && f.left.v <= 5) hits.push({ k: "left", t: "آخر وحدات", c: "wrn",
      why: "باقي " + f.left.v + " وحدات بالسعر ده" });
    /* كل مطوّر له جروب واحد — فالتكرار معناه إن المطوّر نفسه بيعيد طرح نفس الوحدة.
       وده أقوى من التكرار بين جروبات: معناه الوحدة مش بتتباع. */
    if (ctx.repost && ctx.repost.times >= 3) {
      var tr = ctx.repost.trend;
      hits.push({ k: "repost", t: "إعادة طرح", c: tr < -2 ? "up" : "wrn",
        why: "رابع طرح لنفس الوحدة من نفس الجروب خلال " + ctx.repost.days + " يوم"
          .replace("رابع", ctx.repost.times === 3 ? "تالت" : ctx.repost.times === 4 ? "رابع" : ctx.repost.times + " طرح") +
          (tr ? " · السعر " + (tr < 0 ? "نزل " : "طلع ") + Math.abs(tr).toFixed(1) + "% من أول طرح" : "") +
          (tr < -2 ? " — فيه مجال تفاوض حقيقي" : " — الوحدة مش بتتباع") });
    }
    if (ctx.matches && ctx.matches.length) hits.push({ k: "match", t: "عميل مستني", c: "up",
      why: ctx.matches.length + " طلب مسجّل بينطبق على الوحدة دي" });
    if (ctx.prev && f.area && ctx.prev.area && f.area.v !== ctx.prev.area)
      hits.push({ k: "conflict", t: "تناقض", c: "dn",
        why: "المساحة " + f.area.v + " م² والمسجّل عندنا " + ctx.prev.area + " م² — يتراجع" });
    return hits;
  }

  /* ---------- 7. بصمة التكرار ---------- */
  function fingerprint(fields, dev) {
    if (!fields.price || !fields.area) return null;
    var p = Math.round(fields.price.v / 1000) * 1000;   // تقريب ±ألف
    return [dev || "?", fields.area.v, Math.round(p / 20000)].join("|");
  }

  /* ---------- 8. التعلّم بالتصحيح ----------
     الموظف صحّح حقل → بنطلع منه قاعدة تتسجّل في نموذج المرسل */
  function learn(profile, field, line, value) {
    profile = profile || { rules: {}, corrections: 0 };
    var nl = norm(line);
    /* الكلمة الدالة = أطول مقطع عربي/إنجليزي قبل الرقم */
    var before = nl.split(String(value))[0] || nl;
    var words = before.replace(/[^؀-ۿa-zA-Z ]/g, " ").trim().split(/\s+/);
    var kw = words.slice(-2).join(" ").trim() || words[words.length - 1] || "";
    if (!kw) return profile;
    var ns = numsIn(nl);
    profile.rules = profile.rules || {};
    profile.rules[field] = {
      kw: kw,
      pick: ns.indexOf(Number(value)) === ns.length - 1 ? "last" : "first",
      min: Math.max(0, Math.floor(Number(value) * 0.1))
    };
    profile.corrections = (profile.corrections || 0) + 1;
    profile.updated = new Date().toISOString().slice(0, 10);
    return profile;
  }

  /* نضج النموذج — بيحدد إمتى نعتمد رسايله أوتوماتيك */
  function maturity(profile) {
    var n = profile && profile.rules ? Object.keys(profile.rules).length : 0;
    var seen = (profile && profile.seen) || 0;
    if (n >= 4 && seen >= 10) return { lvl: "ناضج", c: "up", pct: 100, auto: true };
    if (n >= 2 && seen >= 5) return { lvl: "بيتعلّم", c: "wrn", pct: 60, auto: false };
    return { lvl: "جديد", c: "dn", pct: Math.min(40, seen * 8), auto: false };
  }

  /* «مالهاش لازمة»: تهنئة أو رد أو صورة من غير كلام.
     مش كفاية إن الرسالة مفيهاش سعر ولا مساحة — إعلان وحدة من غير سعر
     («السعر حسب الدور يرجى التواصل») لسه وحدة، ومحتاج تسأل على سعرها
     مش تخبّيها. فبنبص كمان على أي كلمة بتقول إن فيه وحدة. */
  var UNITISH = /(غرف|غرفه|اوض|دور|م²|م2|متر|مساح|تسليم|استلام|مقدم|قسط|وحد|شق|فيلا|دوبلكس|تاون|توين|بنتهاوس|شاليه|فيو|كمبوند|مشروع|مرحل[ةه] (اولي|تاني|ثالث)|residence|tower|compound|villa|apartment|duplex|sqm|bua|delivery|\bdp\b)/i;
  function junk(raw, fields) {
    if (fields && (fields.price || fields.area)) return false;
    return !UNITISH.test(norm(raw || ""));
  }

  w.MQParse = {
    norm: norm, lines: lines, read: read, quality: quality, classify: classify, move: move,
    detect: detect, fingerprint: fingerprint, learn: learn, maturity: maturity,
    junk: junk, RULES: RULES
  };
})(window);
