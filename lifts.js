/* Lift log: the history behind personal records (PRs). Saved only on this device. */
(window.PlateCheckModules = window.PlateCheckModules || []).push(function (ctx) {
  "use strict";
  var KG_LB = 2.2046226218, str = ctx.str;
  var L = norm(ctx.lsGet("lifts", {}));

  function newId() { return "l" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function cleanEntry(x) {
    if (!x || typeof x !== "object") return null;
    var name = str(x.name, 70), v = Number(x.v), u = x.u === "kg" ? "kg" : "lb";
    if (!name || !isFinite(v) || v <= 0 || v > 2500 || !/^\d{4}-\d{2}-\d{2}$/.test(x.day)) return null;
    var reps = Number(x.reps); reps = isFinite(reps) && reps >= 1 && reps <= 200 ? Math.round(reps) : null;
    return { id: str(x.id, 60) || newId(), day: x.day, name: name, v: v, u: u, reps: reps, src: x.src === "auto" ? "auto" : "manual" };
  }
  function byDay(a, b) { return a.day < b.day ? -1 : a.day > b.day ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0; }
  function norm(o) {
    o = o && typeof o === "object" ? o : {};
    var seen = {}, list = (Array.isArray(o.entries) ? o.entries : []).map(cleanEntry).filter(function (e) {
      if (!e || seen[e.id]) return false; seen[e.id] = 1; return true;
    });
    list.sort(byDay);
    return { entries: list.slice(-2000) };
  }
  function save() {
    L.entries.sort(byDay); if (L.entries.length > 2000) L.entries = L.entries.slice(-2000);
    ctx.lsSet("lifts", L);
    document.dispatchEvent(new Event("pc-data"));
  }

  function unit() { var b = ctx.BODY && ctx.BODY.data(); return b && b.unit === "kg" ? "kg" : "lb"; }
  function keyOf(name) { return String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function kg(e) { return e.u === "kg" ? e.v : e.v / KG_LB; }
  function inUnit(k, u) { return u === "kg" ? k : k * KG_LB; }
  function trim(n) { return String(Math.round(n * 10) / 10); }
  /* An entry's number in the unit the person picked on the Weight tab. Exact when the units match. */
  function showEntry(e) { var u = unit(); return trim(e.u === u ? e.v : Math.round(inUnit(kg(e), u) * 2) / 2); }
  function showKg(k) { return trim(Math.round(inUnit(k, unit()) * 2) / 2); }
  function showDelta(k) { var d = Math.round(inUnit(Math.abs(k), unit()) * 2) / 2; return (k < 0 ? "−" : "+") + trim(d); }

  /* Reads text like "25 lb" or "60" from the Train screen. Anything else (mph, level 5, bodyweight) is skipped. */
  function parseLoad(text) {
    var s = String(text == null ? "" : text).toLowerCase().replace(/,/g, "");
    var m = /(\d+(?:\.\d+)?)\s*(kgs?|kilograms?|lbs?|pounds?|#)(?![a-z])/.exec(s);
    if (m) return fix(Number(m[1]), /^k/.test(m[2]) ? "kg" : "lb");
    m = /^\s*(\d+(?:\.\d+)?)\s*$/.exec(s);
    return m ? fix(Number(m[1]), unit()) : null;
  }
  function fix(v, u) { return v > 0 && v <= 2500 ? { v: v, u: u } : null; }

  function better(a, b) {
    var d = kg(a) - kg(b);
    return Math.abs(d) > 0.005 ? d > 0 : (a.reps || 0) > (b.reps || 0);
  }
  function groups() {
    var g = {};
    L.entries.forEach(function (e) { var k = keyOf(e.name); (g[k] = g[k] || []).push(e); });
    return g;
  }
  function recordFor(k, es) {
    es = es.slice().sort(byDay);
    var best = es[0], latest = es[es.length - 1], perDay = {}, series = [];
    es.forEach(function (e) { if (better(e, best)) best = e; });
    es.forEach(function (e) { if (!perDay[e.day] || better(e, perDay[e.day])) perDay[e.day] = e; });
    Object.keys(perDay).sort().forEach(function (d) { series.push({ day: d, kg: kg(perDay[d]), e: perDay[d] }); });
    var improved = es.some(function (e) { return e.day < best.day; });
    return { key: k, name: latest.name, best: best, series: series, count: es.length, improved: improved, deltaKg: improved ? kg(best) - series[0].kg : 0, entries: es };
  }
  /* One record per exercise, newest PR first. */
  function records() {
    var g = groups(), out = Object.keys(g).map(function (k) { return recordFor(k, g[k]); });
    out.sort(function (a, b) { return a.best.day < b.best.day ? 1 : a.best.day > b.best.day ? -1 : a.name < b.name ? -1 : 1; });
    return out;
  }
  function prsSince(cut) { return records().filter(function (r) { return r.improved && r.best.day >= cut; }).length; }
  /* Average percent gain in best weight since the first logged session, across lifts logged on 2+ days. */
  function strengthGain() {
    var gains = records().filter(function (r) { return r.series.length > 1; }).map(function (r) { return (kg(r.best) - r.series[0].kg) / r.series[0].kg * 100; });
    return gains.length ? Math.round(gains.reduce(function (a, b) { return a + b; }, 0) / gains.length * 10) / 10 : null;
  }
  function names() {
    var seen = {}, out = [];
    L.entries.slice().reverse().forEach(function (e) { var k = keyOf(e.name); if (!seen[k]) { seen[k] = 1; out.push(e.name); } });
    return out;
  }

  /* ---------- changes ---------- */
  function add(o) {
    var name = str(o.name, 70), k = keyOf(name), before = records().filter(function (r) { return r.key === k; })[0];
    var e = cleanEntry({ id: newId(), day: o.day, name: name, v: o.v, u: o.u || unit(), reps: o.reps, src: "manual" });
    if (!e) return null;
    L.entries.push(e); save();
    return { entry: e, first: !before, pr: !!before && better(e, before.best) };
  }
  function remove(id) { L.entries = L.entries.filter(function (e) { return e.id !== id; }); save(); }
  /* Marking a workout done logs the weight typed on each exercise. Undoing it removes those entries again. */
  function syncDay(day, dayObj) {
    L.entries = L.entries.filter(function (e) { return !(e.src === "auto" && e.day === day); });
    if (dayObj && dayObj.type !== "rest") (dayObj.exercises || []).forEach(function (x) { autoEntry(day, x); });
    save();
  }
  function upsertEx(day, x) {
    var id = "auto:" + day + ":" + keyOf(x.name);
    L.entries = L.entries.filter(function (e) { return e.id !== id; });
    autoEntry(day, x); save();
  }
  /* The heaviest finished set wins when sets were logged. Otherwise the weight typed on the exercise is used. */
  function autoEntry(day, x) {
    var S = ctx.SETS, k = keyOf(x.name); if (!k) return;
    var logged = S && S.has(day, x.name), b = logged ? S.best(day, x.name) : null, p = b || (logged ? null : parseLoad(x.load));
    if (!p) return;
    var e = cleanEntry({ id: "auto:" + day + ":" + k, day: day, name: x.name, v: p.v, u: p.u, reps: b ? b.r : null, src: "auto" });
    if (e) { L.entries = L.entries.filter(function (o) { return o.id !== e.id; }); L.entries.push(e); }
  }

  ctx.LIFT = {
    records: records, parseLoad: parseLoad, add: add, remove: remove, syncDay: syncDay, upsertEx: upsertEx, prsSince: prsSince, strengthGain: strengthGain, names: names,
    unit: unit, showEntry: showEntry, showKg: showKg, showDelta: showDelta, kg: kg, keyOf: keyOf, count: function () { return L.entries.length; }
  };
  return {};
});
