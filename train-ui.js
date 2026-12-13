/* Train tab, part 2: the screen and its buttons. */
(window.PlateCheckModules = window.PlateCheckModules || []).push(function (ctx) {
  "use strict";
  var S = ctx.S, $ = ctx.$, esc = ctx.esc, toast = ctx.toast, labelOf = ctx.labelOf, DAYS = ctx.DAYS, DAY_LONG = ctx.DAY_LONG, I = ctx.I;
  var TR = ctx.TR, T = TR.T, R = TR.R;
  function typeName(t) { return labelOf(ctx.WORKOUTS, t) || ""; }
  function draw() { ctx.refresh("train"); }

  /* ---------- pieces ---------- */
  function chipSet(list, key, cur) {
    return '<div class="chips" role="group">' + list.map(function (x) {
      var v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x + " min";
      return '<button type="button" class="chip" data-act="t-pref" data-k="' + key + '" data-v="' + v + '" aria-pressed="' + (String(cur) === String(v)) + '">' + l + '</button>';
    }).join("") + '</div>';
  }
  function equipCard() {
    var common = TR.COMMON, n = T.equipment.length;
    var custom = T.equipment.filter(function (x) { return !common.some(function (c) { return c.toLowerCase() === x.toLowerCase(); }); });
    var chips = common.map(function (c) { return '<button type="button" class="chip" data-act="t-eq" data-name="' + esc(c) + '" aria-pressed="' + TR.eqHas(c) + '">' + esc(c) + '</button>'; }).join("") +
      custom.map(function (c) { return '<button type="button" class="chip" data-act="t-eq-del" data-name="' + esc(c) + '" aria-pressed="true" aria-label="Remove ' + esc(c) + '">' + esc(c) + '<span class="x" aria-hidden="true">×</span></button>'; }).join("");
    return '<section class="card stack"><div class="row-between"><h2 class="h2">Your equipment</h2><span class="tag">' + n + (n === 1 ? ' item' : ' items') + '</span></div>' +
      '<p class="hint">Photograph what you have and I\'ll list it, or tap what you own. With nothing selected, plans use bodyweight only.</p>' +
      (S.caps.loaded && S.caps.images ? '<button type="button" class="btn primary" data-act="t-scan">' + I.cam + ' Scan equipment with camera</button>' : '') +
      '<div class="chips" role="group" aria-label="Equipment">' + chips + '</div>' +
      '<div class="field"><label for="eqAdd">Add something else</label><div class="inline"><input id="eqAdd" type="text" maxlength="60" placeholder="e.g. 35 lb kettlebell"><button type="button" class="btn" data-act="t-eq-add">Add</button></div></div></section>';
  }
  function prefsCard() {
    var p = T.prefs;
    return '<section class="card stack"><h2 class="h2">Your training</h2>' +
      '<div class="field"><span class="lbl">Goal</span>' + chipSet(TR.GOALS, "goal", p.goal) + '</div>' +
      '<div class="field"><span class="lbl">Experience</span>' + chipSet(TR.LEVELS, "level", p.level) + '</div>' +
      '<div class="field"><span class="lbl">Time per session</span>' + chipSet(TR.MINUTES, "minutes", p.minutes) + '</div>' +
      '<div class="field"><span class="lbl">Training days</span><div class="chips" role="group">' + DAYS.map(function (d, i) {
        return '<button type="button" class="chip" data-act="t-day" data-i="' + i + '" aria-pressed="' + (p.days.indexOf(i) > -1) + '">' + d + '</button>';
      }).join("") + '</div><p class="hint">' + (p.days.length ? p.days.length + (p.days.length === 1 ? ' day' : ' days') + ' a week' : 'Pick at least one day.') + '</p></div>' +
      '<div class="field"><label for="tLimits">Injuries or limits</label><input id="tLimits" type="text" maxlength="200" value="' + esc(p.limits) + '" placeholder="e.g. sore left knee, no overhead pressing"></div></section>';
  }
  function waiting(title) {
    return '<section class="card stack" aria-live="polite"><h2 class="h2">' + title + '</h2><span class="skel" style="width:90%"></span><span class="skel" style="width:70%"></span><span class="skel" style="width:82%"></span>' +
      '<p class="hint">This can take up to a minute.</p><button type="button" class="btn" data-act="t-stop">Stop</button></section>';
  }
  function intro() {
    return '<section class="card stack"><h2 class="h2">Pick your plan</h2><p style="margin:0">I\'ll suggest three different ways to train this week with your equipment and schedule. You choose one, then I build every session, and you can change any exercise.</p>' +
      '<button type="button" class="btn primary" data-act="t-gen"' + (T.prefs.days.length ? '' : ' disabled') + '>Show me 3 workout options</button>' +
      (T.options.length ? '<button type="button" class="link" data-act="t-opts" style="align-self:flex-start">See my last options</button>' : '') + '</section>';
  }
  function optionCard(o) {
    return '<article class="card stack"><h3 class="h3">' + esc(o.name) + '</h3><p style="margin:0">' + esc(o.approach) + '</p>' + (o.fits ? '<p class="fits" style="margin:0">' + esc(o.fits) + '</p>' : '') +
      (o.structure.length ? '<div><p class="eyebrow">Your week</p><ul class="struct">' + o.structure.map(function (s) { return '<li><b>' + s.day + '</b><span>' + esc(s.title) + ' · ' + esc(typeName(s.type)) + '</span></li>'; }).join("") + '</ul></div>' : '') +
      (o.gear.length ? '<div class="chips">' + o.gear.map(function (g) { return '<span class="chip-s">' + esc(g) + '</span>'; }).join("") + '</div>' : '') +
      (o.progression ? '<p class="fine" style="margin:0">' + esc(o.progression) + '</p>' : '') +
      '<button type="button" class="btn primary" data-act="t-build" data-id="' + o.id + '">Build this week</button></article>';
  }
  function optionsView() {
    return '<div><h2 class="h2">Pick a plan</h2><p class="hint">Three different ways to train on your days. Choose one and I\'ll build every session.</p></div>' + T.options.map(optionCard).join("") +
      '<div class="btn-row"><button type="button" class="btn" data-act="t-gen">Show me different options</button>' + (TR.weekHasDays() ? '<button type="button" class="btn" data-act="t-week">Back to my week</button>' : '') + '</div>';
  }
  function swapArea(sw) {
    if (sw.state === "loading") return '<div class="stack"><span class="skel" style="width:80%"></span><span class="skel" style="width:60%"></span><button type="button" class="link" data-act="t-swap-cancel" style="align-self:flex-start">Stop</button></div>';
    if (sw.state === "error") return '<div class="err">' + esc(sw.error) + '</div><button type="button" class="link" data-act="t-swap-cancel">Close</button>';
    return '<div class="alts">' + sw.alts.map(function (a, k) {
      return '<button type="button" class="alt" data-act="t-alt" data-i="' + k + '"><b>' + esc(a.name) + '</b><span class="meta">' + a.sets + ' × ' + esc(a.reps) + (a.notes ? ' · ' + esc(a.notes) : '') + '</span></button>';
    }).join("") + '</div><button type="button" class="link" data-act="t-swap-cancel">Keep the original</button>';
  }
  function exForm(x) {
    return '<div class="ex"><div class="ex-form ex-wide"><div class="field"><label for="exName">Exercise</label><input id="exName" type="text" maxlength="70" value="' + esc(x.name) + '" placeholder="e.g. Goblet squat"></div>' +
      '<div class="row2"><div class="field"><label for="exSets">Sets</label><input id="exSets" type="number" inputmode="numeric" min="1" max="10" value="' + esc(x.sets) + '"></div>' +
      '<div class="field"><label for="exReps">Reps or time</label><input id="exReps" type="text" maxlength="16" value="' + esc(x.reps) + '"></div></div>' +
      '<div class="row2"><div class="field"><label for="exLoad">Weight you use</label><input id="exLoad" type="text" maxlength="20" value="' + esc(x.load) + '" placeholder="e.g. 25 lb"></div>' +
      '<div class="field"><label for="exRest">Rest</label><input id="exRest" type="text" maxlength="16" value="' + esc(x.rest) + '"></div></div>' +
      '<div class="field"><label for="exNotes">Notes</label><input id="exNotes" type="text" maxlength="140" value="' + esc(x.notes) + '"></div>' +
      '<div class="btn-row"><button type="button" class="btn primary" data-act="t-ex-save">Save</button><button type="button" class="btn" data-act="t-ex-cancel">Cancel</button><button type="button" class="btn" data-act="t-ex-del">Remove</button></div></div></div>';
  }
  function exRow(i, j, x) {
    if (R.edit && R.edit.day === i && R.edit.ex === j) return exForm(x);
    var sw = R.swap && R.swap.day === i && R.swap.ex === j ? R.swap : null;
    var line = x.sets + ' × ' + esc(x.reps) + (x.load ? ' @ ' + esc(x.load) : '') + (x.rest ? ' · rest ' + esc(x.rest) : '');
    return '<div class="ex"><span class="ex-ic" aria-hidden="true">' + I.dumb + '</span><div class="ex-m"><div class="nm">' + esc(x.name) + '</div><div class="dt">' + line + '</div>' + (x.notes ? '<div class="dt">' + esc(x.notes) + '</div>' : '') + '</div>' +
      '<div class="ex-act"><button type="button" class="link" data-act="t-ex-edit" data-d="' + i + '" data-e="' + j + '">Edit</button><button type="button" class="link" data-act="t-ex-swap" data-d="' + i + '" data-e="' + j + '">Swap</button></div>' +
      (ctx.SETS ? ctx.SETS.block(i, j, x) : '') + (sw ? '<div class="ex-wide">' + swapArea(sw) + '</div>' : '') + '</div>';
  }
  function dayCard(i, d) {
    var h = '<section class="card daycard"><div class="row-between"><h2 class="h2 big">' + esc(d.title) + '</h2><span class="tag">' + esc(typeName(d.type)) + '</span></div><p class="hint metaline">' + (d.type === "rest" ? '' : I.clock + ' ') + DAY_LONG[i] + (d.type === "rest" ? '' : ' · about ' + d.minutes + ' min') + '</p>';
    if (d.type === "rest") return h + '<p style="margin:8px 0 0">' + esc(d.note || "Recovery is part of the plan. An easy walk or some stretching is plenty.") + '</p></section>';
    if (ctx.SETS) h += ctx.SETS.summary(i, d);
    if (d.warmup) h += '<div class="block"><b>Warm-up</b>' + esc(d.warmup) + '</div>';
    h += d.exercises.map(function (x, j) { return exRow(i, j, x); }).join("");
    h += '<button type="button" class="link" data-act="t-ex-add" data-d="' + i + '" style="margin-top:6px">Add an exercise</button>';
    if (d.cooldown) h += '<div class="block"><b>Cool-down</b>' + esc(d.cooldown) + '</div>';
    var future = TR.dateFor(i) > TR.todayKey(), dn = TR.done(i);
    return h + '<div class="btn-row" style="margin-top:14px"><button type="button" class="btn light" data-act="t-redo" data-i="' + i + '" ' + (R.building ? 'disabled' : '') + '>Redo this day</button>' + (future ? '<button type="button" class="btn" disabled>Scheduled for ' + DAYS[i] + '</button>' :
      '<button type="button" class="btn' + (dn ? '' : ' primary') + '" data-act="t-done" data-i="' + i + '">' + (dn ? 'Done. Tap to undo' : 'Mark workout done') + '</button>') + '</div></section>';
  }
  function weekView() {
    var c = T.chosen, st = TR.weekStats(), sel = R.sel, h = "";
    if (!T.week[sel] && !R.building) { for (var k = 0; k < 7; k++) { if (T.week[k]) { sel = R.sel = k; break; } } }
    var d = T.week[sel];
    h += '<section class="card stack"><div class="row-between"><h2 class="h2">' + esc(c ? c.name : "Your week") + '</h2>' + (R.building ? '<span class="tag">Building…</span>' : '') + '</div>' +
      (c ? '<p style="margin:0">' + esc(c.approach) + '</p>' : '') + (st.total ? '<p class="hint">' + st.done + ' of ' + st.total + ' sessions done this week.</p>' : '') +
      '<div class="btn-row">' + (R.building ? '<button type="button" class="btn" data-act="t-stop">Stop</button>' :
        '<button type="button" class="btn" data-act="t-opts">Other options</button>' + (c ? '<button type="button" class="btn" data-act="t-build" data-id="' + c.id + '">Rebuild week</button>' : '')) + '</div>' +
      (!R.building && TR.weekHasDays() ? '<button type="button" class="link" data-act="t-sync" style="align-self:flex-start">Use these training days for my meal plans</button>' : '') + '</section>';
    h += '<div class="days" role="group" aria-label="Day of the week">' + DAYS.map(function (dn, i) {
      var x = T.week[i], st = x ? (x.type === "rest" ? "rest" : TR.done(i) ? "done" : TR.dateFor(i) === TR.todayKey() ? "now" : "plan") : "";
      return '<button type="button" class="day" data-act="t-sel" data-i="' + i + '" aria-pressed="' + (i === sel) + '" aria-label="' + DAY_LONG[i] + (x ? ', ' + esc(x.title) : '') + '"' + (x ? '' : ' disabled') + '>' + dn +
        '<b>' + Number(TR.dateFor(i).slice(8)) + '</b>' + ctx.dc(st) + '</button>';
    }).join("") + '</div>';
    if (R.redo === sel) h += waiting("Rewriting this session");
    else if (d) h += dayCard(sel, d);
    else if (R.building) h += '<section class="card stack"><span class="skel" style="width:45%;height:20px"></span><span class="skel" style="width:90%"></span><span class="skel" style="width:70%"></span></section>';
    return h;
  }
  function planArea() {
    if (R.optLoading) return waiting("Thinking up three plans");
    if (R.showOptions && T.options.length) return optionsView();
    if (TR.weekHasDays() || R.building) return weekView();
    return intro();
  }
  function render(el) {
    el.innerHTML = '<div><h1 class="h1">Put in<em class="hl-w">the work.</em></h1><p class="lede">Tell me what gear you have and when you can train. I\'ll build the plan, and you can change anything in it.</p></div>' +
      equipCard() + prefsCard() + planArea() + (R.err ? '<div class="err">' + esc(R.err) + '</div>' : '') +
      '<p class="fine">General fitness guidance, not medical advice. Stop if something hurts, and check with your doctor before starting a new program if you have a health condition.</p>';
  }
  function setsNote(i, d) {
    var p = ctx.SETS ? ctx.SETS.progress(i, d) : null;
    return p && p.done ? ' · ' + p.done + ' of ' + p.total + ' sets logged' : '';
  }
  function todayCard(k) {
    if (k !== TR.todayKey() || !TR.weekHasDays()) return "";
    var i = ctx.dow(new Date()), d = T.week[i]; if (!d) return "";
    if (d.type === "rest") return '<section class="card"><p class="eyebrow">Today\'s workout</p><h2 class="h2">Rest day</h2><p class="hint" style="margin:4px 0 0">' + esc(d.note || "Recovery is part of the plan. An easy walk or some stretching is plenty.") + '</p></section>';
    return '<section class="card stack"><div class="row-between"><div class="row-gap"><span class="ex-ic ex-ic-lg" aria-hidden="true">' + I.dumb + '</span><div><p class="eyebrow">Today\'s workout</p><h2 class="h2">' + esc(d.title) + '</h2></div></div>' +
      (TR.done(i) ? '<span class="pill pill-good"><i>' + I.check + '</i>Done</span>' : '') + '</div><p class="hint" style="margin:0">' + esc(typeName(d.type)) + ' · about ' + d.minutes + ' min · ' + d.exercises.length + ' exercises' + setsNote(i, d) + '</p>' +
      '<button type="button" class="btn primary" data-act="t-open-today">Open workout</button></section>';
  }

  /* ---------- editing ---------- */
  function cancelEdit() {
    var e = R.edit; R.edit = null;
    if (e && e.isNew && T.week[e.day] && T.week[e.day].exercises[e.ex] && !T.week[e.day].exercises[e.ex].name) { TR.removeEx(e.day, e.ex); }
  }
  function saveEdit() {
    var e = R.edit; if (!e) return;
    var name = ($("#exName") || {}).value; if (!name || !name.trim()) { toast("Give the exercise a name."); return; }
    var v = function (id) { return ($("#" + id) || {}).value || ""; };
    TR.saveEx(e.day, e.ex, { name: name, sets: v("exSets"), reps: v("exReps"), rest: v("exRest"), load: v("exLoad"), notes: v("exNotes") });
    R.edit = null; draw();
  }
  function addTyped() {
    var inp = $("#eqAdd"), v = (inp && inp.value || "").trim();
    if (!v) { toast("Type an item first."); return; }
    toast(TR.eqAdd([v]) ? "Added to your equipment" : "Already on your list"); draw();
  }

  document.addEventListener("click", function (ev) {
    var el = ev.target.closest('[data-act^="t-"]'); if (!el) return;
    var a = el.dataset.act, d = Number(el.dataset.d), e = Number(el.dataset.e), i = Number(el.dataset.i);
    switch (a) {
      case "t-eq": if (TR.eqHas(el.dataset.name)) TR.eqRemove(el.dataset.name); else TR.eqAdd([el.dataset.name]); draw(); break;
      case "t-eq-del": TR.eqRemove(el.dataset.name); draw(); break;
      case "t-eq-add": addTyped(); break;
      case "t-pref": TR.setPref(el.dataset.k, el.dataset.v); draw(); break;
      case "t-day": TR.toggleDay(i); draw(); break;
      case "t-gen": if (ctx.needSample()) TR.genOptions(); break;
      case "t-opts": if (T.options.length) { R.showOptions = true; draw(); } else if (ctx.needSample()) TR.genOptions(); break;
      case "t-week": R.showOptions = false; draw(); break;
      case "t-build": if (ctx.needSample()) TR.buildWeek(el.dataset.id); break;
      case "t-stop": TR.stop(); break;
      case "t-sel": cancelEdit(); R.swap = null; R.sel = i; draw(); break;
      case "t-done": TR.toggleDone(i); draw(); break;
      case "t-sync": TR.syncSchedule(); toast("Meal plans will now plan around these training days."); break;
      case "t-redo": if (ctx.needSample()) TR.redoDay(i); break;
      case "t-ex-edit": cancelEdit(); R.swap = null; R.edit = { day: d, ex: e }; draw(); break;
      case "t-ex-cancel": cancelEdit(); draw(); break;
      case "t-ex-save": saveEdit(); break;
      case "t-ex-del": if (R.edit) { TR.removeEx(R.edit.day, R.edit.ex); R.edit = null; draw(); } break;
      case "t-ex-add": cancelEdit(); R.swap = null; R.edit = { day: d, ex: TR.addEx(d), isNew: true }; draw(); break;
      case "t-ex-swap": if (ctx.needSample()) { cancelEdit(); TR.swapEx(d, e); } break;
      case "t-alt": TR.pickAlt(i); break;
      case "t-swap-cancel": TR.stop(); R.swap = null; draw(); break;
      case "t-open-today": R.sel = ctx.dow(new Date()); S.tab = "train"; ctx.render(); window.scrollTo(0, 0); break;
    }
  });
  document.addEventListener("input", function (ev) {
    if (ev.target.id === "tLimits") { T.prefs.limits = ev.target.value.slice(0, 200); TR.save(); }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && ev.target.id === "eqAdd") { ev.preventDefault(); addTyped(); }
  });
  document.addEventListener("pc-equipment-add", function (ev) {
    var n = TR.eqAdd((ev.detail && ev.detail.names) || []);
    toast(n ? "Added " + n + (n === 1 ? " item" : " items") + " to your equipment" : "Those were already on your list"); draw();
  });

  return { tab: "train", render: render, todayCard: todayCard, dayInfo: function (k) { return { done: !!T.done[k] }; } };
});
