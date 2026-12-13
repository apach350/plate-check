/* Set log: the weight and reps for every set of every exercise, by day. Saved only on this device. */
(window.PlateCheckModules = window.PlateCheckModules || []).push(function (ctx) {
  "use strict";
  var esc = ctx.esc, str = ctx.str, toast = ctx.toast, I = ctx.I, LIFT = ctx.LIFT, TR = ctx.TR;
  var MAX_SETS = 12, MAX_DAYS = 365;
  var G = norm(ctx.lsGet("sets", {}));
  var R = { hist: "" };
  var timers = {};

  /* ---------- saved data: { v:1, days:{ "YYYY-MM-DD": { "<exercise key>": { name, sets:[{ v, u, r, ok }] } } } } ---------- */
  function cleanSet(s) {
    s = s && typeof s === "object" ? s : {};
    var v = Number(s.v), r = Number(s.r);
    v = s.v != null && isFinite(v) && v > 0 && v <= 2500 ? v : null;
    r = s.r != null && isFinite(r) && r >= 1 && r <= 999 ? Math.round(r) : null;
    return { v: v, u: s.u === "kg" ? "kg" : "lb", r: r, ok: !!s.ok && r != null };
  }
  function norm(o) {
    o = o && typeof o === "object" ? o : {};
    var src = o.days && typeof o.days === "object" ? o.days : {}, out = {};
    Object.keys(src).filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k); }).sort().slice(-MAX_DAYS).forEach(function (d) {
      var day = src[d], dst = {}, n = 0;
      if (!day || typeof day !== "object") return;
      Object.keys(day).slice(0, 30).forEach(function (k) {
        var x = day[k];
        if (!x || typeof x !== "object" || !/^[a-z0-9 ]{1,70}$/.test(k)) return;
        dst[k] = { name: str(x.name, 70), sets: (Array.isArray(x.sets) ? x.sets : []).slice(0, MAX_SETS).map(cleanSet) }; n++;
      });
      if (n) out[d] = dst;
    });
    return { v: 1, days: out };
  }
  function save() {
    var ks = Object.keys(G.days).sort();
    ks.slice(0, Math.max(0, ks.length - MAX_DAYS)).forEach(function (k) { delete G.days[k]; });
    ctx.lsSet("sets", G);
  }
  function draw() { ctx.refresh("train"); }

  /* ---------- reading ---------- */
  function keyOf(name) { return LIFT.keyOf(name); }
  function blank() { return { v: null, u: LIFT.unit(), r: null, ok: false }; }
  function entry(day, name) { var d = G.days[day], k = keyOf(name); return d && k && d[k] ? d[k] : null; }
  function planCount(x) { return Math.max(1, Math.min(MAX_SETS, Math.round(Number(x && x.sets)) || 3)); }
  /* The rows shown for an exercise: what was logged, or the planned number of empty sets. */
  function rowsFor(day, x) {
    var e = entry(day, x.name); if (e) return e.sets;
    var out = [], n = planCount(x); for (var i = 0; i < n; i++) out.push(blank());
    return out;
  }
  function ensure(day, x) {
    var k = keyOf(x.name); if (!k) return null;
    var d = G.days[day] = G.days[day] || {};
    if (!d[k]) d[k] = { name: str(x.name, 70), sets: rowsFor(day, x) };
    return d[k];
  }
  function okSets(day, name) { var e = entry(day, name); return e ? e.sets.filter(function (s) { return s.ok; }) : []; }
  /* Earlier days (newest first) when this exercise had at least one finished set. */
  function sessions(day, name, n) {
    var k = keyOf(name), out = [];
    if (!k) return out;
    Object.keys(G.days).sort().reverse().forEach(function (d) {
      if (d >= day || out.length >= n) return;
      var e = G.days[d][k], ok = e ? e.sets.filter(function (s) { return s.ok; }) : [];
      if (ok.length) out.push({ day: d, sets: ok });
    });
    return out;
  }
  function planReps(t) {
    var m = /^\s*(\d{1,3})\s*(?:reps?|secs?|seconds?|s)?\s*$/i.exec(String(t == null ? "" : t)), n = m ? Number(m[1]) : null;
    return n >= 1 ? n : null;
  }
  /* What an empty set would be filled with: the same set last time, else what the plan says. */
  function suggest(x, k, prev) {
    if (prev) { var s = prev.sets[Math.min(k, prev.sets.length - 1)]; return { v: s.v, u: s.u, r: s.r }; }
    var p = LIFT.parseLoad(x.load);
    return { v: p ? p.v : null, u: p ? p.u : LIFT.unit(), r: planReps(x.reps) };
  }
  function has(day, name) { return okSets(day, name).length > 0; }
  /* The heaviest finished set (ties go to more reps). Feeds the PR log when the workout is marked done. */
  function best(day, name) {
    var b = null;
    okSets(day, name).forEach(function (s) {
      if (s.v == null) return;
      var d = b ? LIFT.kg(s) - LIFT.kg(b) : 1;
      if (!b || d > 0.005 || (Math.abs(d) <= 0.005 && s.r > b.r)) b = { v: s.v, u: s.u, r: s.r };
    });
    return b;
  }
  function progress(di, d) {
    var day = TR.dateFor(di), done = 0, total = 0;
    ((d && d.exercises) || []).forEach(function (x) {
      if (!keyOf(x.name)) return;
      var rows = rowsFor(day, x); total += rows.length;
      rows.forEach(function (s) { if (s.ok) done++; });
    });
    return { done: done, total: total };
  }
  function rename(day, oldName, newName) {
    var a = keyOf(oldName), b = keyOf(newName), d = G.days[day];
    if (!d || !a || !b || a === b || !d[a] || d[b]) return;
    d[b] = d[a]; d[b].name = str(newName, 70); delete d[a]; save();
  }

  /* ---------- words ---------- */
  function pretty(k) { return ctx.keyDate(k).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }); }
  function wtext(s) { return s.v == null ? "" : LIFT.showEntry(s); }
  /* "25 lb × 10, 9, 8 · 30 lb × 6": neighbours with the same weight share one label. */
  function fmtSets(sets) {
    var groups = [];
    sets.forEach(function (s) {
      var w = s.v == null ? "Bodyweight" : LIFT.showEntry(s) + " " + LIFT.unit(), g = groups[groups.length - 1];
      if (g && g.w === w) g.r.push(s.r); else groups.push({ w: w, r: [s.r] });
    });
    return groups.map(function (g) { return g.w + " × " + g.r.join(", "); }).join(" · ");
  }

  /* ---------- screen pieces ---------- */
  function block(di, ej, x) {
    var day = TR.dateFor(di);
    if (day > TR.todayKey() || !keyOf(x.name)) return "";
    var rows = rowsFor(day, x), prev = sessions(day, x.name, 1)[0], many = sessions(day, x.name, 2).length > 1, u = LIFT.unit(), open = R.hist === di + ":" + ej;
    var h = '<div class="ex-wide sets" data-d="' + di + '" data-e="' + ej + '">';
    if (prev) h += '<p class="dt sets-last">Last time, ' + esc(pretty(prev.day)) + ': ' + esc(fmtSets(prev.sets)) + '</p>';
    if (rows.length) h += '<div class="sets-h" aria-hidden="true"><span>Set</span><span>Weight (' + u + ')</span><span>Reps</span><span></span><span></span></div>';
    rows.forEach(function (s, k) {
      var sg = suggest(x, k, prev), n = k + 1;
      h += '<div class="srow' + (s.ok ? ' ok' : '') + '" data-s="' + k + '"><span class="sn">' + n + '</span>' +
        '<input class="setw" type="text" inputmode="decimal" maxlength="7" autocomplete="off" value="' + esc(wtext(s)) + '" placeholder="' + esc(sg.v != null ? LIFT.showEntry(sg) : u) + '" aria-label="Set ' + n + ' weight in ' + u + '">' +
        '<input class="setr" type="text" inputmode="numeric" maxlength="3" autocomplete="off" value="' + (s.r != null ? s.r : "") + '" placeholder="' + esc(sg.r != null ? sg.r : String(x.reps || "").slice(0, 8)) + '" aria-label="Set ' + n + ' reps">' +
        '<button type="button" class="sck" data-act="set-ck" aria-pressed="' + !!s.ok + '" aria-label="' + (s.ok ? "Set " + n + " done. Tap to undo" : "Mark set " + n + " done") + '">' + I.check + '</button>' +
        (s.ok ? '<span></span>' : '<button type="button" class="sx" data-act="set-del" aria-label="Remove set ' + n + '">×</button>') + '</div>';
    });
    h += '<div class="sets-f"><button type="button" class="link" data-act="set-add"' + (rows.length >= MAX_SETS ? ' disabled' : '') + '>Add a set</button>' +
      (many ? '<button type="button" class="link" data-act="set-hist" aria-expanded="' + open + '">' + (open ? "Hide history" : "History") + '</button>' : '') + '</div>';
    if (open) h += '<ul class="sets-hist">' + sessions(day, x.name, 8).map(function (se) { return '<li><b>' + esc(pretty(se.day)) + '</b><span>' + esc(fmtSets(se.sets)) + '</span></li>'; }).join("") + '</ul>';
    return h + '</div>';
  }
  /* A progress line for the day card: "4 of 12 sets logged", with a hint until the first set is logged. */
  function summary(di, d) {
    if (TR.dateFor(di) > TR.todayKey() || !d || d.type === "rest") return "";
    var p = progress(di, d); if (!p.total) return "";
    return '<div class="sprog"><div class="sbar" role="img" aria-label="' + p.done + ' of ' + p.total + ' sets logged"><i style="width:' + Math.round(p.done / p.total * 100) + '%"></i></div><span>' + p.done + ' of ' + p.total + ' sets logged</span></div>' +
      (p.done ? '' : '<p class="hint" style="margin:0 0 4px">Tap the circle after each set. Faint numbers come from last time, or the plan. Leave a box empty and the circle uses them.</p>');
  }

  /* ---------- changes ---------- */
  function parseW(t) { t = String(t).trim(); if (!/^\d+(?:[.,]\d{1,2})?$/.test(t)) return null; var n = Number(t.replace(",", ".")); return n > 0 && n <= 2500 ? n : null; }
  function parseR(t) { t = String(t).trim(); if (!/^\d{1,3}$/.test(t)) return null; var n = Number(t); return n >= 1 && n <= 999 ? n : null; }
  /* After the workout is marked done, keep that day's PR entry for the exercise in step with the sets. */
  function syncPr(di, day, x) {
    if (!TR.done(di) || !ctx.LIFT) return;
    ctx.LIFT.upsertEx(day, x);
  }
  function syncSoon(c) {
    if (!TR.done(c.di)) return;
    var id = c.day + ":" + keyOf(c.x.name); clearTimeout(timers[id]);
    timers[id] = setTimeout(function () { var d = TR.T.week[c.di], x = d && d.exercises[c.ej]; if (x && TR.done(c.di)) ctx.LIFT.upsertEx(c.day, x); }, 600);
  }
  function where(el) {
    var box = el.closest(".sets"); if (!box) return null;
    var di = Number(box.dataset.d), ej = Number(box.dataset.e), d = TR.T.week[di], x = d && d.exercises[ej], row = el.closest(".srow");
    if (!x) return null;
    return { di: di, ej: ej, x: x, day: TR.dateFor(di), s: row ? Number(row.dataset.s) : -1, row: row };
  }
  function toggle(c) {
    var e = ensure(c.day, c.x), set = e && e.sets[c.s]; if (!set) return;
    if (set.ok) set.ok = false;
    else {
      var sg = suggest(c.x, c.s, sessions(c.day, c.x.name, 1)[0]), v = set.v, u = set.u, r = set.r;
      if (v == null && sg.v != null) { v = sg.v; u = sg.u; }
      if (r == null) r = sg.r;
      if (r == null) { toast("Add the reps for set " + (c.s + 1) + " first."); return; }
      set.v = v; set.u = u; set.r = r; set.ok = true;
    }
    save(); syncPr(c.di, c.day, c.x); draw();
    var p = progress(c.di, TR.T.week[c.di]);
    if (set.ok && p.total && p.done === p.total && !TR.done(c.di)) toast("All sets logged. Tap Mark workout done to count it.");
  }

  document.addEventListener("input", function (ev) {
    var t = ev.target, isW = t.classList && t.classList.contains("setw"), isR = t.classList && t.classList.contains("setr");
    if (!isW && !isR) return;
    var c = where(t); if (!c || c.day > TR.todayKey()) return;
    var e = ensure(c.day, c.x), set = e && e.sets[c.s]; if (!set) return;
    if (isW) { set.v = parseW(t.value); set.u = LIFT.unit(); } else set.r = parseR(t.value);
    if (set.ok && set.r == null) { set.ok = false; c.row.classList.remove("ok"); var b = c.row.querySelector(".sck"); if (b) b.setAttribute("aria-pressed", "false"); }
    save(); if (set.ok) syncSoon(c);
  });
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest('[data-act^="set-"]'); if (!el) return;
    var c = where(el); if (!c) return;
    var e;
    switch (el.dataset.act) {
      case "set-ck": toggle(c); break;
      case "set-add":
        e = ensure(c.day, c.x); if (!e) break;
        if (e.sets.length >= MAX_SETS) { toast("That's the most sets I can track for one exercise."); break; }
        e.sets.push(blank()); save(); draw(); break;
      case "set-del":
        e = ensure(c.day, c.x);
        if (e && e.sets[c.s] && !e.sets[c.s].ok) { e.sets.splice(c.s, 1); save(); draw(); }
        break;
      case "set-hist": R.hist = R.hist === c.di + ":" + c.ej ? "" : c.di + ":" + c.ej; draw(); break;
    }
  });

  ctx.SETS = { block: block, summary: summary, progress: progress, best: best, has: has, rename: rename, sessions: sessions, fmt: fmtSets, data: function () { return G; } };
  return {};
});
