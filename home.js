/* Home tab: this week at a glance, personal records, training consistency, eating and weight. */
(window.PlateCheckModules = window.PlateCheckModules || []).push(function (ctx) {
  "use strict";
  var S = ctx.S, $ = ctx.$, esc = ctx.esc, fmt = ctx.fmt, I = ctx.I, ring = ctx.ring, toast = ctx.toast, str = ctx.str;
  var TR = ctx.TR, T = TR.T, LIFT = ctx.LIFT;
  var KG_LB = 2.2046226218, MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var R = { form: false, d: { name: "", w: "", reps: "", day: "" }, open: "", all: false, confirm: "" };

  function todayKey() { return ctx.dayKey(Date.now()); }
  function monday() { return ctx.addDays(todayKey(), -ctx.dow(new Date())); }
  function pretty(k, withYear) { var p = k.split("-").map(Number); return MONTHS[p[1] - 1] + " " + p[2] + (withYear ? ", " + p[0] : ""); }
  function dayNum(k) { var p = k.split("-").map(Number); return Date.UTC(p[0], p[1] - 1, p[2]) / 86400000; }
  function draw() { ctx.refresh("home"); }
  function body() { return ctx.BODY ? ctx.BODY.data() : { unit: "lb", goalKg: null, entries: [] }; }
  function wUnit() { return body().unit === "kg" ? "kg" : "lb"; }
  function wDisp(kg) { return wUnit() === "lb" ? kg * KG_LB : kg; }
  function wSigned(kg) { var v = wDisp(kg), r = Math.round(Math.abs(v) * 10) / 10; return r === 0 ? "No change" : (v > 0 ? "+" : "−") + r.toFixed(1) + " " + wUnit(); }
  function topRound(x, y, w, h, r) {
    x = +x; y = +y; w = +w; h = +h; r = Math.min(r, h / 2, w / 2);
    return "M" + x + "," + (y + h) + "V" + (y + r) + "Q" + x + "," + y + " " + (x + r) + "," + y + "H" + (x + w - r) + "Q" + (x + w) + "," + y + " " + (x + w) + "," + (y + r) + "V" + (y + h) + "Z";
  }

  /* ---------- this week ---------- */
  function tile(color, pct, inner, label, sub) {
    var fs = inner.length > 4 ? 17 : 22;
    return '<div class="tile">' + ring(pct, 88, 9, color, '<span class="ring-n" style="font-size:' + fs + 'px">' + esc(inner) + '</span>', label + ": " + inner + ", " + sub) +
      '<b class="tl">' + label + '</b><span class="ts">' + esc(sub) + '</span></div>';
  }
  function weightTile() {
    var B = body(), e = B.entries, color = "var(--good)";
    if (!e.length) return tile(color, 0, "–", "Weight", "no weigh-ins yet");
    var last = e[e.length - 1], first = e[0];
    if (B.goalKg) {
      var span = first.kg - B.goalKg, prog = Math.abs(span) < 0.05 ? 100 : ctx.clamp((first.kg - last.kg) / span * 100, 0, 100);
      return tile(color, prog, Math.round(prog) + "%", "Weight", "to goal");
    }
    if (e.length > 1) { var d = wDisp(last.kg - first.kg); return tile(color, 0, (d > 0 ? "+" : d < 0 ? "−" : "") + (Math.round(Math.abs(d) * 10) / 10), "Weight", wUnit() + " since you started"); }
    return tile(color, 0, String(Math.round(wDisp(last.kg) * 10) / 10), "Weight", wUnit() + ", first weigh-in");
  }
  function logSet() {
    var set = {};
    S.meals.forEach(function (m) { if (m.day) set[m.day] = 1; });
    Object.keys(T.done).forEach(function (k) { set[k] = 1; });
    body().entries.forEach(function (e) { set[e.day] = 1; });
    LIFT.records().forEach(function (r) { r.entries.forEach(function (e) { set[e.day] = 1; }); });
    return set;
  }
  function streakDays() {
    var set = logSet(), k = todayKey(), n = 0;
    if (!set[k]) k = ctx.addDays(k, -1);
    while (set[k] && n < 1000) { n++; k = ctx.addDays(k, -1); }
    return n;
  }
  function weekCard() {
    var t = todayKey(), mon = monday(), st = TR.weekStats(), has = TR.weekHasDays() && st.total > 0;
    var wm = S.meals.filter(function (m) { return m.day >= mon && m.day <= t; }), good = wm.filter(function (m) { return m.rating === "good"; }).length;
    var train = has ? tile("var(--work)", st.done / st.total * 100, st.done + "/" + st.total, "Training", "workouts done") : tile("var(--work)", 0, "–", "Training", "no plan yet");
    var eat = wm.length ? tile("var(--s1)", good / wm.length * 100, Math.round(good / wm.length * 100) + "%", "Eating", "good choices") : tile("var(--s1)", 0, "–", "Eating", "no meals yet");
    var sd = streakDays(), done = Object.keys(T.done).length;
    return '<section class="card stack" aria-label="This week"><div class="row-between"><div><p class="eyebrow eb-r">Scoreboard</p><h2 class="h2">This week</h2></div><span class="label-note">Mon to Sun</span></div>' +
      '<div class="trio">' + train + eat + weightTile() + '</div>' +
      '<div><div class="nrow"><span>Logging streak</span><b>' + sd + (sd === 1 ? " day" : " days") + '</b></div><div class="nrow"><span>Workouts completed</span><b>' + done + '</b></div></div></section>';
  }

  /* ---------- personal records ---------- */
  function spark(r) {
    var Wd = 300, H = 104, L = 34, Rr = 12, Tp = 18, B = 22, pw = Wd - L - Rr, ph = H - Tp - B, s = r.series;
    var vals = s.map(function (p) { return parseFloat(LIFT.showKg(p.kg)); }), vmin = Math.min.apply(null, vals), vmax = Math.max.apply(null, vals);
    var lo = vmin, hi = vmax, pad = Math.max(hi - lo, 1) * 0.25; lo -= pad; hi += pad;
    var d0 = dayNum(s[0].day), d1 = dayNum(s[s.length - 1].day);
    var x = function (d) { return L + 8 + (d - d0) / (d1 - d0) * (pw - 16); }, y = function (v) { return Tp + ph - (v - lo) / (hi - lo) * ph; };
    var g = '<line class="grid" x1="' + L + '" x2="' + (Wd - Rr) + '" y1="' + y(vmax) + '" y2="' + y(vmax) + '"/><text x="' + (L - 6) + '" y="' + (y(vmax) + 3) + '" text-anchor="end">' + vmax + '</text>';
    if (vmin !== vmax) g += '<line class="grid" x1="' + L + '" x2="' + (Wd - Rr) + '" y1="' + y(vmin) + '" y2="' + y(vmin) + '"/><text x="' + (L - 6) + '" y="' + (y(vmin) + 3) + '" text-anchor="end">' + vmin + '</text>';
    var pts = s.map(function (p, i) { return [x(dayNum(p.day)), y(vals[i]), p, vals[i]]; });
    var path = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1); }).join("");
    var dots = "", bestAt = -1;
    pts.forEach(function (p, i) { if (p[2].e === r.best) bestAt = i; });
    if (bestAt < 0) pts.forEach(function (p, i) { if (p[3] === vmax && bestAt < 0) bestAt = i; });
    pts.forEach(function (p, i) {
      if (i !== bestAt) dots += '<circle class="po sm" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.5"><title>' + pretty(p[2].day) + ': ' + p[3] + ' ' + LIFT.unit() + '</title></circle>';
    });
    var bp = pts[bestAt], anchor = bp[0] > Wd - 40 ? "end" : bp[0] < L + 20 ? "start" : "middle";
    dots += '<circle class="po" cx="' + bp[0].toFixed(1) + '" cy="' + bp[1].toFixed(1) + '" r="5.5"><title>PR ' + pretty(bp[2].day) + ': ' + bp[3] + ' ' + LIFT.unit() + '</title></circle>' +
      '<text class="sel halo" x="' + (anchor === "end" ? bp[0] + 4 : anchor === "start" ? bp[0] - 4 : bp[0]) + '" y="' + (bp[1] - 10) + '" text-anchor="' + anchor + '">' + bp[3] + '</text>';
    var xl = '<text x="' + L + '" y="' + (H - 6) + '">' + pretty(s[0].day) + '</text><text x="' + (Wd - Rr) + '" y="' + (H - 6) + '" text-anchor="end">' + pretty(s[s.length - 1].day) + '</text>';
    return '<svg class="chart" viewBox="0 0 ' + Wd + ' ' + H + '" role="img" aria-label="' + esc(r.name) + ' best weight per day, from ' + vals[0] + ' to ' + vals[vals.length - 1] + ' ' + LIFT.unit() + '">' + g + '<path class="lo" d="' + path + '"/>' + dots + xl + '</svg>';
  }
  function histRow(e) {
    var u = LIFT.unit(), del = R.confirm === e.id
      ? '<span class="dl">Remove?</span><button type="button" class="link" data-act="h-del-yes" data-id="' + esc(e.id) + '">Remove</button><button type="button" class="link" data-act="h-del-no">Keep</button>'
      : '<button type="button" class="link" data-act="h-del" data-id="' + esc(e.id) + '" aria-label="Remove the ' + pretty(e.day) + ' entry">Remove</button>';
    return '<li><div><span class="d">' + pretty(e.day, true) + '</span><br><span class="dl">' + (e.src === "auto" ? "From a finished workout" : "Logged by you") + '</span></div>' +
      '<div class="wr"><span class="v">' + LIFT.showEntry(e) + ' ' + u + (e.reps ? ' × ' + e.reps : '') + '</span>' + del + '</div></li>';
  }
  function detail(r) {
    var rows = r.entries.slice().reverse();
    return '<div class="pr-det">' + (r.series.length > 1 ? spark(r) : '<p class="hint">Log this lift on another day and your progress line appears here.</p>') +
      '<ul class="wl">' + rows.slice(0, 8).map(histRow).join("") + '</ul>' + (rows.length > 8 ? '<p class="fine">Showing the latest 8 of ' + rows.length + '.</p>' : '') +
      '<button type="button" class="link" data-act="h-log-this" data-name="' + esc(r.name) + '">Log another ' + esc(r.name) + ' lift</button></div>';
  }
  function prRow(r) {
    var open = R.open === r.key, b = r.best, u = LIFT.unit(), recent = r.improved && b.day >= ctx.addDays(todayKey(), -14);
    var sub = pretty(b.day) + (b.reps ? " · " + b.reps + (b.reps === 1 ? " rep" : " reps") : "") + (r.count > 1 ? " · " + r.count + " logs" : "");
    return '<li class="pr"><button type="button" class="pr-main" data-act="h-open" data-k="' + esc(r.key) + '" aria-expanded="' + open + '">' +
      '<span class="ex-ic" aria-hidden="true">' + I.dumb + '</span>' +
      '<span class="pr-m"><span class="nm">' + esc(r.name) + (recent ? ' <span class="newtag">NEW PR</span>' : '') + '</span><span class="dt">' + esc(sub) + '</span></span>' +
      '<span class="pr-r"><span class="pr-v">' + LIFT.showEntry(b) + '<small>' + u + '</small></span>' + (r.improved ? '<span class="up">' + LIFT.showDelta(r.deltaKg) + ' ' + u + '</span>' : '') + '</span></button>' +
      (open ? detail(r) : '') + '</li>';
  }
  function liftForm() {
    var u = LIFT.unit(), names = LIFT.names();
    T.week.forEach(function (d) { if (d) d.exercises.forEach(function (x) { if (names.indexOf(x.name) < 0) names.push(x.name); }); });
    return '<div class="lf stack"><div class="field"><label for="hlName">Exercise</label><input id="hlName" type="text" list="hlNames" maxlength="70" autocomplete="off" placeholder="e.g. Bench press" value="' + esc(R.d.name) + '">' +
      '<datalist id="hlNames">' + names.slice(0, 40).map(function (n) { return '<option value="' + esc(n) + '"></option>'; }).join("") + '</datalist></div>' +
      '<div class="row2"><div class="field"><label for="hlW">Weight (' + u + ')</label><input id="hlW" type="number" inputmode="decimal" step="0.5" min="0" placeholder="e.g. 135" value="' + esc(R.d.w) + '"></div>' +
      '<div class="field"><label for="hlR">Reps (optional)</label><input id="hlR" type="number" inputmode="numeric" min="1" max="200" placeholder="e.g. 5" value="' + esc(R.d.reps) + '"></div></div>' +
      '<div class="field"><label for="hlD">Date</label><input id="hlD" type="date" max="' + todayKey() + '" value="' + esc(R.d.day || todayKey()) + '"></div>' +
      '<div class="btn-row"><button type="button" class="btn primary" data-act="h-save">Save lift</button><button type="button" class="btn" data-act="h-cancel">Cancel</button></div></div>';
  }
  function prCard() {
    var recs = LIFT.records(), shown = R.all ? recs : recs.slice(0, 5);
    var h = '<section class="card stack" aria-label="Personal records"><div class="row-between"><div><p class="eyebrow eb-w">Work</p><h2 class="h2">Personal records</h2><p class="hint">Heaviest weight logged for each lift.</p></div>' +
      (R.form ? '' : '<button type="button" class="btn light sm" data-act="h-form">Log a lift</button>') + '</div>';
    if (R.form) h += liftForm();
    if (!recs.length) {
      if (!R.form) h += '<p class="empty">No records yet. Type the weight on each exercise in Train and mark the workout done, or tap Log a lift. Every PR lands here.</p>';
    } else {
      h += '<ul class="prs">' + shown.map(prRow).join("") + '</ul>' +
        (recs.length > 5 ? '<button type="button" class="link" data-act="h-all" style="align-self:flex-start">' + (R.all ? 'Show fewer' : 'Show all ' + recs.length + ' lifts') + '</button>' : '');
    }
    return h + '</section>';
  }

  /* ---------- training consistency ---------- */
  function weekCounts(n) {
    var mon = monday(), out = [], keys = Object.keys(T.done);
    for (var i = n - 1; i >= 0; i--) {
      var a = ctx.addDays(mon, -7 * i), b = ctx.addDays(a, 6);
      out.push({ start: a, n: keys.filter(function (k) { return k >= a && k <= b; }).length, now: i === 0 });
    }
    return out;
  }
  function trainChart(wk, plan) {
    var Wd = 320, H = 150, L = 28, Rr = 8, Tp = 18, B = 26, pw = Wd - L - Rr, ph = H - Tp - B;
    var mx = Math.max(plan, Math.max.apply(null, wk.map(function (w) { return w.n; })), 3), yMax = mx <= 7 ? mx : Math.ceil(mx / 2) * 2, step = yMax <= 7 ? 1 : 2;
    var y = function (v) { return Tp + ph - v / yMax * ph; }, pitch = pw / wk.length, bw = Math.min(26, pitch - 8), g = "", v;
    for (v = 0; v <= yMax; v += step) g += '<line class="grid" x1="' + L + '" x2="' + (Wd - Rr) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (L - 6) + '" y="' + (y(v) + 3) + '" text-anchor="end">' + v + '</text>';
    var tl = plan ? '<line class="tgt" x1="' + L + '" x2="' + (Wd - Rr) + '" y1="' + y(plan) + '" y2="' + y(plan) + '"/>' : "";
    var bars = "", labs = "";
    wk.forEach(function (w, i) {
      var cx = L + pitch * i + pitch / 2, h = w.n / yMax * ph;
      if (w.n > 0) bars += '<path class="tb' + (w.now ? ' on' : '') + '" d="' + topRound((cx - bw / 2).toFixed(1), (y(w.n)).toFixed(1), bw.toFixed(1), h.toFixed(1), 5) + '"><title>Week of ' + pretty(w.start) + ': ' + w.n + (w.n === 1 ? ' workout' : ' workouts') + '</title></path>';
      else bars += '<rect class="tb zero" x="' + (cx - bw / 2).toFixed(1) + '" y="' + (y(0) - 2) + '" width="' + bw.toFixed(1) + '" height="2" rx="1"><title>Week of ' + pretty(w.start) + ': no workouts</title></rect>';
      if ((wk.length - 1 - i) % 2 === 0) labs += '<text' + (w.now ? ' class="sel"' : '') + ' x="' + cx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle">' + pretty(w.start).replace(" ", " ") + '</text>';
      if (w.now && w.n > 0) labs += '<text class="sel halo" x="' + cx.toFixed(1) + '" y="' + (y(w.n) - 6) + '" text-anchor="middle">' + w.n + '</text>';
    });
    var pl = plan ? '<text class="halo" x="' + (L + 6) + '" y="' + (y(plan) - 5) + '" text-anchor="start">Plan ' + plan + '</text>' : "";
    return '<svg class="chart" viewBox="0 0 ' + Wd + ' ' + H + '" role="img" aria-label="Workouts finished in each of the last ' + wk.length + ' weeks">' + g + tl + bars + pl + labs + '</svg>';
  }
  function trainCard() {
    var wk = weekCounts(8), total = wk.reduce(function (a, w) { return a + w.n; }, 0);
    var plan = TR.weekHasDays() ? T.week.filter(function (d) { return d && d.type !== "rest"; }).length : T.prefs.days.length;
    var h = '<section class="card stack" aria-label="Training consistency"><div class="row-between"><div><p class="eyebrow eb-w">Work</p><h2 class="h2">Training consistency</h2><p class="hint">Workouts finished each week.</p></div><button type="button" class="link" data-act="tab" data-tab="train">Open Train</button></div>';
    if (!total) return h + '<p class="empty">No reps in the bank yet. Finish a workout in Train and your weeks start stacking up here.</p></section>';
    return h + trainChart(wk, plan) + '<p class="hint">' + total + (total === 1 ? ' workout' : ' workouts') + ' in the last 8 weeks' + (plan ? ', ' + plan + ' planned per week.' : '.') + '</p></section>';
  }

  /* ---------- eating and weight ---------- */
  function eatCard() {
    var t = todayKey(), from = ctx.addDays(t, -6), ms = S.meals.filter(function (m) { return m.day >= from && m.day <= t; }), days = {}, cal = 0, pro = 0, good = 0;
    ms.forEach(function (m) { days[m.day] = 1; cal += ctx.num(m.calories); pro += ctx.num(m.protein); if (m.rating === "good") good++; });
    var n = Object.keys(days).length, target = S.profile.kcal;
    var h = '<section class="card stack" aria-label="Eating, last 7 days"><div class="row-between"><div><p class="eyebrow eb-p">Play</p><h2 class="h2">Eating, last 7 days</h2></div><button type="button" class="link" data-act="tab" data-tab="today">Open Today</button></div>';
    if (!n) return h + '<p class="empty">Snap a meal on Today and your fuel numbers show up here.</p></section>';
    var avg = cal / n, diff = avg - target, vs = Math.abs(diff) <= target * 0.05 ? "on target" : fmt(Math.abs(diff)) + (diff > 0 ? " over" : " under") + " target";
    return h + '<div><div class="nrow"><span>Average calories</span><b>' + fmt(avg) + ' kcal <small class="dl">(' + vs + ')</small></b></div>' +
      '<div class="nrow"><span>Average protein</span><b>' + fmt(pro / n) + ' g</b></div>' +
      '<div class="nrow"><span>Days logged</span><b>' + n + ' of 7</b></div>' +
      '<div class="nrow"><span>Good choices</span><b>' + good + ' of ' + ms.length + (ms.length === 1 ? ' meal' : ' meals') + '</b></div></div></section>';
  }
  function weightChart(list) {
    var Wd = 320, H = 118, L = 38, Rr = 12, Tp = 16, B = 22, pw = Wd - L - Rr, ph = H - Tp - B;
    var vals = list.map(function (e) { return wDisp(e.kg); }), vmin = Math.min.apply(null, vals), vmax = Math.max.apply(null, vals), pad = Math.max(vmax - vmin, 2) * 0.2, lo = vmin - pad, hi = vmax + pad;
    var d0 = dayNum(list[0].day), d1 = dayNum(list[list.length - 1].day);
    var x = function (d) { return L + 6 + (d - d0) / (d1 - d0) * (pw - 12); }, y = function (v) { return Tp + ph - (v - lo) / (hi - lo) * ph; };
    var g = '<line class="grid" x1="' + L + '" x2="' + (Wd - Rr) + '" y1="' + y(vmax) + '" y2="' + y(vmax) + '"/><text x="' + (L - 6) + '" y="' + (y(vmax) + 3) + '" text-anchor="end">' + vmax.toFixed(1) + '</text>';
    if (vmax - vmin >= 0.05) g += '<line class="grid" x1="' + L + '" x2="' + (Wd - Rr) + '" y1="' + y(vmin) + '" y2="' + y(vmin) + '"/><text x="' + (L - 6) + '" y="' + (y(vmin) + 3) + '" text-anchor="end">' + vmin.toFixed(1) + '</text>';
    var pts = list.map(function (e, i) { return [x(dayNum(e.day)), y(vals[i]), e]; });
    var path = pts.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(""), base = Tp + ph;
    var area = path + "L" + pts[pts.length - 1][0].toFixed(1) + "," + base + "L" + pts[0][0].toFixed(1) + "," + base + "Z", ep = pts[pts.length - 1];
    return '<svg class="chart" viewBox="0 0 ' + Wd + ' ' + H + '" role="img" aria-label="Weight from ' + vals[0].toFixed(1) + ' to ' + vals[vals.length - 1].toFixed(1) + ' ' + wUnit() + '">' +
      '<defs><linearGradient id="hfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--good);stop-opacity:.4"/><stop offset="1" style="stop-color:var(--good);stop-opacity:0"/></linearGradient></defs>' + g +
      '<path class="ar" d="' + area + '" style="fill:url(#hfill)"/><path class="ln" d="' + path + '"/><circle class="pt" cx="' + ep[0].toFixed(1) + '" cy="' + ep[1].toFixed(1) + '" r="5"><title>' + pretty(ep[2].day) + ': ' + vals[vals.length - 1].toFixed(1) + ' ' + wUnit() + '</title></circle>' +
      '<text x="' + L + '" y="' + (H - 6) + '">' + pretty(list[0].day) + '</text><text x="' + (Wd - Rr) + '" y="' + (H - 6) + '" text-anchor="end">' + pretty(list[list.length - 1].day) + '</text></svg>';
  }
  function weightCard() {
    var B = body(), e = B.entries, h = '<section class="card stack" aria-label="Weight"><div class="row-between"><div><p class="eyebrow eb-r">Results</p><h2 class="h2">Weight</h2></div><button type="button" class="link" data-act="tab" data-tab="body">Open Weight</button></div>';
    if (!e.length) return h + '<p class="empty">Log a weigh-in in the Weight tab and the scale starts keeping score here.</p></section>';
    var last = e[e.length - 1], cut = dayNum(last.day) - 30, recent = e.filter(function (x) { return dayNum(x.day) >= cut; }), list = recent.length > 1 ? recent : e;
    var base = e.filter(function (x) { return dayNum(x.day) <= cut; }), ref = base.length ? base[base.length - 1] : e[0];
    var change = e.length > 1 ? '<p class="side-l" style="margin:0">' + wSigned(last.kg - ref.kg) + (base.length ? ' in 30 days' : ' since your first weigh-in') + '</p>' : '<p class="side-l" style="margin:0">' + pretty(last.day, true) + '</p>';
    h += '<div class="hero"><span class="hero-n" style="font-size:44px">' + (Math.round(wDisp(last.kg) * 10) / 10).toFixed(1) + '</span><span class="hero-u">' + wUnit() + '</span></div>' + change;
    if (B.goalKg) {
      var toward = e[0].kg > B.goalKg ? last.kg > B.goalKg : last.kg < B.goalKg;
      h += '<p class="side-l" style="margin:0">Goal ' + (Math.round(wDisp(B.goalKg) * 10) / 10).toFixed(1) + ' ' + wUnit() + (toward ? ', ' + (Math.round(Math.abs(wDisp(last.kg - B.goalKg)) * 10) / 10).toFixed(1) + ' ' + wUnit() + ' to go' : ', reached') + '</p>';
    }
    return h + (list.length > 1 ? weightChart(list) : '') + '</section>';
  }

  /* ---------- screen ---------- */
  function render(el) {
    var d = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    var h = '<div><h1 class="h1"><span class="hl-w">Work hard.</span><em class="hl-b">Play hard.</em></h1><p class="lede">' + d + '. Put in the work, then earn the fun.</p></div>';
    h += weekCard();
    h += ctx.PLAY ? ctx.PLAY.card() : "";
    h += ctx.MEDALS ? ctx.MEDALS.card() : "";
    h += ctx.COMPETE ? ctx.COMPETE.homeCard() : "";
    h += prCard() + trainCard() + eatCard() + weightCard();
    h += '<p class="fine">Saved only on this phone, apart from the group scores you choose to share. General fitness information, not medical advice.</p>';
    el.innerHTML = h;
  }

  /* ---------- actions ---------- */
  function saveLift() {
    var v = function (id) { var n = $("#" + id); return n ? n.value : ""; };
    var name = str(v("hlName"), 70), w = Number(v("hlW")), rs = v("hlR"), reps = rs === "" ? null : Number(rs), day = v("hlD") || todayKey(), u = LIFT.unit();
    R.d = { name: v("hlName"), w: v("hlW"), reps: rs, day: day };
    if (!name) { toast("Name the exercise first."); return; }
    if (!v("hlW") || !isFinite(w) || w <= 0 || w > (u === "kg" ? 1100 : 2500)) { toast("Enter the weight you lifted, in " + u + "."); return; }
    if (reps !== null && !(reps >= 1 && reps <= 200)) { toast("Reps should be 1 to 200, or leave it empty."); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > todayKey()) { toast("Pick today or an earlier date."); return; }
    var r = LIFT.add({ name: name, v: w, u: u, reps: reps, day: day });
    if (!r) { toast("That lift couldn't be saved."); return; }
    R.form = false; R.d = { name: "", w: "", reps: "", day: "" }; R.open = LIFT.keyOf(name);
    toast(r.pr ? "New PR! " + name + ", " + LIFT.showEntry(r.entry) + " " + u + "." : r.first ? "Saved. That's your starting point for " + name + "." : "Lift saved."); draw();
  }
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest('[data-act^="h-"]'); if (!el) return;
    var a = el.dataset.act;
    if (a === "h-form") { R.form = true; R.d.day = todayKey(); draw(); var f = $("#hlName"); if (f) f.focus(); }
    else if (a === "h-cancel") { R.form = false; R.d = { name: "", w: "", reps: "", day: "" }; draw(); }
    else if (a === "h-save") saveLift();
    else if (a === "h-open") { R.open = R.open === el.dataset.k ? "" : el.dataset.k; R.confirm = ""; draw(); }
    else if (a === "h-all") { R.all = !R.all; draw(); }
    else if (a === "h-del") { R.confirm = el.dataset.id; draw(); }
    else if (a === "h-del-no") { R.confirm = ""; draw(); }
    else if (a === "h-del-yes") { LIFT.remove(el.dataset.id); R.confirm = ""; draw(); toast("Removed"); }
    else if (a === "h-log-this") { R.form = true; R.d = { name: el.dataset.name || "", w: "", reps: "", day: todayKey() }; draw(); var w = $("#hlW"); if (w) { w.scrollIntoView({ block: "center" }); w.focus(); } }
  });
  document.addEventListener("input", function (ev) {
    var id = ev.target.id, map = { hlName: "name", hlW: "w", hlR: "reps", hlD: "day" };
    if (map[id]) R.d[map[id]] = ev.target.value;
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && (ev.target.id === "hlW" || ev.target.id === "hlR")) { ev.preventDefault(); saveLift(); }
  });

  return { tab: "home", render: render };
});
