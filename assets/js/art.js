/* ============================================================
   مناطق · الرسومات
   ------------------------------------------------------------
   لحد ما توصل صور حقيقية، كل حي وكل مشروع ليه رسمة بهوية مناطق.
   الرسمة مش زينة: بتتكلم بالأرقام.
     • الحي: الأبراج أطول كل ما المتر أغلى، والشبابيك المنوّرة
       على قد الطلب، وكل نقطة خضرا فوق = فرصة في الحي.
     • المشروع: الأدوار المنوّرة = نسبة الإنجاز المرصودة، واللي
       فوقها لسه سقالات.
   نفس الاسم بيطلع نفس الرسمة كل مرة. ولو المشروع أو الحي اتحطله
   صورة (img)، الصورة بتاخد مكان الرسمة لوحدها.
   ============================================================ */
(function (w) {
  "use strict";
  var M = w.MQ, D = M.D;

  function seed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6D2B79F5; var t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function r1(n) { return Math.round(n * 10) / 10; }

  /* لكل منطقة شكل: المقطم هضبة، التجمع كمبوندات واطية،
     العاصمة أبراج، وزايد فيلات وشجر */
  var STYLE = {
    "المقطم":           { hill: 1,   minH: 34, maxH: 92,  wMin: 22, wMax: 40, trees: 0 },
    "القاهرة الجديدة":  { hill: 0,   minH: 26, maxH: 78,  wMin: 30, wMax: 52, trees: 3 },
    "العاصمة الإدارية": { hill: 0,   minH: 40, maxH: 150, wMin: 18, wMax: 34, trees: 0, spire: 1 },
    "الشيخ زايد":       { hill: 0,   minH: 18, maxH: 52,  wMin: 34, wMax: 56, trees: 6 }
  };

  /* ---------------- الحي ---------------- */
  function district(name, opt) {
    opt = opt || {};
    var info = D.DISTRICT_INFO && D.DISTRICT_INFO[name];
    if (info && info.img) return img(info.img, name);
    var region = M.regionOfDistrict(name) || "المقطم";
    var row = M.districtRow(region, name) || [name, D.REGIONS[region].ppm, null, 60, 0];
    /* الأغلى أطول: نسبة متر الحي لأغلى حي في المنطقة */
    var top = Math.max.apply(null, D.REGIONS[region].districts.map(function (x) { return x[1]; }));
    return skyline(name, region, 0.55 + 0.45 * (row[1] / top), row[3] || 60, M.oppCount(region, name), opt.h);
  }
  /* المنطقة كلها: نفس الشكل، بطلبها وفرصها */
  function region(r, opt) {
    opt = opt || {};
    var R = D.REGIONS[r];
    if (!R) return "";
    if (R.img) return img(R.img, r);
    var all = Object.keys(D.REGIONS).map(function (k) { return D.REGIONS[k].ppm; });
    return skyline(r, r, 0.6 + 0.4 * (R.ppm / Math.max.apply(null, all)), R.demand || 60, M.oppCount(r), opt.h);
  }
  function skyline(name, region, k, demand, opps, hh) {
    var S = STYLE[region] || STYLE["المقطم"], rnd = seed(name);
    var W = 600, H = hh || 200, G = H - 18;
    var lit = Math.max(0.12, Math.min(0.7, demand / 100 * 0.62));
    var out = [], wins = [], x = 8, i = 0;

    if (S.hill) {
      out.push('<path class="a-hill" d="M0 ' + G + ' L0 ' + (G - 26) + ' Q80 ' + (G - 40) + ' 150 ' + (G - 36) +
        ' L' + (W - 120) + ' ' + (G - 36) + ' Q' + (W - 40) + ' ' + (G - 34) + ' ' + W + ' ' + (G - 18) + ' L' + W + ' ' + G + ' Z"/>');
    }
    var base = S.hill ? G - 34 : G;
    while (x < W - 10) {
      var bw = S.wMin + rnd() * (S.wMax - S.wMin);
      if (x + bw > W - 6) bw = W - 6 - x;
      if (bw < 12) break;
      var bh = (S.minH + rnd() * (S.maxH - S.minH)) * k;
      if (rnd() < 0.12) bh *= 0.55;
      var y = base - bh;
      out.push('<rect class="a-b" x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(bw) + '" height="' + r1(bh) +
        '" style="--d:' + (i * 45) + 'ms"/>');
      if (S.spire && bh > 110 && rnd() < 0.6) {
        out.push('<path class="a-b" d="M' + r1(x + bw / 2 - 2) + ' ' + r1(y) + ' L' + r1(x + bw / 2) + ' ' + r1(y - 22) +
          ' L' + r1(x + bw / 2 + 2) + ' ' + r1(y) + ' Z"/>');
      }
      /* الشبابيك */
      for (var wy = y + 6; wy < base - 6 && wins.length < 260; wy += 9) {
        for (var wx = x + 4; wx < x + bw - 6; wx += 7) {
          if (rnd() < lit) wins.push('<rect class="a-w" x="' + r1(wx) + '" y="' + r1(wy) + '" width="3" height="4" style="--d:' +
            Math.round(300 + rnd() * 1400) + 'ms"/>');
        }
      }
      x += bw + 2 + rnd() * 5;
      i++;
    }
    var trees = [];
    for (var t = 0; t < (S.trees || 0); t++) {
      var tx = 20 + rnd() * (W - 40), ts = 6 + rnd() * 6;
      trees.push('<circle class="a-t" cx="' + r1(tx) + '" cy="' + r1(G - ts) + '" r="' + r1(ts) + '"/>');
    }
    /* نقطة خضرا فوق المدينة لكل فرصة في الحي */
    var pins = [];
    for (var p = 0; p < Math.min(opps, 5); p++) {
      var px = 60 + (p + 0.5) * ((W - 120) / Math.max(1, Math.min(opps, 5)));
      pins.push('<g class="a-pin" style="--d:' + (900 + p * 220) + 'ms"><circle cx="' + r1(px) + '" cy="22" r="5"/>' +
        '<circle class="a-ring" cx="' + r1(px) + '" cy="22" r="5"/></g>');
    }
    return '<svg class="art art-d" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMax slice" role="img" aria-label="رسمة ' +
      M.esc(name) + ': ' + (opps ? M.oppWord(opps) : "مفيش فرص دلوقتي") + '">' +
      out.join("") + trees.join("") + wins.join("") +
      '<line class="a-g" x1="0" y1="' + G + '" x2="' + W + '" y2="' + G + '"/>' + pins.join("") + '</svg>';
  }

  /* ---------------- المشروع ---------------- */
  function kindOf(p) {
    var t = (p.nm + " " + (p.type || "")).toLowerCase();
    if (/tower|برج|capital|office|مكتب/.test(t)) return "tower";
    if (/compound|boutique|villa|west|zayed|زايد|كمبوند|فيلا/.test(t)) return "cluster";
    return "blocks";
  }
  function project(p, opt) {
    opt = opt || {};
    if (p.img) return img(p.img, p.nm);
    var rnd = seed(p.id + p.nm), kind = kindOf(p);
    var W = 600, H = opt.h || 240, G = H - 16, pct = Math.max(0, Math.min(100, p.pct || 0));
    var blocks = [];
    if (kind === "tower") blocks = [{ w: 96, f: 22 }, { w: 54, f: 9 }];
    else if (kind === "cluster") { for (var c = 0; c < 6; c++) blocks.push({ w: 52 + rnd() * 20, f: 3 + Math.floor(rnd() * 3) }); }
    else { for (var b = 0; b < 3; b++) blocks.push({ w: 80 + rnd() * 30, f: 9 + Math.floor(rnd() * 6) }); }

    var FH = kind === "tower" ? 8 : kind === "cluster" ? 13 : 10;
    var total = blocks.reduce(function (a, q) { return a + q.w + 18; }, -18);
    var x = (W - total) / 2, out = [], k = 0, cranes = [];
    blocks.forEach(function (q, bi) {
      var hgt = q.f * FH, y0 = G - hgt;
      var done = Math.round(q.f * pct / 100);
      for (var f = 0; f < q.f; f++) {
        var fy = G - (f + 1) * FH;
        if (f < done) {
          out.push('<rect class="a-fl" x="' + r1(x) + '" y="' + r1(fy) + '" width="' + r1(q.w) + '" height="' + (FH - 1) +
            '" style="--d:' + (k * 28) + 'ms"/>');
          for (var wx = x + 5; wx < x + q.w - 6; wx += 9) {
            if (rnd() < 0.55) out.push('<rect class="a-w" x="' + r1(wx) + '" y="' + r1(fy + FH * 0.28) + '" width="4" height="' +
              r1(FH * 0.42) + '" style="--d:' + (k * 28 + 200) + 'ms"/>');
          }
        } else {
          out.push('<rect class="a-sc" x="' + r1(x) + '" y="' + r1(fy) + '" width="' + r1(q.w) + '" height="' + (FH - 1) + '"/>');
        }
        k++;
      }
      if (done < q.f && bi === 0) {
        var cx = x + q.w * 0.7, top = y0 - 30;
        cranes.push('<path class="a-cr" d="M' + r1(cx) + ' ' + r1(G) + ' L' + r1(cx) + ' ' + r1(top) + ' M' + r1(cx - 30) + ' ' +
          r1(top + 6) + ' L' + r1(cx + 70) + ' ' + r1(top + 6) + ' M' + r1(cx + 55) + ' ' + r1(top + 6) + ' L' + r1(cx + 55) + ' ' +
          r1(top + 30) + '"/>');
      }
      x += q.w + 18;
    });
    return '<svg class="art art-p" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMax meet" role="img" aria-label="رسمة ' +
      M.esc(p.nm) + ': الإنجاز المرصود ' + pct + '%">' + cranes.join("") + out.join("") +
      '<line class="a-g" x1="0" y1="' + G + '" x2="' + W + '" y2="' + G + '"/></svg>';
  }

  function img(src, alt) {
    return '<img class="art art-img" src="' + M.esc(src) + '" alt="' + M.esc(alt) + '" loading="lazy">';
  }

  M.art = { district: district, region: region, project: project };
})(window);
