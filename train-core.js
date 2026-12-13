/* Train tab, part 1: saved data, AI prompts and plan actions. The screen is in train-ui.js. */
(window.PlateCheckModules = window.PlateCheckModules || []).push(function (ctx) {
  "use strict";
  var S = ctx.S, DAYS = ctx.DAYS, str = ctx.str, num = ctx.num, clamp = ctx.clamp, toast = ctx.toast, labelOf = ctx.labelOf;
  var GOALS = [["muscle", "Build muscle"], ["strength", "Get stronger"], ["fatloss", "Lose fat"], ["endurance", "Build endurance"], ["general", "General fitness"]];
  var LEVELS = [["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]];
  var MINUTES = [20, 30, 45, 60, 75];
  var COMMON = ["Dumbbells", "Barbell and plates", "Kettlebell", "Resistance bands", "Pull-up bar", "Bench", "Squat rack", "Cable machine", "Treadmill", "Stationary bike", "Rowing machine", "Jump rope", "Yoga mat"];
  var TYPES = ["strength", "cardio", "hiit", "sport", "walk", "rest"];

  /* ---------- data ---------- */
  function normEx(x) {
    x = x || {};
    return { name: str(x.name, 70), sets: clamp(Math.round(num(x.sets, 3)) || 3, 1, 10), reps: str(x.reps, 16) || "10", rest: str(x.rest, 16), load: str(x.load, 20), notes: str(x.notes, 140) };
  }
  function normDay(o) {
    if (!o || typeof o !== "object") return null;
    var type = TYPES.indexOf(o.type) > -1 ? o.type : "strength";
    var ex = (Array.isArray(o.exercises) ? o.exercises : []).slice(0, 14).map(normEx).filter(function (e) { return e.name; });
    if (type !== "rest" && !ex.length) return null;
    return { type: type, title: str(o.title, 50) || labelOf(ctx.WORKOUTS, type), minutes: clamp(Math.round(num(o.minutes)), 0, 240), warmup: str(o.warmup, 220), cooldown: str(o.cooldown, 220), note: str(o.note, 200), exercises: type === "rest" ? [] : ex };
  }
  function normOptions(r) {
    var arr = Array.isArray(r) ? r : (r && Array.isArray(r.options) ? r.options : []);
    return arr.slice(0, 3).map(function (o, i) {
      o = o || {};
      return {
        id: typeof o.id === "string" && /^[abc]$/.test(o.id) ? o.id : "abc".charAt(i),
        name: str(o.name, 40), approach: str(o.approach, 240), fits: str(o.fits, 260), progression: str(o.progression, 200),
        structure: (Array.isArray(o.structure) ? o.structure : []).slice(0, 7).map(function (s) {
          s = s || {}; return { day: DAYS.indexOf(s.day) > -1 ? s.day : "", title: str(s.title, 50), type: TYPES.indexOf(s.type) > -1 ? s.type : "strength" };
        }).filter(function (s) { return s.day; }),
        gear: (Array.isArray(o.equipmentUsed || o.gear) ? (o.equipmentUsed || o.gear) : []).slice(0, 6).map(function (g) { return str(g, 40); }).filter(Boolean)
      };
    }).filter(function (o) { return o.name && o.approach; });
  }
  function pruneDone(d) {
    var keys = Object.keys(d && typeof d === "object" ? d : {}).filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k) && d[k]; }).sort().slice(-200), out = {};
    keys.forEach(function (k) { out[k] = true; }); return out;
  }
  function norm(t) {
    t = t && typeof t === "object" ? t : {};
    var p = t.prefs && typeof t.prefs === "object" ? t.prefs : {};
    var days = (Array.isArray(p.days) ? p.days : [0, 2, 4]).map(Number).filter(function (d) { return d >= 0 && d <= 6 && d % 1 === 0; });
    days = days.filter(function (d, i) { return days.indexOf(d) === i; }).sort();
    var seen = {}, eq = [];
    (Array.isArray(t.equipment) ? t.equipment : []).forEach(function (x) { x = str(x, 70); if (x && !seen[x.toLowerCase()]) { seen[x.toLowerCase()] = 1; eq.push(x); } });
    var week = []; for (var i = 0; i < 7; i++) week.push(Array.isArray(t.week) ? normDay(t.week[i]) : null);
    var chosen = t.chosen ? normOptions([t.chosen])[0] || null : null;
    if (chosen && t.chosen && /^[abc]$/.test(t.chosen.id)) chosen.id = t.chosen.id;
    return {
      equipment: eq.slice(0, 40),
      prefs: { goal: labelOf(GOALS, p.goal) ? p.goal : "muscle", level: labelOf(LEVELS, p.level) ? p.level : "beginner", minutes: MINUTES.indexOf(Number(p.minutes)) > -1 ? Number(p.minutes) : 45, days: days, limits: str(p.limits, 200) },
      options: normOptions(t.options), chosen: chosen, week: week, done: pruneDone(t.done)
    };
  }
  var T = norm(ctx.lsGet("train", {}));
  var R = { showOptions: false, optLoading: false, building: false, err: "", ctl: null, sel: ctx.dow(new Date()), edit: null, swap: null, redo: -1 };
  R.showOptions = !weekHasDays() && T.options.length > 0;

  function save() { ctx.lsSet("train", T); document.dispatchEvent(new Event("pc-data")); }
  function weekHasDays() { return T.week.some(Boolean); }
  function todayKey() { return ctx.dayKey(Date.now()); }
  function dateFor(i) { return ctx.addDays(ctx.addDays(todayKey(), -ctx.dow(new Date())), i); }
  function weekStats() {
    var total = 0, done = 0;
    for (var i = 0; i < 7; i++) { var d = T.week[i]; if (d && d.type !== "rest") { total++; if (T.done[dateFor(i)]) done++; } }
    return { total: total, done: done };
  }
  function toggleDone(i) {
    var k = dateFor(i); if (k > todayKey()) return false;
    if (T.done[k]) delete T.done[k]; else T.done[k] = true;
    if (ctx.LIFT) ctx.LIFT.syncDay(k, T.done[k] ? T.week[i] : null);
    save(); return true;
  }
  function done(i) { return !!T.done[dateFor(i)]; }
  function draw() { ctx.refresh("train"); }

  /* ---------- prompts ---------- */
  function context() {
    var p = T.prefs, days = p.days.map(function (d) { return DAYS[d]; });
    return ["Equipment available: " + (T.equipment.length ? T.equipment.join("; ") : "none, so bodyweight only"),
      "Goal: " + labelOf(GOALS, p.goal), "Experience level: " + labelOf(LEVELS, p.level), "Time per session: about " + p.minutes + " minutes",
      "Training days (" + days.length + " per week): " + (days.join(", ") || "none chosen"), "Injuries or limits: " + (p.limits || "none stated"),
      "Typical workday: " + (labelOf(ctx.WORK_TYPES, S.profile.work) || "not specified")].join("\n");
  }
  function structureText(o) { return o.structure.map(function (s) { return s.day + ": " + s.title + " (" + s.type + ")"; }).join("; ") || "as listed in the approach"; }
  var SHAPE = '{"day":"Mon","type":"strength","title":"Upper body","minutes":45,"warmup":"one sentence","exercises":[{"name":"Goblet squat","sets":3,"reps":"8-10","rest":"60 sec","notes":"short form cue"}],"cooldown":"one sentence","note":""}';
  function optionsPrompt() {
    return "You are a safety-minded personal trainer designing a weekly workout plan inside an app. The person:\n" + context() + "\n\n" +
      "Offer exactly three alternative weekly training approaches for them to choose between. They must differ in how the week is structured (for example full-body every session, an upper/lower split, push/pull/legs, or strength plus conditioning), not just in exercise names. " +
      "Each approach schedules sessions on exactly their training days and leaves every other day as rest. Use only equipment they have; if none is listed, use bodyweight movements. Respect their limits. This is general fitness guidance, not medical advice.\n" +
      "Reply with only a JSON array of 3 objects, no other text:\n" +
      '[{"name":"2 to 4 words","approach":"one sentence on how the week is organized","fits":"1 or 2 sentences on why it suits their goal, level and time","structure":[{"day":"Mon","title":"Upper body","type":"strength"}],"equipmentUsed":["Dumbbells"],"progression":"one sentence on how to make it harder week to week"}]\n' +
      "type is one of strength, cardio, hiit, sport, walk. structure lists only the training days.";
  }
  function weekPrompt(o) {
    return "Build the full 7-day workout plan for this person using the approach below.\nThe person:\n" + context() + "\n\nApproach: \"" + o.name + "\": " + o.approach + "\nSessions: " + structureText(o) + "\n" +
      "Write exactly 7 lines, Monday to Sunday. Each line is one complete JSON object and nothing else, with no code fences and no blank lines:\n" + SHAPE + "\n" +
      "For rest days use type \"rest\", minutes 0, an empty exercises list, and put an easy-movement idea in note. Follow the session days and titles above exactly. Size each session to fit about " + T.prefs.minutes + " minutes including the warm-up. " +
      "Strength sessions have 4 to 7 exercises. For cardio or HIIT sessions list the intervals or blocks as exercises, with sets, reps (such as 40 sec) and rest. Use only their equipment, keep every exercise safe for their level and limits, and do not invent weights.";
  }
  function dayPrompt(di) {
    var d = T.week[di];
    return "Write a fresh version of this one workout session. Keep the same day, type and focus, but choose different exercises where that makes sense.\nThe person:\n" + context() + "\n\nSession: " + DAYS[di] + ", \"" + d.title + "\", type " + d.type + ", about " + d.minutes + " minutes.\n" +
      "Overall approach: " + (T.chosen ? T.chosen.approach : "balanced weekly training") + "\nReply with only one JSON object in this shape: " + SHAPE;
  }
  function swapPrompt(di, ei) {
    var d = T.week[di], x = d.exercises[ei];
    return "Suggest 3 alternatives for one exercise in a workout. Each must train the same muscles or purpose, suit their level, respect their limits, and use only equipment they have.\nThe person:\n" + context() +
      "\n\nExercise to replace: " + x.name + " (" + x.sets + " x " + x.reps + ") in a session called \"" + d.title + "\".\n" +
      'Reply with only a JSON array of 3 objects: [{"name":"","sets":3,"reps":"10","rest":"60 sec","notes":"short form cue"}]';
  }

  /* ---------- AI actions ---------- */
  function fail(e) { if (!e || e.code !== "cancelled") R.err = ctx.copyFor(e && e.code, e && e.reason); }
  async function genOptions() {
    var smp = ctx.sample(); if (!smp) return;
    R.err = ""; R.optLoading = true; R.showOptions = true; R.ctl = new AbortController(); draw();
    try {
      var opts = normOptions(await smp.json(optionsPrompt(), { signal: R.ctl.signal, modelTier: "default", cache: false }));
      if (!opts.length) throw { code: "invalid_json" };
      T.options = opts; save();
    } catch (e) { fail(e); if (!T.options.length) R.showOptions = false; }
    R.optLoading = false; R.ctl = null; draw();
  }
  async function buildWeek(id) {
    var smp = ctx.sample(), opt = T.options.filter(function (o) { return o.id === id; })[0] || (T.chosen && T.chosen.id === id ? T.chosen : null);
    if (!smp || !opt) return;
    T.chosen = opt; T.week = [null, null, null, null, null, null, null]; R.showOptions = false; R.building = true; R.err = ""; R.edit = null; R.swap = null; R.sel = ctx.dow(new Date());
    R.ctl = new AbortController(); draw();
    var pending = "", next = 0;
    function eat(line) {
      line = line.trim(); if (line.charAt(0) !== "{") return;
      var o; try { o = JSON.parse(line); } catch (e) { return; }
      var d = normDay(o); if (!d) return;
      var i = DAYS.indexOf(o.day); if (i < 0 || T.week[i]) i = next;
      if (i < 7) { T.week[i] = d; next = i + 1; draw(); }
    }
    try {
      await smp(weekPrompt(opt), { signal: R.ctl.signal, modelTier: "default", cache: false, onText: function (u) { var lines = (pending + u.delta).split("\n"); pending = lines.pop(); lines.forEach(eat); } });
      eat(pending);
    } catch (e) { fail(e); }
    R.building = false; R.ctl = null;
    var got = T.week.filter(Boolean).length;
    if (got < 7 && !R.err) R.err = "Only " + got + " of 7 days came through. Tap Rebuild week to finish it.";
    if (got) save(); draw();
  }
  async function redoDay(di) {
    var smp = ctx.sample(); if (!smp || !T.week[di]) return;
    R.redo = di; R.err = ""; R.edit = null; R.swap = null; R.ctl = new AbortController(); draw();
    try {
      var d = normDay(await smp.json(dayPrompt(di), { signal: R.ctl.signal, modelTier: "default", cache: false }));
      if (!d) throw { code: "invalid_json" };
      d.type = T.week[di].type; T.week[di] = d; save();
    } catch (e) { fail(e); }
    R.redo = -1; R.ctl = null; draw();
  }
  async function swapEx(di, ei) {
    var smp = ctx.sample(); if (!smp) return;
    var sw = { day: di, ex: ei, state: "loading", alts: [], error: "" }; R.swap = sw; R.edit = null; R.ctl = new AbortController(); draw();
    try {
      var r = await smp.json(swapPrompt(di, ei), { signal: R.ctl.signal, modelTier: "quick", cache: false });
      if (R.swap !== sw) return;
      var alts = (Array.isArray(r) ? r : []).slice(0, 3).map(normEx).filter(function (x) { return x.name; });
      if (!alts.length) throw { code: "invalid_json" };
      sw.alts = alts; sw.state = "ready";
    } catch (e) { if (R.swap !== sw) return; if (e && e.code === "cancelled") R.swap = null; else { sw.state = "error"; sw.error = ctx.copyFor(e && e.code, e && e.reason); } }
    R.ctl = null; draw();
  }
  function pickAlt(i) {
    var sw = R.swap; if (!sw || !sw.alts[i]) return;
    T.week[sw.day].exercises[sw.ex] = sw.alts[i]; R.swap = null; save(); draw();
  }
  function stop() { if (R.ctl) R.ctl.abort(); }

  /* ---------- edits ---------- */
  function eqHas(name) { return T.equipment.some(function (x) { return x.toLowerCase() === name.toLowerCase(); }); }
  function eqAdd(names) {
    var n = 0;
    names.forEach(function (x) { x = str(x, 70); if (x && !eqHas(x) && T.equipment.length < 40) { T.equipment.push(x); n++; } });
    if (n) save(); return n;
  }
  function eqRemove(name) { T.equipment = T.equipment.filter(function (x) { return x.toLowerCase() !== name.toLowerCase(); }); save(); }
  function setPref(k, v) { T.prefs[k] = k === "minutes" ? Number(v) : v; save(); }
  function toggleDay(i) {
    var d = T.prefs.days, at = d.indexOf(i);
    if (at > -1) d.splice(at, 1); else d.push(i);
    d.sort(); save();
  }
  function syncSchedule() {
    var sched = S.profile.schedule.slice();
    for (var i = 0; i < 7; i++) { var d = T.week[i]; if (d) sched[i] = d.type; }
    S.profile.schedule = sched; ctx.saveProfileSoon();
  }
  function saveEx(di, ei, f) {
    var was = T.week[di].exercises[ei];
    T.week[di].exercises[ei] = normEx(f); save();
    if (ctx.SETS && was && was.name) ctx.SETS.rename(dateFor(di), was.name, T.week[di].exercises[ei].name);
    if (ctx.LIFT && T.done[dateFor(di)]) ctx.LIFT.upsertEx(dateFor(di), T.week[di].exercises[ei]);
  }
  function removeEx(di, ei) { T.week[di].exercises.splice(ei, 1); save(); }
  function addEx(di) { var ex = T.week[di].exercises; ex.push({ name: "", sets: 3, reps: "10", rest: "60 sec", load: "", notes: "" }); return ex.length - 1; }

  ctx.TR = {
    T: T, R: R, GOALS: GOALS, LEVELS: LEVELS, MINUTES: MINUTES, COMMON: COMMON, save: save, weekHasDays: weekHasDays, todayKey: todayKey, dateFor: dateFor, weekStats: weekStats,
    toggleDone: toggleDone, done: done, genOptions: genOptions, buildWeek: buildWeek, redoDay: redoDay, swapEx: swapEx, pickAlt: pickAlt, stop: stop,
    eqHas: eqHas, eqAdd: eqAdd, eqRemove: eqRemove, setPref: setPref, toggleDay: toggleDay, syncSchedule: syncSchedule, saveEx: saveEx, removeEx: removeEx, addEx: addEx
  };
  return {};
});
