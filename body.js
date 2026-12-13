/* Weight tab: log body weight, see the trend, set a goal. Everything is stored on this device. */
(window.PlateCheckModules = window.PlateCheckModules || []).push(function (ctx) {
  "use strict";
  var $ = ctx.$, esc = ctx.esc, toast = ctx.toast;
  var KG_LB = 2.2046226218, MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var W = norm(ctx.lsGet("weights", {}));
  ctx.BODY = { data: function () { return W; } };
  var R = { range: "90", confirm: "", date: "", draft: "" };

  function norm(w) {
    w = w && typeof w === "object" ? w : {};
    var list = (Array.isArray(w.entries) ? w.entries : []).filter(function (x) {
      return x && /^\d{4}-\d{2}-\d{2}$/.test(x.day) && typeof x.kg === "number" && x.kg > 0;
    }).map(function (x) { return { day: x.day, kg: x.kg }; });
    list.sort(function (a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : 0; });
    return { unit: w.unit === "kg" ? "kg" : "lb", goalKg: typeof w.goalKg === "number" && w.goalKg > 0 ? w.goalKg : null, entries: list };
  }
  function save() { ctx.lsSet("weights", W); document.dispatchEvent(new Event("pc-data")); }
  function disp(kg) { return W.unit === "lb" ? kg * KG_LB : kg; }
  function show(kg) { return disp(kg).toFixed(1); }
  function toKg(v) { return W.unit === "lb" ? v / KG_LB : v; }
  function signed(kg) {
    var v = disp(kg), r = Math.round(Math.abs(v) * 10) / 10;
    return r === 0 ? "No change" : (v > 0 ? "+" : "−") + r.toFixed(1) + " " + W.unit;
  }
  function dayNum(k) { var p = k.split("-").map(Number); return Date.UTC(p[0], p[1] - 1, p[2]) / 86400000; }
  function pretty(k, withYear) { var p = k.split("-").map(Number); return MONTHS[p[1] - 1] + " " + p[2] + (withYear ? ", " + p[0] : ""); }
  function todayKey() { return ctx.dayKey(Date.now()); }
  function bounds() { return W.unit === "lb" ? [50, 800] : [25, 360]; }
  function draw() { ctx.refresh("body"); }

  function saveEntry() {
    var inp = $("#wIn"), dt = $("#wDate");
    var v = Number(inp && inp.value), day = (dt && dt.value) || todayKey(), b = bounds();
    if (!inp || !inp.value || !isFinite(v) || v < b[0] || v > b[1]) { toast("Enter a weight between " + b[0] + " and " + b[1] + " " + W.unit + "."); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > todayKey()) { toast("Pick today or an earlier date."); return; }
    var had = W.entries.some(function (e) { return e.day === day; });
    W.entries = W.entries.filter(function (e) { return e.day !== day; }).concat([{ day: day, kg: toKg(v) }]);
    W.entries.sort(function (a, b2) { return a.day < b2.day ? -1 : 1; });
    save(); R.draft = ""; R.date = ""; draw();
    toast(had ? "Updated that day's weigh-in" : "Weigh-in saved");
  }

  function summary() {
    var e = W.entries, last = e[e.length - 1], first = e[0], rows = "";
    if (e.length > 1) rows += '<div class="nrow"><span>Since your first weigh-in</span><b>' + signed(last.kg - first.kg) + '</b></div>';
    var back = e.filter(function (x) { return dayNum(x.day) <= dayNum(last.day) - 7; });
    if (back.length) rows += '<div class="nrow"><span>Vs. about a week ago</span><b>' + signed(last.kg - back[back.length - 1].kg) + '</b></div>';
    if (W.goalKg) {
      var toward = first.kg > W.goalKg ? last.kg > W.goalKg : last.kg < W.goalKg;
      rows += '<div class="nrow"><span>Goal ' + show(W.goalKg) + ' ' + W.unit + '</span><b>' + (toward ? show(Math.abs(last.kg - W.goalKg)) + ' ' + W.unit + ' to go' : 'Goal reached') + '</b></div>';
    }
    var rg = "";
    if (W.goalKg) {
      var span = first.kg - W.goalKg, prog = Math.abs(span) < 0.05 ? 100 : (first.kg - last.kg) / span * 100;
      prog = ctx.clamp(prog, 0, 100);
      rg = ctx.ring(prog, 104, 11, "var(--good)", '<span class="ring-n" style="font-size:24px">' + Math.round(prog) + '%</span><span class="ring-u">to goal</span>', Math.round(prog) + ' percent of the way to your goal');
    }
    return '<section class="label" aria-label="Current weight"><div class="label-top"><span class="label-title">Current</span><span class="label-note">' + pretty(last.day, true) + '</span></div>' +
      '<div class="ringrow"><div class="ringside"><div class="hero"><span class="hero-n">' + show(last.kg) + '</span><span class="hero-u">' + W.unit + '</span></div></div>' + rg + '</div>' + (rows ? '<div class="mid"></div>' + rows : '') + '</section>';
  }

  function chart() {
    var t = todayKey(), all = W.entries;
    var list = R.range === "all" ? all : all.filter(function (e) { return dayNum(e.day) >= dayNum(t) - Number(R.range); });
    if (!list.length) return '<p class="hint">No weigh-ins in this range.</p>';
    var Wd = 320, H = 170, L = 40, Rr = 12, T = 18, B = 26, pw = Wd - L - Rr, ph = H - T - B;
    var vals = list.map(function (e) { return disp(e.kg); }), end = vals[vals.length - 1];
    var goal = W.goalKg ? disp(W.goalKg) : null, showGoal = goal !== null && Math.abs(goal - end) <= 0.3 * end;
    var pool = showGoal ? vals.concat([goal]) : vals, lo = Math.min.apply(null, pool), hi = Math.max.apply(null, pool);
    var pad = Math.max(hi - lo, 2) * 0.12; lo -= pad; hi += pad;
    var steps = [0.5, 1, 2, 5, 10, 20, 50], step = 50;
    for (var i = 0; i < steps.length; i++) { if ((hi - lo) / steps[i] <= 5) { step = steps[i]; break; } }
    var yMin = Math.floor(lo / step) * step, yMax = Math.ceil(hi / step) * step;
    var d0 = dayNum(list[0].day), d1 = dayNum(list[list.length - 1].day);
    if (d1 - d0 < 6) { var mid = (d0 + d1) / 2; d0 = mid - 3; d1 = mid + 3; }
    var x = function (d) { return L + 6 + (d - d0) / (d1 - d0) * (pw - 12); };
    var y = function (v) { return T + ph - (v - yMin) / (yMax - yMin) * ph; };
    var g = "", v;
    for (v = yMin; v <= yMax + 1e-9; v += step) g += '<line class="grid" x1="' + L + '" x2="' + (Wd - Rr) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (L - 6) + '" y="' + (y(v) + 3) + '" text-anchor="end">' + v.toFixed(step < 1 ? 1 : 0) + '</text>';
    var pts = list.map(function (e) { return [x(dayNum(e.day)), y(disp(e.kg)), e]; });
    var path = pts.map(function (p, j) { return (j ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1); }).join("");
    var base = T + ph, area = path + "L" + pts[pts.length - 1][0].toFixed(1) + "," + base + "L" + pts[0][0].toFixed(1) + "," + base + "Z";
    var defs = '<defs><linearGradient id="wfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--good);stop-opacity:.4"/><stop offset="1" style="stop-color:var(--good);stop-opacity:0"/></linearGradient></defs>';
    var dots = "";
    if (pts.length <= 45) pts.slice(0, -1).forEach(function (p) { dots += '<circle class="pt" cx="' + p[0] + '" cy="' + p[1] + '" r="3.5"><title>' + pretty(p[2].day) + ': ' + show(p[2].kg) + ' ' + W.unit + '</title></circle>'; });
    var ep = pts[pts.length - 1], anchor = ep[0] > Wd - 60 ? "end" : "middle";
    var endDot = '<circle class="pt" cx="' + ep[0] + '" cy="' + ep[1] + '" r="5"><title>' + pretty(ep[2].day) + ': ' + show(ep[2].kg) + ' ' + W.unit + '</title></circle>' +
      '<text class="sel halo" x="' + (anchor === "end" ? ep[0] + 4 : ep[0]) + '" y="' + (ep[1] - 10) + '" text-anchor="' + anchor + '">' + show(ep[2].kg) + '</text>';
    var gl = "";
    if (showGoal) gl = '<line class="tgt" x1="' + L + '" x2="' + (Wd - Rr) + '" y1="' + y(goal) + '" y2="' + y(goal) + '"/><text class="halo" x="' + (Wd - Rr) + '" y="' + (y(goal) - 5) + '" text-anchor="end">Goal ' + goal.toFixed(1) + '</text>';
    var xl = list.length > 1
      ? '<text x="' + L + '" y="' + (H - 8) + '">' + pretty(list[0].day) + '</text><text x="' + (Wd - Rr) + '" y="' + (H - 8) + '" text-anchor="end">' + pretty(list[list.length - 1].day) + '</text>'
      : '<text x="' + ep[0] + '" y="' + (H - 8) + '" text-anchor="middle">' + pretty(list[0].day) + '</text>';
    return '<svg class="chart" viewBox="0 0 ' + Wd + ' ' + H + '" role="img" aria-label="Weight in ' + W.unit + ' from ' + show(list[0].kg) + ' to ' + show(list[list.length - 1].kg) + '">' + defs + g + gl + '<path class="ar" d="' + area + '" style="fill:url(#wfill)"/><path class="ln" d="' + path + '"/>' + dots + endDot + xl + '</svg>';
  }

  function history() {
    var rows = W.entries.slice().reverse().slice(0, 30).map(function (e, i, arr) {
      var idx = W.entries.length - 1 - i, prev = W.entries[idx - 1];
      var right = R.confirm === e.day
        ? '<span class="dl">Remove?</span><button type="button" class="link" data-act="w-del-yes" data-day="' + e.day + '">Remove</button><button type="button" class="link" data-act="w-del-no">Keep</button>'
        : '<button type="button" class="link" data-act="w-del" data-day="' + e.day + '" aria-label="Remove ' + pretty(e.day) + '">Remove</button>';
      return '<li><div><span class="d">' + pretty(e.day, true) + '</span><br><span class="dl">' + (prev ? signed(e.kg - prev.kg) + ' vs. previous' : 'First weigh-in') + '</span></div>' +
        '<div class="wr"><span class="v">' + show(e.kg) + ' ' + W.unit + '</span>' + right + '</div></li>';
    }).join("");
    return rows ? '<section class="card"><h2 class="h2">History</h2><ul class="wl">' + rows + '</ul>' + (W.entries.length > 30 ? '<p class="fine">Showing the latest 30 of ' + W.entries.length + '.</p>' : '') + '</section>' : '';
  }

  function render(el) {
    var t = todayKey(), e = W.entries, last = e[e.length - 1], h = "";
    h += '<div><h1 class="h1">Watch the<em class="hl-g">trend, not the day.</em></h1><p class="lede">Log it whenever you weigh in. The trend matters more than any single day.</p></div>';
    h += '<section class="card stack"><h2 class="h2">Log your weight</h2><div class="row2"><div class="field"><label for="wIn">Weight (' + W.unit + ')</label>' +
      '<input id="wIn" type="number" inputmode="decimal" step="0.1" min="0" placeholder="' + (last ? show(last.kg) : (W.unit === "lb" ? "e.g. 180.0" : "e.g. 80.0")) + '" value="' + esc(R.draft) + '"></div>' +
      '<div class="field"><label for="wDate">Date</label><input id="wDate" type="date" max="' + t + '" value="' + (R.date || t) + '"></div></div>' +
      '<button type="button" class="btn primary" data-act="w-save">Save weigh-in</button></section>';
    if (e.length) h += summary();
    h += '<section class="card stack"><div class="row-between"><h2 class="h2">Trend</h2><div class="chips" role="group" aria-label="Range">' +
      [["30", "30 days"], ["90", "90 days"], ["all", "All"]].map(function (r) { return '<button type="button" class="chip" data-act="w-range" data-r="' + r[0] + '" aria-pressed="' + (R.range === r[0]) + '">' + r[1] + '</button>'; }).join("") + '</div></div>' +
      (e.length ? chart() + '<p class="hint">Every weigh-in is listed under History.</p>' : '<p class="hint">Your trend line appears here after your first weigh-in. Log one above to start.</p>') + '</section>';
    h += history();
    h += '<section class="card stack"><h2 class="h2">Units and goal</h2><div class="field"><span class="lbl">Units</span><div class="chips" role="group">' +
      [["lb", "Pounds"], ["kg", "Kilograms"]].map(function (u) { return '<button type="button" class="chip" data-act="w-unit" data-u="' + u[0] + '" aria-pressed="' + (W.unit === u[0]) + '">' + u[1] + '</button>'; }).join("") + '</div></div>' +
      '<div class="field"><label for="wGoal">Goal weight (' + W.unit + ')</label><input id="wGoal" type="number" inputmode="decimal" step="0.1" placeholder="Optional" value="' + (W.goalKg ? show(W.goalKg) : "") + '"></div></section>';
    h += '<p class="fine">Saved only on this phone. Body weight shifts by a few pounds a day with water and food, so look at the line, not one dot.</p>';
    el.innerHTML = h;
  }

  document.addEventListener("click", function (ev) {
    var el = ev.target.closest('[data-act^="w-"]'); if (!el) return;
    var a = el.dataset.act;
    if (a === "w-save") saveEntry();
    else if (a === "w-range") { R.range = el.dataset.r; draw(); }
    else if (a === "w-unit") { W.unit = el.dataset.u === "kg" ? "kg" : "lb"; save(); draw(); }
    else if (a === "w-del") { R.confirm = el.dataset.day; draw(); }
    else if (a === "w-del-no") { R.confirm = ""; draw(); }
    else if (a === "w-del-yes") { W.entries = W.entries.filter(function (x) { return x.day !== el.dataset.day; }); R.confirm = ""; save(); draw(); toast("Removed"); }
  });
  document.addEventListener("input", function (ev) {
    if (ev.target.id === "wIn") R.draft = ev.target.value;
  });
  document.addEventListener("change", function (ev) {
    var t = ev.target;
    if (t.id === "wDate") R.date = t.value;
    else if (t.id === "wGoal") {
      var v = Number(t.value), b = bounds();
      if (!t.value) W.goalKg = null;
      else if (isFinite(v) && v >= b[0] && v <= b[1]) W.goalKg = toKg(v);
      else { toast("Enter a goal between " + b[0] + " and " + b[1] + " " + W.unit + "."); t.value = W.goalKg ? show(W.goalKg) : ""; return; }
      save(); draw();
    }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && ev.target.id === "wIn") { ev.preventDefault(); saveEntry(); }
  });

  return { tab: "body", render: render };
});
